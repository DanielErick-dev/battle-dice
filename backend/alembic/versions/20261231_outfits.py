"""The outfit each player brings to a room

Revision ID: c7d2a91e4b60
Revises: b1c6e07d3f58
Create Date: 2026-12-31 22:00:00

"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

# revision identifiers, used by Alembic.
revision: str = "c7d2a91e4b60"
down_revision: str | Sequence[str] | None = "b1c6e07d3f58"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.add_column("room_seats", sa.Column("look", sa.String(length=20), nullable=True))


def downgrade() -> None:
    op.drop_column("room_seats", "look")
