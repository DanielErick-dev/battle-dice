import asyncio
import contextlib
import json
import math
import uuid

from fastapi import WebSocket, WebSocketDisconnect

from app.db.base import Json

# A screen this far behind is gone or frozen: it is dropped and catches up by joining again.
MAX_WAITING = 200


class Connection:
    """One screen's socket. Messages wait in its own queue, so a slow phone never holds the match up."""

    def __init__(self) -> None:
        self.client_id = ""
        self.user_id: uuid.UUID | None = None
        # The players on this screen, its account's first; none for whoever only watches.
        self.seats: tuple[str, ...] = ()
        self.name: str | None = None
        # The board is on screen, so its player can see their turn.
        self.ready = False
        self.joined_at = 0.0
        self.emoted_at = -math.inf
        self._outbox: asyncio.Queue[str | None] = asyncio.Queue()
        self._closing = False

    @property
    def seat(self) -> str | None:
        return self.seats[0] if self.seats else None

    def send(self, message: Json) -> None:
        if self._closing:
            return
        if self._outbox.qsize() >= MAX_WAITING:
            return self.close()
        self._outbox.put_nowait(json.dumps({**message, "to": self.client_id}, separators=(",", ":")))

    def close(self) -> None:
        """Hangs up once what was already sent has gone out."""
        if not self._closing:
            self._closing = True
            self._outbox.put_nowait(None)

    async def pump(self, socket: WebSocket) -> None:
        with contextlib.suppress(WebSocketDisconnect, RuntimeError):
            while (message := await self._outbox.get()) is not None:
                await socket.send_text(message)
            await socket.close()
