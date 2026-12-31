import asyncio
import logging
import uuid
from datetime import timedelta

from sqlalchemy import select, update
from sqlalchemy.orm import selectinload

from app.core.config import Settings
from app.db.base import now
from app.db.session import SessionMaker
from app.modules.matches.engine import RulesChanged, RulesEngine, Status
from app.modules.matches.live import LiveMatch
from app.modules.matches.models import Match, MatchStatus
from app.modules.matches.store import MatchStore
from app.modules.matches.table import Seat, Table, loop_time
from app.modules.rooms.models import Room, RoomStatus

log = logging.getLogger(__name__)

SWEEP_SECONDS = 5 * 60
LOBBY_LIFE = timedelta(hours=1)
# A match nobody reopened after a server restart.
MATCH_LIFE = timedelta(hours=24)


class MatchHub:
    """The matches in this process, by room code. They live in memory, so the API runs a single worker."""

    def __init__(self, sessions: SessionMaker, engine: RulesEngine, settings: Settings) -> None:
        self.sessions = sessions
        self.engine = engine
        self.settings = settings
        self._live: dict[str, LiveMatch] = {}
        self._loading = asyncio.Lock()

    async def get(self, code: str) -> LiveMatch | None:
        """The room's live match, resumed from the database the first time someone asks for it."""
        async with self._loading:
            if code in self._live:
                return self._live[code]
            live = await self._load(code)
            if live:
                self._live[code] = live
                live.start_clock()
            return live

    async def _load(self, code: str) -> LiveMatch | None:
        async with self.sessions() as session:
            room = await session.scalar(
                select(Room).where(Room.code == code, Room.status == RoomStatus.playing)
            )
            if room is None:
                return None
            match = await session.scalar(
                select(Match)
                .where(Match.room_id == room.id)
                .order_by(Match.created_at.desc())
                .limit(1)
                .options(selectinload(Match.players))
            )
        if match is None:
            return None
        fresh = match.seq == match.first_seq
        rules = self.engine.at(match.rules)
        try:
            status = await rules.status(match.state)
        except RulesChanged:
            # Its clock sends the room back to the lobby (see LiveMatch._retire).
            status = Status(finished=False, winner_id=None, winner_ids=(), waiting_for=None)
        return LiveMatch(
            code=code,
            host_id=room.host_id,
            hourglass=room.hourglass,
            board=match.board,
            map=match.map,
            started=match.started,
            state=match.state,
            stats=match.stats,
            status=status,
            seq=match.seq,
            table=Table(
                room.kind,
                [
                    Seat(
                        p.player_id, p.name, p.character, p.user_id, p.is_bot, p.left, p.team, p.companion_of
                    )
                    for p in match.players
                ],
            ),
            store=MatchStore(self.sessions, room.id, match.id),
            engine=rules,
            settings=self.settings,
            on_closed=self._forget,
            # The 3D board takes a while to load before the first move can be seen.
            idle_from=loop_time() + (self.settings.opening_seconds if fresh else 0),
        )

    def playing(self) -> set[uuid.UUID]:
        """The accounts with a screen open on a match."""
        return {
            seat.user_id
            for live in self._live.values()
            for seat in live.table.seats
            if seat.user_id and live.table.holder(seat)
        }

    def _forget(self, live: LiveMatch) -> None:
        if self._live.get(live.code) is live:
            del self._live[live.code]

    async def stop(self) -> None:
        await asyncio.gather(*[live.shut_down() for live in list(self._live.values())])

    async def sweep_forever(self) -> None:
        while True:
            try:
                await self.sweep()
            except Exception:
                log.exception("Sweeping old rooms failed")
            await asyncio.sleep(SWEEP_SECONDS)

    async def sweep(self) -> None:
        """Closes the rooms everyone forgot, giving their codes back."""
        closed = {"status": RoomStatus.closed, "code": None}
        async with self.sessions.begin() as session:
            await session.execute(
                update(Room)
                .where(Room.status == RoomStatus.lobby, Room.updated_at < now() - LOBBY_LIFE)
                .values(**closed)
            )
            stale = select(Room.id).where(
                Room.status == RoomStatus.playing,
                Room.code.not_in(list(self._live)),
                ~select(Match.id)
                .where(Match.room_id == Room.id, Match.updated_at > now() - MATCH_LIFE)
                .exists(),
            )
            await session.execute(
                update(Match)
                .where(Match.room_id.in_(stale), Match.status == MatchStatus.playing)
                .values(status=MatchStatus.abandoned, finished_at=now())
            )
            await session.execute(update(Room).where(Room.id.in_(stale)).values(**closed))
