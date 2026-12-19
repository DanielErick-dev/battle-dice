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
Email = Annotated[EmailStr, AfterValidator(str.lower)]
Password = Annotated[str, StringConstraints(min_length=8, max_length=128)]


class GuestIn(BaseModel):
    name: PlayerName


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
    email: str | None
    is_guest: bool


class TokenOut(BaseModel):
    access_token: str
    user: UserOut
