from concurrent.futures import ThreadPoolExecutor
from datetime import timedelta

import psycopg
from fastapi.testclient import TestClient

from tests.helpers import Player, account, guest, new_room, open_screen, play_out, start_duel


def seats(room) -> list[tuple]:
    return [(seat["name"], seat["character"], seat["ready"]) for seat in room["seats"]]


def test_create_join_and_look(api: TestClient) -> None:
    ana, bia = guest(api, "Ana"), guest(api, "Bia")
    code = new_room(ana)
    assert len(code) == 4
    assert not bia.call("GET", f"/rooms/{code}")["is_member"]
    room = bia.call("POST", f"/rooms/{code.lower()}/join", {"character": "archer"})
    assert seats(room) == [("Ana", "morwen", False), ("Bia", "archer", False)]
    assert room["is_member"] and not room["is_host"]
    # Joining twice (a double click, another tab) doesn't take a second seat.
    assert len(bia.call("POST", f"/rooms/{code}/join", {"character": "archer"})["seats"]) == 2
    assert bia.call("GET", "/me/room")["code"] == code


def test_unknown_things_are_refused(api: TestClient) -> None:
    ana = guest(api, "Ana")
    assert ana.error("GET", "/rooms/ZZZZ") == "UNKNOWN_ROOM"
    ana.call("GET", "/rooms/O0O0", status=422)
    setup = {"board": "training", "map": "island", "character": "morwen"}
    assert ana.error("POST", "/rooms", {**setup, "board": "x"}) == "UNKNOWN_BOARD"
    assert ana.error("POST", "/rooms", {**setup, "map": "x"}) == "UNKNOWN_MAP"
    assert ana.error("POST", "/rooms", {**setup, "character": "x"}) == "UNKNOWN_CHARACTER"
    assert Player(api, "", "").error("POST", "/rooms", setup) == "UNAUTHORIZED"


def test_only_the_host_runs_the_room(api: TestClient) -> None:
    ana, bia = guest(api, "Ana"), guest(api, "Bia")
    code = new_room(ana)
    bia.call("POST", f"/rooms/{code}/join", {"character": "archer"})
    for method, path, body in [
        ("PATCH", "", {"board": "power-tournament"}),
        ("POST", "/bots", {"character": "monk"}),
        ("POST", "/start", None),
        ("DELETE", "", None),
    ]:
        assert bia.error(method, f"/rooms/{code}{path}", body) == "NOT_HOST"
    changed = ana.call("PATCH", f"/rooms/{code}", {"board": "power-tournament", "hourglass": False})
    assert (changed["board"], changed["map"], changed["hourglass"]) == ("power-tournament", "island", False)


def test_starting_needs_company_and_everyone_ready(api: TestClient) -> None:
    ana, bia = guest(api, "Ana"), guest(api, "Bia")
    code = new_room(ana)
    assert ana.error("POST", f"/rooms/{code}/start") == "NOT_ENOUGH_PLAYERS"
    bia.call("POST", f"/rooms/{code}/join", {"character": "archer"})
    assert ana.error("POST", f"/rooms/{code}/start") == "NOT_READY"
    bia.call("PATCH", f"/rooms/{code}/me", {"ready": True, "character": "monk"})
    started = ana.call("POST", f"/rooms/{code}/start")
    assert started["status"] == "playing"
    assert ana.error("POST", f"/rooms/{code}/start") == "MATCH_IN_PROGRESS"
    assert (
        guest(api, "Caio").error("POST", f"/rooms/{code}/join", {"character": "monk"}) == "MATCH_IN_PROGRESS"
    )


def test_the_last_one_ready_starts_the_match(api: TestClient) -> None:
    ana, bia = guest(api, "Ana"), guest(api, "Bia")
    code = new_room(ana)
    # Alone, being ready only waits for company.
    assert ana.call("PATCH", f"/rooms/{code}/me", {"ready": True})["status"] == "lobby"
    bia.call("POST", f"/rooms/{code}/join", {"character": "archer"})
    assert bia.call("PATCH", f"/rooms/{code}/me", {"character": "monk"})["status"] == "lobby"
    ana.call("PATCH", f"/rooms/{code}/me", {"ready": False})
    assert bia.call("PATCH", f"/rooms/{code}/me", {"ready": True})["status"] == "lobby"
    assert ana.call("PATCH", f"/rooms/{code}/me", {"ready": True})["status"] == "playing"


def test_a_duos_match_starts_even_and_the_whole_team_wins(api: TestClient) -> None:
    ana, bia = account(api, "Ana"), account(api, "Bia")
    code = new_room(ana)
    bia.call("POST", f"/rooms/{code}/join", {"character": "archer"})
    room = ana.call("PATCH", f"/rooms/{code}", {"team_size": 2})
    assert [seat["team"] for seat in room["seats"]] == [0, 1]
    room = bia.call("PATCH", f"/rooms/{code}/me", {"team": 0, "ready": True})
    assert [seat["team"] for seat in room["seats"]] == [0, 0]
    assert ana.error("POST", f"/rooms/{code}/start") == "UNEVEN_TEAMS"
    assert ana.call("PATCH", f"/rooms/{code}/me", {"ready": True})["status"] == "lobby"
    for character in ("monk", "jester"):
        room = ana.call("POST", f"/rooms/{code}/bots", {"character": character})
    assert [seat["team"] for seat in room["seats"]] == [0, 0, 1, 1]
    assert ana.error("PATCH", f"/rooms/{code}/bots/{room['seats'][2]['id']}", {"team": 0}) == "TEAM_FULL"
    ana.call("POST", f"/rooms/{code}/start")
    with open_screen(api, code) as screen:
        screen.join(token=ana.token)
        assert [player["team"] for player in screen.state["players"]] == [0, 1, 0, 1]
        # With a teammate still in it, nobody gives the match up for both.
        assert not screen.play({"type": "giveUp", "playerId": screen.seat})["ok"]
        play_out(screen)
        winner = next(p["team"] for p in screen.state["players"] if p["id"] == screen.state["winnerId"])
    [played] = ana.call("GET", "/me/matches")
    assert [(p["team"], p["won"]) for p in played["players"]] == [
        (team, team == winner) for team in (0, 0, 1, 1)
    ]
    assert ana.call("GET", "/me/stats")["won"] == bia.call("GET", "/me/stats")["won"] == int(winner == 0)
    # Two friends against the computer is practice too.
    assert api.get("/ranking").json() == []


def test_a_gesture_in_the_lobby_reaches_the_others(api: TestClient, monkeypatch) -> None:
    ana, bia = guest(api, "Ana"), guest(api, "Bia")
    code = new_room(ana)
    bia.call("POST", f"/rooms/{code}/join", {"character": "archer"})
    first = bia.call("PATCH", f"/rooms/{code}/me", {"emote": "wave"})["seats"][1]
    seen = ana.call("GET", f"/rooms/{code}")["seats"][1]
    assert (seen["emote"], seen["emote_at"], seen["ready"]) == ("wave", first["emote_at"], False)
    # Held down, the button isn't a flood of gestures.
    held = bia.call("PATCH", f"/rooms/{code}/me", {"emote": "laugh"})["seats"][1]
    assert (held["emote"], held["emote_at"]) == ("wave", first["emote_at"])
    monkeypatch.setattr("app.modules.rooms.service.EMOTE_EVERY", timedelta(0))
    again = bia.call("PATCH", f"/rooms/{code}/me", {"emote": "wave"})["seats"][1]
    assert again["emote_at"] > first["emote_at"]
    bia.call("PATCH", f"/rooms/{code}/me", {"emote": "backflip"}, status=422)


def test_bots_and_kicking(api: TestClient) -> None:
    ana, bia = guest(api, "Ana"), guest(api, "Bia")
    code = new_room(ana)
    bot = ana.call("POST", f"/rooms/{code}/bots", {"character": "monk"})["seats"][1]
    assert bot["is_bot"] and bot["ready"]
    changed = ana.call("PATCH", f"/rooms/{code}/bots/{bot['id']}", {"character": "jester"})
    assert changed["seats"][1]["character"] == "jester"
    joined = bia.call("POST", f"/rooms/{code}/join", {"character": "archer"})
    room = ana.call("DELETE", f"/rooms/{code}/seats/{joined['seats'][2]['id']}")
    assert len(room["seats"]) == 2
    assert not bia.call("GET", f"/rooms/{code}")["is_member"]
    own = room["seats"][0]["id"]
    assert ana.error("DELETE", f"/rooms/{code}/seats/{own}") == "UNKNOWN_SEAT"


def test_eight_is_the_limit(api: TestClient) -> None:
    ana = guest(api, "Ana")
    code = new_room(ana, is_public=True)
    for _ in range(7):
        ana.call("POST", f"/rooms/{code}/bots", {"character": "monk"})
    assert ana.error("POST", f"/rooms/{code}/bots", {"character": "monk"}) == "ROOM_FULL"
    assert guest(api, "Bia").error("POST", f"/rooms/{code}/join", {"character": "monk"}) == "ROOM_FULL"
    assert api.get("/rooms").json() == []


def test_the_room_passes_on_when_the_host_leaves(api: TestClient) -> None:
    ana, bia = guest(api, "Ana"), guest(api, "Bia")
    code = new_room(ana)
    ana.call("POST", f"/rooms/{code}/bots", {"character": "monk"})
    bia.call("POST", f"/rooms/{code}/join", {"character": "archer"})
    ana.call("POST", f"/rooms/{code}/leave")
    room = bia.call("GET", f"/rooms/{code}")
    assert room["is_host"] and len(room["seats"]) == 2
    bia.call("POST", f"/rooms/{code}/leave")
    assert bia.error("GET", f"/rooms/{code}") == "UNKNOWN_ROOM"


def test_a_player_waits_in_one_room_at_a_time(api: TestClient) -> None:
    ana, bia = guest(api, "Ana"), guest(api, "Bia")
    first = new_room(ana)
    second = new_room(bia)
    ana.call("POST", f"/rooms/{second}/join", {"character": "morwen"})
    assert ana.error("GET", f"/rooms/{first}") == "UNKNOWN_ROOM"


def test_the_list_shows_only_public_rooms_still_alive(api: TestClient, db) -> None:
    ana = account(api, "Ana")
    new_room(guest(api, "Bia"))
    code = new_room(ana, is_public=True)
    listed = api.get("/rooms").json()
    assert [(room["code"], room["host_name"], room["characters"]) for room in listed] == [
        (code, "Ana", ["morwen"])
    ]
    db.execute("UPDATE rooms SET updated_at = now() - interval '5 minutes'")
    assert api.get("/rooms").json() == []


def test_closed_tabs_lose_their_seat(api: TestClient, db) -> None:
    ana, bia = guest(api, "Ana"), guest(api, "Bia")
    code = new_room(ana)
    bia.call("POST", f"/rooms/{code}/join", {"character": "archer"})
    db.execute("UPDATE room_seats SET last_seen_at = now() - interval '5 minutes'")
    room = bia.call("GET", f"/rooms/{code}")
    assert seats(room) == [("Bia", "archer", False)] and room["is_host"]


def test_the_host_closes_the_lobby(api: TestClient) -> None:
    ana = guest(api, "Ana")
    code = new_room(ana)
    ana.call("DELETE", f"/rooms/{code}", status=204)
    assert ana.error("GET", f"/rooms/{code}") == "UNKNOWN_ROOM"
    assert ana.call("GET", "/me/room") is None


def test_outsiders_have_no_seat_to_change_or_leave(api: TestClient) -> None:
    ana, bia = guest(api, "Ana"), guest(api, "Bia")
    code = new_room(ana)
    assert bia.error("PATCH", f"/rooms/{code}/me", {"ready": True}) == "NOT_IN_ROOM"
    bia.call("POST", f"/rooms/{code}/leave", status=204)
    assert len(ana.call("GET", f"/rooms/{code}")["seats"]) == 1


def test_bots_are_found_by_their_seat(api: TestClient) -> None:
    ana = guest(api, "Ana")
    code = new_room(ana)
    room = ana.call("PATCH", f"/rooms/{code}/me", {"ready": False, "character": "monk"})
    assert seats(room) == [("Ana", "monk", False)]
    own = room["seats"][0]["id"]
    assert ana.error("PATCH", f"/rooms/{code}/bots/{own}", {"character": "morwen"}) == "UNKNOWN_SEAT"


def test_once_playing_the_lobby_is_frozen(api: TestClient) -> None:
    code, (ana, _) = start_duel(api)
    for method, path, body in [
        ("PATCH", "", {"map": "dungeon"}),
        ("PATCH", "/me", {"ready": False}),
        ("POST", "/bots", {"character": "monk"}),
    ]:
        assert ana.error(method, f"/rooms/{code}{path}", body) == "MATCH_IN_PROGRESS"


def test_a_poll_never_locks_horns_with_another_change(api: TestClient, db) -> None:
    ana, bia = guest(api, "Ana"), guest(api, "Bia")
    code = new_room(ana)
    bia.call("POST", f"/rooms/{code}/join", {"character": "archer"})
    with ThreadPoolExecutor(2) as pool:
        for turn in range(25):
            # Old enough that the poll writes too.
            db.execute("UPDATE room_seats SET last_seen_at = now() - interval '15 seconds'")
            poll = pool.submit(bia.call, "GET", f"/rooms/{code}")
            change = pool.submit(bia.call, "PATCH", f"/rooms/{code}/me", {"ready": turn % 2 == 0})
            assert poll.result()["is_member"] and change.result()["is_member"]


def test_the_last_seat_goes_to_one_of_two(api: TestClient) -> None:
    ana, bia, caio = guest(api, "Ana"), guest(api, "Bia"), guest(api, "Caio")
    code = new_room(ana)
    for _ in range(6):
        ana.call("POST", f"/rooms/{code}/bots", {"character": "monk"})

    def join(player: Player) -> int:
        headers = {"Authorization": f"Bearer {player.token}"}
        return api.post(f"/rooms/{code}/join", json={"character": "monk"}, headers=headers).status_code

    with ThreadPoolExecutor(2) as pool:
        assert sorted(pool.map(join, [bia, caio])) == [200, 409]
    assert len(ana.call("GET", f"/rooms/{code}")["seats"]) == 8


def test_starting_twice_at_once_deals_one_match(api: TestClient, db) -> None:
    ana = guest(api, "Ana")
    code = new_room(ana)
    ana.call("POST", f"/rooms/{code}/bots", {"character": "monk"})

    def start(_: int) -> int:
        headers = {"Authorization": f"Bearer {ana.token}"}
        return api.post(f"/rooms/{code}/start", headers=headers).status_code

    with ThreadPoolExecutor(2) as pool:
        assert sorted(pool.map(start, range(2))) == [200, 409]
    assert db.execute("SELECT count(*) FROM matches").fetchone() == (1,)


def test_a_new_lobby_leaves_the_match_being_played_alone(api: TestClient, db) -> None:
    _, (ana, _) = start_duel(api)
    new_room(ana)
    assert db.execute("SELECT status FROM matches").fetchone() == ("playing",)
    assert db.execute("SELECT count(*) FROM room_seats").fetchone() == (3,)


def test_taken_codes_are_drawn_again(api: TestClient, monkeypatch) -> None:
    letters = iter("AAAA" * 20 + "AAAA" + "BBBB" * 19 + "AAAA" * 20)
    monkeypatch.setattr("app.modules.rooms.base.secrets.choice", lambda _: next(letters))
    assert new_room(guest(api, "Ana")) == "AAAA"
    assert new_room(guest(api, "Bia")) == "BBBB"
    setup = {"board": "training", "map": "island", "character": "morwen"}
    assert guest(api, "Caio").error("POST", "/rooms", setup) == "NO_FREE_CODE"


def test_going_back_to_the_lobby_twice_keeps_what_was_picked_since(api: TestClient) -> None:
    code, (ana, bia) = start_duel(api)
    with open_screen(api, code) as screen:
        screen.join(token=ana.token)
        play_out(screen)
        ana.call("POST", f"/rooms/{code}/lobby")
    bia.call("PATCH", f"/rooms/{code}/me", {"ready": True})
    room = ana.call("POST", f"/rooms/{code}/lobby")
    assert room["status"] == "lobby" and [seat["ready"] for seat in room["seats"]] == [False, True]


def test_leaving_with_the_rules_down_does_all_or_nothing(api: TestClient, engine_down) -> None:
    code, (ana, _) = start_duel(api)
    with engine_down():
        assert ana.error("POST", f"/rooms/{code}/leave") == "ENGINE_UNAVAILABLE"
    assert ana.call("GET", "/me/room")["is_member"]
    ana.call("POST", f"/rooms/{code}/leave")
    assert ana.call("GET", "/me/room") is None


def test_a_room_whose_match_was_lost_can_still_be_closed(api: TestClient, db) -> None:
    code, (ana, _) = start_duel(api)
    api.app.state.hub._live.clear()
    db.execute("DELETE FROM matches")
    with open_screen(api, code) as screen:
        assert screen.join(token=ana.token)["reason"] == "UNKNOWN_ROOM"
    ana.call("DELETE", f"/rooms/{code}")
    assert db.execute("SELECT status, code FROM rooms").fetchone() == ("closed", None)


def test_a_friend_on_the_same_screen(api: TestClient) -> None:
    ana, bia = guest(api, "Ana"), guest(api, "Bia")
    code = new_room(ana, character="morwen")
    friend = {"name": "Caio", "character": "monk"}
    assert bia.error("POST", f"/rooms/{code}/companions", friend) == "NOT_IN_ROOM"
    bia.call("POST", f"/rooms/{code}/join", {"character": "archer"})
    seat = bia.call("POST", f"/rooms/{code}/companions", friend)["seats"][2]
    assert (seat["name"], seat["companion_of"]) == ("Caio", "Bia")
    assert seat["is_mine"] and not seat["is_me"] and not seat["is_bot"] and not seat["ready"]
    path = f"/rooms/{code}/companions/{seat['id']}"
    assert ana.error("PATCH", path, {"character": "jester"}) == "UNKNOWN_SEAT"
    room = bia.call("PATCH", path, {"character": "jester"})
    assert room["seats"][2]["character"] == "jester"
    # The owner answers for both, and the friend goes wherever they go.
    assert bia.call("PATCH", f"/rooms/{code}/me", {"ready": True})["seats"][2]["ready"]
    assert bia.error("DELETE", f"/rooms/{code}/seats/{room['seats'][0]['id']}") == "NOT_HOST"
    assert len(bia.call("DELETE", f"/rooms/{code}/seats/{seat['id']}")["seats"]) == 2
    bia.call("POST", f"/rooms/{code}/companions", friend)
    bia.call("POST", f"/rooms/{code}/leave")
    assert seats(ana.call("GET", f"/rooms/{code}")) == [("Ana", "morwen", False)]


def test_an_outfit_goes_with_its_character_into_the_match(api: TestClient, db: psycopg.Connection) -> None:
    ana, bia = account(api, "Ana"), account(api, "Bia")
    code = new_room(ana, look="jade")
    bia.call("POST", f"/rooms/{code}/join", {"character": "archer", "look": "autumn"})
    ana.call("PATCH", f"/rooms/{code}/me", {"ready": False})
    looks = [seat["look"] for seat in ana.call("GET", f"/rooms/{code}")["seats"]]
    assert looks == ["jade", "autumn"]
    # Another character comes as they are, unless an outfit of theirs is sent along.
    ana.call("PATCH", f"/rooms/{code}/me", {"character": "monk"})
    assert ana.call("GET", f"/rooms/{code}")["seats"][0]["look"] is None
    for player in (bia, ana):
        player.call("PATCH", f"/rooms/{code}/me", {"ready": True})
    row = db.execute("SELECT opening FROM matches ORDER BY created_at DESC LIMIT 1").fetchone()
    assert row and [player.get("look") for player in row[0]["players"]] == [None, "autumn"]
