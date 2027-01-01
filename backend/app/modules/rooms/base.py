"""What the online lobby and the party table share: finding, saving, dealing and showing a room."""

import asyncio
import secrets
import uuid
from dataclasses import dataclass

from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.errors import AppError
from app.db.base import now
from app.modules.auth.models import User
from app.modules.matches.engine import RulesEngine
from app.modules.matches.hub import MatchHub
from app.modules.matches.live import LiveMatch
from app.modules.matches.models import MatchPlayer
from app.modules.matches.store import build_match
from app.modules.progress.organizador import Organizador
from app.modules.rooms.models import Room, RoomSeat, RoomStatus
from app.modules.rooms.schemas import RoomOut, SeatOut

# Same alphabet as the frontend's roomCode.ts: no letter that reads like another.
LETTERS = "ABCDEFGHJKMNPRSTWXYZ"
CODE_TRIES = 20


@dataclass(frozen=True)
class DealtSeat:
    """Who sits where when the cards go out; no name leaves the character's own."""

    character: str
    name: str | None = None
    user_id: uuid.UUID | None = None
    companion_of: uuid.UUID | None = None
    is_bot: bool = False
    team: int | None = None
    look: str | None = None


class RoomBase:
    """
    Every change locks the room's row first and its seats after, so two requests never wait for each other.
    A live match writes that same row from its own session: let it go (see `_live`) before calling one.
    """

    def __init__(
        self, session: AsyncSession, engine: RulesEngine, hub: MatchHub, organizador: Organizador
    ) -> None:
        self.session = session
        self.engine = engine
        self.hub = hub
        self.organizador = organizador

    async def close(self, code: str, user: User) -> None:
        """The host ends the room for everyone, match included."""
        room = await self._hosted(code, user)
        if room.status is RoomStatus.playing:
            if live := await self._live(room):
                await live.close(RoomStatus.closed)
                return
            room = await self._hosted(code, user)
        close_room(room)
        await self._save(room)

    async def _live(self, room: Room) -> LiveMatch | None:
        """The match being played in the room, after saving the room and letting its row go."""
        # Found first: with the rules out of reach this fails, and nothing was saved by halves.
        live = await self.hub.get(room.code) if room.code and room.status is RoomStatus.playing else None
        await self.session.commit()
        return live

    async def _deal(
        self, room: Room, seats: list[DealtSeat], *, started: bool = True, charged: bool = False
    ) -> None:
        dealt = await self.engine.new_match(
            room.board,
            [seat.character for seat in seats],
            [seat.name for seat in seats],
            [seat.team for seat in seats],
            await self._levels(room, seats),
            [seat.look for seat in seats],
            seed=secrets.randbelow(2**32),
            charged=charged,
        )
        self.session.add(
            build_match(
                room_id=room.id,
                board=room.board,
                map=room.map,
                rules=dealt.rules,
                started=started,
                state=dealt.state,
                stats=dealt.stats,
                players=[
                    MatchPlayer(
                        player_id=player["id"],
                        user_id=seat.user_id,
                        companion_of=seat.companion_of,
                        name=player["name"],
                        character=player["character"],
                        is_bot=seat.is_bot,
                        team=seat.team,
                    )
                    for player, seat in zip(dealt.players, seats, strict=True)
                ],
            )
        )
        room.status = RoomStatus.playing

    async def _levels(self, room: Room, seats: list[DealtSeat]) -> list[int | None]:
        """The levels that open cards: those of the screen's account, or the host's for bots and the TV."""
        owners = [seat.user_id or seat.companion_of or room.host_id for seat in seats]
        rows = await self.session.execute(
            select(User.id, User.organizador_id).where(User.id.in_(set(owners)))
        )
        accounts = {user_id: account for user_id, account in rows.all()}
        # All at once: the room is locked meanwhile, and a silent Organizador takes seconds to give up on.
        found = await asyncio.gather(*(self.organizador.level(account) for account in accounts.values()))
        levels = dict(zip(accounts, found, strict=True))
        return [levels[owner] for owner in owners]

    async def _find(self, code: str, *, lock: bool = False) -> Room | None:
        query = select(Room).where(Room.code == code).options(selectinload(Room.seats))
        if lock:
            query = query.with_for_update().execution_options(populate_existing=True)
        return await self.session.scalar(query)

    async def _room(self, code: str, *, lock: bool = False) -> Room:
        room = await self._find(code, lock=lock)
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

    async def _check_setup(
        self, user: User, board: str | None, map_id: str | None, characters: list[str]
    ) -> None:
        """`user` is who picked the characters: their level opens them, bots included."""
        catalog = await self.engine.catalog()
        if board is not None and board not in catalog.boards:
            raise AppError(422, "UNKNOWN_BOARD")
        if map_id is not None and map_id not in catalog.maps:
            raise AppError(422, "UNKNOWN_MAP")
        if not catalog.characters.issuperset(characters):
            raise AppError(422, "UNKNOWN_CHARACTER")
        needed = max((catalog.unlock_levels.get(character, 0) for character in characters), default=0)
        if needed:
            level = await self.organizador.level(user.organizador_id)
            if level is not None and needed > level:
                raise AppError(403, "CHARACTER_LOCKED")

    async def _people(self, room: Room) -> dict[uuid.UUID | None, User]:
        ids = [seat.user_id for seat in room.seats if seat.user_id]
        rows = await self.session.scalars(select(User).where(User.id.in_(ids)))
        return {user.id: user for user in rows}

    async def _out(self, room: Room, user_id: uuid.UUID) -> RoomOut:
        people = await self._people(room)
        names = {id: person.name for id, person in people.items()}
        ready: dict[uuid.UUID | None, bool] = {s.user_id: s.ready for s in room.seats if s.user_id}
        return RoomOut(
            code=room.code or "",
            kind=room.kind,
            status=room.status,
            board=room.board,
            map=room.map,
            is_public=room.is_public,
            hourglass=room.hourglass,
            team_size=room.team_size,
            is_host=room.host_id == user_id,
            is_member=seat_of(room, user_id) is not None,
            seats=[
                SeatOut(
                    id=seat.id,
                    user_id=seat.user_id,
                    has_account=seat.user_id in people and not people[seat.user_id].is_guest,
                    name=names.get(seat.user_id) if seat.user_id else seat.companion_name,
                    character=seat.character,
                    look=seat.look,
                    is_bot=seat.is_bot,
                    is_host=seat.user_id == room.host_id,
                    is_me=seat.user_id == user_id,
                    is_mine=user_id in (seat.user_id, seat.companion_of),
                    companion_of=names.get(seat.companion_of) if seat.companion_of else None,
                    # A friend is as ready as whoever's screen they are on.
                    ready=ready.get(seat.companion_of, seat.ready),
                    team=seat.team,
                    emote=seat.emote,
                    emote_at=seat.emote_at,
                )
                for seat in room.seats
            ],
        )


def seat_of(room: Room, user_id: uuid.UUID) -> RoomSeat | None:
    return next((seat for seat in room.seats if seat.user_id == user_id), None)


def vacate(room: Room, seat: RoomSeat) -> None:
    """Frees a seat; an account takes the friends on its screen along."""
    for gone in [seat, *companions(room, seat)]:
        room.seats.remove(gone)


def companions(room: Room, seat: RoomSeat) -> list[RoomSeat]:
    return [other for other in room.seats if seat.user_id and other.companion_of == seat.user_id]


def close_room(room: Room) -> None:
    room.status, room.code = RoomStatus.closed, None
