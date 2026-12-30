import pytest
from pydantic import BaseModel, ValidationError

from app.modules.auth.schemas import GuestIn, LoginIn, RegisterIn
from app.modules.matches.socket import _Hangup, _read
from app.modules.rooms.schemas import PartyIn, RoomIn

PARTY = {"board": "training", "map": "island", "characters": ["morwen"]}


def refused(model: type[BaseModel], **data: object) -> bool:
    try:
        model(**data)
    except ValidationError:
        return True
    return False


def test_names_are_trimmed_and_between_2_and_20_letters() -> None:
    assert GuestIn(name="  Ana  ").name == "Ana"
    assert GuestIn(name="A" * 20).name == "A" * 20
    for name in ("", " A ", "A" * 21, "a\tb", "a\x7fb"):
        assert refused(GuestIn, name=name), name


def test_emails_lose_their_capitals_so_one_person_has_one_account() -> None:
    assert LoginIn(email="Ana@Example.COM", password="x").email == "ana@example.com"
    assert refused(LoginIn, email="ana", password="x")


def test_a_new_password_has_8_to_128_characters() -> None:
    account = {"name": "Ana", "email": "ana@example.com"}
    assert not refused(RegisterIn, **account, password="x" * 8)
    for password in ("x" * 7, "x" * 129):
        assert refused(RegisterIn, **account, password=password)


@pytest.mark.parametrize(
    ("typed", "code"), [(" abcd ", "ABCD"), ("ABCDE", "ABCDE"), ("ABC", None), ("ABIO", None), ("AB1D", None)]
)
def test_room_codes_skip_the_letters_that_read_alike(typed: str, code: str | None) -> None:
    if code is None:
        assert refused(PartyIn, **PARTY, code=typed)
    else:
        assert PartyIn(**PARTY, code=typed).code == code


def test_a_table_seats_1_to_8() -> None:
    assert refused(PartyIn, **PARTY | {"characters": []})
    assert refused(PartyIn, **PARTY | {"characters": ["morwen"] * 9})
    assert refused(RoomIn, board="", map="island", character="morwen")


def test_a_message_outside_the_contract_hangs_up() -> None:
    message, raw = _read('{"type":"resync","clientId":"tab","sinceSeq":3}')
    assert message.since_seq == 3 and raw["sinceSeq"] == 3
    for text in ("", "{", "[]", '{"type":"dance"}', '{"type":"resync","clientId":"tab","sinceSeq":"3"}'):
        with pytest.raises(_Hangup):
            _read(text)
