from fastapi import APIRouter, Request
from pydantic import BaseModel

from app.modules.auth.dependencies import OptionalUser

router = APIRouter(tags=["progress"])


class ProgressOut(BaseModel):
    """`level` opens the locked characters for whoever asks; null means nothing is locked."""

    level: int | None


@router.get("/progress")
async def progress(request: Request, user: OptionalUser) -> ProgressOut:
    account = user.organizador_id if user else None
    return ProgressOut(level=await request.app.state.organizador.level(account))
