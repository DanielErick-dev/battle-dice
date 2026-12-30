import asyncio
import uuid
from collections.abc import Callable

import pytest

from app.db.base import Json
from app.modules.matches import table as table_module
from app.modules.matches.connection import Connection
from app.modules.matches.table import Seat, Table, loop_time
from app.modules.rooms.models import RoomKind

ANA, BIA = uuid.uuid4(), uuid.uuid4()


class Screen(Connection):
    """Keeps what it was told instead of queueing it."""

    def __init__(self, client_id: str = "tab", user_id: uuid.UUID | None = None) -> None:
        super().__init__()
        self.client_id, self.user_id = client_id, user_id
        self.told: list[Json] = []
        self.hung_up = False

    def send(self, message: Json) -> None:
        self.told.append(message)

    def close(self) -> None:
        self.hung_up = True


@pytest.fixture
def clock(monkeypatch) -> Callable[[float], None]:
    def at(moment: float) -> None:
        monkeypatch.setattr(table_module, "loop_time", lambda: moment)

    at(0)
    return at


@pytest.fixture
def online(clock) -> Table:
    return Table(
        RoomKind.online, [seat("p1", "Ana", ANA), seat("p2", "Bia", BIA), seat("p3", "Bot", bot=True)]
    )


@pytest.fixture
def party(clock) -> Table:
    return Table(RoomKind.party, [seat("p1", "Bruxa"), seat("p2", "Monge"), seat("p3", "Kage", bot=True)])


def seat(player_id: str, name: str, user_id: uuid.UUID | None = None, *, bot: bool = False) -> Seat:
    return Seat(player_id, name, "morwen", user_id, is_bot=bot, left=False, dropped_at=0)


def test_seats_are_found_by_player_and_by_account(online: Table) -> None:
    assert online.seat("p2").name == "Bia"
    assert online.seat(None) is None and online.seat("p9") is None
    assert online.seat_of(ANA).player_id == "p1"
    online.seats[0].left = True
    assert online.seat_of(ANA) is None


def test_online_a_seat_belongs_to_its_account(online: Table) -> None:
    assert online.seat_for(Screen(user_id=BIA), "p1").player_id == "p2"
    assert online.seat_for(Screen(user_id=uuid.uuid4()), None) == "UNKNOWN_SEAT"
    assert online.seat_for(Screen(), None) == "UNAUTHORIZED"


def test_at_a_party_the_first_to_come_takes_the_seat(party: Table) -> None:
    first, second, third = Screen("a"), Screen("b"), Screen("c")
    party.sit(first, party.seat_for(first, None), "Ana")
    assert party.holder(party.seats[0]) is first and first.name == "Ana"
    assert party.seat_for(second, "p1") == "SEAT_TAKEN"
    # The same phone, after a reload, gets its own seat back.
    assert party.seat_for(Screen("a"), "p1").player_id == "p1"
    assert party.seat_for(second, "p3") == "SEAT_TAKEN"
    assert party.seat_for(second, "p9") == "UNKNOWN_SEAT"
    party.sit(second, party.seat_for(second, None), "Bia")
    assert party.seat_for(third, None) == "ROOM_FULL"


def test_the_newest_screen_of_a_player_keeps_the_seat(online: Table) -> None:
    old, new = Screen("old", ANA), Screen("new", ANA)
    online.sit(old, online.seats[0], None)
    online.sit(new, online.seats[0], "ignored")
    assert old.told == [{"type": "closed", "reason": "SEAT_RELEASED"}] and old.hung_up
    assert online.connections == {new} and new.name == "Ana"


def test_only_a_players_screen_keeps_an_online_match_going(online: Table, party: Table) -> None:
    online.sit(Screen("tv"), None, "TV")
    assert not online.watched
    online.sit(Screen("a", ANA), online.seats[0], None)
    assert online.watched
    assert not party.watched
    party.sit(Screen("tv"), None, "TV")
    assert party.watched


def test_dropping_marks_when_the_seat_and_the_table_went_empty(online: Table, clock) -> None:
    ana, bia = Screen("a", ANA), Screen("b", BIA)
    online.sit(ana, online.seats[0], None)
    online.sit(bia, online.seats[1], None)
    clock(5)
    online.drop(ana)
    assert online.seats[0].dropped_at == 5 and online.empty_since == 0
    clock(9)
    online.drop(bia)
    assert online.seats[1].dropped_at == 9 and online.empty_since == 9


def test_a_match_is_given_up_when_every_person_left(online: Table, party: Table) -> None:
    online.seats[0].left = True
    assert not online.given_up
    online.seats[1].left = True
    assert online.given_up
    assert not party.given_up


def test_everyone_hears_who_is_there(party: Table) -> None:
    phone, tv = Screen("a"), Screen("tv")
    party.sit(phone, party.seats[0], "Ana")
    party.sit(tv, None, "TV")
    party.announce()
    assert phone.told == tv.told
    (presence,) = tv.told
    assert presence["spectators"] == 1
    assert [entry["controllerName"] for entry in presence["seats"]] == ["Ana", None, "Bot"]
    assert [entry.get("computer", False) for entry in presence["seats"]] == [False, False, True]


def test_releasing_an_empty_seat_changes_nothing(party: Table) -> None:
    party.release(party.seats[0])
    assert party.connections == set()


def test_time_comes_from_the_running_loop() -> None:
    async def read() -> bool:
        return loop_time() <= asyncio.get_running_loop().time()

    assert asyncio.run(read())


def test_friends_on_one_screen_hold_their_seats_together(online: Table, clock) -> None:
    caio = Seat("p4", "Caio", "monk", None, is_bot=False, left=False, companion_of=ANA, dropped_at=0)
    online.seats.append(caio)
    screen = Screen("a", ANA)
    online.sit(screen, online.seat_for(screen, None), None)
    assert screen.seats == ("p1", "p4") and screen.seat == "p1"
    assert online.holder(online.seats[3]) is screen
    clock(5)
    online.drop(screen)
    assert (online.seats[0].dropped_at, online.seats[3].dropped_at) == (5, 5)
