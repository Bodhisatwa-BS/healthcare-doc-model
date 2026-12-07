"""Shared pytest fixtures.

Fixtures must be synthetic: never put real patient data, client data or PHI in a fixture.
GPU tests carry ``@pytest.mark.gpu``; tests that need internet carry ``@pytest.mark.network``.
"""

from __future__ import annotations

from pathlib import Path

import pytest

REPO_ROOT = Path(__file__).resolve().parents[1]


@pytest.fixture
def repo_root() -> Path:
    """Absolute path to the repository root."""
    return REPO_ROOT
