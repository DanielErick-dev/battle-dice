"""The lobby's own steps, on rooms that never reach the database."""

import uuid
from datetime import timedelta

import pytest

from app.core.errors import AppError
from app.db.base import now
from app.modules.matches.models import MatchPlayer
from app.modules.matches.store import build_match
from app.modules.rooms.base import close_room, seat_of
from app.modules.rooms.models import Room, RoomKind, RoomSeat, RoomStatus
from app.modules.rooms.schemas import SeatPatch
from app.modules.rooms.service import RoomService, _change, _humans, _next_position

ANA, BIA = uuid.uuid4(), uuid.uuid4()


def room(*seats: RoomSeat, status: RoomStatus = RoomStatus.lobby) -> Room:
    return Room(code="ABCD", kind=RoomKind.online, status=status, host_id=ANA, seats=list(seats))


def seat(
    position: int, user_id: uuid.UUID | None = None, *, silent: float = 0, ready: bool = False
) -> RoomSeat:
    seen = now() - timedelta(seconds=silent)
    return RoomSeat(position=position, user_id=user_id, character="witch", ready=ready, last_seen_at=seen)


@pytest.fixture
def lobby() -> RoomService:
    return RoomService(None, None, None, None)


def test_seats_by_person_and_by_place() -> None:
    table = room(seat(0, ANA), seat(1), seat(4, BIA))
    assert seat_of(table, BIA).position == 4 and seat_of(table, uuid.uuid4()) is None
    assert [s.user_id for s in _humans(table)] == [ANA, BIA]
    # After the highest, so a seat left empty in the middle never gives two people the same place.
    assert _next_position(table) == 5 and _next_position(room()) == 0


def test_a_change_touches_only_what_it_names() -> None:
    mine = seat(0, ANA)
    _change(mine, SeatPatch(ready=True))
    assert (mine.character, mine.ready) == ("witch", True)
    _change(mine, SeatPatch(character="monk"))
    assert (mine.character, mine.ready) == ("monk", True)


def test_a_closed_room_gives_its_code_back() -> None:
    table = room(seat(0, ANA))
    close_room(table)
    assert (table.status, table.code) == (RoomStatus.closed, None)


def test_the_host_leaving_hands_the_room_to_the_next_person(lobby: RoomService) -> None:
    table = room(seat(0, ANA), seat(1), seat(2, BIA))
    lobby._take_out(table, table.seats[0])
    assert table.host_id == BIA and seat_of(table, BIA).ready
    lobby._take_out(table, seat_of(table, BIA))
    assert table.status is RoomStatus.closed


def test_leaving_a_match_never_closes_the_room_by_itself(lobby: RoomService) -> None:
    table = room(seat(0, ANA), status=RoomStatus.playing)
    lobby._take_out(table, table.seats[0])
    assert table.status is RoomStatus.playing


def test_the_silent_are_taken_out_but_not_bots_or_whoever_asks(lobby: RoomService) -> None:
    table = room(seat(0, ANA, silent=500), seat(1, silent=500), seat(2, BIA, silent=500))
    lobby._drop_silent(table, BIA)
    assert [s.user_id for s in table.seats] == [None, BIA] and table.host_id == BIA


def test_some_changes_only_fit_a_lobby(lobby: RoomService) -> None:
    lobby._require_lobby(room())
    with pytest.raises(AppError, match="MATCH_IN_PROGRESS"):
        lobby._require_lobby(room(status=RoomStatus.playing))


def test_a_match_seats_its_players_in_the_order_given() -> None:
    players = [MatchPlayer(player_id=name) for name in ("p1", "p2", "p3")]
    match = build_match(
        room_id=uuid.uuid4(),
        board="b",
        map="m",
        started=True,
        state={"a": 1},
        stats={},
        players=players,
        seq=9,
    )
    assert [player.position for player in match.players] == [0, 1, 2]
    # A rematch counts on from the last one, and its recording opens on this very deal.
    assert (match.seq, match.first_seq, match.opening) == (9, 9, {"a": 1})
