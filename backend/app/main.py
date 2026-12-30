import asyncio
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text

from app.core.config import get_settings
from app.core.errors import install_error_handler
from app.db import models  # noqa: F401  (every table must be known before the first query)
from app.db.session import Session, connect
from app.modules.auth.router import router as auth_router
from app.modules.friends.router import router as friends_router
from app.modules.matches.engine import RulesEngine
from app.modules.matches.hub import MatchHub
from app.modules.matches.router import router as matches_router
from app.modules.matches.socket import router as socket_router
from app.modules.progress.organizador import Organizador
from app.modules.progress.router import router as progress_router
from app.modules.rooms.router import router as rooms_router


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncIterator[None]:
    settings = get_settings()
    database, app.state.sessions = connect(settings.database_url)
    app.state.engine = RulesEngine(settings.engine_url)
    app.state.organizador = Organizador(
        settings.organizador_url,
        token=settings.organizador_token.get_secret_value(),
        client_secret=settings.organizador_client_secret.get_secret_value(),
    )
    app.state.hub = MatchHub(app.state.sessions, app.state.engine, settings)
    sweeper = asyncio.create_task(app.state.hub.sweep_forever())
    yield
    sweeper.cancel()
    await asyncio.gather(sweeper, return_exceptions=True)
    await app.state.hub.stop()
    await app.state.engine.close()
    await app.state.organizador.close()
    await database.dispose()


def create_app() -> FastAPI:
    settings = get_settings()
    app = FastAPI(title="Battle Dice", lifespan=lifespan)
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_origin_regex=settings.cors_origin_regex,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )
    install_error_handler(app)
    for router in (auth_router, friends_router, rooms_router, matches_router, progress_router, socket_router):
        app.include_router(router)

    @app.get("/health", tags=["health"])
    async def health(session: Session) -> dict[str, bool]:
        await session.execute(text("select 1"))
        await app.state.engine.check()
        return {"ok": True}

    return app


app = create_app()
