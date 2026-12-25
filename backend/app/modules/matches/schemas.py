import uuid
from datetime import datetime

from pydantic import BaseModel

from app.db.base import Json


class MatchPlayerOut(BaseModel):
    player_id: str
    name: str
    character: str
    is_bot: bool
    team: int | None
    is_me: bool
    won: bool


class MatchOut(BaseModel):
    id: uuid.UUID
    board: str
    map: str
    finished_at: datetime
    winner_id: str | None
    players: list[MatchPlayerOut]


class RecordingOut(BaseModel):
    opening: Json
    commands: list[Json]


class ReplayOut(BaseModel):
    match: MatchOut
    recording: RecordingOut


class CharacterRecord(BaseModel):
    character: str
    played: int
    won: int


class StatsOut(BaseModel):
    played: int
    won: int
    characters: list[CharacterRecord]


class RankingEntry(BaseModel):
    name: str
    played: int
    won: int
    is_me: bool
