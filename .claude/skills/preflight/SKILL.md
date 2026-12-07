---
name: preflight
description: Run the full pre-PR gate for this repo - lint, types, tests, data acceptance tests, plus a safety scan for PHI, secrets, egress and data files in the diff. Use before opening a PR or when the user asks whether a change is ready.
---

# Preflight

Run these in order and report each result honestly (paste failing output; do not summarise a failure as a pass).

1. `make check` (ruff, mypy --strict, fast tests).
2. `make data-check` if anything under `data/`, `src/docmodel/datasets/` or `src/docmodel/augment/` changed.
3. Diff hygiene on `git diff --stat main...HEAD` and `git status --porcelain`:
   - no files under `data/raw|generated|processed|notes/`, no `*.safetensors|*.bin|*.pt|*.gguf`, no `.env`, no `kaggle.json`;
   - no notebooks with outputs.
4. Delegate a review of the diff to the `phi-security-reviewer` subagent when the change touches `gateway/`, `workers/`, `inference/`, `preprocess/`, `infra/`, logging or fixtures. Delegate to `ml-experiment-reviewer` when it touches `train/`, `inference/`, `benchmark/` or `configs/`.
5. Docs sync: if a schema, API, dataset or decision changed, confirm the matching doc (docs/SCHEMAS.md, docs/API.md, docs/DATA.md, ADR, docs/ROADMAP.md, CHANGELOG.md) changed too.

Finish with a short table: check | result | action needed.
