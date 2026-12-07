# ADR-0002: Open-source datasets plus a gap-fill generator

- **Status:** Accepted (lead's direction); two approvals pending
- **Date:** 2026-12-07
- **Deciders:** Lead; Project 3 owner

## Context

With Project 1 decoupled (ADR-0001), the lead directed that training data come from open sources such as Kaggle. A search of Kaggle, Hugging Face and public government sources found no labelled authorization letters, ABA treatment plans or session sheets (real ones are PHI). Open data does cover EOB-style bills, claim values, remit structure, note text and generic form extraction.

## Options considered

1. **Open data only.** Cannot cover 3 of 4 document types; the accuracy target would be untestable on them.
2. **Full synthetic company generator (Project 1 style).** Too much work for the timeline.
3. **Open data first, small generator for the gaps.** Chosen.

## Decision

- Use open datasets for what they cover: D1 (EOB-style bills, also the external test slice), D2–D5 (seed values), D6 (remit structure), D8–D12 (warm-up).
- A gap-fill generator renders authorization letters, treatment plans, session sheets and extra EOB layouts, recording bbox at render time.
- Licence gate: only CC0 / CC BY / CC BY-SA / Apache / MIT / US-gov data trains the commercial model. `data/sources.yaml` is the registry; `make data-check` enforces it.

Pending: lead sign-off on mtsamples (D14, currently `excluded`); lead confirmation that CC BY-NC sets (TRACE D15) stay out of training.

## Consequences

- Three of four target types are synthetic and may be cleaner than real documents. Mitigation: heavy degradation in the test set; always report the external open-data slice; say plainly that real-document accuracy is confirmed in the paid sprint.
- Licences must be verified on each dataset's own page before download.
