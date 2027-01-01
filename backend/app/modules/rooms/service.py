import uuid
from datetime import timedelta

from sqlalchemy import select
from sqlalchemy.orm import selectinload

from app.core.config import get_settings
from app.core.errors import AppError
from app.db.base import now
from app.modules.auth.models import User
from app.modules.rooms import teams
from app.modules.rooms.base import DealtSeat, RoomBase, close_room, seat_of, vacate
from app.modules.rooms.models import Room, RoomKind, RoomSeat, RoomStatus
from app.modules.rooms.schemas import (
    BotPatch,
    CompanionIn,
    JoinIn,
    RoomIn,
    RoomListing,
    RoomOut,
    RoomPatch,
    SeatPatch,
)

MIN_PLAYERS = 2
# How stale a "seen" mark may get before a poll writes a new one.
SEEN_EVERY = timedelta(seconds=10)
# A gesture asked for sooner than this after the last one is dropped.
EMOTE_EVERY = timedelta(seconds=1)


class RoomService(RoomBase):
    """Online rooms: the lobby, and what leads into and out of its match."""

    # ---- reading

    async def view(self, code: str, user: User) -> RoomOut:
        """The room as `user` sees it; a member asking also counts as still being there."""
        room = await self._room(code)
        seat = seat_of(room, user.id)
        if room.status is RoomStatus.lobby and seat and seat.last_seen_at < now() - SEEN_EVERY:
            room = await self._keep_alive(code, user.id)
        return await self._out(room, user.id)

    async def mine(self, user: User) -> RoomOut | None:
        """The match or lobby the player can go back to."""
        room = await self.session.scalar(
            select(Room)
            .join(RoomSeat)
            .where(
                RoomSeat.user_id == user.id, Room.status != RoomStatus.closed, Room.kind == RoomKind.online
            )
            .order_by(Room.updated_at.desc())
            .limit(1)
            .options(selectinload(Room.seats))
        )
        return await self._out(room, user.id) if room else None

    async def open_rooms(self) -> list[RoomListing]:
        catalog = await self.engine.catalog()
        rooms = await self.session.execute(
            select(Room, User.name)
            .join(User, User.id == Room.host_id)
            .where(
                Room.status == RoomStatus.lobby,
                Room.is_public,
                # Touched by every poll of its members: silent means the tabs are gone.
                Room.updated_at > now() - timedelta(seconds=get_settings().lobby_silence_seconds),
            )
            .order_by(Room.created_at.desc())
            .limit(50)
            .options(selectinload(Room.seats))
        )
        return [
            RoomListing(
                code=room.code,
                board=room.board,
                map=room.map,
                host_name=host_name,
                characters=[seat.character for seat in room.seats],
                max_players=teams.capacity(room, catalog.max_players),
                team_size=room.team_size,
            )
            for room, host_name in rooms
            if room.code and len(room.seats) < teams.capacity(room, catalog.max_players)
        ]

    # ---- the lobby

    async def create(self, user: User, data: RoomIn) -> RoomOut:
        await self._check_setup(user, data.board, data.map, [data.character])
        await self._leave_lobbies(user.id)
        room = Room(
            kind=RoomKind.online,
            host_id=user.id,
            board=data.board,
            map=data.map,
            is_public=data.is_public,
            hourglass=data.hourglass,
            seats=[RoomSeat(position=0, user_id=user.id, character=data.character, look=data.look)],
        )
        await self._store_with_code(room)
        return await self._out(room, user.id)

    async def join(self, code: str, user: User, data: JoinIn) -> RoomOut:
        # Outside the lock, as it may have to ask the Organizador.
        if seat_of(await self._room(code), user.id) is None:
            await self._check_setup(user, None, None, [data.character])
        room = await self._room(code, lock=True)
        if seat_of(room, user.id) is None:
            self._require_lobby(room)
            await self._take_seat(room, RoomSeat(user_id=user.id, character=data.character, look=data.look))
            await self._save(room)
            await self._leave_lobbies(user.id, stay_in=room.id)
        return await self._out(room, user.id)

    async def leave(self, code: str, user: User) -> None:
        room = await self._room(code, lock=True)
        seat = seat_of(room, user.id)
        if seat is None:
            return
        self._take_out(room, seat)
        room.updated_at = now()
        if live := await self._live(room):
            await live.walk_out(user.id, room.host_id)

    async def update(self, code: str, user: User, data: RoomPatch) -> RoomOut:
        room = await self._hosted(code, user)
        self._require_lobby(room)
        await self._check_setup(user, data.board, data.map, [])
        for field, value in data.model_dump(exclude_none=True, exclude={"team_size"}).items():
            setattr(room, field, value)
        if data.team_size is not None and data.team_size != room.team_size:
            teams.split(room, data.team_size, (await self.engine.catalog()).max_players)
        await self._save(room)
        return await self._out(room, user.id)

    async def update_my_seat(self, code: str, user: User, data: SeatPatch) -> RoomOut:
        await self._check_setup(user, None, None, [data.character] if data.character else [])
        room = await self._room(code, lock=True)
        self._require_lobby(room)
        seat = seat_of(room, user.id)
        if seat is None:
            raise AppError(403, "NOT_IN_ROOM")
        await self._change(room, seat, data)
        if data.ready is not None:
            seat.ready = data.ready
        if data.emote is not None and (seat.emote_at is None or now() - seat.emote_at > EMOTE_EVERY):
            seat.emote, seat.emote_at = data.emote.value, now()
        # The last one to say "ready" starts the match for everyone.
        if data.ready and self._waiting_on_nobody(room, user.id):
            await self._start(room)
        await self._save(room)
        return await self._out(room, user.id)

    async def add_companion(self, code: str, user: User, data: CompanionIn) -> RoomOut:
        """A friend without an account sits down at `user`'s own screen."""
        await self._check_setup(user, None, None, [data.character])
        room = await self._room(code, lock=True)
        self._require_lobby(room)
        if seat_of(room, user.id) is None:
            raise AppError(403, "NOT_IN_ROOM")
        # Always ready: whoever's screen it is answers for both.
        friend = RoomSeat(
            companion_of=user.id,
            companion_name=data.name,
            character=data.character,
            look=data.look,
            ready=True,
        )
        await self._take_seat(room, friend)
        await self._save(room)
        return await self._out(room, user.id)

    async def update_companion(self, code: str, user: User, seat_id: uuid.UUID, data: BotPatch) -> RoomOut:
        await self._check_setup(user, None, None, [data.character] if data.character else [])
        room = await self._room(code, lock=True)
        self._require_lobby(room)
        seat = next((s for s in room.seats if s.id == seat_id and s.companion_of == user.id), None)
        if seat is None:
            raise AppError(404, "UNKNOWN_SEAT")
        await self._change(room, seat, data)
        await self._save(room)
        return await self._out(room, user.id)

    async def add_bot(self, code: str, user: User, data: JoinIn) -> RoomOut:
        await self._check_setup(user, None, None, [data.character])
        room = await self._hosted(code, user)
        self._require_lobby(room)
        await self._take_seat(room, RoomSeat(user_id=None, character=data.character, ready=True))
        await self._save(room)
        return await self._out(room, user.id)

    async def update_bot(self, code: str, user: User, seat_id: uuid.UUID, data: BotPatch) -> RoomOut:
        await self._check_setup(user, None, None, [data.character] if data.character else [])
        room = await self._hosted(code, user)
        self._require_lobby(room)
        seat = next((s for s in room.seats if s.id == seat_id and s.is_bot), None)
        if seat is None:
            raise AppError(404, "UNKNOWN_SEAT")
        await self._change(room, seat, data)
        await self._save(room)
        return await self._out(room, user.id)

    async def remove_seat(self, code: str, user: User, seat_id: uuid.UUID) -> RoomOut:
        """The host takes anyone else off the table; the others, only a friend on their own screen."""
        room = await self._room(code, lock=True)
        seat = next((s for s in room.seats if s.id == seat_id and s.user_id != user.id), None)
        if room.host_id != user.id and (seat is None or seat.companion_of != user.id):
            raise AppError(403, "NOT_HOST")
        self._require_lobby(room)
        if seat is None:
            raise AppError(404, "UNKNOWN_SEAT")
        vacate(room, seat)
        await self._save(room)
        return await self._out(room, user.id)

    async def start(self, code: str, user: User) -> RoomOut:
        """The host's push, for when nobody is left to say "ready"; it says so for the host."""
        room = await self._hosted(code, user)
        self._require_lobby(room)
        self._drop_silent(room, user.id)
        if len(room.seats) < MIN_PLAYERS:
            raise AppError(409, "NOT_ENOUGH_PLAYERS")
        if not all(seat.ready or seat.user_id == user.id for seat in room.seats):
            raise AppError(409, "NOT_READY")
        if not teams.even(room):
            raise AppError(409, "UNEVEN_TEAMS")
        await self._start(room)
        await self._save(room)
        return await self._out(room, user.id)

    async def back_to_lobby(self, code: str, user: User) -> RoomOut:
        """After a match: the same table picks characters again."""
        room = await self._hosted(code, user)
        if room.status is RoomStatus.lobby:
            # A second click: the table is already picking characters.
            return await self._out(room, user.id)
        live = await self.hub.get(code)
        if room.kind is RoomKind.party or (live and not live.status.finished):
            raise AppError(409, "MATCH_IN_PROGRESS")
        for seat in room.seats:
            seat.ready = seat.user_id is None
            # Nobody polled the lobby during the match.
            seat.last_seen_at = now()
        await self._save(room)
        if live:
            await live.close(RoomStatus.lobby)
            await self.session.refresh(room, ["status"])
        return await self._out(room, user.id)

    async def _start(self, room: Room) -> None:
        people = await self._people(room)
        await self._deal(
            room,
            [
                DealtSeat(
                    seat.character,
                    people[seat.user_id].name if seat.user_id else seat.companion_name,
                    seat.user_id,
                    seat.companion_of,
                    is_bot=seat.is_bot,
                    team=seat.team,
                    look=seat.look,
                )
                for seat in room.seats
            ],
        )

    def _waiting_on_nobody(self, room: Room, asking: uuid.UUID) -> bool:
        if not all(seat.ready for seat in room.seats):
            return False
        self._drop_silent(room, asking)
        return len(room.seats) >= MIN_PLAYERS and teams.even(room)

    async def _take_seat(self, room: Room, seat: RoomSeat) -> None:
        max_players = (await self.engine.catalog()).max_players
        if len(room.seats) >= teams.capacity(room, max_players):
            raise AppError(409, "ROOM_FULL")
        seat.position = _next_position(room)
        teams.seat_down(room, seat, max_players)
        room.seats.append(seat)

    async def _change(self, room: Room, seat: RoomSeat, data: BotPatch) -> None:
        if data.character is not None:
            seat.character, seat.look = data.character, data.look
        if data.team is not None:
            teams.move(room, seat, data.team, (await self.engine.catalog()).max_players)

    async def _leave_lobbies(self, user_id: uuid.UUID, stay_in: uuid.UUID | None = None) -> None:
        """A player waits in one room at a time."""
        codes = await self.session.scalars(
            select(Room.code)
            .join(RoomSeat)
            .where(RoomSeat.user_id == user_id, Room.status == RoomStatus.lobby, Room.id != stay_in)
        )
        for code in list(codes):
            room = await self._find(code, lock=True) if code else None
            seat = seat_of(room, user_id) if room else None
            # Looked at again under the lock: a match that has just started isn't given up this way.
            if room and seat and room.status is RoomStatus.lobby:
                self._take_out(room, seat)
                room.updated_at = now()
            await self.session.commit()

    async def _keep_alive(self, code: str, user_id: uuid.UUID) -> Room:
        room = await self._room(code, lock=True)
        seat = seat_of(room, user_id)
        if seat and room.status is RoomStatus.lobby:
            seat.last_seen_at = now()
            self._drop_silent(room, user_id)
        await self._save(room)
        return room

    def _take_out(self, room: Room, seat: RoomSeat) -> None:
        vacate(room, seat)
        self._hand_over(room)
        if room.status is RoomStatus.lobby and not _humans(room):
            close_room(room)

    def _drop_silent(self, room: Room, asking: uuid.UUID) -> None:
        """Takes out whoever closed the tab without leaving."""
        limit = now() - timedelta(seconds=get_settings().lobby_silence_seconds)
        for seat in list(room.seats):
            if seat.user_id not in (None, asking) and seat.last_seen_at < limit:
                vacate(room, seat)
        self._hand_over(room)

    def _hand_over(self, room: Room) -> None:
        humans = _humans(room)
        if humans and all(seat.user_id != room.host_id for seat in humans):
            heir = humans[0]
            assert heir.user_id is not None  # noqa: S101
            room.host_id = heir.user_id

    def _require_lobby(self, room: Room) -> None:
        if room.status is not RoomStatus.lobby:
            raise AppError(409, "MATCH_IN_PROGRESS")


def _humans(room: Room) -> list[RoomSeat]:
    return [seat for seat in room.seats if seat.user_id is not None]


def _next_position(room: Room) -> int:
    return max((seat.position for seat in room.seats), default=-1) + 1
