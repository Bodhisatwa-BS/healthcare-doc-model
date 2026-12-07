---
name: new-adr
description: Record an architecture or project decision as a new ADR in docs/adr/ using the template, and link it from the roadmap decisions log. Use when a significant choice is made (model, approach, data source, contract, infra) or when the user says "record this decision".
---

# New ADR

1. List `docs/adr/` and take the next number (4 digits).
2. Copy `docs/adr/0000-template.md` to `docs/adr/NNNN-<kebab-title>.md`.
3. Fill Context, Options considered, Decision, Consequences from the conversation. Do not invent options or deciders that were not discussed: write "TBD" and ask.
4. Status: `Accepted` only if the user (or the lead, per the user) decided it; otherwise `Proposed`.
5. If it supersedes an ADR, set the old one's status to `Superseded by ADR-NNNN` (the only edit allowed to an Accepted ADR).
6. Add a row to the "Decisions log" in `docs/ROADMAP.md`, and update any doc the decision changes (ARCHITECTURE.md, docs/*.md).
