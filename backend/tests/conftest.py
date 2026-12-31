"""Real Postgres, the real rules engine and real WebSockets: what the tests prove is what the game does."""

import os
import shutil
import socket
import subprocess
import time
from collections.abc import Callable, Iterator
from contextlib import AbstractContextManager, contextmanager
from pathlib import Path

import httpx
import psycopg
import pytest
from fastapi.testclient import TestClient

ENGINE = Path(__file__).parents[2] / "engine" / "dist" / "server.mjs"
SERVER = os.environ.get("TEST_POSTGRES", "postgresql://battledice:battledice@localhost:5433")
# A suffix of its own lets parts of the suite run side by side.
DATABASE = "battledice_test" + os.environ.get("TEST_DATABASE_SUFFIX", "")


def _free_port() -> int:
    with socket.socket() as probe:
        probe.bind(("127.0.0.1", 0))
        return int(probe.getsockname()[1])


ENGINE_PORT = _free_port()

# Set before anything imports the settings. Time is squeezed: no animation, bots answer at once.
os.environ |= {
    "BATTLE_DICE_DATABASE_URL": f"{SERVER.replace('postgresql', 'postgresql+psycopg', 1)}/{DATABASE}",
    "BATTLE_DICE_ENGINE_URL": f"http://127.0.0.1:{ENGINE_PORT}",
    "BATTLE_DICE_ANIMATION_SCALE": "0",
    "BATTLE_DICE_BOT_THINK_SECONDS": "0",
    "BATTLE_DICE_OPENING_SECONDS": "0",
    "BATTLE_DICE_RECONNECT_SECONDS": "0.3",
    # Whole matches are played in a blink.
    "BATTLE_DICE_MESSAGES_PER_TEN_SECONDS": "1000000",
    # A developer's .env may hold the real link.
    "BATTLE_DICE_ORGANIZADOR_URL": "",
    "BATTLE_DICE_ORGANIZADOR_TOKEN": "",
    "BATTLE_DICE_ORGANIZADOR_CLIENT_SECRET": "",
}


@pytest.fixture(scope="session", autouse=True)
def engine() -> Iterator[None]:
    node = shutil.which("node")
    if not ENGINE.exists() or node is None:
        pytest.exit("Build the rules engine first: cd engine && npm ci && npm run build", 1)
    process = subprocess.Popen([node, str(ENGINE)], env={**os.environ, "PORT": str(ENGINE_PORT)})
    for _ in range(100):
        try:
            httpx.get(f"http://127.0.0.1:{ENGINE_PORT}/health")
            break
        except httpx.TransportError:
            time.sleep(0.05)
    yield
    process.terminate()
    process.wait()


@pytest.fixture(scope="session", autouse=True)
def database() -> None:
    from alembic import command
    from alembic.config import Config

    with psycopg.connect(f"{SERVER}/battledice", autocommit=True) as connection:
        connection.execute(f"DROP DATABASE IF EXISTS {DATABASE} WITH (FORCE)")
        connection.execute(f"CREATE DATABASE {DATABASE}")
    # The migrations themselves, so a model without one fails here.
    config = Config(str(Path(__file__).parents[1] / "alembic.ini"))
    command.upgrade(config, "head")
    command.check(config)


@pytest.fixture
def api() -> Iterator[TestClient]:
    from app.main import create_app
    from app.modules.auth.router import failed_logins, new_accounts, organizador_logins
    from app.modules.friends.router import requests as friend_requests

    failed_logins.clear()
    friend_requests.clear()
    new_accounts.clear()
    organizador_logins.clear()
    with psycopg.connect(f"{SERVER}/{DATABASE}", autocommit=True) as connection:
        connection.execute("TRUNCATE users CASCADE")
    with TestClient(create_app()) as client:
        yield client


@pytest.fixture
def db() -> Iterator[psycopg.Connection]:
    with psycopg.connect(f"{SERVER}/{DATABASE}", autocommit=True) as connection:
        yield connection


@pytest.fixture
def tune(monkeypatch: pytest.MonkeyPatch) -> Callable[..., None]:
    """Changes settings for one test, even with the server already running."""
    from app.core.config import get_settings

    def change(**values: object) -> None:
        for name, value in values.items():
            monkeypatch.setattr(get_settings(), name, value)

    return change


@pytest.fixture
def engine_down(api: TestClient) -> Callable[[], AbstractContextManager[None]]:
    """While inside it, the API can't reach the rules."""

    @contextmanager
    def cut() -> Iterator[None]:
        rules = api.app.state.engine
        working, rules._http = rules._http, httpx.AsyncClient(base_url="http://127.0.0.1:9", timeout=1)
        try:
            yield
        finally:
            rules._http = working

    return cut
