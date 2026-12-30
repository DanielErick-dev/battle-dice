import uuid
from typing import Annotated

from pydantic import AfterValidator, BaseModel, ConfigDict, EmailStr, StringConstraints

# No control characters: Postgres can't store a NUL, and the rest only break the screens.
PlayerName = Annotated[
    str,
    StringConstraints(
        strip_whitespace=True, min_length=2, max_length=20, pattern=r"^[^\x00-\x1f\x7f-\x9f]*$"
    ),
]
Username = Annotated[
    str,
    StringConstraints(strip_whitespace=True, to_lower=True, pattern=r"^@?[a-zA-Z0-9_]{3,20}$"),
    AfterValidator(lambda typed: typed.removeprefix("@")),
]
Email = Annotated[EmailStr, AfterValidator(str.lower)]
Password = Annotated[str, StringConstraints(min_length=8, max_length=128)]


class GuestIn(BaseModel):
    name: PlayerName


class UsernameIn(BaseModel):
    username: Username


class RegisterIn(GuestIn):
    email: Email
    password: Password


class LoginIn(BaseModel):
    email: Email
    password: Annotated[str, StringConstraints(max_length=128)]


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    name: str
    username: str | None
    email: str | None
    is_guest: bool
    has_organizador: bool


class WaysIn(BaseModel):
    """`organizador`: accounts are made there, and e-mail and password only let the old ones back in."""

    organizador: bool


class ConsentOut(BaseModel):
    """Where the browser goes to log in."""

    url: str


class OrganizadorIn(BaseModel):
    code: Annotated[str, StringConstraints(min_length=1, max_length=512)]
    state: Annotated[str, StringConstraints(min_length=1, max_length=512)]


class TokenOut(BaseModel):
    access_token: str
    user: UserOut
