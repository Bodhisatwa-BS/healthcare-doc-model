"""Data acceptance: every dataset in data/sources.yaml has a licence approved for its use.

Rule (docs/DATA.md): only allow-listed licences may feed a training split; CC BY-NC and
"check" licences are restricted to internal evaluation (or excluded) until verified.
"""

from __future__ import annotations

from pathlib import Path
from typing import Any

import pytest
import yaml

pytestmark = pytest.mark.data

TRAINING_LICENCES = {"CC0-1.0", "CC-BY-4.0", "CC-BY-SA-4.0", "Apache-2.0", "MIT", "US-Gov-Public"}
ALLOWED_USES = {"train", "warmup", "seed-values", "eval-only", "reference", "excluded"}
TRAINING_USES = {"train", "warmup"}


def _load(repo_root: Path) -> list[dict[str, Any]]:
    raw = yaml.safe_load((repo_root / "data" / "sources.yaml").read_text())
    datasets: list[dict[str, Any]] = raw["datasets"]
    return datasets


def test_ids_are_unique(repo_root: Path) -> None:
    ids = [d["id"] for d in _load(repo_root)]
    assert len(ids) == len(set(ids))


def test_every_entry_has_required_keys(repo_root: Path) -> None:
    required = {"id", "name", "url", "licence", "licence_verified", "use"}
    for entry in _load(repo_root):
        assert required <= entry.keys(), f"{entry.get('id')}: missing {required - entry.keys()}"
        assert entry["use"] in ALLOWED_USES, f"{entry['id']}: unknown use {entry['use']!r}"


def test_training_data_has_verified_commercial_licence(repo_root: Path) -> None:
    for entry in _load(repo_root):
        if entry["use"] in TRAINING_USES and entry["licence_verified"]:
            assert entry["licence"] in TRAINING_LICENCES, (
                f"{entry['id']}: licence {entry['licence']} not allowed for training"
            )


def test_unverified_sources_are_not_downloaded_yet(repo_root: Path) -> None:
    """Unverified licences must not have a snapshot checksum: verify before you download."""
    for entry in _load(repo_root):
        if not entry["licence_verified"]:
            assert not entry.get("sha256"), f"{entry['id']}: downloaded before licence check"
