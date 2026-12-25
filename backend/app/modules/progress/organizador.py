"""The Organizador, the to-do app: people log in with their account there, and its level opens characters."""

import asyncio
import logging
import time
import uuid
from dataclasses import dataclass, field

import httpx
from pydantic import BaseModel, Field, ValidationError

from app.core.errors import AppError

log = logging.getLogger(__name__)

# How long an answer is good for: a task just finished shows up within this time.
LEVEL_SECONDS = 60
# Levels kept in memory before the stale ones are dropped.
MAX_KNOWN = 5000


class _Progress(BaseModel):
    level: int = Field(ge=0)


class Identity(BaseModel):
    """Who the Organizador says has just logged in."""

    user_id: uuid.UUID
    username: str
    display_name: str | None = None


@dataclass
class _Known:
    """Nothing opens on a guess: until the first answer, the level is the lowest."""

    level: int = 0
    good_until: float = 0
    asking: asyncio.Lock = field(default_factory=asyncio.Lock)


class Organizador:
    """
    With a client secret, everyone logs in there and has their own level. With only the owner's token, the
    owner's level counts for everyone. With neither, nothing is locked.
    """

    def __init__(
        self,
        base_url: str,
        *,
        token: str = "",
        client_secret: str = "",
        transport: httpx.AsyncBaseTransport | None = None,
    ) -> None:
        self.base_url = base_url.rstrip("/")
        self.has_login = bool(base_url and client_secret)
        self.linked = self.has_login or bool(base_url and token)
        self._http = httpx.AsyncClient(
            base_url=self.base_url,
            headers={"Authorization": f"Bearer {client_secret or token}"} if self.linked else {},
            timeout=5,
            transport=transport,
        )
        self._known: dict[uuid.UUID | None, _Known] = {}

    async def close(self) -> None:
        await self._http.aclose()

    async def level(self, account: uuid.UUID | None) -> int | None:
        """The last level known of that account, even with the Organizador down; None: nothing is locked."""
        if not self.linked:
            return None
        if not self.has_login:
            return await self._level_at(None, "/api/integrations/progress")
        if account is None:
            return 0
        return await self._level_at(account, f"/api/integrations/battle-dice/users/{account}/progress")

    async def identify(self, code: str, redirect_uri: str, verifier: str) -> Identity:
        """Trades the one-use code the browser came back with for who the person is."""
        body = {"code": code, "redirect_uri": redirect_uri, "code_verifier": verifier}
        try:
            response = await self._http.post("/api/integrations/battle-dice/token", json=body)
            response.raise_for_status()
            return Identity.model_validate_json(response.content)
        except httpx.HTTPStatusError as error:
            status = error.response.status_code
            log.error("The Organizador refused a login: HTTP %s", status)
            if status in (400, 404, 410, 422):
                raise AppError(400, "LOGIN_EXPIRED") from error
            raise AppError(503, "ORGANIZADOR_UNAVAILABLE") from error
        except (httpx.HTTPError, ValidationError) as error:
            log.error("Could not log in through the Organizador: %s", type(error).__name__)
            raise AppError(503, "ORGANIZADOR_UNAVAILABLE") from error

    async def _level_at(self, account: uuid.UUID | None, path: str) -> int:
        if len(self._known) > MAX_KNOWN:
            self._drop_stale()
        known = self._known.setdefault(account, _Known())
        async with known.asking:
            if time.monotonic() >= known.good_until:
                await self._refresh(known, path)
                known.good_until = time.monotonic() + LEVEL_SECONDS
        return known.level

    async def _refresh(self, known: _Known, path: str) -> None:
        try:
            response = await self._http.get(path)
            if response.status_code == 404 and self.has_login:
                # They disconnected the game over there.
                known.level = 0
                return
            response.raise_for_status()
            known.level = _Progress.model_validate_json(response.content).level
        except httpx.HTTPStatusError as error:
            log.error("The Organizador refused to tell the level: HTTP %s", error.response.status_code)
        except (httpx.HTTPError, ValidationError) as error:
            log.error("Could not read the level from the Organizador: %s", type(error).__name__)

    def _drop_stale(self) -> None:
        current = time.monotonic()
        self._known = {
            account: known
            for account, known in self._known.items()
            if known.good_until > current or known.asking.locked()
        }
