# Architecture

How `docmodel` fits together. Read this before changing module boundaries, data flow or anything in the serving path. Requirements live in the [PRD](docs/prd/PRD_Project3_Document_Model.md); this file describes the design that meets them.

## Bird's-eye view

Two worlds share one codebase:

- **Offline (build time):** gather and generate labelled data, fine-tune LoRA adapters, benchmark against a frontier API. Runs on a laptop + one rented GPU, with internet.
- **Online (run time):** serve the model behind an API inside a client VPC with **no internet route**. Documents never leave.

```
 OFFLINE (internet allowed)                         ONLINE (client VPC, zero egress)
 ─────────────────────────                          ─────────────────────────────────────────────
 open datasets ─┐                                   S3 (client KMS)
 (Kaggle, HF,   │  adapters                          │  PDFs, faxes, scans
  CMS, Synthea) ├──────────► labels.jsonl            ▼
                │            split.json          ┌────────────┐   ┌────────────┐   ┌────────────┐
 gap-fill ──────┘            notes.jsonl         │ preprocess │──►│ inference  │──►│ validators │
 generator                       │               │ pages, OCR,│   │ vLLM base +│   │ rules →    │
                                 ▼               │ de-skew    │   │ LoRA, JSON │   │ confidence │
                     augment ─► train (LoRA) ──► └────────────┘   │ guided dec.│   └─────┬──────┘
                                 │  MLflow          ▲             └────────────┘         ▼
                                 ▼                  │ weights from               ┌────────────┐
                     benchmark ◄─ frontier API      │ private S3 at boot         │  gateway   │──► downstream
                     1-page report                  │                            │ FastAPI,   │    systems
                                 │                  │                            │ auth, audit│──► review UI
                                 └── adapters ──────┘                            └─────┬──────┘
                                     (versioned)                                       │ batch
                                                                                 Celery + Redis, Postgres
```

## Request flow: `POST /v1/extract`

1. **Gateway** authenticates (API key / OIDC), assigns a request ID, writes an audit-log row, stores the upload in S3.
2. **Preprocess** renders pages to images, runs OCR (Approach A) or prepares images (Approach B), de-skews, and keeps OCR tokens with boxes for alignment.
3. **Inference** classifies `doc_type` if not given, builds the prompt, calls vLLM with the extraction adapter and **guided decoding against the doc type's JSON Schema**, so output always parses. Token log-probs are kept per field.
4. **Alignment** finds each extracted value in the OCR tokens to set `page` + `bbox` (the model does not emit coordinates; see ADR-0003).
5. **Validators** run the business rules. A failure lowers that field's confidence and adds a rule code.
6. **Gateway** returns the JSON with `model_version`. Fields below the review threshold appear in the review queue.

`POST /v1/note-review` follows the same path with the note-support adapter and text input only. `POST /v1/batch` enqueues a Celery job per document.

## Code map

Package `src/docmodel/`. Each subpackage has one job; its `__init__.py` docstring states it.

| Module | Responsibility | Runs where |
|---|---|---|
| `common` | Settings (`DOCMODEL_*` env), PHI-safe logging, redaction, IDs | both |
| `schemas` | Pydantic models for the 4 doc types + note review; `Field` envelope (value, confidence, page, bbox); JSON Schema export | both |
| `validators` | Pure rule functions; no I/O | both |
| `datasets` | `sources.yaml` loader, adapters D1–D15 → `labels.jsonl`, gap-fill generator, splits, manifest | offline |
| `augment` | Re-render + Augraphy degradation of **train only** | offline |
| `preprocess` | PDF → page images, OCR tokens + boxes, de-skew | both |
| `inference` | vLLM client, guided decoding, logprob → confidence, value → bbox alignment | both |
| `train` | PEFT + TRL / Unsloth LoRA runs, MLflow logging, adapter export | offline (GPU) |
| `benchmark` | Test-set runner for our model and the frontier API; metrics; 1-page PDF report | offline |
| `gateway` | FastAPI app, auth, audit log, review queue endpoints | online |
| `workers` | Celery batch jobs | online |
| `cli.py` | `docmodel` command: thin wrappers over library functions | both |

Outside the package: `configs/` (YAML run configs), `ui/` (Next.js demo, calls gateway only), `infra/terraform/` (zero-egress AWS), `tests/`, `docs/`.

### Dependency rules

```
common  ◄─  schemas  ◄─  validators  ◄─  preprocess, inference, datasets, augment
                                          ▲            ▲
                              gateway, workers      train, benchmark
```

- Arrows point at what may be imported. `inference` never imports `gateway`; `train` / `benchmark` never import `gateway` / `workers`.
- Heavy dependencies are optional extras (`data`, `gateway`; `ocr`, `train`, `serve` from week 3). Import them lazily inside the module that needs them, so `import docmodel` stays light.

## Architectural invariants

Things that must stay true. Breaking one needs an ADR.

1. **Schema-first.** The Pydantic schema is the contract for training targets, guided decoding, API responses, the benchmark and the UI. Change it in one place; everything else derives from it.
2. **Every field = value + confidence + page + bbox.** Coordinates are in PDF points, origin top-left, `[x0, y0, x1, y1]`, `page` is 1-based.
3. **Output always parses.** Guided decoding, not post-hoc repair. Schema validity target is 100%.
4. **Confidence means something.** Fields with confidence ≥ 0.9 must be ≥ 98% correct on the test set. Validator failures always lower confidence.
5. **No egress at run time.** Online modules do not open outbound connections. Hugging Face / vLLM run with `HF_HUB_OFFLINE=1`. Weights come from private S3.
6. **No PHI in logs, metrics or traces.** Only IDs, counts, timings, codes.
7. **Model provenance.** Every response carries `model_version` (MLflow registered model + adapter version). Every run records config hash, data manifest hash and git SHA.
8. **Test set isolation.** Split membership is fixed in `split.json`; training, augmentation and tuning code refuse test / external-test IDs.
9. **Single-tenant deploys.** One client = one VPC = one deployment. No shared state across clients.

## Cross-cutting concerns

- **Configuration:** `pydantic-settings` (`docmodel.common.settings`) for runtime; YAML in `configs/` for runs. Never hard-code thresholds.
- **Errors:** library code raises typed exceptions; the gateway maps them to HTTP problem responses without echoing document text.
- **Observability:** structured JSON logs to CloudWatch (redacted), request IDs throughout, metrics for latency (p50/p95 per page), queue depth, GPU memory.
- **Reproducibility:** fixed seeds, `uv.lock`, data manifest with checksums, MLflow runs.
- **Security:** see [SECURITY.md](SECURITY.md).

## Where to go next

- Field definitions and rules: [docs/SCHEMAS.md](docs/SCHEMAS.md)
- Data sourcing, labels format, splits: [docs/DATA.md](docs/DATA.md)
- Model approaches, training, decoding, confidence: [docs/ML_PIPELINE.md](docs/ML_PIPELINE.md)
- Endpoints and contracts: [docs/API.md](docs/API.md)
- Metrics and report: [docs/EVALUATION.md](docs/EVALUATION.md)
- Terraform and zero egress: [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)
- Decisions: [docs/adr/](docs/adr/)
