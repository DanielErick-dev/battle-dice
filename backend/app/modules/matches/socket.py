"""The room's WebSocket: the party protocol of contracts/, with the server as host."""

import asyncio
import json
import logging

from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from pydantic import ValidationError

from app.contracts.game import (
    CommandMessage,
    ControllerMessage,
    EmoteMessage,
    JoinMessage,
    LeaveMessage,
    ReadyMessage,
    ResyncMessage,
)
from app.core.config import get_settings
from app.core.errors import AppError
from app.core.rate_limit import RateLimit
from app.core.security import read_access_token
from app.db.base import Json
from app.modules.matches.connection import Connection
from app.modules.matches.hub import MatchHub
from app.modules.matches.live import LiveMatch

log = logging.getLogger(__name__)
router = APIRouter()

JOIN_SECONDS = 15

type ControllerBody = (
    JoinMessage | CommandMessage | ResyncMessage | ReadyMessage | EmoteMessage | LeaveMessage
)


@router.websocket("/ws/salas/{code}")
async def room_socket(socket: WebSocket, code: str) -> None:
    await socket.accept()
    connection = Connection()
    pace = RateLimit(limit=get_settings().messages_per_ten_seconds, seconds=10)
    pump = asyncio.create_task(connection.pump(socket))
    live: LiveMatch | None = None
    try:
        # A socket that never says who it is doesn't get to stay open.
        async with asyncio.timeout(JOIN_SECONDS):
            live = await _join(socket, connection, code.upper())
        while live:
            text = await socket.receive_text()
            pace.take(code)
            await _handle(live, connection, text)
    except (WebSocketDisconnect, TimeoutError, _Hangup):
        pass
    except AppError as error:
        # The rules are out of reach, or it sends too much: the screen hears
        # the line drop and tries again by itself.
        log.error("Hung up on a screen of room %s: %s", code, error.code)
    finally:
        if live:
            live.leave(connection)
        connection.close()
        await pump


class _Hangup(Exception):
    """The screen said goodbye, or said something that isn't in the contract."""


async def _join(socket: WebSocket, connection: Connection, code: str) -> LiveMatch | None:
    message, _ = _read(await socket.receive_text())
    if not isinstance(message, JoinMessage):
        raise _Hangup
    connection.client_id = message.client_id
    connection.user_id = read_access_token(message.token) if message.token else None
    hub: MatchHub = socket.app.state.hub
    live = await hub.get(code)
    refusal = (
        await live.join(connection, message.role.value, message.seat, message.name)
        if live
        else "UNKNOWN_ROOM"
    )
    if refusal is None:
        return live
    connection.send({"type": "joinRefused", "reason": refusal})
    return None


async def _handle(live: LiveMatch, connection: Connection, text: str) -> None:
    message, raw = _read(text)
    match message:
        case CommandMessage():
            # The raw command goes on: validated above, and already in the rules' own spelling.
            await live.command(connection, message.request_id, raw["command"])
        case ResyncMessage():
            await live.resync(connection, message.since_seq)
        case ReadyMessage():
            live.ready(connection)
        case EmoteMessage():
            live.emote(connection, message.emote.value, message.player_id)
        case LeaveMessage():
            raise _Hangup


def _read(text: str) -> tuple[ControllerBody, Json]:
    try:
        # Strict: a "5" where a number goes would pass here and reach the rules as text.
        return ControllerMessage.model_validate_json(text, strict=True).root, json.loads(text)
    except (ValueError, ValidationError) as error:
        raise _Hangup from error
