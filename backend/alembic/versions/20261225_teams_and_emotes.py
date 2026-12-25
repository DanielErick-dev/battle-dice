"""Teams, and emotes in the lobby

Revision ID: 9c4e7b21d0a8
Revises: 7a1d0c94e6b2
Create Date: 2026-12-25 03:00:00

"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

# revision identifiers, used by Alembic.
revision: str = "9c4e7b21d0a8"
down_revision: str | Sequence[str] | None = "7a1d0c94e6b2"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    """Upgrade schema."""
    # The default fills the rooms already open; new ones say their own.
    op.add_column("rooms", sa.Column("team_size", sa.Integer(), nullable=False, server_default="0"))
    op.alter_column("rooms", "team_size", server_default=None)
    op.add_column("room_seats", sa.Column("team", sa.Integer(), nullable=True))
    op.add_column("room_seats", sa.Column("emote", sa.String(length=20), nullable=True))
    op.add_column("room_seats", sa.Column("emote_at", sa.DateTime(timezone=True), nullable=True))
    op.add_column("match_players", sa.Column("team", sa.Integer(), nullable=True))


def downgrade() -> None:
    """Downgrade schema."""
    op.drop_column("match_players", "team")
    op.drop_column("room_seats", "emote_at")
    op.drop_column("room_seats", "emote")
    op.drop_column("room_seats", "team")
    op.drop_column("rooms", "team_size")
