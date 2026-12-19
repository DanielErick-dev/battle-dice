from fastapi import APIRouter, Request
from pydantic import BaseModel

router = APIRouter(tags=["progress"])


class ProgressOut(BaseModel):
    """`level` opens the locked characters, for every player alike; null means nothing is locked."""

    level: int | None


@router.get("/progress")
async def progress(request: Request) -> ProgressOut:
    return ProgressOut(level=await request.app.state.organizador.level())
