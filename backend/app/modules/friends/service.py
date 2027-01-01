import uuid
from datetime import timedelta

from sqlalchemy import ColumnElement, delete, or_, select
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.errors import AppError
from app.db.base import now
from app.modules.auth.models import User
from app.modules.friends.models import Friendship, RoomInvite
from app.modules.friends.schemas import (
    FriendOut,
    FriendProfileOut,
    FriendsOut,
    InviteOut,
    PersonOut,
    Presence,
)
from app.modules.matches import service as matches
from app.modules.matches.hub import MatchHub
from app.modules.rooms.models import Room, RoomSeat, RoomStatus

# The screens ask every few seconds; a mark this old means the tab is gone.
ONLINE_FOR = timedelta(seconds=45)
SEEN_EVERY = timedelta(seconds=10)
INVITE_LIFE = timedelta(minutes=10)
MAX_FRIENDS = 200


async def overview(session: AsyncSession, hub: MatchHub, user: User) -> FriendsOut:
    """Everything the friends panel shows; asking also marks `user` as online."""
    if user.last_seen_at is None or user.last_seen_at < now() - SEEN_EVERY:
        user.last_seen_at = now()
        await session.commit()
    pairs = list(await session.scalars(select(Friendship).where(_involves(user.id))))
    rows = await session.scalars(select(User).where(User.id.in_([pair.other(user.id) for pair in pairs])))
    people = {person.id: person for person in rows}
    playing = hub.playing()
    friends = [people[pair.other(user.id)] for pair in pairs if pair.accepted_at]
    waiting = [pair for pair in pairs if pair.accepted_at is None]
    return FriendsOut(
        friends=sorted(
            (
                FriendOut(**_person(friend).model_dump(), presence=_presence(friend, playing))
                for friend in friends
            ),
            key=lambda friend: (friend.presence is Presence.offline, friend.name.casefold()),
        ),
        received=[_person(people[p.other(user.id)]) for p in waiting if p.asked_by != user.id],
        sent=[_person(people[p.other(user.id)]) for p in waiting if p.asked_by == user.id],
        invites=await _invites(session, user.id),
    )


async def ask(session: AsyncSession, user: User, username: str) -> None:
    """Asks for a friendship; if the other had already asked, this accepts it."""
    await _ask(session, user, await session.scalar(select(User).where(User.username == username)))


async def ask_in_room(session: AsyncSession, user: User, code: str, other_id: uuid.UUID) -> None:
    """The same for somebody at the same table, whose @ nobody had to spell out."""
    table = select(RoomSeat.room_id).join(Room).where(Room.code == code)
    both = await session.scalars(
        select(User)
        .join(RoomSeat, RoomSeat.user_id == User.id)
        .where(RoomSeat.room_id.in_(table), User.id.in_([user.id, other_id]))
    )
    seated = {person.id: person for person in both}
    if user.id not in seated:
        raise AppError(404, "NOT_IN_ROOM")
    other = seated.get(other_id)
    await _ask(session, user, None if other is None or other.is_guest else other)


async def _ask(session: AsyncSession, user: User, other: User | None) -> None:
    if user.is_guest:
        raise AppError(403, "ACCOUNT_NEEDED")
    if other is None:
        raise AppError(404, "UNKNOWN_USERNAME")
    if other.id == user.id:
        raise AppError(422, "THAT_IS_YOU")
    count = await session.scalars(select(Friendship.id).where(_involves(user.id)).limit(MAX_FRIENDS))
    if len(count.all()) >= MAX_FRIENDS:
        raise AppError(409, "TOO_MANY_FRIENDS")
    low, high = sorted((user.id, other.id))
    # Two people asking each other at once: one inserts, the other finds the row and accepts it.
    await session.execute(
        insert(Friendship)
        .values(id=uuid.uuid4(), low_id=low, high_id=high, asked_by=user.id, created_at=now())
        .on_conflict_do_nothing(index_elements=["low_id", "high_id"])
    )
    pair = await _pair(session, user.id, other.id)
    if pair and pair.asked_by != user.id and pair.accepted_at is None:
        pair.accepted_at = now()
    await session.commit()


async def accept(session: AsyncSession, user: User, other_id: uuid.UUID) -> None:
    pair = await _pair(session, user.id, other_id)
    if pair is None or (pair.accepted_at is None and pair.asked_by == user.id):
        raise AppError(404, "UNKNOWN_REQUEST")
    pair.accepted_at = pair.accepted_at or now()
    await session.commit()


async def remove(session: AsyncSession, user: User, other_id: uuid.UUID) -> None:
    """Ends a friendship, refuses a request or takes one back; the invites between the two go too."""
    low, high = sorted((user.id, other_id))
    await session.execute(delete(Friendship).where(Friendship.low_id == low, Friendship.high_id == high))
    await session.execute(
        delete(RoomInvite).where(
            RoomInvite.from_id.in_([user.id, other_id]), RoomInvite.to_id.in_([user.id, other_id])
        )
    )
    await session.commit()


async def profile(session: AsyncSession, user: User, friend_id: uuid.UUID) -> FriendProfileOut:
    friend = await _friend(session, user.id, friend_id)
    return FriendProfileOut(
        **_person(friend).model_dump(),
        since=friend.created_at,
        stats=await matches.stats(session, friend.id),
    )


async def invite(session: AsyncSession, user: User, code: str, friend_id: uuid.UUID) -> None:
    """Calls a friend to the lobby `user` sits in; calling again renews it."""
    room = await session.scalar(
        select(Room).join(RoomSeat).where(Room.code == code, RoomSeat.user_id == user.id)
    )
    if room is None:
        raise AppError(404, "NOT_IN_ROOM")
    if room.status is not RoomStatus.lobby:
        raise AppError(409, "MATCH_IN_PROGRESS")
    friend = await _friend(session, user.id, friend_id)
    call = insert(RoomInvite).values(
        id=uuid.uuid4(), room_id=room.id, from_id=user.id, to_id=friend.id, created_at=now()
    )
    await session.execute(
        call.on_conflict_do_update(
            index_elements=["room_id", "to_id"], set_={"from_id": user.id, "created_at": now()}
        )
    )
    await session.commit()


async def dismiss(session: AsyncSession, user: User, code: str) -> None:
    room = select(Room.id).where(Room.code == code).scalar_subquery()
    await session.execute(delete(RoomInvite).where(RoomInvite.to_id == user.id, RoomInvite.room_id == room))
    await session.commit()


async def _invites(session: AsyncSession, user_id: uuid.UUID) -> list[InviteOut]:
    """The calls still worth answering: a fresh one, to a lobby they aren't in yet."""
    seated = select(RoomSeat.id).where(RoomSeat.room_id == Room.id, RoomSeat.user_id == user_id)
    rows = await session.execute(
        select(Room.code, User.name)
        .join(RoomInvite, RoomInvite.room_id == Room.id)
        .join(User, User.id == RoomInvite.from_id)
        .where(
            RoomInvite.to_id == user_id,
            RoomInvite.created_at > now() - INVITE_LIFE,
            Room.status == RoomStatus.lobby,
            ~seated.exists(),
        )
        .order_by(RoomInvite.created_at.desc())
    )
    return [InviteOut(code=code, from_name=name) for code, name in rows if code]


async def _friend(session: AsyncSession, user_id: uuid.UUID, friend_id: uuid.UUID) -> User:
    pair = await _pair(session, user_id, friend_id)
    friend = await session.get(User, friend_id) if pair and pair.accepted_at else None
    if friend is None:
        raise AppError(404, "NOT_FRIENDS")
    return friend


async def _pair(session: AsyncSession, a: uuid.UUID, b: uuid.UUID) -> Friendship | None:
    low, high = sorted((a, b))
    return await session.scalar(
        select(Friendship).where(Friendship.low_id == low, Friendship.high_id == high).with_for_update()
    )


def _involves(user_id: uuid.UUID) -> ColumnElement[bool]:
    return or_(Friendship.low_id == user_id, Friendship.high_id == user_id)


def _person(user: User) -> PersonOut:
    return PersonOut(id=user.id, name=user.name, username=user.username)


def _presence(user: User, playing: set[uuid.UUID]) -> Presence:
    if user.id in playing:
        return Presence.playing
    fresh = user.last_seen_at is not None and user.last_seen_at > now() - ONLINE_FOR
    return Presence.online if fresh else Presence.offline
