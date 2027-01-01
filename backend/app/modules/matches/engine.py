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
    rules: int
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


class RulesChanged(AppError):
    """The engine was updated under a match: its state belongs to rules nobody runs any more."""

    def __init__(self) -> None:
        super().__init__(409, "RULES_CHANGED")


class RulesEngine:
    def __init__(self, base_url: str) -> None:
        self._http = httpx.AsyncClient(base_url=base_url, timeout=10)
        self._catalog: Catalog | None = None
        self._catalog_until = 0.0

    async def close(self) -> None:
        await self._http.aclose()

    async def check(self) -> None:
        """Raises when the service doesn't answer."""
        await self.call("GET", "/health")

    async def catalog(self) -> Catalog:
        if self._catalog is None or time.monotonic() >= self._catalog_until:
            raw = await self.call("GET", "/catalog")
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
        looks: list[str | None],
        seed: int,
        charged: bool,
    ) -> NewMatch:
        body = {
            "board": board,
            "characters": characters,
            "names": names,
            "teams": teams,
            "levels": levels,
            "looks": looks,
            "seed": seed,
            "chargedAbilities": charged,
        }
        raw = await self.call("POST", "/matches", body)
        return NewMatch(raw["rules"], raw["state"], raw["stats"], Status.read(raw["status"]), raw["players"])

    def at(self, rules: int | None) -> "MatchRules":
        return MatchRules(self, rules)

    async def call(self, method: str, path: str, body: Json | None = None, rules: int | None = None) -> Any:
        headers = {} if rules is None else {"X-Rules-Version": str(rules)}
        try:
            response = await self._http.request(method, path, json=body, headers=headers)
            if response.status_code == 409:
                raise RulesChanged
            response.raise_for_status()
            return response.json()
        except httpx.HTTPError as error:
            raise AppError(503, "ENGINE_UNAVAILABLE") from error


class MatchRules:
    """The engine for one match, which only goes on under the version it was dealt with (None: not known)."""

    def __init__(self, engine: RulesEngine, version: int | None) -> None:
        self._engine = engine
        self.version = version
        # Once refused, always refused: the match can only end.
        self.outdated = False

    async def apply(
        self, state: Json, stats: Json, command: Json, viewers: list[Viewer]
    ) -> Applied | Refused:
        raw = await self._ask(
            "/apply", {"state": state, "stats": stats, "command": command, "viewers": viewers}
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
        return Status.read(await self._ask("/status", {"state": state}))

    async def project(self, state: Json, events: list[Json], viewer: Viewer) -> Json:
        raw = await self._ask("/project", {"state": state, "events": events, "viewers": [viewer]})
        view: Json = raw["views"][0]
        return view

    async def bot_command(self, state: Json) -> Json | None:
        command: Json | None = (await self._ask("/bot", {"state": state}))["command"]
        return command

    async def timeout_command(self, state: Json) -> Json | None:
        command: Json | None = (await self._ask("/timeout", {"state": state}))["command"]
        return command

    async def _ask(self, path: str, body: Json) -> Any:
        try:
            return await self._engine.call("POST", path, body, self.version)
        except RulesChanged:
            self.outdated = True
            raise
