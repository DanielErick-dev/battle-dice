from typing import Annotated

from fastapi import APIRouter, Cookie, Header, Request, Response

from app.core.config import get_settings
from app.core.errors import AppError
from app.core.rate_limit import RateLimit
from app.core.security import create_access_token
from app.db.session import Session
from app.modules.auth import organizador, service
from app.modules.auth.dependencies import CurrentUser, OptionalUser
from app.modules.auth.models import User
from app.modules.auth.schemas import (
    ConsentOut,
    GuestIn,
    LoginIn,
    OrganizadorIn,
    RegisterIn,
    TokenOut,
    UsernameIn,
    UserOut,
    WaysIn,
)
from app.modules.progress.organizador import Organizador

router = APIRouter(tags=["auth"])

COOKIE = "battle_dice_session"
SessionCookie = Annotated[str | None, Cookie(alias=COOKIE)]
ATTEMPT_COOKIE = "battle_dice_login"
ATTEMPT_PATH = "/auth/organizador"
AttemptCookie = Annotated[str | None, Cookie(alias=ATTEMPT_COOKIE)]

failed_logins = RateLimit(limit=10, seconds=5 * 60)
new_accounts = RateLimit(limit=30, seconds=60 * 60)
organizador_logins = RateLimit(limit=20, seconds=5 * 60)


def _address(request: Request) -> str:
    return request.client.host if request.client else "unknown"


def _has_organizador_login(request: Request) -> bool:
    link: Organizador = request.app.state.organizador
    return link.has_login


def _organizador(request: Request) -> Organizador:
    if not _has_organizador_login(request):
        raise AppError(404, "ORGANIZADOR_OFF")
    link: Organizador = request.app.state.organizador
    return link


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
    if _has_organizador_login(request):
        raise AppError(403, "REGISTER_CLOSED")
    new_accounts.take(_address(request))
    return await _log_in(session, response, await service.register(session, data, guest))


@router.post("/auth/login")
async def login(data: LoginIn, request: Request, response: Response, session: Session) -> TokenOut:
    key = f"{_address(request)}:{data.email}"
    failed_logins.take(key)
    user = await service.login(session, data)
    failed_logins.give_back(key)
    return await _log_in(session, response, user)


@router.post("/auth/guest", status_code=201)
async def guest(data: GuestIn, request: Request, response: Response, session: Session) -> TokenOut:
    """Plays without an account: the cookie is the only way back in."""
    new_accounts.take(_address(request))
    return await _log_in(session, response, await service.create_guest(session, data.name))


@router.get("/auth/ways")
async def ways_in(request: Request) -> WaysIn:
    return WaysIn(organizador=_has_organizador_login(request))


@router.post("/auth/organizador")
async def start_organizador(
    request: Request, response: Response, origin: Annotated[str | None, Header()] = None
) -> ConsentOut:
    """The first half: the browser leaves for the Organizador, holding what it needs to finish."""
    link = _organizador(request)
    attempt = organizador.begin(origin)
    response.set_cookie(
        ATTEMPT_COOKIE,
        organizador.seal(attempt),
        max_age=organizador.ATTEMPT_MINUTES * 60,
        path=ATTEMPT_PATH,
        httponly=True,
        secure=get_settings().production,
        samesite="lax",
    )
    return ConsentOut(url=organizador.consent_url(link.base_url, attempt))


@router.post("/auth/organizador/finish")
async def finish_organizador(
    data: OrganizadorIn,
    request: Request,
    response: Response,
    session: Session,
    current: OptionalUser,
    sealed: AttemptCookie = None,
) -> TokenOut:
    """The second half: whoever was playing here keeps their account, now linked."""
    link = _organizador(request)
    organizador_logins.take(_address(request))
    attempt = organizador.unseal(sealed, data.state)
    identity = await link.identify(data.code, attempt.redirect_uri, attempt.verifier)
    response.delete_cookie(ATTEMPT_COOKIE, path=ATTEMPT_PATH)
    return await _log_in(session, response, await organizador.enter(session, identity, current))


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


@router.put("/me/username")
async def pick_username(data: UsernameIn, user: CurrentUser, session: Session) -> UserOut:
    return UserOut.model_validate(await service.pick_username(session, user, data.username))
