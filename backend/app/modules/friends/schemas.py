import enum
import uuid
from datetime import datetime

from pydantic import BaseModel

from app.modules.auth.schemas import Username
from app.modules.matches.schemas import StatsOut


class Presence(enum.StrEnum):
    online = "online"
    playing = "playing"
    offline = "offline"


class PersonOut(BaseModel):
    """What one player may know of another: never the e-mail."""

    id: uuid.UUID
    name: str
    username: str | None


class FriendOut(PersonOut):
    presence: Presence


class InviteOut(BaseModel):
    code: str
    from_name: str


class FriendsOut(BaseModel):
    """`received` waits for my answer, `sent` for theirs."""

    friends: list[FriendOut]
    received: list[PersonOut]
    sent: list[PersonOut]
    invites: list[InviteOut]


class FriendIn(BaseModel):
    username: Username


class InviteIn(BaseModel):
    friend_id: uuid.UUID


class FriendProfileOut(PersonOut):
    since: datetime
    stats: StatsOut
