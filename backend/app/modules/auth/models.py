import uuid
from datetime import datetime

from sqlalchemy import ForeignKey, String
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base, WithId, now


class User(WithId, Base):
    __tablename__ = "users"

    name: Mapped[str] = mapped_column(String(20))
    # Both null for a guest, who only exists in the browser that created them.
    email: Mapped[str | None] = mapped_column(String(320), unique=True)
    password_hash: Mapped[str | None]
    created_at: Mapped[datetime] = mapped_column(default=now)

    @property
    def is_guest(self) -> bool:
        return self.email is None


class LoginSession(WithId, Base):
    """One browser logged in: its cookie holds the token, the table only the hash."""

    __tablename__ = "login_sessions"

    user_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    token_hash: Mapped[str] = mapped_column(String(64), unique=True)
    expires_at: Mapped[datetime]
    created_at: Mapped[datetime] = mapped_column(default=now)
