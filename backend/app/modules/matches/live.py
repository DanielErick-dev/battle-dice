"""A match being played: who is connected, whose move it is, and the clock for bots and absentees."""

import asyncio
import logging
import uuid
from collections import deque
from collections.abc import Awaitable, Callable
from dataclasses import dataclass, field

from app.core.config import Settings
from app.core.errors import AppError
from app.db.base import Json
from app.modules.matches.connection import Connection
from app.modules.matches.engine import Applied, MatchRules, Refused, RulesChanged, Status
from app.modules.matches.models import MatchPlayer
from app.modules.matches.store import MatchStore, build_match
from app.modules.matches.table import Seat, Table, loop_time
from app.modules.rooms.models import RoomKind, RoomStatus

log = logging.getLogger(__name__)

# Updates kept to replay to a screen that missed a few; a longer gap gets a snapshot.
HISTORY = 24
# The engine or the database failed: how long before the clock tries again.
RETRY_SECONDS = 3.0
# Gestures sooner than this after the last are dropped: a button held down isn't a flood of them.
EMOTE_SECONDS = 1.0


@dataclass(frozen=True)
class Update:
    seq: int
    state: Json
    events: list[Json]


@dataclass(frozen=True)
class Plan:
    """The next thing that happens if nobody sends a command before `at`."""

    at: float
    act: Callable[[], Awaitable[None]]


@dataclass
class LiveMatch:
    code: str
    host_id: uuid.UUID
    hourglass: bool
    board: str
    map: str
    started: bool
    state: Json
    stats: Json
    status: Status
    seq: int
    table: Table
    store: MatchStore
    engine: MatchRules
    settings: Settings
    on_closed: Callable[["LiveMatch"], None]
    # Loop time at which the screens have played everything out and the match waits on someone.
    idle_from: float

    closed: bool = False
    history: deque[Update] = field(default_factory=lambda: deque(maxlen=HISTORY))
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
                found = self.table.seat_for(connection, wanted)
                if isinstance(found, str):
                    return found
                seat = found
            players = tuple(s.player_id for s in self.table.company(seat)) if seat else ()
            try:
                view = await self.engine.project(self.state, [], players)
            except RulesChanged:
                self._wake.set()
                return "RULES_CHANGED"
            if seat:
                self._welcome_back(seat)
            self.table.sit(connection, seat, name)
            connection.send(self._snapshot(connection, view))
            self._changed()
            return None

    def _snapshot(self, connection: Connection, view: Json) -> Json:
        message: Json = {
            "type": "snapshot",
            "seq": self.seq,
            "state": view["state"],
            "localPlayerId": connection.seat,
        }
        return message | ({"localPlayerIds": connection.seats} if len(connection.seats) > 1 else {})

    def _welcome_back(self, seat: Seat) -> None:
        """Time nobody could play in doesn't count: whoever the match waits on gets the whole turn again."""
        frozen = not self.table.watched
        if frozen:
            for absent in self.table.seats:
                absent.dropped_at = loop_time()
        waited_on = any(s.player_id == self.status.waiting_for for s in self.table.company(seat))
        if frozen or (waited_on and self.table.holder(seat) is None):
            self.idle_from = max(self.idle_from, loop_time())

    def ready(self, connection: Connection) -> None:
        """The board is on their screen: if it's their move, their time starts now."""
        if connection.ready or connection not in self.table.connections:
            return
        connection.ready = True
        if self.status.waiting_for in connection.seats:
            self.idle_from = max(self.idle_from, loop_time())
        self._wake.set()

    def emote(self, connection: Connection, emote: str, player_id: str | None = None) -> None:
        """Their figure makes a gesture for everyone; only for show, so it isn't stored."""
        moment = loop_time()
        if connection.seat is None or moment - connection.emoted_at < EMOTE_SECONDS:
            return
        connection.emoted_at = moment
        player = player_id if player_id in connection.seats else connection.seat
        for screen in self.table.connections:
            screen.send({"type": "emoted", "playerId": player, "emote": emote})

    def leave(self, connection: Connection) -> None:
        """The screen went away; an online seat stays reserved for its player."""
        if connection in self.table.connections:
            self.table.drop(connection)
            self._changed()

    async def resync(self, connection: Connection, since: int) -> None:
        async with self._lock:
            missed = [u for u in self.history if u.seq > since]
            if since <= self.seq and len(missed) == self.seq - since:
                for step in missed:
                    view = await self.engine.project(step.state, step.events, connection.seats)
                    connection.send(_update_message(step.seq, view))
                return
            view = await self.engine.project(self.state, [], connection.seats)
            connection.send(self._snapshot(connection, view))

    async def command(self, connection: Connection, request_id: int, command: Json) -> None:
        try:
            code = await self._try_command(connection, command)
        except RulesChanged:
            self._wake.set()
            code = "SERVER_ERROR"
        except Exception:
            log.exception("Command failed in room %s", self.code)
            code = "SERVER_ERROR"
        result: Json = {"ok": True} if code is None else {"ok": False, "code": code}
        connection.send({"type": "commandResult", "requestId": request_id, "result": result})

    async def _try_command(self, connection: Connection, command: Json) -> str | None:
        if connection not in self.table.connections:
            return "NOT_SEATED"
        async with self._lock:
            if command["type"] == "restart":
                host = self.table.kind is RoomKind.online and connection.user_id == self.host_id
                if not host or connection.seat is None or not self.status.finished:
                    return "RESTART_NOT_ALLOWED"
            elif connection.seat is None:
                return "NOT_SEATED"
            elif command["playerId"] not in connection.seats:
                return "NOT_YOUR_SEAT"
            elif command["type"] == "giveUp" and self._others_play_on(connection.seats):
                return "GIVE_UP_NOT_ALLOWED"
            return await self._play(command)

    def _others_play_on(self, players: tuple[str, ...]) -> bool:
        """Giving up ends the match for all, so with others still in it the way out is walk_out."""
        rivals = [seat for seat in self.table.seats if seat.player_id not in players]
        return len(rivals) > 1 and any(not seat.is_bot for seat in rivals)

    # ---- the room's host

    async def begin(self) -> None:
        """The party TV leaves its lobby: from here on the computer plays its seats."""
        async with self._lock:
            if self.started:
                return
            await self.store.start()
            self.started = True
            self.idle_from = loop_time() + self.settings.opening_seconds
            self._wake.set()

    async def restart(self) -> None:
        async with self._lock:
            await self._play({"type": "restart"})

    async def set_bot(self, player_id: str, is_bot: bool) -> None:
        async with self._lock:
            seat = self.table.seat(player_id)
            if seat is None:
                raise AppError(404, "UNKNOWN_SEAT")
            await self._store_seat(seat, is_bot=is_bot)
            if is_bot:
                self.table.release(seat)
            self._changed()

    async def walk_out(self, user_id: uuid.UUID, host_id: uuid.UUID) -> None:
        """A player gives up for good: the computer finishes for them, or the match ends with the last one."""
        async with self._lock:
            self.host_id = host_id
            seat = self.table.seat_of(user_id)
            if seat is None:
                return
            # After the end the result stands: the seat is only marked as empty for a rematch.
            for gone in self.table.company(seat):
                await self._store_seat(gone, is_bot=gone.is_bot or not self.status.finished, left=True)
            if holder := self.table.holder(seat):
                holder.close()
                self.table.drop(holder)
            self._changed()

    async def _store_seat(self, seat: Seat, *, is_bot: bool, left: bool = False) -> None:
        await self.store.seat(seat.player_id, is_bot=is_bot, left=left)
        seat.is_bot, seat.left = is_bot, left

    async def close(self, room_status: RoomStatus) -> None:
        """Ends it for everyone and stores where the room goes: closed, or back to its lobby."""
        async with self._lock:
            await self._close(room_status)

    async def _close(self, room_status: RoomStatus, reason: str = "HOST_CLOSED") -> None:
        if self.closed:
            return
        await self.store.close(room_status)
        self._hang_up(reason)

    async def shut_down(self) -> None:
        """The server is going down: screens reconnect and the match resumes from the database."""
        # Behind the lock, so a move being stored gets to the end.
        async with self._lock:
            self._stop()
        if self._clock:
            self._clock.cancel()
            await asyncio.gather(self._clock, return_exceptions=True)

    def _stop(self) -> None:
        for connection in self.table.connections:
            connection.close()
        self.table.connections.clear()
        self._end()

    def _hang_up(self, reason: str) -> None:
        for connection in self.table.connections:
            connection.send({"type": "closed", "reason": reason})
        self._stop()

    def _end(self) -> None:
        self.closed = True
        self._wake.set()
        self.on_closed(self)

    # ---- playing

    async def _play(self, command: Json) -> str | None:
        """Runs one command: stored first, announced after, so no screen sees a move the database lost."""
        if self.closed:
            return "SERVER_ERROR"
        viewers = list({connection.seats for connection in self.table.connections})
        result = await self.engine.apply(self.state, self.stats, command, viewers)
        if isinstance(result, Refused):
            return result.code
        seq = self.seq + 1
        if command["type"] == "restart":
            await self._deal_again(result, seq)
        else:
            await self.store.move(command, result, seq)

        self.seq, self.state, self.stats, self.status = seq, result.state, result.stats, result.status
        self.history.append(Update(seq, result.state, result.events))
        for connection in self.table.connections:
            connection.send(_update_message(seq, result.views[connection.seats]))
        animation = result.animation_seconds * self.settings.animation_scale
        self.idle_from = max(self.idle_from, loop_time()) + animation
        self._wake.set()
        return None

    async def _deal_again(self, result: Applied, seq: int) -> None:
        for seat in self.table.seats:
            if seat.left:
                # Their last match is behind them: the computer plays this one, and it isn't on their record.
                seat.is_bot, seat.user_id, seat.companion_of = True, None, None
        await self.store.rematch(
            build_match(
                room_id=self.store.room_id,
                board=self.board,
                map=self.map,
                rules=self.engine.version,
                started=self.started,
                state=result.state,
                stats=result.stats,
                seq=seq,
                players=[
                    MatchPlayer(
                        player_id=seat.player_id,
                        user_id=seat.user_id,
                        companion_of=seat.companion_of,
                        name=seat.name,
                        character=seat.character,
                        is_bot=seat.is_bot,
                        left=seat.left,
                        team=seat.team,
                    )
                    for seat in self.table.seats
                ],
            )
        )

    # ---- the clock

    async def _run_clock(self) -> None:
        while not self.closed:
            self._wake.clear()
            plan = self._next()
            delay = max(0.0, plan.at - loop_time()) if plan else None
            try:
                async with asyncio.timeout(delay):
                    await self._wake.wait()
                continue
            except TimeoutError:
                pass
            try:
                async with self._lock:
                    # Asked again under the lock: whoever it was waiting on may have just moved or come back.
                    due = None if self.closed else self._next()
                    if due and due.at <= loop_time():
                        await due.act()
            except RulesChanged:
                continue
            except Exception:
                log.exception("The clock failed in room %s", self.code)
                await asyncio.sleep(RETRY_SECONDS)

    def _next(self) -> Plan | None:
        if self.engine.outdated:
            return Plan(0, self._retire)
        if not self.table.watched:
            # Nobody to play for: the match waits for someone to come back, then gives up.
            patience = 0 if self.table.given_up else self.settings.abandon_seconds
            return Plan(self.table.empty_since + patience, self._give_up)
        if self.status.finished:
            return self._next_host()
        seat = self.table.seat(self.status.waiting_for)
        if seat is None or not self.started:
            return None
        if seat.is_bot:
            return Plan(self.idle_from + self.settings.bot_think_seconds, self._bot_move)
        holder = self.table.holder(seat)
        if holder is None:
            # The party TV shows who dropped and waits for the phone, as everyone is in the same room.
            if self.table.kind is RoomKind.party:
                return None
            back_by = seat.dropped_at + self.settings.reconnect_seconds
            return Plan(max(self.idle_from + self.settings.bot_think_seconds, back_by), self._skip)
        if self.table.kind is RoomKind.online and self.hourglass:
            # The screen keeps the real hourglass; this only catches one that froze or was tampered with.
            patience = self.settings.turn_seconds + self.settings.turn_grace_seconds
            loading = 0 if holder.ready else holder.joined_at + self.settings.loading_seconds
            return Plan(max(self.idle_from + patience, loading), self._skip)
        return None

    def _next_host(self) -> Plan | None:
        """Only the host deals again: if theirs is the screen missing, someone still here takes over."""
        host = next((s for s in self.table.seats if s.user_id == self.host_id), None)
        if self.table.kind is RoomKind.party or host is None or self.table.holder(host):
            return None
        return Plan(host.dropped_at + self.settings.reconnect_seconds, self._hand_over)

    async def _hand_over(self) -> None:
        heir = next((s.user_id for s in self.table.seats if s.user_id and self.table.holder(s)), None)
        if heir:
            await self.store.host(heir)
            self.host_id = heir

    async def _give_up(self) -> None:
        await self._close(RoomStatus.closed)

    async def _retire(self) -> None:
        """The rules changed under the match, which can't go on: an online table goes back to its lobby."""
        online = self.table.kind is RoomKind.online
        await self._close(RoomStatus.lobby if online else RoomStatus.closed, "RULES_CHANGED")

    async def _bot_move(self) -> None:
        command = await self.engine.bot_command(self.state)
        if command is None or await self._play(command) is not None:
            # Stuck on a move the rules refuse: better to lose the turn than to stop the match.
            log.error("The bot had no legal move in room %s: %s", self.code, command)
            await self._skip()

    async def _skip(self) -> None:
        """Time is up: the turn passes."""
        command = await self.engine.timeout_command(self.state)
        refusal = "NO_COMMAND" if command is None else await self._play(command)
        if refusal is not None:
            raise RuntimeError(f"Could not skip the turn: {refusal}")

    def _changed(self) -> None:
        """Someone came or went: everyone gets the new list, and the clock plans again."""
        self.table.announce()
        self._wake.set()


def _update_message(seq: int, view: Json) -> Json:
    return {"type": "update", "seq": seq, "state": view["state"], "events": view["events"]}
