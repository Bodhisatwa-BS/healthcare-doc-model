"""Smoke tests: the package imports and the CLI runs."""

from __future__ import annotations

from typer.testing import CliRunner

import docmodel
from docmodel.cli import app
from docmodel.common.settings import Settings


def test_version_is_set() -> None:
    assert docmodel.__version__ == "0.1.0"


def test_cli_version() -> None:
    result = CliRunner().invoke(app, ["version"])
    assert result.exit_code == 0
    assert docmodel.__version__ in result.stdout


def test_settings_defaults_are_safe() -> None:
    settings = Settings(_env_file=None)
    assert settings.retention_days == 30
    assert settings.env in {"local", "ci", "poc-aws"}


def test_default_ports_follow_the_port_plan() -> None:
    """docs/LOCAL_PORTS.md: 46xx block, never 3000."""
    settings = Settings(_env_file=None)
    assert settings.gateway_port == 4620
    assert ":4630/" in settings.vllm_base_url
    assert settings.reader_url.endswith(":4640")
    assert ":4660/" in settings.database_url
    assert ":4670/" in settings.redis_url
