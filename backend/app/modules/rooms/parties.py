"""Party mode: the TV is the host, and the phones sit down through the WebSocket."""

from sqlalchemy import select

from app.core.config import get_settings
from app.core.errors import AppError
from app.modules.auth.models import User
from app.modules.matches.live import LiveMatch
from app.modules.matches.models import Match, MatchPlayer
from app.modules.rooms.base import DealtSeat, RoomBase
from app.modules.rooms.models import Room, RoomKind
from app.modules.rooms.schemas import PartyIn, RoomOut


class PartyService(RoomBase):
    async def open(self, user: User, data: PartyIn) -> RoomOut:
        current = await self._find(data.code) if data.code else None
        mine = current is not None and current.host_id == user.id and current.kind is RoomKind.party
        if current and mine and await self._same_party(current, data):
            # The TV reloaded: the match goes on where it was, even if a character has been locked since.
            return await self._out(current, user.id)
        await self._check_setup(user, data.board, data.map, data.characters)
        teams = len(data.characters) // data.team_size if data.team_size else 0
        if data.team_size and (teams < 2 or len(data.characters) % data.team_size):
            raise AppError(422, "UNEVEN_TEAMS")
        # Only once the new table is known to be good: a refusal leaves the old one standing.
        if data.code and mine:
            await self.close(data.code, user)
        room = Room(
            kind=RoomKind.party,
            host_id=user.id,
            board=data.board,
            map=data.map,
            team_size=data.team_size,
            seats=[],
        )
        await self._store_with_code(room, data.code)
        await self._deal(
            room,
            [
                DealtSeat(character, is_bot=index in data.bots, team=index % teams if teams else None)
                for index, character in enumerate(data.characters)
            ],
            started=False,
            charged=data.charged_abilities and not get_settings().production,
        )
        await self._save(room)
        return await self._out(room, user.id)

    async def begin(self, code: str, user: User) -> None:
        await (await self._table(code, user)).begin()

    async def restart(self, code: str, user: User) -> None:
        await (await self._table(code, user)).restart()

    async def set_bot(self, code: str, user: User, player_id: str, is_bot: bool) -> None:
        await (await self._table(code, user)).set_bot(player_id, is_bot)

    async def _table(self, code: str, user: User) -> LiveMatch:
        room = await self._hosted(code, user)
        live = await self._live(room) if room.kind is RoomKind.party else None
        if live is None:
            raise AppError(404, "UNKNOWN_ROOM")
        return live

    async def _same_party(self, room: Room, data: PartyIn) -> bool:
        characters = await self.session.scalars(
            select(MatchPlayer.character)
            .where(
                MatchPlayer.match_id
                == select(Match.id)
                .where(Match.room_id == room.id)
                .order_by(Match.created_at.desc())
                .limit(1)
                .scalar_subquery()
            )
            .order_by(MatchPlayer.position)
        )
        return (room.board, room.map, room.team_size, list(characters)) == (
            data.board,
            data.map,
            data.team_size,
            data.characters,
        )
