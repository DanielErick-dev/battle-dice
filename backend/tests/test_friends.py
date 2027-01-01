from concurrent.futures import ThreadPoolExecutor

import psycopg
from fastapi.testclient import TestClient

from tests.helpers import Player, account, guest, new_room, open_screen, start_duel


def named(api: TestClient, name: str) -> Player:
    player = account(api, name)
    player.call("PUT", "/me/username", {"username": name})
    return player


def id_of(player: Player) -> str:
    return player.call("GET", "/me")["id"]


def befriend(a: Player, b: Player) -> None:
    a.call("POST", "/me/friends", {"username": b.name})
    b.call("POST", f"/me/friends/{id_of(a)}/accept")


def names(people: list[dict]) -> list[str]:
    return [person["name"] for person in people]


def test_a_username_is_unique_and_only_for_accounts(api: TestClient) -> None:
    ana, bia = account(api, "Ana"), account(api, "Bia")
    assert ana.call("PUT", "/me/username", {"username": "@Rainha_1"})["username"] == "rainha_1"
    assert ana.call("GET", "/me")["username"] == "rainha_1"
    assert bia.error("PUT", "/me/username", {"username": "RAINHA_1"}) == "USERNAME_TAKEN"
    for bad in ("ab", "com espaço", "x" * 21, "ação"):
        bia.call("PUT", "/me/username", {"username": bad}, status=422)
    assert guest(api, "Caio").error("PUT", "/me/username", {"username": "caio"}) == "ACCOUNT_NEEDED"


def test_a_request_waits_for_its_answer(api: TestClient) -> None:
    ana, bia = named(api, "Ana"), named(api, "Bia")
    ana.call("POST", "/me/friends", {"username": "BIA"})
    ana.call("POST", "/me/friends", {"username": "bia"})
    asked, waiting = ana.call("GET", "/me/friends"), bia.call("GET", "/me/friends")
    assert (names(asked["sent"]), asked["friends"]) == (["Bia"], [])
    assert (names(waiting["received"]), waiting["friends"]) == (["Ana"], [])
    assert "email" not in waiting["received"][0]
    # Whoever asked can't say yes for the other.
    assert ana.error("POST", f"/me/friends/{id_of(bia)}/accept") == "UNKNOWN_REQUEST"
    bia.call("POST", f"/me/friends/{id_of(ana)}/accept")
    both = ana.call("GET", "/me/friends")
    assert (names(both["friends"]), both["sent"]) == (["Bia"], [])
    assert both["friends"][0]["presence"] == "online"


def test_asking_back_accepts_and_two_at_once_make_one_friendship(api: TestClient) -> None:
    ana, bia = named(api, "Ana"), named(api, "Bia")
    with ThreadPoolExecutor() as pool:
        list(
            pool.map(
                lambda p: p[0].call("POST", "/me/friends", {"username": p[1]}), [(ana, "bia"), (bia, "ana")]
            )
        )
    assert names(ana.call("GET", "/me/friends")["friends"]) == ["Bia"]
    assert names(bia.call("GET", "/me/friends")["friends"]) == ["Ana"]


def test_requests_that_make_no_sense(api: TestClient) -> None:
    ana = named(api, "Ana")
    assert ana.error("POST", "/me/friends", {"username": "ana"}) == "THAT_IS_YOU"
    assert ana.error("POST", "/me/friends", {"username": "nobody"}) == "UNKNOWN_USERNAME"
    assert guest(api, "Caio").error("POST", "/me/friends", {"username": "ana"}) == "ACCOUNT_NEEDED"


def test_fishing_for_usernames_gets_tired(api: TestClient) -> None:
    ana = named(api, "Ana")
    codes = [ana.error("POST", "/me/friends", {"username": f"guess{n}"}) for n in range(21)]
    assert codes[-1] == "TOO_MANY_ATTEMPTS" and set(codes[:-1]) == {"UNKNOWN_USERNAME"}


def test_only_friends_see_a_profile_and_leaving_ends_it(api: TestClient) -> None:
    ana, bia = named(api, "Ana"), named(api, "Bia")
    path = f"/me/friends/{id_of(bia)}"
    assert ana.error("GET", path) == "NOT_FRIENDS"
    befriend(ana, bia)
    profile = ana.call("GET", path)
    assert (profile["name"], profile["username"], profile["stats"]["played"]) == ("Bia", "bia", 0)
    assert "email" not in profile
    bia.call("DELETE", f"/me/friends/{id_of(ana)}")
    assert ana.error("GET", path) == "NOT_FRIENDS"
    assert ana.call("GET", "/me/friends")["friends"] == []


def test_presence_follows_the_screens(api: TestClient, db: psycopg.Connection) -> None:
    code, (ana, bia) = start_duel(api)
    for player in (ana, bia):
        player.call("PUT", "/me/username", {"username": player.name})
    befriend(ana, bia)

    def presence() -> str:
        return ana.call("GET", "/me/friends")["friends"][0]["presence"]

    assert presence() == "offline"
    bia.call("GET", "/me/friends")
    assert presence() == "online"
    with open_screen(api, code) as screen:
        screen.join(token=bia.token)
        assert presence() == "playing"
    db.execute("UPDATE users SET last_seen_at = now() - interval '5 minutes'")
    assert presence() == "offline"


def test_calling_a_friend_to_the_room(api: TestClient) -> None:
    ana, bia, caio = named(api, "Ana"), named(api, "Bia"), named(api, "Caio")
    befriend(ana, bia)
    code = new_room(ana)

    def invites() -> list[dict]:
        return bia.call("GET", "/me/friends")["invites"]

    assert ana.error("POST", f"/rooms/{code}/invites", {"friend_id": id_of(caio)}) == "NOT_FRIENDS"
    assert bia.error("POST", f"/rooms/{code}/invites", {"friend_id": id_of(ana)}) == "NOT_IN_ROOM"
    for _ in range(2):
        ana.call("POST", f"/rooms/{code}/invites", {"friend_id": id_of(bia)})
    assert invites() == [{"code": code, "from_name": "Ana"}]
    bia.call("DELETE", f"/me/invites/{code}")
    assert invites() == []
    ana.call("POST", f"/rooms/{code}/invites", {"friend_id": id_of(bia)})
    bia.call("POST", f"/rooms/{code}/join", {"character": "archer"})
    assert invites() == []
    bia.call("PATCH", f"/rooms/{code}/me", {"ready": True})
    ana.call("POST", f"/rooms/{code}/start")
    assert ana.error("POST", f"/rooms/{code}/invites", {"friend_id": id_of(bia)}) == "MATCH_IN_PROGRESS"


def test_asking_somebody_at_the_same_table(api: TestClient) -> None:
    ana, bia, caio, guest_dan = named(api, "Ana"), named(api, "Bia"), named(api, "Caio"), guest(api, "Dan")
    code = new_room(ana)
    path = f"/rooms/{code}/friends"
    assert bia.error("POST", path, {"friend_id": id_of(ana)}) == "NOT_IN_ROOM"
    for player in (bia, guest_dan):
        player.call("POST", f"/rooms/{code}/join", {"character": "archer"})
    seats = ana.call("GET", f"/rooms/{code}")["seats"]
    assert {seat["name"]: seat["has_account"] for seat in seats} == {"Ana": True, "Bia": True, "Dan": False}
    assert ana.error("POST", path, {"friend_id": id_of(caio)}) == "UNKNOWN_USERNAME"
    assert ana.error("POST", path, {"friend_id": id_of(guest_dan)}) == "UNKNOWN_USERNAME"
    assert guest_dan.error("POST", path, {"friend_id": id_of(ana)}) == "ACCOUNT_NEEDED"
    ana.call("POST", path, {"friend_id": id_of(bia)})
    assert names(bia.call("GET", "/me/friends")["received"]) == ["Ana"]
    bia.call("POST", path, {"friend_id": id_of(ana)})
    assert names(ana.call("GET", "/me/friends")["friends"]) == ["Bia"]
