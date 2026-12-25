"""What the server does on its own: turns that pass, players who come back, matches nobody returns to."""

import time

from fastapi.testclient import TestClient

from tests.helpers import account, open_screen, play_out, start_duel, wait_for


def skipped(update: dict) -> bool:
    return any(event["type"] == "turnTimedOut" for event in update["events"])


def test_a_frozen_screen_loses_the_turn_to_the_hourglass(api: TestClient, tune) -> None:
    tune(turn_seconds=0.2, turn_grace_seconds=0.1)
    code, (ana, _) = start_duel(api)
    with open_screen(api, code) as screen:
        screen.join(token=ana.token)
        screen.ready()
        assert skipped(screen.until("update"))


def test_the_first_turn_waits_for_the_board_to_load(api: TestClient, tune) -> None:
    tune(turn_seconds=0.4, turn_grace_seconds=0)
    code, (ana, _) = start_duel(api)
    with open_screen(api, code) as screen:
        screen.join(token=ana.token)
        time.sleep(0.8)
        screen.ready()
        time.sleep(0.2)
        assert screen.roll() == {"ok": True}
        assert screen.seq == 1


def test_a_screen_that_never_loads_loses_the_turn_in_the_end(api: TestClient, tune) -> None:
    tune(turn_seconds=0, turn_grace_seconds=0, loading_seconds=0.3)
    code, (ana, _) = start_duel(api)
    with open_screen(api, code) as screen:
        screen.join(token=ana.token)
        assert skipped(screen.until("update"))


def test_without_the_hourglass_there_is_no_hurry(api: TestClient, db, tune) -> None:
    tune(turn_seconds=0, turn_grace_seconds=0)
    code, (ana, _) = start_duel(api)
    db.execute("UPDATE rooms SET hourglass = false")
    with open_screen(api, code) as screen:
        screen.join(token=ana.token)
        time.sleep(0.3)
        assert screen.roll() == {"ok": True}
        assert screen.seq == 1


def test_coming_back_to_a_frozen_match_gives_the_whole_turn_again(api: TestClient, tune) -> None:
    tune(turn_seconds=0.5, turn_grace_seconds=0)
    code, (ana,) = start_duel(api, people=1)
    with open_screen(api, code) as screen:
        screen.join(token=ana.token)
    time.sleep(0.8)
    with open_screen(api, code) as screen:
        screen.join(token=ana.token)
        time.sleep(0.2)
        assert screen.roll() == {"ok": True}
        assert screen.seq == 1


def test_reloading_during_your_turn_starts_its_time_over(api: TestClient, tune) -> None:
    tune(turn_seconds=0.6, turn_grace_seconds=0, reconnect_seconds=5)
    code, (ana, bia) = start_duel(api)
    with open_screen(api, code, "b") as two:
        two.join(token=bia.token)
        with open_screen(api, code, "a") as one:
            one.join(token=ana.token)
            one.ready()
            time.sleep(0.4)
        with open_screen(api, code, "a") as one:
            one.join(token=ana.token)
            one.ready()
            time.sleep(0.4)
            assert one.roll() == {"ok": True}
            assert one.seq == 1


def test_the_first_back_after_a_blackout_waits_for_the_other(api: TestClient, tune) -> None:
    tune(reconnect_seconds=0.5)
    code, (ana, bia) = start_duel(api)
    with open_screen(api, code, "a") as one, open_screen(api, code, "b") as two:
        one.join(token=ana.token)
        two.join(token=bia.token)
    time.sleep(0.7)
    with open_screen(api, code, "b") as two, open_screen(api, code, "a") as one:
        two.join(token=bia.token)
        time.sleep(0.2)
        one.join(token=ana.token)
        assert one.seq == 0 and one.roll() == {"ok": True}


def test_a_match_nobody_comes_back_to_is_abandoned(api: TestClient, db, tune) -> None:
    tune(abandon_seconds=0.3)
    code, (ana, _) = start_duel(api)
    with open_screen(api, code) as screen:
        screen.join(token=ana.token)
        time.sleep(0.5)
        assert screen.roll() == {"ok": True}
    wait_for(lambda: db.execute("SELECT status FROM rooms").fetchone() == ("closed",))
    assert db.execute("SELECT status FROM matches").fetchone() == ("abandoned",)
    assert ana.call("GET", "/me/room") is None


def test_giving_up_while_the_other_reloads_keeps_the_match_open(api: TestClient, db, tune) -> None:
    tune(abandon_seconds=1, reconnect_seconds=30)
    code, (ana, bia) = start_duel(api)
    with open_screen(api, code, "b") as two:
        two.join(token=bia.token)
    # The match is older than the patience for an empty one by the time she walks out.
    with open_screen(api, code, "a") as one:
        one.join(token=ana.token)
        time.sleep(1.2)
        ana.call("POST", f"/rooms/{code}/leave")
        assert one.until_closed()
    time.sleep(0.2)
    with open_screen(api, code, "b") as two:
        assert two.join(token=bia.token)["type"] == "snapshot"


def test_the_room_passes_on_when_the_host_is_gone_after_the_match(api: TestClient, tune) -> None:
    code, (ana, bia) = start_duel(api)
    with open_screen(api, code) as screen:
        screen.join(token=bia.token)
        play_out(screen)
        wait_for(lambda: bia.call("GET", f"/rooms/{code}")["is_host"])
        assert not ana.call("GET", f"/rooms/{code}")["is_host"]
        assert screen.play({"type": "restart"}) == {"ok": True}


def test_a_host_still_here_keeps_the_room(api: TestClient) -> None:
    code, (ana, bia) = start_duel(api)
    with open_screen(api, code, "a") as one, open_screen(api, code, "b") as two:
        one.join(token=ana.token)
        two.join(token=bia.token)
        while one.state["status"] != "finished":
            for screen in (one, two):
                screen.send({"type": "resync", "sinceSeq": 10_000})
                screen.until("snapshot")
                if screen.state["status"] != "finished" and not screen.roll()["ok"]:
                    prompt = screen.state.get("pendingDiscard")
                    if prompt and prompt["playerId"] == screen.seat:
                        uid = prompt["drawn"]["uid"]
                        screen.play({"type": "discardCard", "playerId": screen.seat, "cardUid": uid})
        time.sleep(0.5)
        assert ana.call("GET", f"/rooms/{code}")["is_host"]
        assert two.play({"type": "restart"}) == {"ok": False, "code": "RESTART_NOT_ALLOWED"}


def test_a_party_waits_for_the_phone_that_dropped(api: TestClient, tune) -> None:
    tune(reconnect_seconds=0)
    tv = account(api, "TV")
    body = {"board": "training", "map": "island", "characters": ["witch", "archer"]}
    code = tv.call("POST", "/parties", body)["code"]
    tv.call("POST", f"/parties/{code}/start")
    with open_screen(api, code, "tv") as board:
        board.join("spectator")
        with open_screen(api, code, "ana") as ana:
            ana.join()
        time.sleep(0.3)
        with open_screen(api, code, "ana") as ana:
            ana.join()
            assert ana.seq == 0
