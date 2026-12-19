import uuid
from typing import Annotated

from fastapi import APIRouter, Query

from app.db.session import Session
from app.modules.auth.dependencies import CurrentUser, OptionalUser
from app.modules.matches import service
from app.modules.matches.schemas import MatchOut, RankingEntry, ReplayOut, StatsOut

router = APIRouter(tags=["matches"])

Limit = Annotated[int, Query(ge=1, le=50)]


@router.get("/me/matches")
async def my_matches(
    user: CurrentUser, session: Session, limit: Limit = 20, offset: Annotated[int, Query(ge=0)] = 0
) -> list[MatchOut]:
    return await service.history(session, user.id, limit, offset)


@router.get("/me/stats")
async def my_stats(user: CurrentUser, session: Session) -> StatsOut:
    return await service.stats(session, user.id)


@router.get("/matches/{match_id}/replay")
async def replay(match_id: uuid.UUID, user: CurrentUser, session: Session) -> ReplayOut:
    return await service.replay(session, user.id, match_id)


@router.get("/ranking")
async def ranking(user: OptionalUser, session: Session, limit: Limit = 20) -> list[RankingEntry]:
    return await service.ranking(session, user.id if user else None, limit)
