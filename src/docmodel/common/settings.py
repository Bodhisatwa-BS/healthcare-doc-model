"""Runtime settings, read from environment variables with the ``DOCMODEL_`` prefix.

Values never contain PHI. Secrets (API keys, DB passwords) come from the environment
or AWS Secrets Manager, never from code or committed files.
"""

from __future__ import annotations

from functools import lru_cache
from pathlib import Path
from typing import Literal

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Process-wide configuration. Construct through :func:`get_settings`."""

    model_config = SettingsConfigDict(env_prefix="DOCMODEL_", env_file=".env", extra="ignore")

    env: Literal["local", "ci", "poc-aws"] = "local"
    log_level: Literal["DEBUG", "INFO", "WARNING", "ERROR"] = "INFO"
    data_dir: Path = Path("data")
    seed: int = 42

    # Ports follow docs/LOCAL_PORTS.md (46xx block, never 3000).
    gateway_port: int = 4620
    vllm_base_url: str = "http://localhost:4630/v1"
    reader_url: str = "http://localhost:4640"
    model_version: str = "dev"

    database_url: str = "postgresql+psycopg://docmodel:docmodel@localhost:4660/docmodel"
    redis_url: str = "redis://localhost:4670/0"
    retention_days: int = Field(default=30, ge=1)


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    """Return the cached settings instance."""
    return Settings()
