"""One live match with stand-ins for the rules and the database, for what is hard to time from outside."""

import asyncio
import math
import uuid
from collections.abc import Awaitable, Callable
from typing import Any
from unittest.mock import AsyncMock

import pytest

from app.core.config import Settings
from app.core.errors import AppError
from app.db.base import Json
from app.modules.matches import live as live_module
from app.modules.matches.connection import Connection
from app.modules.matches.engine import Applied, Refused, RulesChanged, Status
from app.modules.matches.live import LiveMatch
from app.modules.matches.table import Seat, Table
from app.modules.rooms.models import RoomKind, RoomStatus

ANA, BIA = uuid.uuid4(), uuid.uuid4()
ROLL = {"type": "rollDice", "playerId": "p1"}


class Screen(Connection):
    def __init__(self, user_id: uuid.UUID | None = None) -> None:
        super().__init__()
        self.client_id, self.user_id = "tab", user_id
        self.told: list[Json] = []

    def send(self, message: Json) -> None:
        self.told.append(message)


class Rules:
    """Accepts everything, unless told to refuse."""

    version = 6
    outdated = False

    def __init__(self) -> None:
        self.refusal: str | None = None
        self.bot: Json | None = {**ROLL, "playerId": "p3"}
        self.timeout: Json | None = {"type": "timeOut"}
        self.played: list[str] = []

    async def apply(self, _state: Json, _stats: Json, command: Json, viewers: list[str | None]) -> Any:
        if self.refusal and command["type"] == "rollDice":
            return Refused(self.refusal)
        self.played.append(command["type"])
        views = {viewer: {"state": {}, "events": []} for viewer in viewers}
        return Applied({}, [], {}, Status(False, None, (), "p1"), 0, views)

    async def project(self, _state: Json, _events: list[Json], _viewer: tuple[str, ...]) -> Json:
        return {"state": {}, "events": []}

    async def bot_command(self, _state: Json) -> Json | None:
        return self.bot

    async def timeout_command(self, _state: Json) -> Json | None:
        return self.timeout


class Store:
    """Keeps the name of each thing it was asked to write."""

    room_id = uuid.uuid4()

    def __init__(self) -> None:
        self.wrote: list[str] = []

    def __getattr__(self, name: str) -> Callable[..., Awaitable[None]]:
        async def write(*_args: object, **_kwargs: object) -> None:
            self.wrote.append(name)

        return write


def table(kind: RoomKind = RoomKind.online) -> Table:
    return Table(
        kind,
        [
            Seat("p1", "Ana", "morwen", ANA, is_bot=False, left=False),
            Seat("p2", "Bia", "monk", BIA, is_bot=False, left=False),
            Seat("p3", "Bot", "kage", None, is_bot=True, left=False),
        ],
    )


def run(
    test: Callable[[LiveMatch], Awaitable[None]], *, kind: RoomKind = RoomKind.online, started: bool = True
) -> None:
    async def body() -> None:
        live = LiveMatch(
            code="ABCD",
            host_id=ANA,
            hourglass=True,
            board="training",
            map="island",
            started=started,
            state={},
            stats={},
            status=Status(False, None, (), "p1"),
            seq=0,
            table=table(kind),
            store=Store(),
            engine=Rules(),
            settings=Settings(),
            on_closed=lambda _live: None,
            idle_from=0,
        )
        await asyncio.wait_for(test(live), 2)

    asyncio.run(body())


def test_a_closed_match_takes_nobody_in_and_plays_nothing() -> None:
    async def check(live: LiveMatch) -> None:
        await live.close(RoomStatus.closed)
        await live.close(RoomStatus.closed)
        assert live.store.wrote == ["close"]
        assert await live.join(Screen(ANA), "player", None, None) == "UNKNOWN_ROOM"
        assert await live._play(ROLL) == "SERVER_ERROR"
        assert live.engine.played == []

    run(check)


def test_only_a_screen_at_the_table_can_play() -> None:
    async def check(live: LiveMatch) -> None:
        stranger = Screen(ANA)
        await live.command(stranger, 1, ROLL)
        assert stranger.told == [
            {"type": "commandResult", "requestId": 1, "result": {"ok": False, "code": "NOT_SEATED"}}
        ]
        # Its goodbye changes nothing either.
        live.leave(stranger)
        ana = Screen(ANA)
        assert await live.join(ana, "player", None, None) is None
        await live.command(ana, 2, {**ROLL, "playerId": "p2"})
        assert ana.told[-1]["result"] == {"ok": False, "code": "NOT_YOUR_SEAT"}
        await live.command(ana, 3, ROLL)
        assert ana.told[-1]["result"] == {"ok": True} and live.seq == 1

    run(check)


def test_the_party_begins_once() -> None:
    async def check(live: LiveMatch) -> None:
        await live.join(Screen(), "spectator", None, "TV")
        assert live._next() is None
        await live.begin()
        await live.begin()
        assert live.started and live.store.wrote == ["start"]

    run(check, kind=RoomKind.party, started=False)


def test_a_seat_that_does_not_exist_cannot_change_hands() -> None:
    async def check(live: LiveMatch) -> None:
        with pytest.raises(AppError, match="UNKNOWN_SEAT"):
            await live.set_bot("p9", True)
        await live.walk_out(uuid.uuid4(), BIA)
        assert live.store.wrote == [] and live.host_id == BIA

    run(check)


def test_walking_out_twice_or_after_the_end() -> None:
    async def check(live: LiveMatch) -> None:
        await live.walk_out(ANA, BIA)
        await live.walk_out(ANA, BIA)
        assert live.store.wrote == ["seat"]
        assert live.table.seats[0].is_bot and live.table.seats[0].left
        live.status = Status(True, "p2", ("p2",), None)
        await live.walk_out(BIA, BIA)
        # Stored too, so a restart of the server doesn't seat them in the rematch.
        assert live.store.wrote == ["seat", "seat"]
        assert live.table.seats[1].left and not live.table.seats[1].is_bot

    run(check)


def test_a_bot_the_rules_refuse_loses_the_turn() -> None:
    async def check(live: LiveMatch) -> None:
        live.engine.refusal = "NOT_YOUR_TURN"
        await live._bot_move()
        live.engine.bot = None
        await live._bot_move()
        assert live.engine.played == ["timeOut", "timeOut"]

    run(check)


def test_a_turn_that_cannot_be_skipped_is_an_error_for_the_log() -> None:
    async def check(live: LiveMatch) -> None:
        live.engine.timeout = None
        with pytest.raises(RuntimeError, match="NO_COMMAND"):
            await live._skip()
        live.engine.timeout, live.engine.refusal = ROLL, "GAME_OVER"
        with pytest.raises(RuntimeError, match="GAME_OVER"):
            await live._skip()

    run(check)


def test_the_room_passes_only_to_someone_still_here() -> None:
    async def check(live: LiveMatch) -> None:
        await live._hand_over()
        assert live.host_id == ANA and live.store.wrote == []
        await live.join(Screen(BIA), "player", None, None)
        await live._hand_over()
        assert live.host_id == BIA and live.store.wrote == ["host"]

    run(check)


def test_the_clock_survives_a_failure_and_tries_again(monkeypatch, caplog) -> None:
    monkeypatch.setattr(live_module, "RETRY_SECONDS", 0)

    async def check(live: LiveMatch) -> None:
        tries: list[int] = []

        async def bot_command(_state: Json) -> Json:
            tries.append(1)
            if len(tries) == 1:
                raise AppError(503, "ENGINE_UNAVAILABLE")
            return {**ROLL, "playerId": "p3"}

        live.settings = Settings(bot_think_seconds=0)
        live.status = Status(False, None, (), "p3")
        live.engine.bot_command = bot_command
        await live.join(Screen(ANA), "player", None, None)
        moved = asyncio.Event()
        live.store.move = AsyncMock(side_effect=lambda *_: moved.set())
        live.start_clock()
        await moved.wait()
        await live.shut_down()
        assert len(tries) == 2 and "The clock failed in room ABCD" in caplog.text
        assert live.closed and live.seq == 1

    run(check)


def test_shutting_down_a_match_whose_clock_never_started() -> None:
    async def check(live: LiveMatch) -> None:
        await live.shut_down()
        assert live.closed and live.store.wrote == []

    run(check)


def test_one_screen_plays_for_each_friend_on_it_and_leaves_with_all() -> None:
    async def check(live: LiveMatch) -> None:
        live.table.seats.append(Seat("p4", "Caio", "monk", None, is_bot=False, left=False, companion_of=ANA))
        ana, bia = Screen(ANA), Screen(BIA)
        await live.join(ana, "player", None, None)
        await live.join(bia, "player", None, None)
        assert next(m for m in ana.told if m["type"] == "snapshot")["localPlayerIds"] == ("p1", "p4")
        assert "localPlayerIds" not in next(m for m in bia.told if m["type"] == "snapshot")
        for player, result in [("p4", {"ok": True}), ("p2", {"ok": False, "code": "NOT_YOUR_SEAT"})]:
            await live.command(ana, 1, {**ROLL, "playerId": player})
            assert ana.told[-1]["result"] == result
        live.emote(ana, "wave", "p4")
        assert bia.told[-1] == {"type": "emoted", "playerId": "p4", "emote": "wave"}
        ana.emoted_at = -math.inf
        live.emote(ana, "wave", "p2")
        assert bia.told[-1]["playerId"] == "p1"
        await live.walk_out(ANA, BIA)
        assert [(s.is_bot, s.left) for s in live.table.seats if s.player_id in ("p1", "p4")] == [
            (True, True)
        ] * 2

    run(check)


@pytest.mark.parametrize(("kind", "left_as"), [(RoomKind.online, "lobby"), (RoomKind.party, "closed")])
def test_a_match_the_rules_left_behind_ends_and_says_why(kind: RoomKind, left_as: str) -> None:
    async def check(live: LiveMatch) -> None:
        ana = Screen(ANA)
        await live.join(ana, "spectator" if kind is RoomKind.party else "player", None, None)
        live.store.close = AsyncMock()

        async def outdated(*_args: object) -> None:
            live.engine.outdated = True
            raise RulesChanged

        live.engine.apply = live.engine.project = outdated
        live.start_clock()
        assert await live.join(Screen(BIA), "spectator", None, None) == "RULES_CHANGED"
        assert live._clock
        await live._clock
        assert ana.told[-1] == {"type": "closed", "reason": "RULES_CHANGED"}
        live.store.close.assert_awaited_once_with(RoomStatus(left_as))

    run(check, kind=kind)
