"""Logging in with the Organizador, against a stand-in that checks PKCE and one-use codes."""

import base64
import hashlib
import json
import uuid
from collections.abc import Iterator
from concurrent.futures import ThreadPoolExecutor
from urllib.parse import parse_qs, urlsplit

import httpx
import pytest
from fastapi.testclient import TestClient

from app.core.config import get_settings
from app.modules.auth.organizador import table_name
from app.modules.progress.organizador import MAX_KNOWN, Identity, Organizador, _Known
from tests.helpers import PASSWORD, Player, account, guest, new_room, open_screen, play_out

SECRET = "s" * 32
ORIGIN = {"Origin": "http://localhost:3001"}
SETUP = {"board": "training", "map": "island"}


class FakeOrganizador:
    def __init__(self) -> None:
        self.levels: dict[str, int] = {}
        self.names: dict[str, str | None] = {}
        self.codes: dict[str, dict[str, str]] = {}
        self.status: int | None = None
        self.asked = 0

    def person(self, name: str | None, level: int = 1) -> str:
        user_id = str(uuid.uuid4())
        self.names[user_id], self.levels[user_id] = name, level
        return user_id

    def consent(self, url: str, user_id: str) -> dict[str, str]:
        """The person authorizes the game: what the browser brings back."""
        parts = urlsplit(url)
        assert (parts.netloc, parts.path) == ("organizador", "/conectar/battle-dice")
        query = {name: values[0] for name, values in parse_qs(parts.query).items()}
        code = uuid.uuid4().hex
        self.codes[code] = {**query, "user_id": user_id}
        return {"code": code, "state": query["state"]}

    def __call__(self, request: httpx.Request) -> httpx.Response:
        self.asked += 1
        assert request.headers["authorization"] == f"Bearer {SECRET}"
        if self.status:
            return httpx.Response(self.status)
        path = request.url.path.removeprefix("/api/integrations/battle-dice")
        if path == "/token":
            return self._token(json.loads(request.content))
        user_id = path.split("/")[2]
        if user_id not in self.levels:
            return httpx.Response(404)
        return httpx.Response(200, json={"level": self.levels[user_id], "xp": 10})

    def _token(self, body: dict[str, str]) -> httpx.Response:
        grant = self.codes.pop(body["code"], None)
        digest = hashlib.sha256(body["code_verifier"].encode()).digest()
        challenge = base64.urlsafe_b64encode(digest).rstrip(b"=").decode()
        proof = {"redirect_uri": body["redirect_uri"], "code_challenge": challenge}
        if grant is None or not proof.items() <= grant.items():
            return httpx.Response(400)
        user_id = grant["user_id"]
        identity = {"user_id": user_id, "username": "usuario", "display_name": self.names[user_id]}
        return httpx.Response(200, json=identity)


@pytest.fixture
def there(api: TestClient) -> Iterator[FakeOrganizador]:
    fake = FakeOrganizador()
    api.app.state.organizador = Organizador(
        "http://organizador", client_secret=SECRET, transport=httpx.MockTransport(fake)
    )
    yield fake


def start(api: TestClient, origin: str = "http://localhost:3001") -> str:
    response = api.post("/auth/organizador", headers={"Origin": origin})
    assert response.status_code == 200, response.text
    return response.json()["url"]


def enter(api: TestClient, there: FakeOrganizador, user_id: str, current: Player | None = None) -> Player:
    answer = there.consent(start(api), user_id)
    headers = {"Authorization": f"Bearer {current.token}"} if current else {}
    response = api.post("/auth/organizador/finish", json=answer, headers=headers)
    assert response.status_code == 200, response.text
    body = response.json()
    return Player(api, body["user"]["name"], body["access_token"])


def my_id(player: Player) -> str:
    return player.call("GET", "/me")["id"]


def test_off_until_the_server_has_the_secret(api: TestClient) -> None:
    assert api.get("/auth/ways").json() == {"organizador": False}
    assert api.post("/auth/organizador", headers=ORIGIN).json() == {"code": "ORGANIZADOR_OFF"}
    finish = api.post("/auth/organizador/finish", json={"code": "x", "state": "y"})
    assert finish.json() == {"code": "ORGANIZADOR_OFF"}


def test_the_first_login_makes_the_account_and_the_next_finds_it(api, there) -> None:
    assert api.get("/auth/ways").json() == {"organizador": True}
    person = there.person("Ana Clara")
    first = enter(api, there, person).call("GET", "/me")
    assert first | {"id": ""} == {
        "id": "",
        "name": "Ana Clara",
        "username": None,
        "email": None,
        "is_guest": False,
        "has_organizador": True,
    }
    assert my_id(enter(api, there, person)) == first["id"]
    # The cookie works like any other login's.
    assert api.post("/auth/refresh").json()["user"]["id"] == first["id"]
    assert my_id(enter(api, there, there.person("Bia"))) != first["id"]


def test_whoever_was_playing_keeps_their_account(api, there) -> None:
    visitor = guest(api, "Visita")
    linked = enter(api, there, there.person("Ana"), visitor).call("GET", "/me")
    assert (linked["id"], linked["name"]) == (my_id(visitor), "Visita")
    assert not linked["is_guest"]


def test_an_old_email_account_is_linked_and_still_logs_in(api, there) -> None:
    link, api.app.state.organizador = api.app.state.organizador, Organizador("")
    ana = account(api, "Ana")
    api.app.state.organizador = link
    linked = enter(api, there, there.person("Ana"), ana).call("GET", "/me")
    assert linked["email"]
    assert linked["has_organizador"]
    old_way = api.post("/auth/login", json={"email": linked["email"], "password": PASSWORD})
    assert old_way.json()["user"]["id"] == linked["id"]
    new = {"name": "Bia", "email": "bia@example.com", "password": PASSWORD}
    assert api.post("/auth/register", json=new).json() == {"code": "REGISTER_CLOSED"}


def test_an_account_linked_already_is_never_taken_over(api, there) -> None:
    ana_there, bia_there = there.person("Ana"), there.person("Bia")
    ana = enter(api, there, ana_there)
    assert my_id(enter(api, there, bia_there, ana)) != my_id(ana)
    # And a guest who already had an account goes back to it.
    assert my_id(enter(api, there, ana_there, guest(api, "Visita"))) == my_id(ana)


def test_an_answer_only_works_in_the_browser_that_asked_and_once(api, there) -> None:
    answer = there.consent(start(api), there.person("Ana"))
    mine = {"Cookie": f"battle_dice_login={api.cookies['battle_dice_login']}"}
    api.cookies.clear()

    def finish(headers: dict[str, str], **changes: str) -> dict[str, str]:
        return api.post("/auth/organizador/finish", json=answer | changes, headers=headers).json()

    expired = {"code": "LOGIN_EXPIRED"}
    assert finish(mine, state="another") == expired
    assert finish(mine, state="é") == expired
    assert finish({}) == expired
    assert "access_token" in finish(mine)
    assert finish(mine) == expired


def test_the_attempt_is_no_access_token(api, there) -> None:
    start(api)
    assert Player(api, "", api.cookies["battle_dice_login"]).error("GET", "/me") == "UNAUTHORIZED"


def test_people_come_back_to_the_address_they_left_from(api, there, monkeypatch) -> None:
    def back(origin: str) -> str:
        return parse_qs(urlsplit(start(api, origin)).query)["redirect_uri"][0]

    assert back("http://192.168.0.7:3001") == "http://192.168.0.7:3001/entrar"
    for headers in ({}, {"Origin": "http://evil.example"}, {"Origin": "http://localhost:3001.evil.example"}):
        assert api.post("/auth/organizador", headers=headers).json() == {"code": "UNKNOWN_ORIGIN"}
    monkeypatch.setattr(get_settings(), "environment", "production")
    monkeypatch.setattr(get_settings(), "cors_origins", ["https://dado.example"])
    assert back("https://dado.example") == "https://dado.example/entrar"
    assert api.post("/auth/organizador", headers=ORIGIN | {"Origin": "http://192.168.0.7:3001"}).json() == {
        "code": "UNKNOWN_ORIGIN"
    }


@pytest.mark.parametrize("status", [401, 429, 500])
def test_the_organizador_down_is_said_so(api, there, status: int) -> None:
    answer = there.consent(start(api), there.person("Ana"))
    there.status = status
    response = api.post("/auth/organizador/finish", json=answer)
    assert (response.status_code, response.json()) == (503, {"code": "ORGANIZADOR_UNAVAILABLE"})


def test_an_unreadable_identity_logs_nobody_in(api, there) -> None:
    answer = there.consent(start(api), there.person("Ana"))
    nonsense = httpx.MockTransport(lambda _: httpx.Response(200, json={"user_id": "7"}))
    api.app.state.organizador = Organizador("http://organizador", client_secret=SECRET, transport=nonsense)
    response = api.post("/auth/organizador/finish", json=answer)
    assert response.json() == {"code": "ORGANIZADOR_UNAVAILABLE"}


def test_two_first_logins_at_once_make_one_account(api, there) -> None:
    person, url = there.person("Ana"), start(api)
    answers = [there.consent(url, person) for _ in range(4)]
    mine = {"Cookie": f"battle_dice_login={api.cookies['battle_dice_login']}"}

    def finish(answer: dict[str, str]) -> str:
        return api.post("/auth/organizador/finish", json=answer, headers=mine).json()["user"]["id"]

    with ThreadPoolExecutor(4) as pool:
        assert len(set(pool.map(finish, answers))) == 1


def test_everyone_has_their_own_level(api, there) -> None:
    ana = enter(api, there, there.person("Ana", level=10))
    bia = enter(api, there, there.person("Bia", level=5))
    visitor = guest(api, "Visita")
    levels = [player.call("GET", "/progress")["level"] for player in (ana, bia, visitor)]
    assert levels == [10, 5, 0]
    assert api.get("/progress").json() == {"level": 0}

    seraphiel, alva = {"character": "seraphiel"}, {"character": "alva"}
    code = new_room(ana, **seraphiel)
    assert bia.error("POST", f"/rooms/{code}/join", seraphiel) == "CHARACTER_LOCKED"
    bia.call("POST", f"/rooms/{code}/join", alva)
    assert visitor.error("POST", f"/rooms/{code}/join", alva) == "CHARACTER_LOCKED"
    # A bot, or a party's table, follows the level of whoever sets it up.
    ana.call("POST", f"/rooms/{code}/bots", seraphiel)
    party = SETUP | {"characters": ["morwen", "seraphiel"]}
    assert bia.error("POST", "/parties", party) == "CHARACTER_LOCKED"
    ana.call("POST", "/parties", party)


def test_levels_are_asked_once_a_minute_and_survive_an_outage(api, there) -> None:
    person = there.person("Ana", level=7)
    ana = enter(api, there, person)
    asked = there.asked
    assert [ana.call("GET", "/progress")["level"] for _ in range(3)] == [7, 7, 7]
    assert there.asked == asked + 1
    known = api.app.state.organizador._known[uuid.UUID(person)]
    there.status, known.good_until = 503, 0
    assert ana.call("GET", "/progress") == {"level": 7}
    # Disconnected over there: back to what everyone has.
    there.status, known.good_until = None, 0
    del there.levels[person]
    assert ana.call("GET", "/progress") == {"level": 0}


def test_stale_levels_are_forgotten(api, there) -> None:
    ana = enter(api, there, there.person("Ana", level=7))
    ana.call("GET", "/progress")
    link = api.app.state.organizador
    fresh = dict(link._known)
    link._known |= {uuid.uuid4(): _Known() for _ in range(MAX_KNOWN)}
    assert ana.call("GET", "/progress") == {"level": 7}
    assert link._known == fresh


def test_linked_accounts_are_ranked(api, there) -> None:
    ana, bia = enter(api, there, there.person("Ana")), enter(api, there, there.person("Bia"))
    code = new_room(ana)
    bia.call("POST", f"/rooms/{code}/join", {"character": "monk"})
    bia.call("PATCH", f"/rooms/{code}/me", {"ready": True})
    ana.call("POST", f"/rooms/{code}/start")
    with open_screen(api, code) as screen:
        screen.join(token=ana.token)
        play_out(screen)
    assert {entry["name"] for entry in api.get("/ranking").json()} == {"Ana", "Bia"}


def test_names_are_cut_to_the_table() -> None:
    def named(display: str | None, username: str = "usuario") -> str:
        return table_name(Identity(user_id=uuid.uuid4(), username=username, display_name=display))

    assert named("Maximiliano de Habsburgo") == "Maximiliano de Habsb"
    assert named("  A\x00na ") == "Ana"
    assert named(None) == "usuario"
    assert named("x", "y") == "Jogador"
