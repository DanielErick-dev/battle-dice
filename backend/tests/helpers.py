import time
from collections.abc import Callable
from contextlib import AbstractContextManager
from dataclasses import dataclass
from typing import Any

from fastapi.testclient import TestClient
from starlette.testclient import WebSocketTestSession

type Json = dict[str, Any]

PASSWORD = "correct horse battery"


@dataclass
class Player:
    """A logged-in person, calling the API with their own token."""

    api: TestClient
    name: str
    token: str

    def call(self, method: str, path: str, body: Any = None, *, status: int | None = None) -> Any:
        response = self.api.request(
            method, path, json=body, headers={"Authorization": f"Bearer {self.token}"}
        )
        if status is None:
            assert response.is_success, response.text
        else:
            assert response.status_code == status, response.text
        return response.json() if response.content else None

    def error(self, method: str, path: str, body: Any = None) -> str:
        response = self.api.request(
            method, path, json=body, headers={"Authorization": f"Bearer {self.token}"}
        )
        assert not response.is_success, response.text
        return response.json()["code"]


def guest(api: TestClient, name: str) -> Player:
    body = api.post("/auth/guest", json={"name": name}).json()
    return Player(api, name, body["access_token"])


def account(api: TestClient, name: str) -> Player:
    data = {"name": name, "email": f"{name.lower()}@example.com", "password": PASSWORD}
    response = api.post("/auth/register", json=data)
    assert response.status_code == 201, response.text
    return Player(api, name, response.json()["access_token"])


def new_room(host: Player, **changes: Any) -> str:
    body = {"board": "training", "map": "island", "character": "morwen", **changes}
    return host.call("POST", "/rooms", body)["code"]


def start_duel(api: TestClient, *, people: int = 2) -> tuple[str, list[Player]]:
    """A match under way between `people` accounts."""
    players = [account(api, name) for name in ("Ana", "Bia", "Caio")[:people]]
    code = new_room(players[0])
    for player in players[1:]:
        player.call("POST", f"/rooms/{code}/join", {"character": "archer"})
        player.call("PATCH", f"/rooms/{code}/me", {"ready": True})
    if people == 1:
        players[0].call("POST", f"/rooms/{code}/bots", {"character": "archer"})
    players[0].call("POST", f"/rooms/{code}/start")
    return code, players


class Screen:
    """One end of a room's WebSocket, speaking the contract."""

    def __init__(self, socket: WebSocketTestSession, client_id: str) -> None:
        self.socket = socket
        self.client_id = client_id
        self.requests = 0
        self.snapshot: Json = {}
        self.state: Json = {}
        self.seat: str | None = None
        self.seq = -1
        self.presence: Json = {}

    def send(self, message: Json) -> None:
        self.socket.send_json({**message, "clientId": self.client_id})

    def read(self) -> Json:
        message = self.socket.receive_json()
        assert message["to"] == self.client_id
        match message["type"]:
            case "snapshot" | "update":
                self.state, self.seq = message["state"], message["seq"]
                if message["type"] == "snapshot":
                    self.snapshot, self.seat = message, message["localPlayerId"]
            case "presence":
                self.presence = message
        return message

    def until(self, kind: str) -> Json:
        while (message := self.read())["type"] != kind:
            pass
        return message

    def until_closed(self) -> bool:
        """Reads whatever was already on its way, up to the server hanging up."""
        while self.socket.receive()["type"] != "websocket.close":
            pass
        return True

    def join(self, role: str = "player", **extra: Any) -> Json:
        self.send({"type": "join", "role": role, **extra})
        return self.read()

    def ready(self) -> None:
        """The board has loaded: this player's time may run."""
        self.send({"type": "ready"})

    def play(self, command: Json) -> Json:
        self.requests += 1
        self.send({"type": "command", "requestId": self.requests, "command": command})
        result = self.until("commandResult")
        assert result["requestId"] == self.requests
        return result["result"]

    def roll(self) -> Json:
        return self.play({"type": "rollDice", "playerId": self.seat})


class open_screen(AbstractContextManager[Screen]):
    def __init__(self, api: TestClient, code: str, client_id: str = "tab") -> None:
        self._session = api.websocket_connect(f"/ws/salas/{code}?lado=controle")
        self._client_id = client_id

    def __enter__(self) -> Screen:
        return Screen(self._session.__enter__(), self._client_id)

    def __exit__(self, *error: Any) -> None:
        self._session.__exit__(*error)


def answer_prompt(screen: Screen) -> bool:
    """Answers what the rules ask of this screen's player; False when nothing is asked."""
    prompt = screen.state.get("pendingDiscard")
    if prompt and prompt["playerId"] == screen.seat:
        screen.play({"type": "discardCard", "playerId": screen.seat, "cardUid": prompt["drawn"]["uid"]})
        return True
    if (omen := screen.state.get("pendingOmen")) and omen["playerId"] == screen.seat:
        # The Voodoo Doll stays in her pocket: she takes the harm herself.
        assert screen.play({"type": "answerOmen", "playerId": screen.seat})["ok"]
        return True
    return False


def play_out(screen: Screen) -> None:
    """One person rolling, letting the clock answer any other prompt, until someone wins."""
    while screen.state["status"] != "finished":
        if screen.roll()["ok"]:
            continue
        if not answer_prompt(screen) and screen.state["status"] != "finished":
            screen.read()


def wait_for(condition: Callable[[], bool], seconds: float = 3) -> None:
    deadline = time.monotonic() + seconds
    while not condition():
        assert time.monotonic() < deadline, "It never happened"
        time.sleep(0.02)
