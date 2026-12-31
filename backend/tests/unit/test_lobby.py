"""The lobby's own steps, on rooms that never reach the database."""

import uuid
from datetime import timedelta

import pytest

from app.core.errors import AppError
from app.db.base import now
from app.modules.matches.models import MatchPlayer
from app.modules.matches.store import build_match
from app.modules.rooms import teams
from app.modules.rooms.base import close_room, seat_of
from app.modules.rooms.models import Room, RoomKind, RoomSeat, RoomStatus
from app.modules.rooms.service import RoomService, _humans, _next_position

ANA, BIA = uuid.uuid4(), uuid.uuid4()


def room(*seats: RoomSeat, status: RoomStatus = RoomStatus.lobby) -> Room:
    return Room(code="ABCD", kind=RoomKind.online, status=status, host_id=ANA, team_size=0, seats=list(seats))


def seat(
    position: int, user_id: uuid.UUID | None = None, *, silent: float = 0, ready: bool = False
) -> RoomSeat:
    seen = now() - timedelta(seconds=silent)
    return RoomSeat(position=position, user_id=user_id, character="morwen", ready=ready, last_seen_at=seen)


@pytest.fixture
def lobby() -> RoomService:
    return RoomService(None, None, None, None)


def test_seats_by_person_and_by_place() -> None:
    table = room(seat(0, ANA), seat(1), seat(4, BIA))
    assert seat_of(table, BIA).position == 4 and seat_of(table, uuid.uuid4()) is None
    assert [s.user_id for s in _humans(table)] == [ANA, BIA]
    # After the highest, so a seat left empty in the middle never gives two people the same place.
    assert _next_position(table) == 5 and _next_position(room()) == 0


def team_room(size: int, *in_teams: int | None) -> Room:
    table = room(*(seat(position) for position in range(len(in_teams))))
    table.team_size = size
    for taken, team in zip(table.seats, in_teams, strict=True):
        taken.team = team
    return table


def test_new_seats_fill_two_teams_before_a_third() -> None:
    table = room()
    table.team_size = 2
    for position in range(8):
        newcomer = seat(position)
        teams.seat_down(table, newcomer, 8)
        table.seats.append(newcomer)
    assert [s.team for s in table.seats] == [0, 1, 0, 1, 2, 2, 3, 3]
    assert teams.even(table)


def test_a_team_match_needs_two_full_teams() -> None:
    assert teams.even(team_room(2, 0, 1, 0, 1)) and teams.even(team_room(0, None, None, None))
    assert teams.even(team_room(2, 0, 3, 0, 3))
    for uneven in [(0, 0), (0, 1), (0, 0, 1), (0, 0, 1, 2)]:
        assert not teams.even(team_room(2, *uneven))


def test_changing_sides_only_fits_where_there_is_room() -> None:
    table = team_room(2, 0, 0, 1)
    teams.move(table, table.seats[0], 1, 8)
    assert [s.team for s in table.seats] == [1, 0, 1]
    with pytest.raises(AppError, match="TEAM_FULL"):
        teams.move(table, table.seats[1], 1, 8)
    with pytest.raises(AppError, match="UNKNOWN_TEAM"):
        teams.move(table, table.seats[1], 4, 8)
    with pytest.raises(AppError, match="UNKNOWN_TEAM"):
        teams.move(room(seat(0)), seat(1), 0, 8)


def test_a_new_team_size_sorts_everyone_again() -> None:
    table = team_room(2, 1, 1, 0, 0)
    teams.split(table, 3, 8)
    assert [s.team for s in table.seats] == [0, 1, 0, 1]
    teams.split(table, 0, 8)
    assert [s.team for s in table.seats] == [None] * 4
    # Two trios are all that fits in eight seats.
    with pytest.raises(AppError, match="ROOM_FULL"):
        teams.split(team_room(0, *[None] * 7), 3, 8)


def test_a_closed_room_gives_its_code_back() -> None:
    table = room(seat(0, ANA))
    close_room(table)
    assert (table.status, table.code) == (RoomStatus.closed, None)


def test_the_host_leaving_hands_the_room_to_the_next_person(lobby: RoomService) -> None:
    table = room(seat(0, ANA), seat(1), seat(2, BIA))
    lobby._take_out(table, table.seats[0])
    assert table.host_id == BIA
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
        rules=6,
        started=True,
        state={"a": 1},
        stats={},
        players=players,
        seq=9,
    )
    assert [player.position for player in match.players] == [0, 1, 2]
    # A rematch counts on from the last one, and its recording opens on this very deal.
    assert (match.seq, match.first_seq, match.opening) == (9, 9, {"a": 1})


def test_friends_on_one_screen_are_sorted_into_the_same_team() -> None:
    friend = RoomSeat(position=2, companion_of=ANA, companion_name="Caio", character="monk", ready=True)
    table = room(seat(0, ANA), seat(1, BIA), friend, seat(3))
    teams.split(table, 2, 8)
    assert [s.team for s in table.seats] == [0, 1, 0, 1]
    assert not friend.is_bot and table.seats[3].is_bot
