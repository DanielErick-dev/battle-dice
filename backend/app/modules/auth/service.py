import uuid
from datetime import datetime, timedelta

from sqlalchemy import delete, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession
from starlette.concurrency import run_in_threadpool

from app.core.config import get_settings
from app.core.errors import AppError
from app.core.security import hash_password, hash_session_token, new_session_token, verify_password
from app.db.base import now
from app.modules.auth.models import LoginSession, User
from app.modules.auth.schemas import LoginIn, RegisterIn


async def register(session: AsyncSession, data: RegisterIn, guest: User | None) -> User:
    """Creates the account; a logged-in guest becomes it, keeping their matches."""
    # Argon2 is slow on purpose: off the event loop, or every live match would wait for it.
    password_hash = await run_in_threadpool(hash_password, data.password)
    user = guest if guest is not None and guest.is_guest else User()
    user.name, user.email, user.password_hash = data.name, data.email, password_hash
    session.add(user)
    try:
        await session.commit()
    except IntegrityError as error:
        raise AppError(409, "EMAIL_TAKEN") from error
    return user


async def login(session: AsyncSession, data: LoginIn) -> User:
    user = await session.scalar(select(User).where(User.email == data.email))
    valid = await run_in_threadpool(verify_password, data.password, user.password_hash if user else None)
    if user is None or not valid:
        raise AppError(401, "WRONG_CREDENTIALS")
    return user


async def create_guest(session: AsyncSession, name: str) -> User:
    user = User(name=name)
    session.add(user)
    await session.commit()
    return user


async def rename(session: AsyncSession, user: User, name: str) -> User:
    user.name = name
    await session.commit()
    return user


async def pick_username(session: AsyncSession, user: User, username: str) -> User:
    """Only for accounts: a guest who clears the browser would take the name with them."""
    if user.is_guest:
        raise AppError(403, "ACCOUNT_NEEDED")
    user.username = username
    try:
        await session.commit()
    except IntegrityError as error:
        raise AppError(409, "USERNAME_TAKEN") from error
    return user


async def open_session(session: AsyncSession, user_id: uuid.UUID) -> str:
    """Starts a login and returns the cookie's token; the user's expired logins go away with it."""
    token = new_session_token()
    await session.execute(
        delete(LoginSession).where(LoginSession.user_id == user_id, LoginSession.expires_at < now())
    )
    session.add(
        LoginSession(user_id=user_id, token_hash=hash_session_token(token), expires_at=_expiry_from_now())
    )
    await session.commit()
    return token


async def user_of_session(session: AsyncSession, token: str) -> User:
    """Who the cookie belongs to; using it pushes its expiry forward."""
    login_session = await session.scalar(
        select(LoginSession).where(
            LoginSession.token_hash == hash_session_token(token), LoginSession.expires_at > now()
        )
    )
    user = await session.get(User, login_session.user_id) if login_session else None
    if login_session is None or user is None:
        raise AppError(401, "SESSION_EXPIRED")
    login_session.expires_at = _expiry_from_now()
    await session.commit()
    return user


async def close_session(session: AsyncSession, token: str) -> None:
    await session.execute(delete(LoginSession).where(LoginSession.token_hash == hash_session_token(token)))
    await session.commit()


def _expiry_from_now() -> datetime:
    return now() + timedelta(days=get_settings().session_days)
