"""The rules, behind HTTP: the Node service in engine/ runs the same TypeScript the browser does."""

import time
from dataclasses import dataclass
from typing import Any

import httpx

from app.core.errors import AppError
from app.db.base import Json

# The seats sharing a screen, which shows the secrets of each; empty for whoever only watches.
type Viewer = tuple[str, ...]

# The engine may be rebuilt with a new character while the API keeps running.
CATALOG_SECONDS = 60


@dataclass(frozen=True)
class Status:
    finished: bool
    winner_id: str | None
    # The winner with their team.
    winner_ids: tuple[str, ...]
    waiting_for: str | None

    @classmethod
    def read(cls, raw: Json) -> "Status":
        return cls(raw["finished"], raw["winnerId"], tuple(raw["winnerIds"]), raw["waitingFor"])


@dataclass(frozen=True)
class Catalog:
    boards: frozenset[str]
    maps: frozenset[str]
    characters: frozenset[str]
    max_players: int
    unlock_levels: dict[str, int]


@dataclass(frozen=True)
class NewMatch:
    state: Json
    stats: Json
    status: Status
    players: list[Json]


@dataclass(frozen=True)
class Applied:
    state: Json
    events: list[Json]
    stats: Json
    status: Status
    animation_seconds: float
    views: dict[Viewer, Json]


@dataclass(frozen=True)
class Refused:
    code: str


class RulesEngine:
    def __init__(self, base_url: str) -> None:
        self._http = httpx.AsyncClient(base_url=base_url, timeout=10)
        self._catalog: Catalog | None = None
        self._catalog_until = 0.0

    async def close(self) -> None:
        await self._http.aclose()

    async def check(self) -> None:
        """Raises when the service doesn't answer."""
        await self._call("GET", "/health")

    async def catalog(self) -> Catalog:
        if self._catalog is None or time.monotonic() >= self._catalog_until:
            raw = await self._call("GET", "/catalog")
            self._catalog = Catalog(
                boards=frozenset(raw["boards"]),
                maps=frozenset(raw["maps"]),
                characters=frozenset(raw["characters"]),
                max_players=raw["maxPlayers"],
                unlock_levels=raw["unlockLevels"],
            )
            self._catalog_until = time.monotonic() + CATALOG_SECONDS
        return self._catalog

    async def new_match(
        self,
        board: str,
        characters: list[str],
        names: list[str | None],
        teams: list[int | None],
        levels: list[int | None],
        seed: int,
        charged: bool,
    ) -> NewMatch:
        body = {
            "board": board,
            "characters": characters,
            "names": names,
            "teams": teams,
            "levels": levels,
            "seed": seed,
            "chargedAbilities": charged,
        }
        raw = await self._call("POST", "/matches", body)
        return NewMatch(raw["state"], raw["stats"], Status.read(raw["status"]), raw["players"])

    async def apply(
        self, state: Json, stats: Json, command: Json, viewers: list[Viewer]
    ) -> Applied | Refused:
        raw = await self._call(
            "POST", "/apply", {"state": state, "stats": stats, "command": command, "viewers": viewers}
        )
        if not raw["ok"]:
            return Refused(raw["code"])
        return Applied(
            state=raw["state"],
            events=raw["events"],
            stats=raw["stats"],
            status=Status.read(raw["status"]),
            animation_seconds=raw["animationMs"] / 1000,
            views={tuple(view["viewer"]): view for view in raw["views"]},
        )

    async def status(self, state: Json) -> Status:
        return Status.read(await self._call("POST", "/status", {"state": state}))

    async def project(self, state: Json, events: list[Json], viewer: Viewer) -> Json:
        raw = await self._call("POST", "/project", {"state": state, "events": events, "viewers": [viewer]})
        view: Json = raw["views"][0]
        return view

    async def bot_command(self, state: Json) -> Json | None:
        command: Json | None = (await self._call("POST", "/bot", {"state": state}))["command"]
        return command

    async def timeout_command(self, state: Json) -> Json | None:
        command: Json | None = (await self._call("POST", "/timeout", {"state": state}))["command"]
        return command

    async def _call(self, method: str, path: str, body: Json | None = None) -> Any:
        try:
            response = await self._http.request(method, path, json=body)
            response.raise_for_status()
            return response.json()
        except httpx.HTTPError as error:
            raise AppError(503, "ENGINE_UNAVAILABLE") from error
