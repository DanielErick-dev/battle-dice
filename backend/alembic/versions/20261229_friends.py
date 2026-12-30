"""Usernames, friends and invites to a room

Revision ID: d7a1c94e2b60
Revises: b3d58f0a6c17
Create Date: 2026-12-29 22:20:00

"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

# revision identifiers, used by Alembic.
revision: str = "d7a1c94e2b60"
down_revision: str | Sequence[str] | None = "b3d58f0a6c17"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def _account(column: str) -> sa.ForeignKeyConstraint:
    return sa.ForeignKeyConstraint([column], ["users.id"], ondelete="CASCADE")


def upgrade() -> None:
    """Upgrade schema."""
    op.add_column("users", sa.Column("username", sa.String(length=20), nullable=True))
    op.add_column("users", sa.Column("last_seen_at", sa.DateTime(timezone=True), nullable=True))
    op.create_unique_constraint("uq_users_username", "users", ["username"])
    op.create_table(
        "friendships",
        sa.Column("low_id", sa.Uuid(), nullable=False),
        sa.Column("high_id", sa.Uuid(), nullable=False),
        sa.Column("asked_by", sa.Uuid(), nullable=False),
        sa.Column("accepted_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.CheckConstraint("low_id < high_id", name="ck_friendships_ordered"),
        _account("low_id"),
        _account("high_id"),
        _account("asked_by"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("low_id", "high_id"),
    )
    op.create_index("ix_friendships_high_id", "friendships", ["high_id"])
    op.create_table(
        "room_invites",
        sa.Column("room_id", sa.Uuid(), nullable=False),
        sa.Column("from_id", sa.Uuid(), nullable=False),
        sa.Column("to_id", sa.Uuid(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.ForeignKeyConstraint(["room_id"], ["rooms.id"], ondelete="CASCADE"),
        _account("from_id"),
        _account("to_id"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("room_id", "to_id"),
    )
    op.create_index("ix_room_invites_to_id", "room_invites", ["to_id"])


def downgrade() -> None:
    """Downgrade schema."""
    op.drop_table("room_invites")
    op.drop_table("friendships")
    op.drop_constraint("uq_users_username", "users", type_="unique")
    op.drop_column("users", "last_seen_at")
    op.drop_column("users", "username")
