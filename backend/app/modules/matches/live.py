"""A match being played: who is connected, whose move it is, and the clock for bots and absentees."""

import asyncio
import logging
import uuid
from collections import deque
from collections.abc import Awaitable, Callable
from dataclasses import dataclass, field

from sqlalchemy import update

from app.core.config import Settings
from app.core.errors import AppError
from app.db.base import Json, now
from app.db.session import SessionMaker
from app.modules.matches.connection import Connection
from app.modules.matches.engine import Applied, Refused, RulesEngine, Status
from app.modules.matches.models import Match, MatchCommand, MatchPlayer, MatchStatus
from app.modules.rooms.models import Room, RoomKind, RoomStatus

log = logging.getLogger(__name__)

# Updates kept to replay to a screen that missed a few; a longer gap gets a snapshot.
HISTORY = 24
# The engine or the database failed: how long before the clock tries again.
RETRY_SECONDS = 3.0
BOT_NAME = "Bot"


@dataclass
class Seat:
    player_id: str
    name: str
    character: str
    user_id: uuid.UUID | None
    is_bot: bool
    left: bool
    # Loop time of the last disconnection; a match just loaded has everyone out.
    dropped_at: float


@dataclass(frozen=True)
class Update:
    seq: int
    state: Json
    events: list[Json]


@dataclass(frozen=True)
class Plan:
    """The next thing that happens if nobody sends a command before `at`."""

    at: float
    act: Callable[[int], Awaitable[None]]


@dataclass
class LiveMatch:
    room_id: uuid.UUID
    code: str
    kind: RoomKind
    host_id: uuid.UUID
    hourglass: bool
    match_id: uuid.UUID
    board: str
    map: str
    started: bool
    state: Json
    stats: Json
    status: Status
    seq: int
    seats: list[Seat]
    sessions: SessionMaker
    engine: RulesEngine
    settings: Settings
    on_closed: Callable[["LiveMatch"], None]
    # Loop time at which the screens have played everything out and the match waits on someone.
    idle_from: float

    closed: bool = False
    connections: set[Connection] = field(default_factory=set)
    history: deque[Update] = field(default_factory=lambda: deque(maxlen=HISTORY))
    empty_since: float = field(default_factory=lambda: asyncio.get_running_loop().time())
    _lock: asyncio.Lock = field(default_factory=asyncio.Lock)
    _wake: asyncio.Event = field(default_factory=asyncio.Event)
    _clock: asyncio.Task[None] | None = None

    def start_clock(self) -> None:
        self._clock = asyncio.create_task(self._run_clock(), name=f"match-{self.code}")

    # ---- screens

    async def join(
        self, connection: Connection, role: str, wanted: str | None, name: str | None
    ) -> str | None:
        """Seats the screen (or lets it watch) and sends the snapshot; returns the refusal, if any."""
        async with self._lock:
            if self.closed:
                return "UNKNOWN_ROOM"
            seat: Seat | None = None
            if role == "player":
                found = self._seat_for(connection, wanted)
                if isinstance(found, str):
                    return found
                seat = found
            player_id = seat.player_id if seat else None
            view = await self.engine.project(self.state, [], player_id)
            if seat:
                # The same player on another tab or a reconnection: the newest screen keeps the seat.
                for other in [
                    c for c in self.connections if c.seat == seat.player_id and c is not connection
                ]:
                    other.send({"type": "closed", "reason": "SEAT_RELEASED"})
                    other.close()
                    self.connections.discard(other)
            connection.seat = player_id
            connection.name = seat.name if seat and self.kind is RoomKind.online else name
            self.connections.add(connection)
            connection.send(
                {"type": "snapshot", "seq": self.seq, "state": view["state"], "localPlayerId": player_id}
            )
            self._changed()
            return None

    def _seat_for(self, connection: Connection, wanted: str | None) -> Seat | str:
        if self.kind is RoomKind.online:
            if connection.user_id is None:
                return "UNAUTHORIZED"
            mine = (s for s in self.seats if s.user_id == connection.user_id and not s.left)
            return next(mine, "UNKNOWN_SEAT")
        free = [seat for seat in self.seats if self._is_free(seat, connection)]
        if wanted is None:
            return free[0] if free else "ROOM_FULL"
        seat = self._seat(wanted)
        if seat is None:
            return "UNKNOWN_SEAT"
        return seat if seat in free else "SEAT_TAKEN"

    def _is_free(self, seat: Seat, connection: Connection) -> bool:
        holder = self._holder(seat)
        return not seat.is_bot and (holder is None or holder.client_id == connection.client_id)

    def leave(self, connection: Connection) -> None:
        """The screen went away; an online seat stays reserved for its player."""
        if connection not in self.connections:
            return
        self.connections.discard(connection)
        loop_now = self._now()
        seat = self._seat(connection.seat)
        if seat:
            seat.dropped_at = loop_now
        if not self._watched:
            self.empty_since = loop_now
        self._changed()

    async def resync(self, connection: Connection, since: int) -> None:
        async with self._lock:
            missed = [u for u in self.history if u.seq > since]
            if since <= self.seq and len(missed) == self.seq - since:
                for step in missed:
                    view = await self.engine.project(step.state, step.events, connection.seat)
                    connection.send(_update_message(step.seq, view))
                return
            view = await self.engine.project(self.state, [], connection.seat)
            connection.send(
                {
                    "type": "snapshot",
                    "seq": self.seq,
                    "state": view["state"],
                    "localPlayerId": connection.seat,
                }
            )

    async def command(self, connection: Connection, request_id: int, command: Json) -> None:
        try:
            code = await self._try_command(connection, command)
        except Exception:
            log.exception("Command failed in room %s", self.code)
            code = "SERVER_ERROR"
        result: Json = {"ok": True} if code is None else {"ok": False, "code": code}
        connection.send({"type": "commandResult", "requestId": request_id, "result": result})

    async def _try_command(self, connection: Connection, command: Json) -> str | None:
        if connection not in self.connections:
            return "NOT_SEATED"
        async with self._lock:
            if command["type"] == "restart":
                host = self.kind is RoomKind.online and connection.user_id == self.host_id
                if not host or connection.seat is None or not self.status.finished:
                    return "RESTART_NOT_ALLOWED"
            elif connection.seat is None:
                return "NOT_SEATED"
            elif command["playerId"] != connection.seat:
                return "NOT_YOUR_SEAT"
            return await self._play(command)

    # ---- the room's host

    async def begin(self) -> None:
        """The party TV leaves its lobby: from here on the computer plays its seats."""
        async with self._lock:
            if self.started:
                return
            async with self.sessions.begin() as session:
                await session.execute(update(Match).where(Match.id == self.match_id).values(started=True))
            self.started = True
            self.idle_from = self._now() + self.settings.opening_seconds
            self._wake.set()

    async def restart(self) -> None:
        async with self._lock:
            await self._play({"type": "restart"})

    async def set_bot(self, player_id: str, is_bot: bool) -> None:
        async with self._lock:
            seat = self._seat(player_id)
            if seat is None:
                raise AppError(404, "UNKNOWN_SEAT")
            await self._store_seat(seat, is_bot=is_bot)
            holder = self._holder(seat)
            if is_bot and holder:
                holder.send({"type": "closed", "reason": "SEAT_RELEASED"})
                holder.close()
                self.connections.discard(holder)
            self._changed()

    async def walk_out(self, user_id: uuid.UUID) -> None:
        """A player gives up for good: the computer finishes for them, or the match ends with the last one."""
        async with self._lock:
            seat = next((s for s in self.seats if s.user_id == user_id and not s.left), None)
            if seat is None:
                return
            if not self.status.finished:
                await self._store_seat(seat, is_bot=True, left=True)
            seat.left = True
            for connection in [c for c in self.connections if c.seat == seat.player_id]:
                connection.close()
                self.connections.discard(connection)
            self._changed()

    async def _store_seat(self, seat: Seat, *, is_bot: bool, left: bool = False) -> None:
        async with self.sessions.begin() as session:
            await session.execute(
                update(MatchPlayer)
                .where(MatchPlayer.match_id == self.match_id, MatchPlayer.player_id == seat.player_id)
                .values(is_bot=is_bot, left=left)
            )
        seat.is_bot, seat.left = is_bot, left

    async def close(self, room_status: RoomStatus) -> None:
        """Ends it for everyone and stores where the room goes: closed, or back to its lobby."""
        async with self._lock:
            await self._close(room_status)

    async def _close(self, room_status: RoomStatus) -> None:
        if self.closed:
            return
        async with self.sessions.begin() as session:
            await session.execute(
                update(Match)
                .where(Match.id == self.match_id, Match.status == MatchStatus.playing)
                .values(status=MatchStatus.abandoned, finished_at=now())
            )
            values: Json = {"status": room_status, "updated_at": now()}
            if room_status is RoomStatus.closed:
                values["code"] = None
            await session.execute(update(Room).where(Room.id == self.room_id).values(**values))
        self._hang_up()

    def stop(self) -> None:
        """The server is going down: screens reconnect and the match resumes from the database."""
        for connection in self.connections:
            connection.close()
        self.connections.clear()
        self._end()

    def _hang_up(self) -> None:
        for connection in self.connections:
            connection.send({"type": "closed", "reason": "HOST_CLOSED"})
        self.stop()

    def _end(self) -> None:
        self.closed = True
        self._wake.set()
        self.on_closed(self)

    # ---- playing

    async def _play(self, command: Json) -> str | None:
        """Runs one command: stored first, announced after, so no screen sees a move the database lost."""
        if self.closed:
            return "SERVER_ERROR"
        viewers = list({connection.seat for connection in self.connections})
        result = await self.engine.apply(self.state, self.stats, command, viewers)
        if isinstance(result, Refused):
            return result.code
        seq = self.seq + 1
        if command["type"] == "restart":
            self.match_id = await self._store_restart(result, seq)
        else:
            await self._store_move(command, result, seq)

        self.seq, self.state, self.stats, self.status = seq, result.state, result.stats, result.status
        self.history.append(Update(seq, result.state, result.events))
        for connection in self.connections:
            connection.send(_update_message(seq, result.views[connection.seat]))
        animation = result.animation_seconds * self.settings.animation_scale
        self.idle_from = max(self.idle_from, self._now()) + animation
        self._wake.set()
        return None

    async def _store_move(self, command: Json, result: Applied, seq: int) -> None:
        moment = now()
        values: Json = {"state": result.state, "stats": result.stats, "seq": seq, "updated_at": moment}
        if result.status.finished:
            values |= {
                "status": MatchStatus.finished,
                "winner_id": result.status.winner_id,
                "finished_at": moment,
            }
        async with self.sessions.begin() as session:
            session.add(MatchCommand(match_id=self.match_id, seq=seq, command=command))
            await session.execute(update(Match).where(Match.id == self.match_id).values(**values))
            if result.status.finished:
                await session.execute(
                    update(MatchPlayer)
                    .where(
                        MatchPlayer.match_id == self.match_id,
                        MatchPlayer.player_id == result.status.winner_id,
                        MatchPlayer.left.is_(False),
                    )
                    .values(won=True)
                )

    async def _store_restart(self, result: Applied, seq: int) -> uuid.UUID:
        """The old match keeps its result (or counts as abandoned) and a new row opens."""
        async with self.sessions.begin() as session:
            await session.execute(
                update(Match)
                .where(Match.id == self.match_id, Match.status == MatchStatus.playing)
                .values(status=MatchStatus.abandoned, finished_at=now())
            )
            match = Match(
                room_id=self.room_id,
                board=self.board,
                map=self.map,
                started=self.started,
                opening=result.state,
                state=result.state,
                stats=result.stats,
                first_seq=seq,
                seq=seq,
                players=[
                    MatchPlayer(
                        player_id=seat.player_id,
                        position=position,
                        user_id=seat.user_id,
                        name=seat.name,
                        character=seat.character,
                        is_bot=seat.is_bot or seat.left,
                        left=seat.left,
                    )
                    for position, seat in enumerate(self.seats)
                ],
            )
            session.add(match)
            await session.flush()
            for seat in self.seats:
                seat.is_bot = seat.is_bot or seat.left
            return match.id

    # ---- the clock

    async def _run_clock(self) -> None:
        while not self.closed:
            self._wake.clear()
            plan, seq = self._next(), self.seq
            delay = max(0.0, plan.at - self._now()) if plan else None
            try:
                async with asyncio.timeout(delay):
                    await self._wake.wait()
                continue
            except TimeoutError:
                pass
            if plan is None or self.closed:
                continue
            try:
                await plan.act(seq)
            except Exception:
                log.exception("The clock failed in room %s", self.code)
                await asyncio.sleep(RETRY_SECONDS)

    def _next(self) -> Plan | None:
        if not self._watched:
            # Nobody to play for: the match waits for someone to come back, then gives up.
            gone_for_good = self.kind is RoomKind.online and all(
                s.user_id is None or s.left for s in self.seats
            )
            patience = 0 if gone_for_good else self.settings.abandon_seconds
            return Plan(self.empty_since + patience, self._give_up)
        seat = self._seat(self.status.waiting_for)
        if seat is None or not self.started:
            return None
        if seat.is_bot:
            return Plan(self.idle_from + self.settings.bot_think_seconds, self._bot_move)
        if self._holder(seat) is None:
            # The party TV shows who dropped and waits for the phone, as everyone is in the same room.
            if self.kind is RoomKind.party:
                return None
            back_by = seat.dropped_at + self.settings.reconnect_seconds
            return Plan(max(self.idle_from + self.settings.bot_think_seconds, back_by), self._time_out)
        if self.kind is RoomKind.online and self.hourglass:
            # The screen keeps the real hourglass; this only catches one that froze or was tampered with.
            patience = self.settings.turn_seconds + self.settings.turn_grace_seconds
            return Plan(self.idle_from + patience, self._time_out)
        return None

    async def _give_up(self, _seq: int) -> None:
        async with self._lock:
            if not self._watched:
                await self._close(RoomStatus.closed)

    async def _bot_move(self, seq: int) -> None:
        async with self._lock:
            if self.seq != seq or self.closed:
                return
            command = await self.engine.bot_command(self.state)
            if command is None or await self._play(command) is not None:
                # Stuck on a move the rules refuse: better to lose the turn than to stop the match.
                log.error("The bot had no legal move in room %s: %s", self.code, command)
                await self._skip()

    async def _time_out(self, seq: int) -> None:
        async with self._lock:
            if self.seq == seq and not self.closed:
                await self._skip()

    async def _skip(self) -> None:
        command = await self.engine.timeout_command(self.state)
        refusal = "NO_COMMAND" if command is None else await self._play(command)
        if refusal is not None:
            raise RuntimeError(f"Could not skip the turn: {refusal}")

    # ---- helpers

    @property
    def _watched(self) -> bool:
        if self.kind is RoomKind.party:
            return bool(self.connections)
        return any(connection.seat for connection in self.connections)

    def _now(self) -> float:
        return asyncio.get_running_loop().time()

    def _seat(self, player_id: str | None) -> Seat | None:
        return next((seat for seat in self.seats if seat.player_id == player_id), None)

    def _holder(self, seat: Seat) -> Connection | None:
        return next((c for c in self.connections if c.seat == seat.player_id), None)

    def _changed(self) -> None:
        """Someone came or went: everyone gets the new list, and the clock plans again."""
        seats: list[Json] = []
        for seat in self.seats:
            holder = self._holder(seat)
            entry: Json = {
                "playerId": seat.player_id,
                "playerName": seat.name,
                "controllerName": (holder.name or seat.name) if holder else None,
                "character": seat.character,
            }
            if seat.is_bot:
                entry |= {"controllerName": BOT_NAME, "computer": True}
            seats.append(entry)
        spectators = sum(connection.seat is None for connection in self.connections)
        for connection in self.connections:
            connection.send({"type": "presence", "seats": seats, "spectators": spectators})
        self._wake.set()


def _update_message(seq: int, view: Json) -> Json:
    return {"type": "update", "seq": seq, "state": view["state"], "events": view["events"]}
