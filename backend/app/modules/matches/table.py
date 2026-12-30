"""Who is at a match: its seats, the screens open on it, and who holds what."""

import asyncio
import uuid
from collections.abc import Iterable
from dataclasses import dataclass, field

from app.db.base import Json
from app.modules.matches.connection import Connection
from app.modules.rooms.models import RoomKind

BOT_NAME = "Bot"


def loop_time() -> float:
    return asyncio.get_running_loop().time()


@dataclass
class Seat:
    player_id: str
    name: str
    character: str
    user_id: uuid.UUID | None
    is_bot: bool
    left: bool
    team: int | None = None
    # The account whose screen a friend plays on.
    companion_of: uuid.UUID | None = None
    # A match just loaded has everyone out.
    dropped_at: float = field(default_factory=loop_time)


class Table:
    def __init__(self, kind: RoomKind, seats: Iterable[Seat]) -> None:
        self.kind = kind
        self.seats = list(seats)
        self.connections: set[Connection] = set()
        self.empty_since = loop_time()

    @property
    def watched(self) -> bool:
        """Someone the match goes on for: any screen at a party, a player's own online."""
        if self.kind is RoomKind.party:
            return bool(self.connections)
        return any(connection.seat for connection in self.connections)

    @property
    def given_up(self) -> bool:
        """Every player walked out, so nobody is coming back."""
        return self.kind is RoomKind.online and all(seat.user_id is None or seat.left for seat in self.seats)

    def seat(self, player_id: str | None) -> Seat | None:
        return next((seat for seat in self.seats if seat.player_id == player_id), None)

    def seat_of(self, user_id: uuid.UUID) -> Seat | None:
        return next((seat for seat in self.seats if seat.user_id == user_id and not seat.left), None)

    def company(self, seat: Seat) -> list[Seat]:
        """The seat, then the friends on its account's screen."""
        friends = [s for s in self.seats if seat.user_id and s.companion_of == seat.user_id and not s.left]
        return [seat, *friends]

    def holder(self, seat: Seat) -> Connection | None:
        return next((c for c in self.connections if seat.player_id in c.seats), None)

    def seat_for(self, connection: Connection, wanted: str | None) -> Seat | str:
        """The seat a screen may take, or the refusal. Online it goes by account; at a party, first come."""
        if self.kind is RoomKind.online:
            if connection.user_id is None:
                return "UNAUTHORIZED"
            return self.seat_of(connection.user_id) or "UNKNOWN_SEAT"
        free = [seat for seat in self.seats if self._is_free(seat, connection)]
        if wanted is None:
            return free[0] if free else "ROOM_FULL"
        seat = self.seat(wanted)
        if seat is None:
            return "UNKNOWN_SEAT"
        return seat if seat in free else "SEAT_TAKEN"

    def _is_free(self, seat: Seat, connection: Connection) -> bool:
        holder = self.holder(seat)
        return not seat.is_bot and (holder is None or holder.client_id == connection.client_id)

    def sit(self, connection: Connection, seat: Seat | None, name: str | None) -> None:
        """Opens a screen on the match; without a seat it only watches."""
        if seat:
            # The same player on another tab or a reconnection: the newest screen keeps the seat.
            self.release(seat)
        connection.seats = tuple(s.player_id for s in self.company(seat)) if seat else ()
        connection.name = seat.name if seat and self.kind is RoomKind.online else name
        connection.joined_at = loop_time()
        self.connections.add(connection)

    def release(self, seat: Seat) -> None:
        """Whoever holds the seat is told it isn't theirs anymore."""
        if holder := self.holder(seat):
            holder.send({"type": "closed", "reason": "SEAT_RELEASED"})
            holder.close()
            self.drop(holder)

    def drop(self, connection: Connection) -> None:
        """Every way out goes through here, so the clock knows since when a seat or the table is empty."""
        self.connections.discard(connection)
        for seat in self.seats:
            if seat.player_id in connection.seats:
                seat.dropped_at = loop_time()
        if not self.watched:
            self.empty_since = loop_time()

    def announce(self) -> None:
        """Tells every screen who is there."""
        presence: Json = {
            "type": "presence",
            "seats": [self._presence(seat) for seat in self.seats],
            "spectators": sum(connection.seat is None for connection in self.connections),
        }
        for connection in self.connections:
            connection.send(presence)

    def _presence(self, seat: Seat) -> Json:
        holder = self.holder(seat)
        entry: Json = {
            "playerId": seat.player_id,
            "playerName": seat.name,
            "controllerName": (holder.name or seat.name) if holder else None,
            "character": seat.character,
        }
        if seat.team is not None:
            entry["team"] = seat.team
        return entry | {"controllerName": BOT_NAME, "computer": True} if seat.is_bot else entry
