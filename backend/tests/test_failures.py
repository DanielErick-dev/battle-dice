"""The rules or the database out of reach, and screens that misbehave: the match must survive them."""

import asyncio
import threading

import pytest
from fastapi.testclient import TestClient

from app.core.config import Settings, get_settings
from app.main import create_app
from app.modules.matches import live as live_module
from app.modules.matches.engine import MatchRules
from tests.helpers import guest, new_room, open_screen, start_duel

SETUP = {"board": "training", "map": "island", "character": "morwen"}


@pytest.fixture(autouse=True)
def retry_soon(monkeypatch) -> None:
    monkeypatch.setattr(live_module, "RETRY_SECONDS", 0.05)


def test_health_says_whether_the_rules_answer(api: TestClient, engine_down) -> None:
    assert api.get("/health").json() == {"ok": True}
    with engine_down():
        response = api.get("/health")
        assert (response.status_code, response.json()) == (503, {"code": "ENGINE_UNAVAILABLE"})


def test_a_new_character_shows_up_without_a_restart(api: TestClient, monkeypatch) -> None:
    ana = guest(api, "Ana")
    new_room(ana)
    rules = api.app.state.engine
    call = rules.call

    async def rebuilt(method, path, body=None, rules=None):
        raw = await call(method, path, body, rules)
        return {**raw, "characters": [*raw["characters"], "newcomer"]} if path == "/catalog" else raw

    monkeypatch.setattr(rules, "call", rebuilt)
    newcomer = {**SETUP, "character": "newcomer"}
    assert ana.error("POST", "/rooms", newcomer) == "UNKNOWN_CHARACTER"
    rules._catalog_until = 0
    assert ana.call("POST", "/rooms", newcomer)["seats"][0]["character"] == "newcomer"


def test_joining_with_the_rules_down_hangs_up_and_works_later(api: TestClient, engine_down) -> None:
    code, (ana, _) = start_duel(api)
    with open_screen(api, code) as screen:
        screen.join(token=ana.token)
        with engine_down(), open_screen(api, code, "other") as other:
            other.send({"type": "join", "role": "player", "token": ana.token})
            assert other.socket.receive()["type"] == "websocket.close"
        assert screen.roll() == {"ok": True}


def test_a_move_the_server_could_not_make_never_happened(api: TestClient, engine_down) -> None:
    code, (ana, _) = start_duel(api)
    with open_screen(api, code) as screen:
        screen.join(token=ana.token)
        with engine_down():
            assert screen.roll() == {"ok": False, "code": "SERVER_ERROR"}
        assert screen.seq == 0 and screen.roll() == {"ok": True}


def test_a_move_the_database_lost_is_announced_to_nobody(api: TestClient, db, monkeypatch) -> None:
    code, (ana, _) = start_duel(api)
    with open_screen(api, code) as screen:
        screen.join(token=ana.token)
        (match,) = api.app.state.hub._live.values()

        async def broken(*_):
            raise OSError("disk full")

        with monkeypatch.context() as patch:
            patch.setattr(match.store, "move", broken)
            assert screen.roll() == {"ok": False, "code": "SERVER_ERROR"}
        assert db.execute("SELECT seq FROM matches").fetchone() == (0,)
        assert screen.roll() == {"ok": True}
        assert screen.seq == 1


def test_the_computer_tries_again_when_the_rules_come_back(api: TestClient, monkeypatch) -> None:
    code, (ana,) = start_duel(api, people=1)
    bot_command, tries = MatchRules.bot_command, []

    async def flaky(rules, state):
        tries.append(1)
        if len(tries) < 3:
            raise OSError("engine restarting")
        return await bot_command(rules, state)

    monkeypatch.setattr(MatchRules, "bot_command", flaky)
    with open_screen(api, code) as screen:
        screen.join(token=ana.token)
        while len(tries) < 3:
            if not screen.roll()["ok"]:
                screen.play({"type": "forfeitTurn", "playerId": screen.seat})
        while screen.state["currentPlayerIndex"] != 0:
            screen.read()


@pytest.mark.parametrize("stuck", [None, {"type": "rollDice", "playerId": "p1:morwen"}])
def test_a_computer_with_no_legal_move_loses_the_turn(api: TestClient, monkeypatch, stuck) -> None:
    async def no_move(_rules, _state):
        return stuck

    monkeypatch.setattr(MatchRules, "bot_command", no_move)
    code, (ana,) = start_duel(api, people=1)
    with open_screen(api, code) as screen:
        screen.join(token=ana.token)
        screen.play({"type": "forfeitTurn", "playerId": screen.seat})
        while screen.state["currentPlayerIndex"] != 0:
            screen.read()


def test_commands_with_the_wrong_kind_of_value_never_reach_the_rules(api: TestClient) -> None:
    code, (ana, _) = start_duel(api)
    with open_screen(api, code) as screen:
        screen.join(token=ana.token)
        screen.send({"type": "command", "requestId": "1", "command": {"type": "rollDice", "playerId": "x"}})
        assert screen.until_closed()


def test_a_screen_that_floods_the_room_is_hung_up_on(api: TestClient, tune) -> None:
    code, (ana, bia) = start_duel(api)
    tune(messages_per_ten_seconds=5)
    with open_screen(api, code) as screen, open_screen(api, code, "other") as other:
        screen.join(token=ana.token)
        other.join(token=bia.token)
        for _ in range(7):
            screen.ready()
        assert screen.until_closed()
        # The others play on.
        assert other.play({"type": "rollDice", "playerId": "nobody"})["code"] == "NOT_YOUR_SEAT"


def test_saying_goodbye_frees_the_screen(api: TestClient) -> None:
    code, (ana, _) = start_duel(api)
    with open_screen(api, code) as screen:
        screen.join(token=ana.token)
        screen.send({"type": "leave"})
        assert screen.until_closed()


def test_a_screen_too_far_behind_gets_the_whole_picture(api: TestClient) -> None:
    code, (ana, _) = start_duel(api)
    with open_screen(api, code) as screen:
        screen.join(token=ana.token)
        screen.roll()
        (match,) = api.app.state.hub._live.values()
        match.history.clear()
        screen.send({"type": "resync", "sinceSeq": 0})
        assert screen.until("snapshot")["seq"] == match.seq


def test_production_refuses_the_secret_everyone_can_read() -> None:
    for secret in (Settings().jwt_secret, "short"):
        with pytest.raises(ValueError, match="BATTLE_DICE_JWT_SECRET"):
            Settings(environment="production", jwt_secret=secret)
    ready = Settings(environment="production", jwt_secret="x" * 32)
    assert ready.production and ready.cors_origin_regex is None


def test_in_production_the_cookie_needs_https(api: TestClient, tune) -> None:
    tune(environment="production")
    assert get_settings().production
    assert "secure" in api.post("/auth/guest", json={"name": "Ana"}).headers["set-cookie"].lower()


def test_a_screen_has_to_say_who_it_is_first(api: TestClient) -> None:
    code, _ = start_duel(api)
    with open_screen(api, code) as screen:
        screen.send({"type": "resync", "sinceSeq": 0})
        assert screen.until_closed()


def test_shutting_down_waits_for_the_move_being_stored(api: TestClient, db) -> None:
    moving = threading.Event()
    with TestClient(create_app()) as server:
        code, (ana,) = start_duel(server, people=1)
        with open_screen(server, code) as screen:
            screen.join(token=ana.token)
            (match,) = server.app.state.hub._live.values()
            move = match.store.move

            async def slow(command, result, seq):
                if command["playerId"] != screen.seat:
                    moving.set()
                    await asyncio.sleep(0.4)
                await move(command, result, seq)

            match.store.move = slow
            screen.play({"type": "forfeitTurn", "playerId": screen.seat})
            assert moving.wait(3)
    assert db.execute("SELECT seq FROM matches").fetchone() == (2,)
    assert match._clock.done()
