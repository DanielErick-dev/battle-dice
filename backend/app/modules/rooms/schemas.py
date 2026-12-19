import uuid
from typing import Annotated

from pydantic import BaseModel, Field, StringConstraints

Id = Annotated[str, StringConstraints(min_length=1, max_length=40)]
# The letters that read alike across a room are left out (frontend: shared/party/roomCode.ts).
RoomCode = Annotated[
    str,
    StringConstraints(
        strip_whitespace=True, to_upper=True, pattern=r"^[A-HJ-KMNPR-TW-Za-hj-kmnpr-tw-z]{4,5}$"
    ),
]


class RoomIn(BaseModel):
    board: Id
    map: Id
    character: Id
    is_public: bool = False
    hourglass: bool = True


class RoomPatch(BaseModel):
    board: Id | None = None
    map: Id | None = None
    is_public: bool | None = None
    hourglass: bool | None = None


class JoinIn(BaseModel):
    character: Id


class SeatPatch(BaseModel):
    character: Id | None = None
    ready: bool | None = None


class PartyIn(BaseModel):
    # The code the TV already shows; a fresh one is drawn when somebody else has it.
    code: RoomCode | None = None
    board: Id
    map: Id
    characters: Annotated[list[Id], Field(min_length=1, max_length=8)]
    # Seats the computer starts on, counted from 0.
    bots: list[int] = []
    charged_abilities: bool = False


class PartySeatIn(BaseModel):
    bot: bool


class SeatOut(BaseModel):
    id: uuid.UUID
    name: str | None
    character: str
    is_bot: bool
    is_host: bool
    is_me: bool
    ready: bool


class RoomOut(BaseModel):
    code: str
    kind: str
    status: str
    board: str
    map: str
    is_public: bool
    hourglass: bool
    is_host: bool
    # False for someone looking in from the room list or a shared link.
    is_member: bool
    seats: list[SeatOut]


class RoomListing(BaseModel):
    code: str
    board: str
    map: str
    host_name: str
    characters: list[str]
    max_players: int
