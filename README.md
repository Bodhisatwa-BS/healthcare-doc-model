# Healthcare Document Model (docmodel)

A small open-weights model, fine-tuned to read messy healthcare paperwork and return validated JSON with a confidence, page and bounding box for every field. It runs inside a private cloud with **no outbound network access**, and the target is to match a frontier API on accuracy at **≥ 70% lower cost**.

ThinkByte healthcare POC, **Project 3**, built standalone (no dependency on Projects 1 or 2).

| Reads | Extracts |
|---|---|
| Authorization letters | payer, member ID, client, provider NPI, auth number, CPT codes, approved units, dates, status |
| Treatment plans | client, diagnosis, goals, recommended weekly hours by CPT, BCBA, signature, signed date |
| EOBs / remits | payer, claim number, DOS, CPT, units, billed / allowed / paid, CARC codes, patient responsibility |
| Session sheets | date, start / end, client, technician, CPT, targets with trial counts, signature |

It also offers **note review**: does a session note support the billed service? (`supports` / `partial` / `does_not_support`, with evidence spans).

## Quick start

Requires [uv](https://docs.astral.sh/uv/) and GNU make. uv installs Python 3.12 for you.

```bash
make install        # .venv with core + dev dependencies
make hooks          # git pre-commit hooks
make check          # ruff + mypy --strict + fast tests: must pass before every commit
uv run docmodel --help
make ui-install && make ui   # dummy demo UI on http://localhost:4610
```

Optional stacks: `make install-all` adds the `data` (generator, dataset sourcing) and `gateway` (FastAPI, Celery, Presidio) extras. Training, OCR and serving extras are added in week 3 once the approach is chosen.

## Repository map

```
src/docmodel/        Python package (one subpackage per pipeline stage)
tests/               unit / integration / contract / data acceptance tests
configs/             YAML configs for data, training and serving runs
data/                dataset licence registry + NOTICE (data itself lives in S3)
docs/                PRD, design docs, ADRs, roadmap
ui/                  Next.js demo app (dummy mode now; real API in week 6)
infra/terraform/     zero-egress AWS deployment (week 7)
```

## Documentation

| Doc | Read it for |
|---|---|
| [ARCHITECTURE.md](ARCHITECTURE.md) | How the system fits together, module map, invariants |
| [AGENTS.md](AGENTS.md) | Rules for anyone (human or AI) changing this repo |
| [CONTRIBUTING.md](CONTRIBUTING.md) | Workflow, branches, commits, reviews |
| [SECURITY.md](SECURITY.md) | PHI handling, zero egress, HIPAA safeguards |
| [docs/README.md](docs/README.md) | Index of every design doc, ADR and the PRD |

## Status

Week 1 of 7 (Dec 2026). See [docs/ROADMAP.md](docs/ROADMAP.md).

## Ground rules

1. Synthetic or licence-cleared open data only. No real patient data, no client data.
2. No data leaves the deployment. Inference has no internet route.
3. Every extracted field links back to its page and bounding box.
4. Extraction and checking only. No denial-appeal or billing agents.
