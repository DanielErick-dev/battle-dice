"""Every table, imported in one place so Alembic sees them all."""

from app.modules.auth.models import LoginSession, User
from app.modules.friends.models import Friendship, RoomInvite
from app.modules.matches.models import Match, MatchCommand, MatchPlayer
from app.modules.rooms.models import Room, RoomSeat

__all__ = [
    "Friendship",
    "LoginSession",
    "Match",
    "MatchCommand",
    "MatchPlayer",
    "Room",
    "RoomInvite",
    "RoomSeat",
    "User",
]
