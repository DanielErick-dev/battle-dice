"""Which team each seat of a lobby is in. Whether the teams are fair is asked only when the match starts."""

import uuid

from app.core.errors import AppError
from app.modules.rooms.models import Room, RoomSeat


def capacity(room: Room, max_players: int) -> int:
    """Seats the room has: whole teams only."""
    return max_players - max_players % room.team_size if room.team_size else max_players


def seat_down(room: Room, seat: RoomSeat, max_players: int) -> None:
    """Puts a new seat in the emptiest of two teams, or in the first with room past them."""
    if not room.team_size:
        seat.team = None
        return
    sizes = _sizes(room, max_players, but=seat)
    # Friends on one screen see each other's cards, so they start on the same side if it has room.
    beside = next((s.team for s in room.seats if s.user_id and s.user_id == seat.companion_of), None)
    if beside is not None and sizes[beside] < room.team_size:
        seat.team = beside
        return
    first_two = sorted(range(2), key=lambda team: sizes[team])
    seat.team = next(team for team in [*first_two, *range(2, len(sizes))] if sizes[team] < room.team_size)


def move(room: Room, seat: RoomSeat, team: int, max_players: int) -> None:
    sizes = _sizes(room, max_players, but=seat)
    if team >= len(sizes):
        raise AppError(422, "UNKNOWN_TEAM")
    if sizes[team] >= room.team_size:
        raise AppError(409, "TEAM_FULL")
    seat.team = team


def split(room: Room, team_size: int, max_players: int) -> None:
    """Everyone sorted into teams of the new size, or out of them."""
    room.team_size = team_size
    if len(room.seats) > capacity(room, max_players):
        raise AppError(409, "ROOM_FULL")
    for seat in room.seats:
        seat.team = None
    for seat in _screen_by_screen(room):
        seat_down(room, seat, max_players)


def _screen_by_screen(room: Room) -> list[RoomSeat]:
    """The seats in order, but each friend right after the account they share a screen with."""
    places: dict[uuid.UUID | None, int] = {
        seat.user_id: place for place, seat in enumerate(room.seats) if seat.user_id
    }
    order = {id(seat): places.get(seat.companion_of, place) for place, seat in enumerate(room.seats)}
    return sorted(room.seats, key=lambda seat: (order[id(seat)], seat.companion_of is not None))


def even(room: Room) -> bool:
    """Two or more teams, all full; or nobody in any."""
    if not room.team_size:
        return True
    taken = {seat.team for seat in room.seats}
    return len(taken) > 1 and len(room.seats) == len(taken) * room.team_size


def _sizes(room: Room, max_players: int, *, but: RoomSeat) -> list[int]:
    teams = capacity(room, max_players) // room.team_size if room.team_size else 0
    return [sum(seat.team == team for seat in room.seats if seat is not but) for team in range(teams)]
