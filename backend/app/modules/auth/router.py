from typing import Annotated

from fastapi import APIRouter, Cookie, Request, Response

from app.core.config import get_settings
from app.core.errors import AppError
from app.core.rate_limit import RateLimit
from app.core.security import create_access_token
from app.db.session import Session
from app.modules.auth import service
from app.modules.auth.dependencies import CurrentUser, OptionalUser
from app.modules.auth.models import User
from app.modules.auth.schemas import GuestIn, LoginIn, RegisterIn, TokenOut, UserOut

router = APIRouter(tags=["auth"])

COOKIE = "battle_dice_session"
SessionCookie = Annotated[str | None, Cookie(alias=COOKIE)]

failed_logins = RateLimit(limit=10, seconds=5 * 60)
new_accounts = RateLimit(limit=30, seconds=60 * 60)


def _address(request: Request) -> str:
    return request.client.host if request.client else "unknown"


def _set_cookie(response: Response, token: str) -> None:
    settings = get_settings()
    # Only /auth ever needs it: the rest of the API goes by the short-lived access token.
    response.set_cookie(
        COOKIE,
        token,
        max_age=settings.session_days * 24 * 60 * 60,
        path="/auth",
        httponly=True,
        secure=settings.production,
        samesite="lax",
    )


async def _log_in(session: Session, response: Response, user: User) -> TokenOut:
    _set_cookie(response, await service.open_session(session, user.id))
    return _token_for(user)


def _token_for(user: User) -> TokenOut:
    return TokenOut(access_token=create_access_token(user.id), user=UserOut.model_validate(user))


@router.post("/auth/register", status_code=201)
async def register(
    data: RegisterIn, request: Request, response: Response, session: Session, guest: OptionalUser
) -> TokenOut:
    new_accounts.check(_address(request))
    user = await service.register(session, data, guest)
    new_accounts.hit(_address(request))
    return await _log_in(session, response, user)


@router.post("/auth/login")
async def login(data: LoginIn, request: Request, response: Response, session: Session) -> TokenOut:
    key = f"{_address(request)}:{data.email}"
    failed_logins.check(key)
    try:
        user = await service.login(session, data)
    except AppError:
        failed_logins.hit(key)
        raise
    return await _log_in(session, response, user)


@router.post("/auth/guest", status_code=201)
async def guest(data: GuestIn, request: Request, response: Response, session: Session) -> TokenOut:
    """Plays without an account: the cookie is the only way back in."""
    new_accounts.check(_address(request))
    new_accounts.hit(_address(request))
    return await _log_in(session, response, await service.create_guest(session, data.name))


@router.post("/auth/refresh")
async def refresh(response: Response, session: Session, token: SessionCookie = None) -> TokenOut:
    """A fresh access token for the browser's cookie; called on page load and after a 401."""
    if token is None:
        raise AppError(401, "SESSION_EXPIRED")
    user = await service.user_of_session(session, token)
    _set_cookie(response, token)
    return _token_for(user)


@router.post("/auth/logout", status_code=204)
async def logout(response: Response, session: Session, token: SessionCookie = None) -> None:
    if token is not None:
        await service.close_session(session, token)
    response.delete_cookie(COOKIE, path="/auth")


@router.get("/me")
async def me(user: CurrentUser) -> UserOut:
    return UserOut.model_validate(user)


@router.patch("/me")
async def rename(data: GuestIn, user: CurrentUser, session: Session) -> UserOut:
    return UserOut.model_validate(await service.rename(session, user, data.name))
