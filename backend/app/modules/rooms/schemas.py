import uuid
from datetime import datetime
from typing import Annotated, Literal

from pydantic import BaseModel, Field, StringConstraints

from app.contracts.game import Emote
from app.modules.auth.schemas import PlayerName
from app.modules.rooms.models import RoomKind, RoomStatus

Id = Annotated[str, StringConstraints(min_length=1, max_length=40)]
# The letters that read alike across a room are left out (frontend: shared/party/roomCode.ts).
RoomCode = Annotated[
    str,
    StringConstraints(
        strip_whitespace=True, to_upper=True, pattern=r"^[A-HJ-KMNPR-TW-Za-hj-kmnpr-tw-z]{4,5}$"
    ),
]

# Only how a character is drawn, so the browser answers for it; an unknown one is shown as the original.
Look = Annotated[str, StringConstraints(pattern=r"^[a-z][a-zA-Z]{1,19}$")]

# Players per team (frontend: game/domain/core/teams.ts); 0 when everyone plays alone.
TeamSize = Literal[0, 2, 3]


class RoomIn(BaseModel):
    board: Id
    map: Id
    character: Id
    look: Look | None = None
    is_public: bool = False
    hourglass: bool = True


class RoomPatch(BaseModel):
    board: Id | None = None
    map: Id | None = None
    is_public: bool | None = None
    hourglass: bool | None = None
    team_size: TeamSize | None = None


class JoinIn(BaseModel):
    character: Id
    look: Look | None = None


class CompanionIn(JoinIn):
    name: PlayerName


class BotPatch(BaseModel):
    # A change of character takes its outfit along: none sent is the original.
    character: Id | None = None
    look: Look | None = None
    team: Annotated[int, Field(ge=0)] | None = None


class SeatPatch(BotPatch):
    ready: bool | None = None
    emote: Emote | None = None


class PartyIn(BaseModel):
    # The code the TV already shows; a fresh one is drawn when somebody else has it.
    code: RoomCode | None = None
    board: Id
    map: Id
    characters: Annotated[list[Id], Field(min_length=1, max_length=8)]
    # Seats the computer starts on, counted from 0.
    bots: list[int] = []
    charged_abilities: bool = False
    team_size: TeamSize = 0


class PartySeatIn(BaseModel):
    bot: bool


class SeatOut(BaseModel):
    id: uuid.UUID
    # Tells the lobby which friends are in already; null for a bot or a friend on someone's screen.
    user_id: uuid.UUID | None
    # Can be asked for a friendship: someone with an account, not a guest.
    has_account: bool
    name: str | None
    character: str
    look: str | None
    is_bot: bool
    is_host: bool
    is_me: bool
    # Played on the asker's screen: their own seat or a friend's beside them.
    is_mine: bool
    # Name of the account whose screen a friend plays on.
    companion_of: str | None
    ready: bool
    team: int | None
    emote: Emote | None
    emote_at: datetime | None


class RoomOut(BaseModel):
    code: str
    kind: RoomKind
    status: RoomStatus
    board: str
    map: str
    is_public: bool
    hourglass: bool
    team_size: int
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
    team_size: int
