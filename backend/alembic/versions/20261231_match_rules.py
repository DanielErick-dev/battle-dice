"""A match remembers the version of the rules it was dealt under

Revision ID: b1c6e07d3f58
Revises: e4b8d2f71a93
Create Date: 2026-12-31 21:00:00

"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

# revision identifiers, used by Alembic.
revision: str = "b1c6e07d3f58"
down_revision: str | Sequence[str] | None = "e4b8d2f71a93"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.add_column("matches", sa.Column("rules", sa.Integer(), nullable=True))


def downgrade() -> None:
    op.drop_column("matches", "rules")
