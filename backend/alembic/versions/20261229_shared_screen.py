"""Friends sharing one screen

Revision ID: b3d58f0a6c17
Revises: 9c4e7b21d0a8
Create Date: 2026-12-29 18:00:00

"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

# revision identifiers, used by Alembic.
revision: str = "b3d58f0a6c17"
down_revision: str | Sequence[str] | None = "9c4e7b21d0a8"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

SEAT_KEY = "fk_room_seats_companion_of_users"
PLAYER_KEY = "fk_match_players_companion_of_users"


def upgrade() -> None:
    """Upgrade schema."""
    op.add_column("room_seats", sa.Column("companion_of", sa.Uuid(), nullable=True))
    op.add_column("room_seats", sa.Column("companion_name", sa.String(length=40), nullable=True))
    op.create_foreign_key(SEAT_KEY, "room_seats", "users", ["companion_of"], ["id"], ondelete="CASCADE")
    op.add_column("match_players", sa.Column("companion_of", sa.Uuid(), nullable=True))
    op.create_foreign_key(PLAYER_KEY, "match_players", "users", ["companion_of"], ["id"], ondelete="SET NULL")


def downgrade() -> None:
    """Downgrade schema."""
    op.drop_constraint(PLAYER_KEY, "match_players", type_="foreignkey")
    op.drop_column("match_players", "companion_of")
    op.drop_constraint(SEAT_KEY, "room_seats", type_="foreignkey")
    op.drop_column("room_seats", "companion_name")
    op.drop_column("room_seats", "companion_of")
