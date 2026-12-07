# Changelog

All notable changes to this project. Format: [Keep a Changelog](https://keepachangelog.com/en/1.1.0/). Versions follow SemVer; schema and API contract versions are noted explicitly.

## [Unreleased]

### Added
- Repository setup: uv project (Python 3.12, src layout), ruff, mypy --strict, pytest, pre-commit, GitHub Actions CI, Makefile.
- Agent and contributor docs: AGENTS.md, CLAUDE.md, ARCHITECTURE.md, SECURITY.md, CONTRIBUTING.md, design docs under `docs/`, ADRs 0001–0004.
- `data/sources.yaml` dataset licence registry (D1–D15) with acceptance tests.
- `docmodel` CLI (`version`, `info`) and runtime settings.
- Dummy demo UI (`ui/`, Next.js 16): 11 screens covering data, training, extraction, batch, review, note review, side-by-side, benchmark, zero egress and system health, all on mock data.
- Port plan (`docs/LOCAL_PORTS.md`): UI 4610, gateway 4620, vLLM 4630, reader 4640, MLflow 4650, Postgres 4660, Redis 4670. Never 3000.
