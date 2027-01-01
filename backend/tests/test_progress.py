"""Locked characters with only the owner's token set: their level in the Organizador counts for everyone."""

from collections.abc import Callable, Iterator

import httpx
import pytest
from fastapi.testclient import TestClient

from app.core.config import Settings
from app.modules.progress.organizador import Organizador
from tests.helpers import guest, new_room

SETUP = {"board": "training", "map": "island"}


def linked_to(fake: "FakeOrganizador") -> Organizador:
    return Organizador("http://organizador", token="secret", transport=httpx.MockTransport(fake))


class FakeOrganizador:
    """Answers as the real one will; `level` and `status` change during a test."""

    def __init__(self) -> None:
        self.level: object = 5
        self.status = 200
        self.asked: list[httpx.Request] = []

    def __call__(self, request: httpx.Request) -> httpx.Response:
        self.asked.append(request)
        return httpx.Response(self.status, json={"username": "dono", "level": self.level, "xp": 500})


@pytest.fixture
def owner(api: TestClient) -> Iterator[FakeOrganizador]:
    fake = FakeOrganizador()
    api.app.state.organizador = linked_to(fake)
    yield fake


@pytest.fixture
def a_minute_later(api: TestClient) -> Callable[[], None]:
    def forget() -> None:
        api.app.state.organizador._known[None].good_until = 0

    return forget


def test_without_the_organizador_nothing_is_locked(api: TestClient) -> None:
    assert api.get("/progress").json() == {"level": None}
    guest(api, "Ana").call("POST", "/rooms", SETUP | {"character": "seraphiel"})


def test_the_owners_level_is_everyones(api: TestClient, owner: FakeOrganizador) -> None:
    # Nobody has to be logged in, and nothing but the level comes out.
    assert api.get("/progress").json() == {"level": 5}
    (request,) = owner.asked
    assert request.url.path == "/api/integrations/progress"
    assert request.headers["authorization"] == "Bearer secret"


def test_a_locked_character_is_refused_everywhere(api: TestClient, owner: FakeOrganizador) -> None:
    ana, bia = guest(api, "Ana"), guest(api, "Bia")
    locked = {"character": "seraphiel"}
    assert ana.error("POST", "/rooms", SETUP | locked) == "CHARACTER_LOCKED"
    code = new_room(ana)
    assert bia.error("POST", f"/rooms/{code}/join", locked) == "CHARACTER_LOCKED"
    assert ana.error("PATCH", f"/rooms/{code}/me", locked) == "CHARACTER_LOCKED"
    assert ana.error("POST", f"/rooms/{code}/bots", locked) == "CHARACTER_LOCKED"
    room = ana.call("POST", f"/rooms/{code}/bots", {"character": "alva"})
    bot = room["seats"][1]["id"]
    assert ana.error("PATCH", f"/rooms/{code}/bots/{bot}", locked) == "CHARACTER_LOCKED"
    party = SETUP | {"characters": ["morwen", "seraphiel"]}
    assert ana.error("POST", "/parties", party) == "CHARACTER_LOCKED"


def test_a_lock_never_takes_away_what_was_already_open(api: TestClient, owner: FakeOrganizador) -> None:
    owner.level = 10
    ana, bia = guest(api, "Ana"), guest(api, "Bia")
    party = SETUP | {"characters": ["morwen", "seraphiel"], "code": "TWTW"}
    ana.call("POST", "/parties", party)
    code = new_room(ana)
    bia.call("POST", f"/rooms/{code}/join", {"character": "seraphiel"})
    # The server came back while the Organizador was down: no level is known.
    owner.status = 503
    api.app.state.organizador = linked_to(owner)
    assert ana.call("POST", "/parties", party)["code"] == "TWTW"
    assert bia.call("POST", f"/rooms/{code}/join", {"character": "seraphiel"})["code"] == code
    # A different table is a new one, and the one being played survives the refusal.
    assert ana.error("POST", "/parties", party | {"characters": ["seraphiel"]}) == "CHARACTER_LOCKED"
    assert ana.call("POST", "/parties", party)["code"] == "TWTW"


def test_leveling_up_opens_the_character(api: TestClient, owner: FakeOrganizador, a_minute_later) -> None:
    ana = guest(api, "Ana")
    owner.level = 9
    assert ana.error("POST", "/rooms", SETUP | {"character": "seraphiel"}) == "CHARACTER_LOCKED"
    owner.level = 10
    assert ana.error("POST", "/rooms", SETUP | {"character": "seraphiel"}) == "CHARACTER_LOCKED"
    assert len(owner.asked) == 1
    a_minute_later()
    ana.call("POST", "/rooms", SETUP | {"character": "seraphiel"})


@pytest.mark.parametrize(("status", "level"), [(500, 5), (401, 5), (302, 5), (200, "many"), (200, -1)])
def test_a_bad_answer_keeps_the_last_level(
    api: TestClient, owner: FakeOrganizador, a_minute_later, status: int, level: object
) -> None:
    assert api.get("/progress").json() == {"level": 5}
    owner.status, owner.level = status, level
    a_minute_later()
    assert api.get("/progress").json() == {"level": 5}


def test_never_having_answered_opens_nothing(api: TestClient, owner: FakeOrganizador) -> None:
    owner.status = 503
    assert api.get("/progress").json() == {"level": 0}
    # Down, it isn't asked again at every click.
    api.get("/progress")
    assert len(owner.asked) == 1
    new_room(guest(api, "Ana"))


def test_half_a_link_is_a_mistake() -> None:
    halves = (
        {"organizador_url": "http://x"},
        {"organizador_token": "x"},
        {"organizador_client_secret": "x" * 32},
    )
    for half in halves:
        with pytest.raises(ValueError, match="Set both"):
            Settings(**half)
    with pytest.raises(ValueError, match="32"):
        Settings(organizador_url="http://x", organizador_client_secret="short")
    whole = Settings(
        organizador_url="http://x", organizador_token="hush", organizador_client_secret="hush" * 8
    )
    assert "hush" not in repr(whole)


def test_the_host_level_opens_the_cards_of_bots_and_guests_have_their_own(
    api: TestClient, owner: FakeOrganizador, monkeypatch: pytest.MonkeyPatch
) -> None:
    dealt: list[object] = []
    deal = api.app.state.engine.new_match

    async def spy(board, characters, names, teams, levels, looks, **rest):  # type: ignore[no-untyped-def]
        dealt.append(levels)
        return await deal(board, characters, names, teams, levels, looks, **rest)

    monkeypatch.setattr(api.app.state.engine, "new_match", spy)
    guest(api, "Ana").call("POST", "/parties", SETUP | {"characters": ["morwen", "monk"], "bots": [1]})
    assert dealt == [[5, 5]]
