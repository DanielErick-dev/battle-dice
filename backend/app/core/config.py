from functools import lru_cache
from typing import Literal, Self

from pydantic import SecretStr, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

DEV_SECRET = "dev-only-secret-never-use-it-in-production"  # noqa: S105

# The dev server is opened by IP from phones on the home network.
DEV_ORIGINS = r"http://(localhost|127\.0\.0\.1|192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+)(:\d+)?"


class Settings(BaseSettings):
    """Read from the environment or .env, every name prefixed with BATTLE_DICE_."""

    model_config = SettingsConfigDict(env_prefix="BATTLE_DICE_", env_file=".env", extra="ignore")

    environment: Literal["development", "production"] = "development"
    database_url: str = "postgresql+psycopg://battledice:battledice@localhost:5433/battledice"
    engine_url: str = "http://localhost:4100"
    cors_origins: list[str] = ["http://localhost:3001"]

    jwt_secret: str = DEV_SECRET
    access_token_minutes: int = 15
    session_days: int = 30

    # The to-do app whose level opens the locked characters (see modules/progress/).
    organizador_url: str = ""
    # Everyone logs in there and has their own level.
    organizador_client_secret: SecretStr = SecretStr("")
    # Without the login above: the owner's level, for everyone.
    organizador_token: SecretStr = SecretStr("")

    # Match clock, in seconds (see modules/matches/live.py).
    bot_think_seconds: float = 0.7
    opening_seconds: float = 12
    # The longest a screen may take to load the board before its player's time starts anyway.
    loading_seconds: float = 300
    turn_seconds: float = 60
    turn_grace_seconds: float = 20
    reconnect_seconds: float = 45
    abandon_seconds: float = 30 * 60
    # Multiplies the animation time the engine reports; tests set it to 0.
    animation_scale: float = 1

    lobby_silence_seconds: float = 90

    # Far above what a person taps; a screen past it is hung up on.
    messages_per_ten_seconds: int = 80

    @property
    def production(self) -> bool:
        return self.environment == "production"

    @property
    def cors_origin_regex(self) -> str | None:
        return None if self.production else DEV_ORIGINS

    @model_validator(mode="after")
    def require_whole_link(self) -> Self:
        secret = self.organizador_client_secret.get_secret_value()
        if bool(self.organizador_url) != bool(secret or self.organizador_token.get_secret_value()):
            raise ValueError(
                "Set both BATTLE_DICE_ORGANIZADOR_URL and BATTLE_DICE_ORGANIZADOR_CLIENT_SECRET (or _TOKEN)"
            )
        if secret and len(secret) < 32:
            raise ValueError("BATTLE_DICE_ORGANIZADOR_CLIENT_SECRET must have 32+ characters")
        return self

    @model_validator(mode="after")
    def require_real_secret(self) -> Self:
        if self.production and (self.jwt_secret == DEV_SECRET or len(self.jwt_secret) < 32):
            raise ValueError("BATTLE_DICE_JWT_SECRET must be set to 32+ random characters in production")
        return self


@lru_cache
def get_settings() -> Settings:
    return Settings()
