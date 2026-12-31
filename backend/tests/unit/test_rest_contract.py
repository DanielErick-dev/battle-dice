from app.contracts.rest import SCHEMA_PATH, rest_schema


def test_the_frontends_types_come_from_todays_schemas() -> None:
    stale = "run backend/generate-contracts.sh, then `npm run rest-types` in frontend/"
    assert SCHEMA_PATH.read_text(encoding="utf-8") == rest_schema(), stale
