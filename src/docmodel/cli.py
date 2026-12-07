"""Command-line entry point: ``uv run docmodel --help``.

Sub-commands (data, train, eval, serve) are added as each module lands; keep each
command a thin wrapper around a library function so it can be tested without the CLI.
"""

from __future__ import annotations

import typer

from docmodel import __version__
from docmodel.common.settings import get_settings

app = typer.Typer(
    no_args_is_help=True, add_completion=False, help="ThinkByte private document model."
)


@app.command()
def version() -> None:
    """Print the package version."""
    typer.echo(__version__)


@app.command()
def info() -> None:
    """Print non-secret runtime settings."""
    settings = get_settings()
    typer.echo(f"docmodel {__version__}")
    typer.echo(f"env={settings.env} model_version={settings.model_version} seed={settings.seed}")
    typer.echo(f"data_dir={settings.data_dir}")


if __name__ == "__main__":
    app()
