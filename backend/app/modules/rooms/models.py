import enum
import uuid
from datetime import datetime

from sqlalchemy import Enum, ForeignKey, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base, WithId, now


class RoomKind(enum.StrEnum):
    # Every player on their own screen, seated by account.
    online = "online"
    # One TV with the board and phones as controllers, seated by whoever taps first.
    party = "party"


class RoomStatus(enum.StrEnum):
    lobby = "lobby"
    playing = "playing"
    closed = "closed"


class Room(WithId, Base):
    __tablename__ = "rooms"

    # Null once closed, so the four letters can be drawn again.
    code: Mapped[str | None] = mapped_column(String(5), unique=True)
    kind: Mapped[RoomKind] = mapped_column(Enum(RoomKind, native_enum=False, length=12))
    status: Mapped[RoomStatus] = mapped_column(
        Enum(RoomStatus, native_enum=False, length=12), default=RoomStatus.lobby, index=True
    )
    host_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    board: Mapped[str] = mapped_column(String(40))
    map: Mapped[str] = mapped_column(String(40))
    is_public: Mapped[bool] = mapped_column(default=False)
    hourglass: Mapped[bool] = mapped_column(default=True)
    # Players per team; 0 when everyone plays alone.
    team_size: Mapped[int] = mapped_column(default=0)
    created_at: Mapped[datetime] = mapped_column(default=now)
    updated_at: Mapped[datetime] = mapped_column(default=now)

    seats: Mapped[list["RoomSeat"]] = relationship(
        order_by="RoomSeat.position", cascade="all, delete-orphan", lazy="raise"
    )


class RoomSeat(WithId, Base):
    """A place in an online room's lobby: an account, a friend on that account's screen, or a bot."""

    __tablename__ = "room_seats"

    room_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("rooms.id", ondelete="CASCADE"), index=True)
    # Only orders the table; leaving makes gaps.
    position: Mapped[int]
    user_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    # The account whose screen a friend plays on, and the name that friend goes by.
    companion_of: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"))
    companion_name: Mapped[str | None] = mapped_column(String(40))
    character: Mapped[str] = mapped_column(String(40))
    # The outfit they wear; null for the character's original.
    look: Mapped[str | None] = mapped_column(String(20))
    ready: Mapped[bool] = mapped_column(default=False)
    team: Mapped[int | None]
    # The last gesture this player made in the lobby, for the others' next poll.
    emote: Mapped[str | None] = mapped_column(String(20))
    emote_at: Mapped[datetime | None]
    last_seen_at: Mapped[datetime] = mapped_column(default=now)

    @property
    def is_bot(self) -> bool:
        return self.user_id is None and self.companion_of is None
