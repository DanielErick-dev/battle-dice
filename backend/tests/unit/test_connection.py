import asyncio
import json

from fastapi import WebSocketDisconnect

from app.modules.matches.connection import MAX_WAITING, Connection


class FakeSocket:
    def __init__(self, *, gone: bool = False) -> None:
        self.gone = gone
        self.sent: list[dict] = []
        self.closed = False

    async def send_text(self, text: str) -> None:
        if self.gone:
            raise WebSocketDisconnect
        self.sent.append(json.loads(text))

    async def close(self) -> None:
        self.closed = True


def pumped(connection: Connection, socket: FakeSocket) -> FakeSocket:
    asyncio.run(asyncio.wait_for(connection.pump(socket), 1))
    return socket


def test_what_was_sent_goes_out_in_order_before_the_line_is_cut() -> None:
    screen = Connection()
    screen.client_id = "tab"
    screen.send({"type": "first"})
    screen.send({"type": "second"})
    screen.close()
    screen.close()
    screen.send({"type": "too late"})
    socket = pumped(screen, FakeSocket())
    assert socket.sent == [{"type": "first", "to": "tab"}, {"type": "second", "to": "tab"}]
    assert socket.closed


def test_a_screen_that_vanished_ends_quietly() -> None:
    screen = Connection()
    screen.send({"type": "first"})
    assert not pumped(screen, FakeSocket(gone=True)).closed


def test_a_screen_that_stops_listening_is_let_go() -> None:
    frozen = Connection()
    for number in range(MAX_WAITING + 5):
        frozen.send({"type": "update", "seq": number})
    assert len(pumped(frozen, FakeSocket()).sent) == MAX_WAITING
