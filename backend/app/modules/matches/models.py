import enum
import uuid
from datetime import datetime

from sqlalchemy import Enum, ForeignKey, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base, Json, WithId, now


class MatchStatus(enum.StrEnum):
    playing = "playing"
    finished = "finished"
    # Restarted halfway, or everyone left.
    abandoned = "abandoned"


class Match(WithId, Base):
    """One game played in a room. `state` is the truth the live match resumes from after a server restart."""

    __tablename__ = "matches"

    room_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("rooms.id", ondelete="CASCADE"), index=True)
    board: Mapped[str] = mapped_column(String(40))
    map: Mapped[str] = mapped_column(String(40))
    status: Mapped[MatchStatus] = mapped_column(
        Enum(MatchStatus, native_enum=False, length=12), default=MatchStatus.playing
    )
    # False only while the party TV still shows its lobby.
    started: Mapped[bool] = mapped_column(default=True)

    # With the commands, `opening` replays the whole match (the dice live inside the state).
    opening: Mapped[Json]
    state: Mapped[Json]
    stats: Mapped[Json]
    # The version of the rules it was dealt under (rulesVersion.ts); null for matches older than the column.
    rules: Mapped[int | None]
    # The wire seq never goes back within a room, so a restarted match opens on a later one.
    first_seq: Mapped[int] = mapped_column(default=0)
    seq: Mapped[int] = mapped_column(default=0)

    winner_id: Mapped[str | None] = mapped_column(String(60))
    created_at: Mapped[datetime] = mapped_column(default=now, index=True)
    updated_at: Mapped[datetime] = mapped_column(default=now)
    finished_at: Mapped[datetime | None]

    players: Mapped[list["MatchPlayer"]] = relationship(
        order_by="MatchPlayer.position", cascade="all, delete-orphan", lazy="raise"
    )


class MatchPlayer(Base):
    __tablename__ = "match_players"

    match_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("matches.id", ondelete="CASCADE"), primary_key=True
    )
    # The player's id inside the rules, such as "p2:morwen".
    player_id: Mapped[str] = mapped_column(String(60), primary_key=True)
    position: Mapped[int]
    # Null for a bot, for a friend on someone's screen and for a phone in party mode.
    user_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"), index=True)
    # The account whose screen a friend plays on.
    companion_of: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"))
    name: Mapped[str] = mapped_column(String(60))
    character: Mapped[str] = mapped_column(String(40))
    is_bot: Mapped[bool] = mapped_column(default=False)
    # Null when everyone played alone.
    team: Mapped[int | None]
    # Walked out: the computer finished for them, so a win isn't theirs.
    left: Mapped[bool] = mapped_column(default=False)
    won: Mapped[bool] = mapped_column(default=False)


class MatchCommand(Base):
    __tablename__ = "match_commands"

    match_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("matches.id", ondelete="CASCADE"), primary_key=True
    )
    seq: Mapped[int] = mapped_column(primary_key=True)
    command: Mapped[Json]
    created_at: Mapped[datetime] = mapped_column(default=now)
