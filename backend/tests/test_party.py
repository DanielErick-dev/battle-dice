from fastapi.testclient import TestClient

from tests.helpers import guest, new_room, open_screen

SETUP = {"board": "training", "map": "island", "characters": ["morwen", "archer"]}


def test_phones_sit_down_by_touch_and_the_tv_only_watches(api: TestClient) -> None:
    tv = guest(api, "TV")
    code = tv.call("POST", "/parties", {**SETUP, "code": "KPRW"})["code"]
    assert code == "KPRW"
    with open_screen(api, code, "tv") as board, open_screen(api, code, "ana") as ana:
        board.join("spectator", name="TV")
        assert ana.join(seat="p2:archer", name="Ana")["localPlayerId"] == "p2:archer"
        while board.presence.get("seats", [{}, {}])[1].get("controllerName") != "Ana":
            board.read()
        with open_screen(api, code, "bia") as bia:
            assert bia.join(seat="p2:archer")["reason"] == "SEAT_TAKEN"
        with open_screen(api, code, "bia") as bia:
            assert bia.join(seat="p9:nobody")["reason"] == "UNKNOWN_SEAT"
        with open_screen(api, code, "bia") as bia:
            assert bia.join(name="Bia")["localPlayerId"] == "p1:morwen"
            with open_screen(api, code, "caio") as caio:
                assert caio.join()["reason"] == "ROOM_FULL"
            assert bia.roll() == {"ok": True}
        # Her phone went away: the seat is free and the same phone can have it back.
        with open_screen(api, code, "bia") as bia:
            assert bia.join(seat="p1:morwen")["localPlayerId"] == "p1:morwen"


def test_a_table_can_play_in_teams(api: TestClient) -> None:
    tv = guest(api, "TV")
    duos = {**SETUP, "team_size": 2}
    assert tv.error("POST", "/parties", duos) == "UNEVEN_TEAMS"
    code = tv.call("POST", "/parties", {**duos, "characters": ["morwen", "archer", "monk", "jester"]})["code"]
    with open_screen(api, code, "tv") as board:
        board.join("spectator")
        assert [player["team"] for player in board.state["players"]] == [0, 1, 0, 1]
    # Refused, the new table leaves the one on the TV as it was.
    assert tv.error("POST", "/parties", {**duos, "code": code}) == "UNEVEN_TEAMS"
    with open_screen(api, code, "tv") as board:
        board.join("spectator")
        assert len(board.state["players"]) == 4


def test_bots_wait_for_the_tv_to_start(api: TestClient) -> None:
    tv = guest(api, "TV")
    code = tv.call("POST", "/parties", {**SETUP, "bots": [0]})["code"]
    with open_screen(api, code, "tv") as board:
        board.join("spectator")
        assert board.until("presence")["seats"][0] | {"character": ""} == {
            "playerId": "p1:morwen",
            "playerName": "Morwen",
            "controllerName": "Bot",
            "character": "",
            "computer": True,
        }
        tv.call("PUT", f"/parties/{code}/seats/p2:archer", {"bot": True})
        assert board.until("presence")["seats"][1]["computer"]
        assert board.seq == 0
        tv.call("POST", f"/parties/{code}/start")
        while board.state["status"] != "finished":
            board.read()
        tv.call("POST", f"/parties/{code}/restart")
        assert board.until("update")["state"]["status"] == "playing"


def test_taking_a_seat_for_the_computer_releases_the_phone(api: TestClient) -> None:
    tv = guest(api, "TV")
    code = tv.call("POST", "/parties", SETUP)["code"]
    with open_screen(api, code, "ana") as ana:
        ana.join(seat="p1:morwen")
        tv.call("PUT", f"/parties/{code}/seats/p1:morwen", {"bot": True})
        assert ana.until("closed")["reason"] == "SEAT_RELEASED"


def test_reloading_the_tv_keeps_the_match(api: TestClient) -> None:
    tv = guest(api, "TV")
    body = {**SETUP, "code": "KPRW"}
    tv.call("POST", "/parties", body)
    with open_screen(api, "KPRW", "ana") as ana:
        ana.join(seat="p1:morwen")
        ana.roll()
        assert tv.call("POST", "/parties", body)["code"] == "KPRW"
        ana.send({"type": "resync", "sinceSeq": 0})
        assert ana.until("update")["seq"] == 1
    # Another table on the same screen replaces it.
    assert tv.call("POST", "/parties", {**body, "characters": ["monk"]})["code"] == "KPRW"
    with open_screen(api, "KPRW", "ana") as ana:
        assert ana.join()["localPlayerId"] == "p1:monk"


def test_someone_elses_code_and_controls_are_off_limits(api: TestClient) -> None:
    tv, other = guest(api, "TV"), guest(api, "Outra")
    tv.call("POST", "/parties", {**SETUP, "code": "KPRW"})
    assert other.call("POST", "/parties", {**SETUP, "code": "KPRW"})["code"] != "KPRW"
    assert other.error("POST", "/parties/KPRW/start") == "NOT_HOST"
    assert other.error("DELETE", "/rooms/KPRW") == "NOT_HOST"
    tv.call("DELETE", "/rooms/KPRW", status=204)
    assert tv.error("GET", "/rooms/KPRW") == "UNKNOWN_ROOM"


def test_the_tables_controls_need_a_table_and_a_seat(api: TestClient) -> None:
    tv = guest(api, "TV")
    code = tv.call("POST", "/parties", SETUP)["code"]
    assert tv.error("PUT", f"/parties/{code}/seats/p9:nobody", {"bot": True}) == "UNKNOWN_SEAT"
    assert tv.error("POST", f"/rooms/{code}/lobby") == "MATCH_IN_PROGRESS"
    lobby = new_room(tv)
    assert tv.error("POST", f"/parties/{lobby}/start") == "UNKNOWN_ROOM"


def test_starting_the_table_twice_changes_nothing(api: TestClient) -> None:
    tv = guest(api, "TV")
    code = tv.call("POST", "/parties", SETUP)["code"]
    for _ in range(2):
        tv.call("POST", f"/parties/{code}/start", status=204)
