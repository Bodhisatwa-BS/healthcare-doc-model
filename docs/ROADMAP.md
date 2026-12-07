# Roadmap

Seven-week POC. Week dates assume week 1 starts Mon 7 Dec 2026 (the brief is dated 6 Dec); adjust if the start date changes. Tick items as they merge. Source: [PRD, "Week-by-week plan"](prd/PRD_Project3_Document_Model.md#week-by-week-plan).

**Current week: 1**

## Week 0: repository setup ✅

- [x] uv project, ruff, mypy --strict, pytest, pre-commit, CI, Makefile
- [x] AGENTS.md, CLAUDE.md, ARCHITECTURE.md, design docs, ADRs 0001–0004
- [x] `data/sources.yaml` registry (D1–D15, licences unverified) + licence acceptance tests
- [x] Dummy demo UI for the whole flow on mock data (`ui/`, port 4610); port plan in `docs/LOCAL_PORTS.md`

## Week 1 (7 Dec): schemas and data sourcing

- [ ] Pydantic `Field` envelope + 4 document schemas + note-review schema; JSON Schema export; tests
- [ ] Validators (dates, CPT, units, money order, CARC, NPI Luhn) with table-driven tests
- [ ] Verify licence of each dataset on its own page; update `sources.yaml` and `NOTICE`
- [ ] Download, checksum and snapshot verified datasets to private S3
- [ ] Adapters: D1 → `labels.jsonl` (EOB/remit); warm-up sets (D8–D12) → key-value format
- [ ] Generator templates: authorization letter, treatment plan, session sheet

## Week 2 (14 Dec): generator, splits, notes

- [ ] Generator rendering with bounding boxes, seeded from Synthea / CMS / Kaggle claims
- [ ] Extra EOB/remit layouts; degradation levels clean / mild / heavy
- [ ] 300 / 100 / 100 split + external test slice; `split.json`, `manifest.json`
- [ ] Note set (~1,500) with supports / partial / does_not_support labels
- [ ] Data acceptance tests green; ABA-ops plausibility review (10 PDFs, 20 notes)

## Week 3 (21 Dec): baselines and approach decision

- [ ] OCR + text model vs VLM, no fine-tuning, on validation
- [ ] Frontier API baseline (same prompt and schema)
- [ ] Compare F1, p95 latency, cost → ADR choosing the approach and base model (licence checked)
- [ ] Add `ocr` / `train` / `serve` extras for the chosen stack

## Week 4 (28 Dec): first fine-tune

- [ ] Augmentation to ~3,000 train examples
- [ ] First LoRA run (r16, α32, lr 2e-4, 3 epochs, 4,096 tokens), MLflow tracked
- [ ] Guided decoding (100% schema validity)
- [ ] Confidence scoring + bbox alignment

## Week 5 (4 Jan): second round and serving

- [ ] Second training round from round-1 error analysis
- [ ] Note-support adapter (recall ≥ 90%, precision ≥ 85%)
- [ ] vLLM multi-LoRA serving with AWQ/GPTQ 4-bit (< 1 pt loss)
- [ ] FastAPI gateway: 6 endpoints, auth, Presidio redaction, Celery batch, audit log

## Week 6 (11 Jan): benchmark and demo UI

- [ ] Benchmark harness + one-page PDF report
- [ ] Demo UI screens 1–4 wired to the real gateway (dummy versions exist)
- [ ] Publish `/v1/note-review` contract + OpenAPI docs; contract tests
- [ ] Regression gate (F1 drop ≤ 0.5 pt)

## Week 7 (18 Jan): zero-egress deploy and rehearsal

- [ ] Terraform zero-egress deploy (< 1 h on a fresh account); egress test
- [ ] Demo screen 5 (zero-egress panel)
- [ ] Security write-up (HIPAA safeguards, audit log, retention)
- [ ] Demo rehearsal

## Done when

- [ ] Field F1 on the 100-doc test set within 2 points of the frontier API, or better
- [ ] Cost per 1,000 docs ≥ 70% lower than the frontier API
- [ ] No outbound network calls, shown live in the demo

## Open questions

- [ ] Cloud account and budget for fine-tuning and serving
- [ ] Which frontier API to benchmark against
- [ ] Business terms for client ownership of fine-tuned adapters
- [ ] Which engineers are free, and from when
- [ ] Lead approval to use mtsamples (D14) under the no-real-patient-data rule
- [ ] Lead confirmation that CC BY-NC datasets are excluded from training
- [ ] Licence verification for every dataset marked `check`

## Decisions log

| Date | Decision | Record |
|---|---|---|
| 2026-12-07 | Project 3 is standalone (no dependency on Projects 1 / 2) | [ADR-0001](adr/0001-standalone-project.md) |
| 2026-12-07 | Training data from open datasets + gap-fill generator (lead's direction) | [ADR-0002](adr/0002-open-source-data-plus-gap-fill-generator.md) |
| 2026-12-07 | Python tooling: uv, ruff, mypy --strict, pytest, src layout | [ADR-0004](adr/0004-python-tooling.md) |
