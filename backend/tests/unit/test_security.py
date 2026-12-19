import uuid
from datetime import UTC, datetime, timedelta

import jwt
import pytest

from app.core import security
from app.core.config import DEV_ORIGINS, Settings, get_settings


def token(**claims: object) -> str:
    return jwt.encode(claims, get_settings().jwt_secret, security.ALGORITHM)


def test_a_password_is_never_stored_as_typed_and_never_hashes_the_same_twice() -> None:
    first, second = security.hash_password("segredo-123"), security.hash_password("segredo-123")
    assert "segredo" not in first and first != second
    assert security.verify_password("segredo-123", first)
    assert not security.verify_password("segredo-124", first)


def test_no_password_opens_an_account_that_has_none() -> None:
    assert not security.verify_password("anything", None)


def test_an_access_token_leads_back_to_its_user_and_expires() -> None:
    user = uuid.uuid4()
    issued = security.create_access_token(user)
    assert security.read_access_token(issued) == user
    expires = datetime.fromtimestamp(jwt.decode(issued, options={"verify_signature": False})["exp"], UTC)
    assert timedelta(minutes=14) < expires - datetime.now(UTC) <= timedelta(minutes=15)


def test_tokens_that_are_not_ours_lead_nowhere() -> None:
    user, later = str(uuid.uuid4()), datetime.now(UTC) + timedelta(minutes=5)
    forged = jwt.encode({"sub": user, "exp": later}, "x" * 40, security.ALGORITHM)
    unsigned = jwt.encode({"sub": user, "exp": later}, None, "none")
    stale = token(sub=user, exp=datetime.now(UTC) - timedelta(seconds=1))
    for bad in (
        forged,
        unsigned,
        stale,
        token(sub=user),
        token(exp=later),
        token(sub="ana", exp=later),
        "x",
        "",
    ):
        assert security.read_access_token(bad) is None


def test_session_tokens_are_random_and_only_their_hash_is_kept() -> None:
    first, second = security.new_session_token(), security.new_session_token()
    assert first != second and len(first) >= 43
    assert security.hash_session_token(first) == security.hash_session_token(first) != first
    assert len(security.hash_session_token(first)) == 64


def test_only_development_lets_the_home_network_in() -> None:
    assert Settings().cors_origin_regex == DEV_ORIGINS
    assert Settings(environment="production", jwt_secret="x" * 32).cors_origin_regex is None


@pytest.mark.parametrize(
    ("origin", "allowed"),
    [
        ("http://localhost:3001", True),
        ("http://192.168.3.6:3001", True),
        ("http://10.0.0.5", True),
        ("http://192.168.3.6.evil.com", False),
        ("https://example.com", False),
    ],
)
def test_which_origins_count_as_home(origin: str, allowed: bool) -> None:
    import re

    assert bool(re.fullmatch(DEV_ORIGINS, origin)) is allowed
