import uuid
from datetime import datetime

from sqlalchemy import ColumnElement, ForeignKey, String, or_
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base, WithId, now


class User(WithId, Base):
    __tablename__ = "users"

    name: Mapped[str] = mapped_column(String(20))
    # The @ friends find them by; null until they pick one.
    username: Mapped[str | None] = mapped_column(String(20), unique=True)
    # When a screen of theirs last asked for their friends.
    last_seen_at: Mapped[datetime | None]
    # All three null for a guest, who only exists in the browser that created them.
    email: Mapped[str | None] = mapped_column(String(320), unique=True)
    password_hash: Mapped[str | None]
    organizador_id: Mapped[uuid.UUID | None] = mapped_column(unique=True)
    created_at: Mapped[datetime] = mapped_column(default=now)

    @property
    def has_organizador(self) -> bool:
        return self.organizador_id is not None

    @property
    def is_guest(self) -> bool:
        return self.email is None and not self.has_organizador


def is_account() -> ColumnElement[bool]:
    """`not is_guest`, for queries."""
    return or_(User.email.is_not(None), User.organizador_id.is_not(None))


class LoginSession(WithId, Base):
    """One browser logged in: its cookie holds the token, the table only the hash."""

    __tablename__ = "login_sessions"

    user_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    token_hash: Mapped[str] = mapped_column(String(64), unique=True)
    expires_at: Mapped[datetime]
    created_at: Mapped[datetime] = mapped_column(default=now)
