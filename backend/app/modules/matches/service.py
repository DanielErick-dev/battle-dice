import uuid

from sqlalchemy import Integer, Select, cast, func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import defer, selectinload

from app.core.errors import AppError
from app.modules.auth.models import User, is_account
from app.modules.matches.models import Match, MatchCommand, MatchPlayer, MatchStatus
from app.modules.matches.schemas import (
    CharacterRecord,
    MatchOut,
    MatchPlayerOut,
    RankingEntry,
    RecordingOut,
    ReplayOut,
    StatsOut,
)

_WINS = func.sum(cast(MatchPlayer.won, Integer))


def _finished_by(user_id: uuid.UUID) -> Select[Match]:
    return (
        select(Match)
        .join(MatchPlayer)
        .where(MatchPlayer.user_id == user_id, Match.status == MatchStatus.finished)
    )


def _match_out(match: Match, user_id: uuid.UUID) -> MatchOut:
    winner = next((player for player in match.players if player.player_id == match.winner_id), None)
    return MatchOut(
        id=match.id,
        board=match.board,
        map=match.map,
        finished_at=match.finished_at or match.updated_at,
        winner_id=match.winner_id,
        players=[
            MatchPlayerOut(
                player_id=player.player_id,
                name=player.name,
                character=player.character,
                is_bot=player.is_bot,
                is_me=player.user_id == user_id,
                team=player.team,
                won=winner is not None
                and (player is winner or (player.team is not None and player.team == winner.team)),
            )
            for player in match.players
        ],
    )


async def history(session: AsyncSession, user_id: uuid.UUID, limit: int, offset: int) -> list[MatchOut]:
    matches = await session.scalars(
        _finished_by(user_id)
        .options(
            selectinload(Match.players),
            # Whole boards and decks, useless in a list.
            defer(Match.opening),
            defer(Match.state),
            defer(Match.stats),
        )
        .order_by(Match.finished_at.desc())
        .limit(limit)
        .offset(offset)
    )
    return [_match_out(match, user_id) for match in matches]


async def replay(session: AsyncSession, user_id: uuid.UUID, match_id: uuid.UUID) -> ReplayOut:
    """Only for who played it, and only once it's over: the recording shows every hand."""
    match = await session.scalar(
        _finished_by(user_id).where(Match.id == match_id).options(selectinload(Match.players))
    )
    if match is None:
        raise AppError(404, "UNKNOWN_MATCH")
    commands = await session.scalars(
        select(MatchCommand.command).where(MatchCommand.match_id == match_id).order_by(MatchCommand.seq)
    )
    return ReplayOut(
        match=_match_out(match, user_id),
        recording=RecordingOut(opening=match.opening, commands=list(commands)),
    )


async def stats(session: AsyncSession, user_id: uuid.UUID) -> StatsOut:
    rows = await session.execute(
        select(MatchPlayer.character, func.count(), _WINS)
        .join(Match)
        .where(MatchPlayer.user_id == user_id, Match.status == MatchStatus.finished)
        .group_by(MatchPlayer.character)
        .order_by(func.count().desc(), MatchPlayer.character)
    )
    characters = [CharacterRecord(character=name, played=played, won=won) for name, played, won in rows]
    return StatsOut(
        played=sum(record.played for record in characters),
        won=sum(record.won for record in characters),
        characters=characters,
    )


async def ranking(session: AsyncSession, me: uuid.UUID | None, limit: int) -> list[RankingEntry]:
    """Most wins first. Only matches between two or more accounts count: beating bots is practice."""
    contested = (
        select(MatchPlayer.match_id)
        .join(Match)
        .join(User)
        .where(Match.status == MatchStatus.finished, is_account())
        .group_by(MatchPlayer.match_id)
        .having(func.count() >= 2)
    )
    rows = await session.execute(
        select(User.id, User.name, func.count(), _WINS)
        .join(MatchPlayer)
        .where(MatchPlayer.match_id.in_(contested), is_account())
        .group_by(User.id)
        .order_by(_WINS.desc(), func.count(), User.name)
        .limit(limit)
    )
    return [
        RankingEntry(name=name, played=played, won=won, is_me=user_id == me)
        for user_id, name, played, won in rows
    ]
