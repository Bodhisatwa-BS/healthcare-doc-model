# ADR-0004: Python tooling and repository layout

- **Status:** Accepted
- **Date:** 2026-12-07
- **Deciders:** Project 3 owner

## Context

One codebase covers data generation, training, benchmarking, serving and an API, with very different dependency weights (torch / vLLM vs a FastAPI gateway). The repo must be easy for humans and coding agents to navigate and hard to break.

## Decision

- **Python 3.12**, single package `docmodel` in a **src layout** (`src/docmodel/`), one subpackage per pipeline stage.
- **uv** for environments, locking (`uv.lock`) and running; hatchling build backend.
- Heavy stacks are **optional extras** (`data`, `gateway` now; `ocr`, `train`, `serve` added in week 3 once the approach is chosen), so the gateway image never pulls training libraries.
- **ruff** (lint + format, line length 100), **mypy --strict** with the Pydantic plugin, **pytest** with markers `gpu`, `slow`, `network`, `contract`, `data`.
- **pre-commit** hooks and GitHub Actions CI run the same gate as `make check`.
- `AGENTS.md` holds tool-neutral agent rules; `CLAUDE.md` imports it; path-scoped rules in `.claude/rules/`.

## Consequences

- One lockfile for everything; extras that conflict (e.g. vLLM vs training pins) may need separate lock groups later. Revisit in week 3.
- A uv workspace split (e.g. separate `gateway` package) is deferred until image size or dependency conflicts demand it.
