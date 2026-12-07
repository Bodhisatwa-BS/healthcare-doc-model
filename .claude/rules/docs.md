---
paths:
  - "docs/**"
  - "*.md"
---

# Documentation rules

- Precedence: PRD (requirements) → ADRs (decisions) → design docs → code comments. Fix the lower doc, or write an ADR to change a higher one.
- Do not edit `docs/prd/source/` (the original). Edits to the standalone PRD need the user's say-so.
- ADRs are append-only once Accepted: supersede with a new ADR rather than rewriting history.
- Keep `docs/README.md` (index) and the context map in CLAUDE.md in sync when adding or renaming a doc.
- Keep CLAUDE.md under ~120 lines and AGENTS.md under ~200; move detail into docs or `.claude/rules/`.
- Plain, short sentences; tables for comparisons; dates as YYYY-MM-DD.
