import asyncio
import json
from collections.abc import Awaitable, Callable
from typing import Any

import httpx
import pytest

from app.core.errors import AppError
from app.modules.matches.engine import Applied, Refused, RulesChanged, RulesEngine, Status

STATUS = {"finished": False, "winnerId": None, "winnerIds": [], "waitingFor": "p1"}
CATALOG = {
    "boards": ["training"],
    "maps": ["island"],
    "characters": ["morwen", "alva"],
    "maxPlayers": 8,
    "unlockLevels": {"alva": 5},
}


def ask(answer: Any, use: Callable[[RulesEngine], Awaitable[Any]]) -> tuple[Any, list[tuple[str, str, Any]]]:
    """Runs `use` against an engine that always gives `answer`; also returns what it was asked."""
    asked: list[tuple[str, str, Any]] = []

    def reply(request: httpx.Request) -> httpx.Response:
        asked.append((request.method, request.url.path, json.loads(request.content or "null")))
        return answer if isinstance(answer, httpx.Response) else httpx.Response(200, json=answer)

    async def run() -> Any:
        rules = RulesEngine("http://engine")
        await rules._http.aclose()
        rules._http = httpx.AsyncClient(base_url="http://engine", transport=httpx.MockTransport(reply))
        try:
            return await use(rules)
        finally:
            await rules.close()

    return asyncio.run(run()), asked


def test_the_catalog_is_asked_once_and_kept() -> None:
    async def twice(rules: RulesEngine) -> Any:
        assert await rules.catalog() is await rules.catalog()
        return await rules.catalog()

    catalog, asked = ask(CATALOG, twice)
    assert catalog.characters == {"morwen", "alva"} and catalog.unlock_levels == {"alva": 5}
    assert asked == [("GET", "/catalog", None)]


def test_a_new_match_sends_the_table_and_reads_the_deal() -> None:
    answer = {
        "rules": 6,
        "state": {"turn": 1},
        "stats": {},
        "status": STATUS,
        "players": [{"id": "p1:morwen"}],
    }
    table = (["morwen"], [None], [None], [3], ["jade"])
    dealt, asked = ask(answer, lambda rules: rules.new_match("training", *table, seed=7, charged=True))
    assert dealt.players == [{"id": "p1:morwen"}] and dealt.status == Status(False, None, (), "p1")
    body = {
        "board": "training",
        "characters": ["morwen"],
        "names": [None],
        "teams": [None],
        "levels": [3],
        "looks": ["jade"],
        "seed": 7,
        "chargedAbilities": True,
    }
    assert asked == [("POST", "/matches", body)]


def test_a_command_comes_back_applied_or_refused() -> None:
    applied = {
        "ok": True,
        "state": {"turn": 2},
        "events": [{"type": "diceRolled"}],
        "stats": {"rolls": 1},
        "status": STATUS,
        "animationMs": 1500,
        "views": [{"viewer": viewer, "state": {}, "events": []} for viewer in ([], ["p1", "p3"])],
    }
    result, _ = ask(
        applied, lambda rules: rules.at(None).apply({}, {}, {"type": "rollDice"}, [(), ("p1", "p3")])
    )
    assert isinstance(result, Applied)
    assert result.animation_seconds == 1.5 and set(result.views) == {(), ("p1", "p3")}
    refused, _ = ask(
        {"ok": False, "code": "NOT_YOUR_TURN"}, lambda rules: rules.at(None).apply({}, {}, {}, [])
    )
    assert refused == Refused("NOT_YOUR_TURN")


def test_the_smaller_questions() -> None:
    view = {"viewer": ["p1"], "state": {}, "events": []}
    assert ask(STATUS, lambda rules: rules.at(None).status({}))[0].waiting_for == "p1"
    assert ask({"views": [view]}, lambda rules: rules.at(None).project({}, [], ("p1",)))[0] == view
    roll = {"type": "rollDice", "playerId": "p1"}
    for path, question in [("/bot", "bot_command"), ("/timeout", "timeout_command")]:
        command, asked = ask(
            {"command": roll}, lambda rules, name=question: getattr(rules.at(None), name)({"turn": 1})
        )
        assert command == roll and asked == [("POST", path, {"state": {"turn": 1}})]
        assert (
            ask({"command": None}, lambda rules, name=question: getattr(rules.at(None), name)({}))[0] is None
        )


def test_an_engine_in_trouble_is_one_error_the_screens_know() -> None:
    with pytest.raises(AppError) as failure:
        ask(httpx.Response(500), lambda rules: rules.check())
    assert (failure.value.status, failure.value.code) == (503, "ENGINE_UNAVAILABLE")
    assert ask({"ok": True}, lambda rules: rules.check())[0] is None


def test_a_match_of_other_rules_is_told_apart_from_an_engine_in_trouble() -> None:
    async def twice(rules: RulesEngine) -> Any:
        match = rules.at(5)
        assert not match.outdated
        with pytest.raises(RulesChanged):
            await match.status({})
        return match.outdated

    assert ask(httpx.Response(409), twice)[0] is True
