import secrets
import uuid
from collections.abc import Iterable
from datetime import timedelta

from sqlalchemy import select, update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.config import get_settings
from app.core.errors import AppError
from app.db.base import now
from app.modules.auth.models import User
from app.modules.matches.engine import RulesEngine
from app.modules.matches.hub import MatchHub
from app.modules.matches.live import LiveMatch
from app.modules.matches.models import Match, MatchPlayer
from app.modules.rooms.models import Room, RoomKind, RoomSeat, RoomStatus
from app.modules.rooms.schemas import (
    JoinIn,
    PartyIn,
    RoomIn,
    RoomListing,
    RoomOut,
    RoomPatch,
    SeatOut,
    SeatPatch,
)

# Same alphabet as the frontend's roomCode.ts: no letter that reads like another.
LETTERS = "ABCDEFGHJKMNPRSTWXYZ"
CODE_TRIES = 20
MIN_PLAYERS = 2
# How stale a "seen" mark may get before a poll writes a new one.
SEEN_EVERY = timedelta(seconds=10)


class RoomService:
    def __init__(self, session: AsyncSession, engine: RulesEngine, hub: MatchHub) -> None:
        self.session = session
        self.engine = engine
        self.hub = hub

    # ---- reading

    async def view(self, code: str, user: User) -> RoomOut:
        """The room as `user` sees it; a member asking also counts as still being there."""
        room = await self._room(code)
        if room.status is RoomStatus.lobby:
            await self._keep_alive(room, user.id)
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
                max_players=catalog.max_players,
            )
            for room, host_name in rooms
            if room.code and len(room.seats) < catalog.max_players
        ]

    # ---- the lobby

    async def create(self, user: User, data: RoomIn) -> RoomOut:
        await self._check_setup(data.board, data.map, [data.character])
        await self._leave_lobbies(user.id)
        room = Room(
            kind=RoomKind.online,
            host_id=user.id,
            board=data.board,
            map=data.map,
            is_public=data.is_public,
            hourglass=data.hourglass,
            seats=[RoomSeat(position=0, user_id=user.id, character=data.character, ready=True)],
        )
        await self._store_with_code(room)
        return await self._out(room, user.id)

    async def join(self, code: str, user: User, data: JoinIn) -> RoomOut:
        await self._check_setup(None, None, [data.character])
        room = await self._room(code, lock=True)
        if self._seat_of(room, user.id) is None:
            self._require_lobby(room)
            if len(room.seats) >= (await self.engine.catalog()).max_players:
                raise AppError(409, "ROOM_FULL")
            room.seats.append(
                RoomSeat(position=_next_position(room), user_id=user.id, character=data.character)
            )
            await self._save(room)
            await self._leave_lobbies(user.id, stay_in=room.id)
        return await self._out(room, user.id)

    async def leave(self, code: str, user: User) -> None:
        room = await self._room(code, lock=True)
        seat = self._seat_of(room, user.id)
        if seat is None:
            return
        room.seats.remove(seat)
        self._hand_over(room)
        playing = room.status is RoomStatus.playing
        if not playing and not _humans(room):
            _close(room)
        await self._save(room)
        live = await self.hub.get(code) if playing else None
        if live:
            live.host_id = room.host_id
            await live.walk_out(user.id)

    async def update(self, code: str, user: User, data: RoomPatch) -> RoomOut:
        room = await self._hosted(code, user)
        self._require_lobby(room)
        await self._check_setup(data.board, data.map, [])
        for field, value in data.model_dump(exclude_none=True).items():
            setattr(room, field, value)
        await self._save(room)
        return await self._out(room, user.id)

    async def update_my_seat(self, code: str, user: User, data: SeatPatch) -> RoomOut:
        await self._check_setup(None, None, [data.character] if data.character else [])
        room = await self._room(code, lock=True)
        self._require_lobby(room)
        seat = self._seat_of(room, user.id)
        if seat is None:
            raise AppError(403, "NOT_IN_ROOM")
        _change(seat, data)
        # The host starts the match, which is saying "ready" already.
        seat.ready = seat.ready or room.host_id == user.id
        await self._save(room)
        return await self._out(room, user.id)

    async def add_bot(self, code: str, user: User, data: JoinIn) -> RoomOut:
        await self._check_setup(None, None, [data.character])
        room = await self._hosted(code, user)
        self._require_lobby(room)
        if len(room.seats) >= (await self.engine.catalog()).max_players:
            raise AppError(409, "ROOM_FULL")
        room.seats.append(
            RoomSeat(position=_next_position(room), user_id=None, character=data.character, ready=True)
        )
        await self._save(room)
        return await self._out(room, user.id)

    async def update_bot(self, code: str, user: User, seat_id: uuid.UUID, data: JoinIn) -> RoomOut:
        await self._check_setup(None, None, [data.character])
        room = await self._hosted(code, user)
        self._require_lobby(room)
        seat = next((s for s in room.seats if s.id == seat_id and s.user_id is None), None)
        if seat is None:
            raise AppError(404, "UNKNOWN_SEAT")
        seat.character = data.character
        await self._save(room)
        return await self._out(room, user.id)

    async def remove_seat(self, code: str, user: User, seat_id: uuid.UUID) -> RoomOut:
        """The host takes a bot or a player off the table."""
        room = await self._hosted(code, user)
        self._require_lobby(room)
        seat = next((s for s in room.seats if s.id == seat_id and s.user_id != user.id), None)
        if seat is None:
            raise AppError(404, "UNKNOWN_SEAT")
        room.seats.remove(seat)
        await self._save(room)
        return await self._out(room, user.id)

    async def start(self, code: str, user: User) -> RoomOut:
        room = await self._hosted(code, user)
        self._require_lobby(room)
        self._drop_silent(room, user.id)
        if len(room.seats) < MIN_PLAYERS:
            raise AppError(409, "NOT_ENOUGH_PLAYERS")
        if not all(seat.ready for seat in room.seats):
            raise AppError(409, "NOT_READY")
        names = await self._names(room)
        seats = room.seats
        await self._deal(
            room,
            characters=[seat.character for seat in seats],
            names=[names.get(seat.user_id) if seat.user_id else None for seat in seats],
            users=[seat.user_id for seat in seats],
            bots={index for index, seat in enumerate(seats) if seat.user_id is None},
        )
        await self._save(room)
        return await self._out(room, user.id)

    async def back_to_lobby(self, code: str, user: User) -> RoomOut:
        """After a match: the same table picks characters again."""
        room = await self._hosted(code, user)
        live = await self.hub.get(code) if room.status is RoomStatus.playing else None
        if room.kind is RoomKind.party or (live and not live.status.finished):
            raise AppError(409, "MATCH_IN_PROGRESS")
        for seat in room.seats:
            seat.ready = seat.user_id is None or seat.user_id == room.host_id
            # Nobody polled the lobby during the match.
            seat.last_seen_at = now()
        await self._save(room)
        if live:
            await live.close(RoomStatus.lobby)
            await self.session.refresh(room, ["status"])
        return await self._out(room, user.id)

    # ---- party mode: the TV is the host, the phones sit down through the WebSocket

    async def open_party(self, user: User, data: PartyIn) -> RoomOut:
        await self._check_setup(data.board, data.map, data.characters)
        if data.code:
            current = await self.session.scalar(select(Room).where(Room.code == data.code))
            if current and current.host_id == user.id and current.kind is RoomKind.party:
                if await self._same_party(current, data):
                    # The TV reloaded: the match goes on where it was.
                    return await self._out(await self._room(data.code), user.id)
                await self.close(data.code, user)
        room = Room(kind=RoomKind.party, host_id=user.id, board=data.board, map=data.map, seats=[])
        await self._store_with_code(room, data.code)
        await self._deal(
            room,
            characters=list(data.characters),
            names=[None] * len(data.characters),
            users=[None] * len(data.characters),
            bots=set(data.bots),
            started=False,
            charged=data.charged_abilities and not get_settings().production,
        )
        await self._save(room)
        return await self._out(room, user.id)

    async def begin_party(self, code: str, user: User) -> None:
        await (await self._hosted_party(code, user)).begin()

    async def restart_party(self, code: str, user: User) -> None:
        await (await self._hosted_party(code, user)).restart()

    async def set_party_bot(self, code: str, user: User, player_id: str, is_bot: bool) -> None:
        await (await self._hosted_party(code, user)).set_bot(player_id, is_bot)

    async def close(self, code: str, user: User) -> None:
        room = await self._hosted(code, user)
        if room.status is RoomStatus.playing:
            # Releases the row: the live match writes it from its own session.
            await self.session.commit()
            live = await self.hub.get(code)
            if live:
                await live.close(RoomStatus.closed)
                return
            room = await self._hosted(code, user)
        _close(room)
        await self._save(room)

    async def _hosted_party(self, code: str, user: User) -> LiveMatch:
        room = await self._hosted(code, user)
        is_party = room.kind is RoomKind.party
        await self.session.commit()
        live = await self.hub.get(code) if is_party else None
        if live is None:
            raise AppError(404, "UNKNOWN_ROOM")
        return live

    async def _same_party(self, room: Room, data: PartyIn) -> bool:
        characters = await self.session.scalars(
            select(MatchPlayer.character)
            .where(
                MatchPlayer.match_id
                == select(Match.id)
                .where(Match.room_id == room.id)
                .order_by(Match.created_at.desc())
                .limit(1)
                .scalar_subquery()
            )
            .order_by(MatchPlayer.position)
        )
        return (room.board, room.map, list(characters)) == (data.board, data.map, data.characters)

    # ---- shared steps

    async def _deal(
        self,
        room: Room,
        *,
        characters: list[str],
        names: list[str | None],
        users: list[uuid.UUID | None],
        bots: Iterable[int],
        started: bool = True,
        charged: bool = False,
    ) -> None:
        dealt = await self.engine.new_match(
            room.board, characters, names, seed=secrets.randbelow(2**32), charged=charged
        )
        self.session.add(
            Match(
                room_id=room.id,
                board=room.board,
                map=room.map,
                started=started,
                opening=dealt.state,
                state=dealt.state,
                stats=dealt.stats,
                players=[
                    MatchPlayer(
                        player_id=player["id"],
                        position=index,
                        user_id=users[index],
                        name=player["name"],
                        character=player["character"],
                        is_bot=index in bots,
                    )
                    for index, player in enumerate(dealt.players)
                ],
            )
        )
        room.status = RoomStatus.playing

    async def _room(self, code: str, *, lock: bool = False) -> Room:
        query = select(Room).where(Room.code == code).options(selectinload(Room.seats))
        if lock:
            query = query.with_for_update().execution_options(populate_existing=True)
        room = await self.session.scalar(query)
        if room is None:
            raise AppError(404, "UNKNOWN_ROOM")
        return room

    async def _hosted(self, code: str, user: User) -> Room:
        room = await self._room(code, lock=True)
        if room.host_id != user.id:
            raise AppError(403, "NOT_HOST")
        return room

    async def _save(self, room: Room) -> None:
        room.updated_at = now()
        await self.session.commit()

    async def _store_with_code(self, room: Room, wanted: str | None = None) -> None:
        codes = [wanted] if wanted else []
        codes += ["".join(secrets.choice(LETTERS) for _ in range(4)) for _ in range(CODE_TRIES)]
        for code in codes:
            room.code = code
            try:
                # Added inside: a taken code rolls back, and the room is added again with the next one.
                async with self.session.begin_nested():
                    self.session.add(room)
                    await self.session.flush()
                await self.session.commit()
                return
            except IntegrityError:
                continue
        raise AppError(503, "NO_FREE_CODE")

    async def _check_setup(self, board: str | None, map_id: str | None, characters: list[str]) -> None:
        catalog = await self.engine.catalog()
        if board is not None and board not in catalog.boards:
            raise AppError(422, "UNKNOWN_BOARD")
        if map_id is not None and map_id not in catalog.maps:
            raise AppError(422, "UNKNOWN_MAP")
        if not catalog.characters.issuperset(characters):
            raise AppError(422, "UNKNOWN_CHARACTER")

    async def _leave_lobbies(self, user_id: uuid.UUID, stay_in: uuid.UUID | None = None) -> None:
        """A player waits in one room at a time."""
        codes = await self.session.scalars(
            select(Room.code)
            .join(RoomSeat)
            .where(RoomSeat.user_id == user_id, Room.status == RoomStatus.lobby, Room.id != stay_in)
        )
        user = await self.session.get_one(User, user_id)
        for code in list(codes):
            if code:
                await self.leave(code, user)

    async def _keep_alive(self, room: Room, user_id: uuid.UUID) -> None:
        seat = self._seat_of(room, user_id)
        if seat is None or seat.last_seen_at > now() - SEEN_EVERY:
            return
        await self.session.execute(update(RoomSeat).where(RoomSeat.id == seat.id).values(last_seen_at=now()))
        fresh = await self._room(room.code or "", lock=True)
        self._drop_silent(fresh, user_id)
        await self._save(fresh)

    def _drop_silent(self, room: Room, asking: uuid.UUID) -> None:
        """Takes out whoever closed the tab without leaving."""
        limit = now() - timedelta(seconds=get_settings().lobby_silence_seconds)
        for seat in list(room.seats):
            if seat.user_id not in (None, asking) and seat.last_seen_at < limit:
                room.seats.remove(seat)
        self._hand_over(room)

    def _hand_over(self, room: Room) -> None:
        humans = _humans(room)
        if humans and all(seat.user_id != room.host_id for seat in humans):
            heir = humans[0]
            assert heir.user_id is not None  # noqa: S101
            room.host_id, heir.ready = heir.user_id, True

    def _seat_of(self, room: Room, user_id: uuid.UUID) -> RoomSeat | None:
        return next((seat for seat in room.seats if seat.user_id == user_id), None)

    def _require_lobby(self, room: Room) -> None:
        if room.status is not RoomStatus.lobby:
            raise AppError(409, "MATCH_IN_PROGRESS")

    async def _names(self, room: Room) -> dict[uuid.UUID, str]:
        ids = [seat.user_id for seat in room.seats if seat.user_id]
        rows = await self.session.execute(select(User.id, User.name).where(User.id.in_(ids)))
        return {user_id: name for user_id, name in rows}

    async def _out(self, room: Room, user_id: uuid.UUID) -> RoomOut:
        names = await self._names(room)
        return RoomOut(
            code=room.code or "",
            kind=room.kind,
            status=room.status,
            board=room.board,
            map=room.map,
            is_public=room.is_public,
            hourglass=room.hourglass,
            is_host=room.host_id == user_id,
            is_member=self._seat_of(room, user_id) is not None,
            seats=[
                SeatOut(
                    id=seat.id,
                    name=names.get(seat.user_id) if seat.user_id else None,
                    character=seat.character,
                    is_bot=seat.user_id is None,
                    is_host=seat.user_id == room.host_id,
                    is_me=seat.user_id == user_id,
                    ready=seat.ready,
                )
                for seat in room.seats
            ],
        )


def _humans(room: Room) -> list[RoomSeat]:
    return [seat for seat in room.seats if seat.user_id is not None]


def _next_position(room: Room) -> int:
    return max((seat.position for seat in room.seats), default=-1) + 1


def _close(room: Room) -> None:
    room.status, room.code = RoomStatus.closed, None


def _change(seat: RoomSeat, data: SeatPatch) -> None:
    if data.character is not None:
        seat.character = data.character
    if data.ready is not None:
        seat.ready = data.ready
