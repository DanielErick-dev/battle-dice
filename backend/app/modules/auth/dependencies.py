from typing import Annotated

from fastapi import Depends
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from app.core.errors import AppError
from app.core.security import read_access_token
from app.db.session import Session
from app.modules.auth.models import User

_bearer = HTTPBearer(auto_error=False)

Credentials = Annotated[HTTPAuthorizationCredentials | None, Depends(_bearer)]


async def get_optional_user(session: Session, credentials: Credentials) -> User | None:
    """Nobody only without a token: an expired one is refused, so the browser renews it and asks again."""
    if credentials is None:
        return None
    user_id = read_access_token(credentials.credentials)
    user = await session.get(User, user_id) if user_id else None
    if user is None:
        raise AppError(401, "UNAUTHORIZED")
    return user


async def get_current_user(user: Annotated[User | None, Depends(get_optional_user)]) -> User:
    if user is None:
        raise AppError(401, "UNAUTHORIZED")
    return user


OptionalUser = Annotated[User | None, Depends(get_optional_user)]
CurrentUser = Annotated[User, Depends(get_current_user)]
