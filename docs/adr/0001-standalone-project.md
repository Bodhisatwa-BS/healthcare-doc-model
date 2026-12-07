# ADR-0001: Build Project 3 standalone

- **Status:** Accepted
- **Date:** 2026-12-07
- **Deciders:** Project 3 owner, with the lead

## Context

The Dev Brief (6 Dec 2026) chains the three POC projects: Project 1 (synthetic ABA company) supplies Project 3's ~500 labelled PDFs, and Project 2 (audit engine) consumes Project 3's `/v1/note-review` for its check C08, shares Postgres, auth and UI components. That makes Project 3 blocked by Project 1 in weeks 1–2 and coupled to Project 2's schedule.

## Decision

Project 3 is built, tested and demoed on its own:

- It sources its own training data (see ADR-0002).
- `/v1/note-review` is a public, documented API for any downstream consumer, not Project 2's C08 check.
- Every response carries `model_version` (instead of Project 2 storing it).
- Its own Postgres, auth and standalone Next.js app.
- Contract tests validate against the published JSON Schema rather than against Project 2.

Stack, architecture, training, serving, security, evaluation and weeks 3–7 are unchanged from PRD 3. Full change list: PRD, "Changes from the original PRD".

## Consequences

- Weeks 1–2 now carry data work (sourcing, generator, labels).
- Project 2 can still integrate later through the public API; nothing here assumes it.
