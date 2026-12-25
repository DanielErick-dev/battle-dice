"""Logging in with the Organizador: OAuth's authorization code with PKCE, the secrets kept on the server."""

import base64
import hashlib
import re
import secrets
from datetime import UTC, datetime, timedelta
from urllib.parse import urlencode

import jwt
from pydantic import BaseModel, ValidationError
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings
from app.core.errors import AppError
from app.core.security import ALGORITHM
from app.modules.auth.models import User
from app.modules.progress.organizador import Identity

# The frontend page the Organizador sends people back to.
RETURN_PATH = "/entrar"
ATTEMPT_MINUTES = 10
NAME_LIMIT = 20
_CONTROL = re.compile(r"[\x00-\x1f\x7f-\x9f]")


class Attempt(BaseModel):
    """A login under way, kept in that browser's cookie: only it can finish what it started."""

    state: str
    verifier: str
    redirect_uri: str


def begin(origin: str | None) -> Attempt:
    """`origin` is the page's own address: phones open the game by IP, and must come back to it."""
    if origin is None or not _is_ours(origin):
        raise AppError(403, "UNKNOWN_ORIGIN")
    return Attempt(
        state=secrets.token_urlsafe(24),
        verifier=secrets.token_urlsafe(48),
        redirect_uri=origin + RETURN_PATH,
    )


def _is_ours(origin: str) -> bool:
    settings = get_settings()
    pattern = settings.cors_origin_regex
    return origin in settings.cors_origins or bool(pattern and re.fullmatch(pattern, origin))


def consent_url(base_url: str, attempt: Attempt) -> str:
    digest = hashlib.sha256(attempt.verifier.encode()).digest()
    query = {
        "redirect_uri": attempt.redirect_uri,
        "state": attempt.state,
        "code_challenge": base64.urlsafe_b64encode(digest).rstrip(b"=").decode(),
    }
    return f"{base_url}/conectar/battle-dice?{urlencode(query)}"


def seal(attempt: Attempt) -> str:
    expires = datetime.now(UTC) + timedelta(minutes=ATTEMPT_MINUTES)
    return jwt.encode({**attempt.model_dump(), "exp": expires}, get_settings().jwt_secret, ALGORITHM)


def unseal(cookie: str | None, state: str) -> Attempt:
    """The attempt this browser began; refused if it's over or the answer belongs to another one."""
    try:
        claims = jwt.decode(cookie or "", get_settings().jwt_secret, algorithms=[ALGORITHM])
        attempt = Attempt.model_validate(claims)
    except (jwt.InvalidTokenError, ValidationError) as error:
        raise AppError(400, "LOGIN_EXPIRED") from error
    if not secrets.compare_digest(attempt.state.encode(), state.encode()):
        raise AppError(400, "LOGIN_EXPIRED")
    return attempt


async def enter(session: AsyncSession, identity: Identity, current: User | None) -> User:
    """Their account here: the one already linked, else the one they're playing with, else a new one."""
    if known := await _linked(session, identity):
        return known
    user = current if current and not current.has_organizador else User(name=table_name(identity))
    user.organizador_id = identity.user_id
    session.add(user)
    try:
        await session.commit()
    except IntegrityError:
        # The same person finishing two logins at once: the other one got here first.
        await session.rollback()
        if known := await _linked(session, identity):
            return known
        raise
    return user


async def _linked(session: AsyncSession, identity: Identity) -> User | None:
    return await session.scalar(select(User).where(User.organizador_id == identity.user_id))


def table_name(identity: Identity) -> str:
    """Their name over there, cut to what fits at the table (see PlayerName)."""
    for name in (identity.display_name, identity.username):
        fitting = _CONTROL.sub("", name or "").strip()[:NAME_LIMIT].strip()
        if len(fitting) >= 2:
            return fitting
    return "Jogador"
