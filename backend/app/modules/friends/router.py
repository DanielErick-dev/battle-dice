import uuid
from typing import Annotated

from fastapi import APIRouter, Path, Request

from app.core.rate_limit import RateLimit
from app.db.session import Session
from app.modules.auth.dependencies import CurrentUser
from app.modules.friends import service
from app.modules.friends.schemas import FriendIn, FriendProfileOut, FriendsOut, InviteIn
from app.modules.rooms.schemas import RoomCode

router = APIRouter(tags=["friends"])

# Enough for a table of friends, too few to go fishing for usernames.
requests = RateLimit(limit=20, seconds=5 * 60)
Code = Annotated[RoomCode, Path()]


@router.get("/me/friends")
async def my_friends(user: CurrentUser, request: Request, session: Session) -> FriendsOut:
    """Polled by the open screens: it also tells the friends this player is around."""
    return await service.overview(session, request.app.state.hub, user)


@router.post("/me/friends", status_code=204)
async def ask(data: FriendIn, user: CurrentUser, session: Session) -> None:
    requests.take(str(user.id))
    await service.ask(session, user, data.username)


@router.post("/me/friends/{friend_id}/accept", status_code=204)
async def accept(friend_id: uuid.UUID, user: CurrentUser, session: Session) -> None:
    await service.accept(session, user, friend_id)


@router.delete("/me/friends/{friend_id}", status_code=204)
async def remove(friend_id: uuid.UUID, user: CurrentUser, session: Session) -> None:
    await service.remove(session, user, friend_id)


@router.get("/me/friends/{friend_id}")
async def profile(friend_id: uuid.UUID, user: CurrentUser, session: Session) -> FriendProfileOut:
    return await service.profile(session, user, friend_id)


@router.post("/rooms/{code}/invites", status_code=204)
async def invite(code: Code, data: InviteIn, user: CurrentUser, session: Session) -> None:
    await service.invite(session, user, code, data.friend_id)


@router.post("/rooms/{code}/friends", status_code=204)
async def ask_in_room(code: Code, data: InviteIn, user: CurrentUser, session: Session) -> None:
    requests.take(str(user.id))
    await service.ask_in_room(session, user, code, data.friend_id)


@router.delete("/me/invites/{code}", status_code=204)
async def dismiss(code: Code, user: CurrentUser, session: Session) -> None:
    await service.dismiss(session, user, code)
