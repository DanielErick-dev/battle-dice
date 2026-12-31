"""What a match writes to the database, each step in its own transaction."""

import uuid
from collections.abc import Iterable

from sqlalchemy import Update, update

from app.db.base import Json, now
from app.db.session import SessionMaker
from app.modules.matches.engine import Applied
from app.modules.matches.models import Match, MatchCommand, MatchPlayer, MatchStatus
from app.modules.rooms.models import Room, RoomSeat, RoomStatus


def build_match(
    *,
    room_id: uuid.UUID,
    board: str,
    map: str,
    rules: int | None,
    started: bool,
    state: Json,
    stats: Json,
    players: Iterable[MatchPlayer],
    seq: int = 0,
) -> Match:
    """A match about to be played, its players sitting in the order given."""
    seated = list(players)
    for position, player in enumerate(seated):
        player.position = position
    return Match(
        room_id=room_id,
        board=board,
        map=map,
        rules=rules,
        started=started,
        opening=state,
        state=state,
        stats=stats,
        first_seq=seq,
        seq=seq,
        players=seated,
    )


class MatchStore:
    """One room's current match in the database; a rematch moves it on to the new row."""

    def __init__(self, sessions: SessionMaker, room_id: uuid.UUID, match_id: uuid.UUID) -> None:
        self._sessions = sessions
        self.room_id = room_id
        self._match_id = match_id

    async def start(self) -> None:
        async with self._sessions.begin() as session:
            await session.execute(update(Match).where(Match.id == self._match_id).values(started=True))

    async def move(self, command: Json, result: Applied, seq: int) -> None:
        moment = now()
        values: Json = {"state": result.state, "stats": result.stats, "seq": seq, "updated_at": moment}
        if result.status.finished:
            values |= {
                "status": MatchStatus.finished,
                "winner_id": result.status.winner_id,
                "finished_at": moment,
            }
        async with self._sessions.begin() as session:
            session.add(MatchCommand(match_id=self._match_id, seq=seq, command=command))
            await session.execute(update(Match).where(Match.id == self._match_id).values(**values))
            if result.status.finished:
                await session.execute(
                    update(MatchPlayer)
                    .where(
                        MatchPlayer.match_id == self._match_id,
                        MatchPlayer.player_id.in_(result.status.winner_ids),
                        MatchPlayer.left.is_(False),
                    )
                    .values(won=True)
                )

    async def rematch(self, match: Match) -> None:
        """The old match keeps its result (or counts as abandoned) and the new row opens."""
        async with self._sessions.begin() as session:
            await session.execute(self._abandon())
            session.add(match)
            await session.flush()
        self._match_id = match.id

    async def seat(self, player_id: str, *, is_bot: bool, left: bool) -> None:
        async with self._sessions.begin() as session:
            await session.execute(
                update(MatchPlayer)
                .where(MatchPlayer.match_id == self._match_id, MatchPlayer.player_id == player_id)
                .values(is_bot=is_bot, left=left)
            )

    async def host(self, user_id: uuid.UUID) -> None:
        async with self._sessions.begin() as session:
            await session.execute(update(Room).where(Room.id == self.room_id).values(host_id=user_id))

    async def close(self, room_status: RoomStatus) -> None:
        values: Json = {"status": room_status, "updated_at": now()}
        if room_status is RoomStatus.closed:
            values["code"] = None
        async with self._sessions.begin() as session:
            await session.execute(self._abandon())
            await session.execute(update(Room).where(Room.id == self.room_id).values(**values))
            # Nobody polled the lobby during the match: without this the first to ask would find it empty.
            await session.execute(
                update(RoomSeat).where(RoomSeat.room_id == self.room_id).values(last_seen_at=now())
            )

    def _abandon(self) -> Update:
        return (
            update(Match)
            .where(Match.id == self._match_id, Match.status == MatchStatus.playing)
            .values(status=MatchStatus.abandoned, finished_at=now())
        )
