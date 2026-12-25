"""Accounts linked to the Organizador

Revision ID: 7a1d0c94e6b2
Revises: 2e51c5baad29
Create Date: 2026-12-24 22:00:00

"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

# revision identifiers, used by Alembic.
revision: str = "7a1d0c94e6b2"
down_revision: str | Sequence[str] | None = "2e51c5baad29"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    """Upgrade schema."""
    op.add_column("users", sa.Column("organizador_id", sa.Uuid(), nullable=True))
    op.create_unique_constraint(op.f("uq_users_organizador_id"), "users", ["organizador_id"])


def downgrade() -> None:
    """Downgrade schema."""
    op.drop_constraint(op.f("uq_users_organizador_id"), "users", type_="unique")
    op.drop_column("users", "organizador_id")
