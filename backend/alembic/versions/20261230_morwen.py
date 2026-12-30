"""Morwen goes by her own id, no longer "witch"

Revision ID: e4b8d2f71a93
Revises: d7a1c94e2b60
Create Date: 2026-12-30 11:30:00

"""

from collections.abc import Sequence

from alembic import op

# revision identifiers, used by Alembic.
revision: str = "e4b8d2f71a93"
down_revision: str | Sequence[str] | None = "d7a1c94e2b60"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

DOCUMENTS = {"matches": ("opening", "state", "stats"), "match_commands": ("command",)}


def _rename(old: str, new: str) -> None:
    # Only this file's own constants reach the SQL.
    for table in ("room_seats", "match_players"):
        op.execute(f"UPDATE {table} SET character = '{new}' WHERE character = '{old}'")  # noqa: S608
    for table, column in (("match_players", "player_id"), ("matches", "winner_id")):
        op.execute(f"UPDATE {table} SET {column} = regexp_replace({column}, '\\y{old}$', '{new}')")  # noqa: S608
    # As a whole word: ids stand alone ("witch") or after a seat ("p2:witch").
    for table, columns in DOCUMENTS.items():
        for column in columns:
            renamed = f"regexp_replace({column}::text, '\\y{old}\\y', '{new}', 'g')::json"
            op.execute(f"UPDATE {table} SET {column} = {renamed} WHERE {column}::text ~ '\\y{old}\\y'")  # noqa: S608


def upgrade() -> None:
    _rename("witch", "morwen")


def downgrade() -> None:
    _rename("morwen", "witch")
