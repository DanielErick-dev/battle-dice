import uuid
from typing import Annotated

from fastapi import APIRouter, Depends, Path, Request

from app.db.session import Session
from app.modules.auth.dependencies import CurrentUser
from app.modules.rooms.parties import PartyService
from app.modules.rooms.schemas import (
    BotPatch,
    CompanionIn,
    JoinIn,
    PartyIn,
    PartySeatIn,
    RoomCode,
    RoomIn,
    RoomListing,
    RoomOut,
    RoomPatch,
    SeatPatch,
)
from app.modules.rooms.service import RoomService

router = APIRouter(tags=["rooms"])


def get_rooms(request: Request, session: Session) -> RoomService:
    return RoomService(
        session, request.app.state.engine, request.app.state.hub, request.app.state.organizador
    )


def get_parties(request: Request, session: Session) -> PartyService:
    return PartyService(
        session, request.app.state.engine, request.app.state.hub, request.app.state.organizador
    )


Rooms = Annotated[RoomService, Depends(get_rooms)]
Parties = Annotated[PartyService, Depends(get_parties)]
Code = Annotated[RoomCode, Path()]


@router.get("/rooms")
async def open_rooms(rooms: Rooms) -> list[RoomListing]:
    return await rooms.open_rooms()


@router.post("/rooms", status_code=201)
async def create(data: RoomIn, user: CurrentUser, rooms: Rooms) -> RoomOut:
    return await rooms.create(user, data)


@router.get("/me/room")
async def my_room(user: CurrentUser, rooms: Rooms) -> RoomOut | None:
    return await rooms.mine(user)


@router.get("/rooms/{code}")
async def view(code: Code, user: CurrentUser, rooms: Rooms) -> RoomOut:
    """Polled by the lobby: it also tells the room this player is still there."""
    return await rooms.view(code, user)


@router.patch("/rooms/{code}")
async def update(code: Code, data: RoomPatch, user: CurrentUser, rooms: Rooms) -> RoomOut:
    return await rooms.update(code, user, data)


@router.delete("/rooms/{code}", status_code=204)
async def close(code: Code, user: CurrentUser, rooms: Rooms) -> None:
    await rooms.close(code, user)


@router.post("/rooms/{code}/join")
async def join(code: Code, data: JoinIn, user: CurrentUser, rooms: Rooms) -> RoomOut:
    return await rooms.join(code, user, data)


@router.post("/rooms/{code}/leave", status_code=204)
async def leave(code: Code, user: CurrentUser, rooms: Rooms) -> None:
    """In the lobby frees the seat; during a match gives up, and the computer plays on."""
    await rooms.leave(code, user)


@router.patch("/rooms/{code}/me")
async def update_my_seat(code: Code, data: SeatPatch, user: CurrentUser, rooms: Rooms) -> RoomOut:
    return await rooms.update_my_seat(code, user, data)


@router.post("/rooms/{code}/companions", status_code=201)
async def add_companion(code: Code, data: CompanionIn, user: CurrentUser, rooms: Rooms) -> RoomOut:
    """A friend playing on the same screen as whoever asks."""
    return await rooms.add_companion(code, user, data)


@router.patch("/rooms/{code}/companions/{seat_id}")
async def update_companion(
    code: Code, seat_id: uuid.UUID, data: BotPatch, user: CurrentUser, rooms: Rooms
) -> RoomOut:
    return await rooms.update_companion(code, user, seat_id, data)


@router.post("/rooms/{code}/bots", status_code=201)
async def add_bot(code: Code, data: JoinIn, user: CurrentUser, rooms: Rooms) -> RoomOut:
    return await rooms.add_bot(code, user, data)


@router.patch("/rooms/{code}/bots/{seat_id}")
async def update_bot(
    code: Code, seat_id: uuid.UUID, data: BotPatch, user: CurrentUser, rooms: Rooms
) -> RoomOut:
    return await rooms.update_bot(code, user, seat_id, data)


@router.delete("/rooms/{code}/seats/{seat_id}")
async def remove_seat(code: Code, seat_id: uuid.UUID, user: CurrentUser, rooms: Rooms) -> RoomOut:
    return await rooms.remove_seat(code, user, seat_id)


@router.post("/rooms/{code}/start")
async def start(code: Code, user: CurrentUser, rooms: Rooms) -> RoomOut:
    return await rooms.start(code, user)


@router.post("/rooms/{code}/lobby")
async def back_to_lobby(code: Code, user: CurrentUser, rooms: Rooms) -> RoomOut:
    return await rooms.back_to_lobby(code, user)


@router.post("/parties", status_code=201)
async def open_party(data: PartyIn, user: CurrentUser, parties: Parties) -> RoomOut:
    """The TV opens a table; opening the same one again (a reload) brings the match back."""
    return await parties.open(user, data)


@router.post("/parties/{code}/start", status_code=204)
async def begin_party(code: Code, user: CurrentUser, parties: Parties) -> None:
    await parties.begin(code, user)


@router.post("/parties/{code}/restart", status_code=204)
async def restart_party(code: Code, user: CurrentUser, parties: Parties) -> None:
    await parties.restart(code, user)


@router.put("/parties/{code}/seats/{player_id}", status_code=204)
async def set_party_bot(
    code: Code, player_id: str, data: PartySeatIn, user: CurrentUser, parties: Parties
) -> None:
    await parties.set_bot(code, user, player_id, data.bot)
