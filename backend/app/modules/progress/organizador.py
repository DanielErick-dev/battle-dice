"""The level in the Organizador, the to-do app: the owner's finished tasks open characters for everyone."""

import asyncio
import logging
import time

import httpx
from pydantic import BaseModel, Field, ValidationError

log = logging.getLogger(__name__)

# How long an answer is good for: a task just finished shows up within this time.
LEVEL_SECONDS = 60


class _Answer(BaseModel):
    level: int = Field(ge=0)


class Organizador:
    def __init__(self, base_url: str, token: str, transport: httpx.AsyncBaseTransport | None = None) -> None:
        self.linked = bool(base_url and token)
        self._http = httpx.AsyncClient(
            base_url=base_url,
            headers={"Authorization": f"Bearer {token}"} if token else {},
            timeout=5,
            transport=transport,
        )
        # Nothing opens on a guess: until the first answer, the level is the lowest.
        self._level = 0
        self._good_until = 0.0
        self._asking = asyncio.Lock()

    async def close(self) -> None:
        await self._http.aclose()

    async def level(self) -> int | None:
        """The last level known, even with the Organizador down; None (nothing locked) when not linked."""
        if not self.linked:
            return None
        async with self._asking:
            if time.monotonic() >= self._good_until:
                await self._refresh()
                self._good_until = time.monotonic() + LEVEL_SECONDS
        return self._level

    async def _refresh(self) -> None:
        try:
            response = await self._http.get("/api/integrations/progress")
            response.raise_for_status()
            self._level = _Answer.model_validate_json(response.content).level
        except httpx.HTTPStatusError as error:
            log.error("The Organizador refused to tell the level: HTTP %s", error.response.status_code)
        except (httpx.HTTPError, ValidationError) as error:
            log.error("Could not read the level from the Organizador: %s", type(error).__name__)
