from fastapi.testclient import TestClient

from tests.helpers import Player, account, guest, new_room


def seats(room) -> list[tuple]:
    return [(seat["name"], seat["character"], seat["ready"]) for seat in room["seats"]]


def test_create_join_and_look(api: TestClient) -> None:
    ana, bia = guest(api, "Ana"), guest(api, "Bia")
    code = new_room(ana)
    assert len(code) == 4
    assert not bia.call("GET", f"/rooms/{code}")["is_member"]
    room = bia.call("POST", f"/rooms/{code.lower()}/join", {"character": "archer"})
    assert seats(room) == [("Ana", "witch", True), ("Bia", "archer", False)]
    assert room["is_member"] and not room["is_host"]
    # Joining twice (a double click, another tab) doesn't take a second seat.
    assert len(bia.call("POST", f"/rooms/{code}/join", {"character": "archer"})["seats"]) == 2
    assert bia.call("GET", "/me/room")["code"] == code


def test_unknown_things_are_refused(api: TestClient) -> None:
    ana = guest(api, "Ana")
    assert ana.error("GET", "/rooms/ZZZZ") == "UNKNOWN_ROOM"
    ana.call("GET", "/rooms/O0O0", status=422)
    setup = {"board": "training", "map": "island", "character": "witch"}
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
    ana.call("POST", f"/rooms/{second}/join", {"character": "witch"})
    assert ana.error("GET", f"/rooms/{first}") == "UNKNOWN_ROOM"


def test_the_list_shows_only_public_rooms_still_alive(api: TestClient, db) -> None:
    ana = account(api, "Ana")
    new_room(guest(api, "Bia"))
    code = new_room(ana, is_public=True)
    listed = api.get("/rooms").json()
    assert [(room["code"], room["host_name"], room["characters"]) for room in listed] == [
        (code, "Ana", ["witch"])
    ]
    db.execute("UPDATE rooms SET updated_at = now() - interval '5 minutes'")
    assert api.get("/rooms").json() == []


def test_closed_tabs_lose_their_seat(api: TestClient, db) -> None:
    ana, bia = guest(api, "Ana"), guest(api, "Bia")
    code = new_room(ana)
    bia.call("POST", f"/rooms/{code}/join", {"character": "archer"})
    db.execute("UPDATE room_seats SET last_seen_at = now() - interval '5 minutes'")
    room = bia.call("GET", f"/rooms/{code}")
    assert seats(room) == [("Bia", "archer", True)] and room["is_host"]
