"""Writes contracts/rest.schema.json: what the REST routes take and answer, for the frontend's types."""

import json
from pathlib import Path

from app.main import app

SCHEMA_PATH = Path(__file__).parents[3] / "contracts" / "rest.schema.json"
# FastAPI's own, for the bodies it refuses.
NOT_OURS = {"HTTPValidationError", "ValidationError"}


def rest_schema() -> str:
    schemas = app.openapi()["components"]["schemas"]
    ours = {name: schema for name, schema in sorted(schemas.items()) if name not in NOT_OURS}
    return json.dumps({"schemas": ours}, indent=2, ensure_ascii=False) + "\n"


if __name__ == "__main__":
    SCHEMA_PATH.write_text(rest_schema(), encoding="utf-8")
