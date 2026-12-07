# PRD 3: Private Document Model with a Vision Demo (Standalone)

> **Standalone version.** Based on *Dev Brief: 3 Healthcare POC Projects* (Dec 6, 2026), PRD 3.
> Every place where Project 3 relied on Project 1 (synthetic data) or Project 2 (audit engine) has been rewritten so this project can be built, tested and demoed on its own. Training data now comes from open-source datasets (Kaggle and others), as directed by the lead, with a small generator only for the document types no open dataset covers. Everything else (the stack, architecture, model training, serving, security, evaluation and weeks 3–7 of the plan) is unchanged. The full list of edits is in [Changes from the original PRD](#changes-from-the-original-prd).

---

## Overview

A small open-weights model, fine-tuned to read messy healthcare paperwork and pull out structured data. It runs inside a private cloud with no data leaving it, and it beats or matches a frontier API at a fraction of the cost. It sells on its own to RCM and billing firms, and it offers a note-review API that any downstream audit or billing-review system can call.

### Ground rules

- Synthetic data only. No real patient data and no client data at any point in the POC. Public open-source datasets (Kaggle, Hugging Face, CMS / Synthea synthetic data) are allowed, as directed by the lead, provided they contain no real patient data and their licence allows our use (see [Training data](#training-data-open-source-datasets--gap-fill-generator)).
- Everything runs in our own cloud account, designed so it could be deployed into a client's AWS, Azure or GCP account with no data leaving it.
- Do not build crowded features: denial-appeal or billing agents. Stay with extraction and checking.
- Every extracted field must link back to where it came from (page and bounding box). Buyers must be able to check our work.

### What it reads

- **Authorization letters:** child, payer, service codes, approved hours, start and end dates.
- **Treatment plans:** goals, recommended hours, supervisor signature and date.
- **EOBs and remits:** billed amount, paid amount, adjustment and denial codes.
- **Session sheets:** date, times, technician, child, services delivered.

### How to build it

1. Build a labelled set of about 500 target documents from open-source datasets (Kaggle and others), with a small template generator filling the document types no open dataset covers (see [Training data](#training-data-open-source-datasets--gap-fill-generator)). Hold back 100 as a test set.
2. Run OCR, or a vision-language model, on the scans. Pick one 3–8B open model for extraction (for example a Qwen, Llama or Mistral variant).
3. Fine-tune with LoRA or QLoRA to output strict JSON for each document type.
4. Quantize and serve with vLLM in our own cloud account, with a redaction step before any logging.
5. Package the deployment as Terraform, so it can be stood up in a client's AWS, Azure or GCP account.

### Done when

- Field-level accuracy on the 100-document test set is within 2 points of the frontier API, or better.
- Cost per 1,000 documents is at least 70% lower than the frontier API.
- It runs with no outbound network calls, and we can show that during the demo.

---

## Goal, users and scope

Turn messy healthcare paperwork into validated JSON with a small fine-tuned model that runs entirely inside a private cloud. It should match a frontier API on accuracy while being at least 70% cheaper per document, with no data leaving the account.

### Users

| User | Need |
|---|---|
| Downstream systems (audit, billing-review or RCM tools that call our API) | Extracted authorization, plan and remit fields; note-support verdicts (does a session note support the billed service?) |
| RCM / billing firm CTO (buyer) | Proof of accuracy, cost and data residency before a paid 2-week benchmark sprint |
| Operations reviewer | A screen to see what was extracted, how confident the model is, and fix mistakes |

### In scope

- 4 document types: authorization letters, treatment plans, EOBs/remits, session sheets.
- Sourcing, licence-checking and converting open-source datasets (Kaggle, Hugging Face, CMS / Synthea synthetic data) into one labelled training, validation and test set.
- A small gap-fill template generator for the document types no open dataset covers (authorization letters, treatment plans, session sheets).
- Extraction to strict JSON schemas, field-level confidence, validation rules.
- Note-support classification as a standalone API capability (text in, verdict out).
- A benchmark harness comparing our model against a frontier API.
- A demo UI and a deployable Terraform package.

### Out of scope

- Denial-appeal or billing agents (crowded market).
- Clinical decision support of any kind.
- Training on any real client data during the POC.
- Insurance version of the document model.

---

## Training data (open-source datasets + gap-fill generator)

*(Replaces the original dependency on Project 1's dataset. As directed by the lead, training data comes from open-source datasets such as Kaggle.)*

### Finding

A search of Kaggle, Hugging Face and other open sources (Dec 2026) found **no open dataset with labelled authorization letters, ABA treatment plans or session sheets**. Real ones are full of patient data (PHI), so nobody publishes them. Open data does cover EOB-style bills, general form extraction, claim values and note text. The data plan is therefore:

1. **Open-source datasets first**, for everything they cover.
2. **A small gap-fill template generator**, only for the 3 document types no open dataset covers, seeded with values from open synthetic sources (Synthea, CMS, Kaggle claims tables).

### Dataset inventory

Licences below come from search listings and mirrors. Confirm each one on the dataset's own page before use.

| # | Dataset | Where | Size / content | Licence (verify) | Use in Project 3 |
|---|---|---|---|---|---|
| D1 | Noisy Medical Document Images | Kaggle `devp1866/noisy-medical-document-images-ocr` | 1,000 synthetic noisy images: 500 hospital bills (itemised charges, CPT, insurance adjustments) and 500 discharge summaries, with JSON labels | CC BY-SA 4.0 | EOB/remit-style training and an external test slice |
| D2 | Synthea FHIR ExplanationOfBenefit | Synthea (`synthetichealth/synthea`); CSIRO mirror on data.gov.au | Synthetic EOB records (NDJSON) | Apache 2.0 | Seed values for EOB layouts and the generator |
| D3 | CMS Blue Button 2.0 synthetic data | bluebutton.cms.gov | 10,000 synthetic Medicare enrollees, EOBs in FHIR | US government, public | Seed values for EOBs |
| D4 | CMS synthetic Medicare claims (RIF files) | data.cms.gov | Synthetic enrollment, fee-for-service claims, drug event files | US government, public | Seed values (payers, claim amounts, dates) |
| D5 | Kaggle health insurance claims tables | Kaggle `yash9439/health-insurance-claims`, `lakshmijetty/healthcare-claims-dataset` | Synthetic tabular claims | Check each page | Seed values for amounts, codes, dates |
| D6 | X12 835 examples + CMS 835 flat-file layout | x12.org/examples; cms.gov | Reference remittance scenarios and segment layout | Reference only | Templates for remit layouts and adjustment / CARC structure |
| D7 | CMS-1500 sample pack | gritworks.ai free datasets | 10 PDFs (readable + challenging version of each) | Check | Extra evaluation only (too small to train on) |
| D8 | FUNSD | guillaumejaume.github.io/FUNSD | 199 noisy scanned forms with boxes and entity links | Check (research) | Warm-up: form key-value extraction with boxes |
| D9 | SROIE v2 | Kaggle `urbikn/sroie-datasetv2` | 973 scanned receipts with key values | Check | Warm-up: key information extraction |
| D10 | CORD | Clova AI GitHub | 1,000 receipts with line items | Check | Warm-up: line-item extraction (similar to CPT line items) |
| D11 | High-Quality Invoice Images for OCR | Kaggle `osamahosamabdellatif/high-quality-invoice-images-for-ocr` | About 1,489 annotated invoices plus unannotated images | Check | Warm-up: billing-style documents |
| D12 | Scanned Images Dataset for OCR and VLM finetuning | Kaggle `suvroo/scanned-images-dataset-for-ocr-and-vlm-finetuning` | Scanned documents across 10 categories (forms, letters, memos and more) | Check | Warm-up and layout variety |
| D13 | RVL-CDIP | Hugging Face `aharley/rvl_cdip` | 400,000 document images, 16 classes | "Other" (research) | Optional: document-type pretraining, scan-noise backgrounds |
| D14 | Medical Transcriptions (mtsamples) | Kaggle `tboyle10/medicaltranscriptions` | About 5,000 sample medical transcriptions | CC0 | Base text for notes (**needs lead approval**, see data rules) |
| D15 | TRACE | Hugging Face `PomboLabs/TRACE` | 2,999 synthetic ABA teaching-program and session examples | CC BY-NC 4.0 | ABA wording reference and internal evaluation only (**not for training a commercial model**) |

**Excluded:** the synthetic Australian medical PDF library (CC BY-NC 4.0, non-commercial), and MIMIC or any other credentialed real-patient dataset (de-identified real PHI breaks the ground rules).

### Coverage by document type

| Document type | Source | Coverage |
|---|---|---|
| Authorization letter | Gap-fill generator, seeded from D2–D5 | Generated |
| Treatment plan | Gap-fill generator (D15 as ABA goal-wording reference only) | Generated |
| EOB / remit | D1 directly, plus generator layouts seeded from D2–D4 and D6 | Open + generated |
| Session sheet | Gap-fill generator | Generated |
| Note-support notes | D14 / generated ABA notes, labelled by us | Open text + new labels |
| General warm-up | D8–D13 | Open |

### Data rules

- **Licence check before use.** Record each dataset's name, URL, licence, version or download date, and checksum in `data/sources.yaml`. Only CC0, CC BY, CC BY-SA, Apache, MIT and US-government data may be used to train the commercial model. CC BY-NC data is for internal evaluation only, if at all.
- **No real patient data.** Synthetic datasets and real documents with no patient data (FUNSD, RVL-CDIP, receipts, invoices) are fine. mtsamples needs the lead's sign-off, because the samples may come from de-identified real reports.
- **Attribution.** Keep a `NOTICE` file with the attributions CC BY and CC BY-SA require.
- **Provenance per example.** Every row in `labels.jsonl` records `source_dataset`, so results can be broken down by source.
- **Snapshot.** Store a copy of every downloaded dataset in our private S3 bucket with checksums, so the build is reproducible even if a Kaggle page changes or disappears.

### Converting everything to one format

1. Download (Kaggle API, Hugging Face `datasets`, direct links) into `data/raw/<dataset>/`.
2. Convert each dataset's labels into the project's `labels.jsonl` format with one adapter per dataset.
   - **Target types** (D1 and generated documents) map to the 4 Pydantic schemas. D1 bills map onto the EOB/remit schema where fields line up (payer, claim number, date of service, CPT, units, billed, adjustments, paid, patient responsibility). Fields with no match stay null and are left out of scoring.
   - **Warm-up sets** (D8–D13) keep a simple key-value schema and are used only in the warm-up training stage.
3. **Bounding boxes:** keep boxes where the dataset provides them; the generator records them at render time; where a dataset has values but no boxes, align values to OCR tokens (PaddleOCR or docTR) and mark the field `bbox_source: aligned`.
4. Tag every document with `doc_type`, `degradation` (clean / mild / heavy) and `source_dataset`.

### Gap-fill generator (scoped down)

The generator builds only what open data lacks: authorization letters, treatment plans, session sheets, and extra EOB/remit layouts.

- **Values:** payers, dates, amounts and claim numbers from D2–D5; Faker for names, addresses and member IDs.
- **Realism:** fictional ABA and pediatric therapy providers in Indiana, Nebraska, North Carolina and Arizona, with state Medicaid and commercial payers. Service codes 97151, 97153, 97155, 97156 (ABA), 92507 and 97530 (speech and OT). Units are 15 minutes. NPIs are Luhn-valid, plus a few deliberately invalid ones for validator tests.
- **Messiness:** several layout templates per type, with deliberately messy versions: skewed scans, fax noise, handwriting-style fonts, stamps.
- **Tech:** Python 3.12, Faker, NumPy, Pydantic; Jinja2 + WeasyPrint to render PDFs, recording each field's page and bounding box at render time; Augraphy or OpenCV for degradation.
- **CLI:** `docgen build --seed 42 --out ./data/generated`.

### Note-support data

- Base text from D14 (if approved) and generated ABA session notes, with D15 used only as a style reference.
- Each note is paired with structured context: CPT code, billed minutes, client goals, rendering staff role.
- The labels `supports` / `partial` / `does_not_support` are created by us; no open dataset has them. "Partial" and "does not support" cases are planted: copy-pasted notes, missing data, notes describing a different service, duration mismatches.
- Starting target: about 1,500 labelled notes, split 70 / 15 / 15.

### Target composition and split

| Split | Content |
|---|---|
| Warm-up (optional stage 1) | D8–D13, converted to key-value format |
| Train (300) | Target-type documents: D1 bills mapped to EOB/remit plus generated documents, balanced across the 4 types |
| Validation (100) | Same mix; used for tuning only |
| Test (100) | 25 per document type, including heavy degradation; never augmented and never seen in training |
| External test | A held-out slice of D1 (for example 100 bills) never used in training, reported separately as "open-data messy scans" |

### Output folder

```
data/
  sources.yaml         # dataset name, URL, licence, version/date, checksum
  NOTICE               # attributions for CC BY / CC BY-SA data
  raw/<dataset>/       # untouched downloads (snapshot also in private S3)
  generated/           # gap-fill generator output (PDFs)
  processed/
    pdf/               # all target-type documents
    labels.jsonl       # value, page, bbox, doc_type, degradation, source_dataset
    split.json         # train / validation / test (300 / 100 / 100) + external test
    warmup/            # converted warm-up datasets
  notes/
    notes.jsonl        # note text + context + verdict label + source
    split.json         # train / validation / test for notes
  manifest.json        # seed, config hash, counts per source
```

### Acceptance tests

- Every dataset in `sources.yaml` has a licence approved for its use; no CC BY-NC data is in any training split.
- The same seed, config and source snapshots produce byte-identical processed output.
- Converted labels match their source annotations (spot-check 20 per dataset); each generated PDF's label matches the record it was rendered from.
- Every document carries `doc_type`, `degradation` and `source_dataset`; the test set includes heavy degradation.
- The test set and the external test slice are never augmented and never appear in training.
- A person with ABA operations experience reviews 10 generated PDFs and 20 notes and finds them plausible.

---

## Architecture

**Documents never leave the client cloud.**

```
┌──────────────────────── Client private cloud (VPC), no internet route ────────────────────────┐
│                                                                                               │
│  ┌──────────────┐    ┌──────────────────┐    ┌──────────────────┐    ┌──────────────────┐     │
│  │ Documents    │ →  │ Pre-processing   │ →  │ Extractor        │ →  │ Validator        │     │
│  │ PDFs, faxes, │    │ OCR or page      │    │ vLLM, 3 to 8B    │    │ Schema, rules,   │     │
│  │ scans; S3,   │    │ images, layout,  │    │ base + LoRA      │    │ confidence       │     │
│  │ client KMS   │    │ de-skew          │    │ adapters         │    │ scores           │     │
│  └──────────────┘    └──────────────────┘    └──────────────────┘    └────────┬─────────┘     │
│                                                                               ↓               │
│                      ┌──────────────────┐    ┌──────────────────┐    ┌──────────────────┐     │
│                      │ Review UI        │    │ Downstream       │ ←  │ API gateway      │     │
│                      │ Fix low-         │ ←──│ consumers        │    │ Auth, log        │     │
│                      │ confidence fields│    │ Fields and note  │    │ redaction,       │     │
│                      └──────────────────┘    │ review verdicts  │    │ batch queue      │     │
│                                              └──────────────────┘    └────────┬─────────┘     │
└───────────────────────────────────────────────────────────────────────────────┼───────────────┘
                                                                                ┆ blocked: no egress
                                                                       ┌────────┴─────────┐
                                                                       │ Internet and APIs│
                                                                       └──────────────────┘
```

Every component runs inside one client's VPC. Documents come in from S3, get extracted and validated, and go out through the gateway to downstream client systems or the review screen. Nothing can reach the internet.

---

## Document schemas and training pipeline

### Output schemas

Pydantic models, exported as JSON Schema. Every field carries `value`, `confidence`, `page` and `bbox`.

| Document | Fields |
|---|---|
| Authorization letter | payer, member ID, client name, DOB, provider NPI, auth number, CPT codes[], approved units per code, start date, end date, status |
| Treatment plan | client, diagnosis, goals[] (domain, target, baseline), recommended weekly hours by CPT, BCBA name, credential, signature present, signed date |
| EOB / remit | payer, claim number, date of service, CPT, units, billed, allowed, paid, adjustment group + reason codes[], patient responsibility |
| Session sheet | date, start, end, client, technician, CPT, targets[] with trial counts, signature present |

Example output:

```json
{
  "doc_type": "authorization_letter",
  "auth_number": {"value": "A-2026-118842", "confidence": 0.98, "page": 1, "bbox": [412, 188, 590, 206]},
  "approved_units": [{"cpt": "97153", "units": {"value": 1040, "confidence": 0.95}}],
  "end_date": {"value": "2027-03-31", "confidence": 0.97}
}
```

### Validation rules

Run after extraction; failures lower confidence and go to review.

- Dates parse and end date is after start date.
- CPT codes are in the allowed list; units are positive integers.
- Paid ≤ allowed ≤ billed on remits; adjustment codes are valid CARC codes.
- NPI passes the Luhn check.

### Two candidate approaches

Benchmark both in week 3, keep the winner.

1. **OCR + text model:** PaddleOCR or docTR for text and layout, then a 3–8B text model (Qwen, Llama or Mistral family) fine-tuned to emit the JSON.
2. **Vision-language model:** a 3–8B open VLM (for example the Qwen-VL family) fine-tuned to read the page image directly and emit the JSON.

Pick the current best open models at kickoff; check each model's licence allows commercial use.

### Training pipeline

1. **Data:** 300 train / 100 validation / 100 test target-type documents (open-source datasets plus gap-fill generator), with `labels.jsonl` ground truth, plus open form-extraction datasets (FUNSD, SROIE, CORD, invoices) for an optional warm-up stage.
2. **Augmentation:** re-render the generated training documents with new layouts and fonts, and apply degradation augmentation (Augraphy) to the open-source training images, to reach about 3,000 examples. Never augment the test set or the external test slice.
3. **Fine-tuning:** LoRA (QLoRA if memory-bound) with Hugging Face PEFT + TRL or Unsloth. Starting point: rank 16, alpha 32, learning rate 2e-4, 3 epochs, max sequence length 4,096. Tune on the validation set only. Optional stage 1: a short warm-up run on the open form-extraction datasets, then stage 2 on the target documents.
4. **Constrained decoding:** force output to match the JSON Schema (vLLM guided decoding or Outlines), so the output always parses.
5. **Confidence:** derive field confidence from token log-probabilities, combined with validation results.
6. **Note-support head:** a second LoRA adapter on the text model for note-support classification (does a session note support the billed CPT, duration and service?), trained on notes built from open-source text (mtsamples, if approved) and generated ABA notes, labelled by us as supports / partial / does not support.
7. **Tracking:** MLflow for runs, metrics and model versions. Every model version gets an ID that is returned with every API result, so any consumer can store which model produced it.

**Compute:** one cloud GPU with 24–80 GB memory (for example an A10G, L4 or A100) is enough for LoRA on a 7–8B model. Budget roughly a few hundred dollars of GPU time for the POC.

---

## Serving, deployment and security

### Serving

- vLLM with the base model plus LoRA adapters loaded side by side (extraction adapter, note-support adapter).
- Quantize to AWQ or GPTQ 4-bit for serving; confirm accuracy loss is under 1 point on the validation set.
- A FastAPI gateway in front of vLLM handles auth, PHI redaction in logs, schema validation and confidence scoring.
- Celery + Redis queue for batch jobs; synchronous endpoint for single documents in the demo.
- Project 3's own Postgres database for job metadata, the review queue, reviewer corrections and the audit log.

### API

| Method | Path | Purpose |
|---|---|---|
| POST | `/v1/extract` | Upload a PDF or image, optionally with `doc_type`; returns JSON with field confidence and boxes |
| POST | `/v1/batch` | Submit many documents; returns a job id |
| GET | `/v1/batch/{id}` | Job status and results |
| POST | `/v1/note-review` | Note text + context in, verdict + reasons + evidence spans out (public, documented contract for any downstream consumer) |
| GET | `/v1/models` | Loaded model and adapter versions |
| GET | `/v1/health` | Health check, GPU memory, queue depth |

**`/v1/note-review` contract**

- **Input:** note text plus structured context (CPT code, billed minutes, client goals from the treatment plan, rendering staff role).
- **Output:** strict JSON with `verdict` (`supports` / `partial` / `does_not_support`), `reasons[]`, `evidence_spans[]` (character offsets in the note), `confidence`, and `model_version`.
- Published as a JSON Schema in the OpenAPI docs.

### Deployment

Terraform module, AWS first; Azure and GCP later.

- Single-tenant: one client = one VPC, one deployment.
- GPU node: EC2 g5 or g6 instance (or EKS with a GPU node group), in a private subnet.
- S3 for documents and results, encrypted with a client-owned KMS key.
- **Zero egress:** no internet gateway or NAT on the inference subnet; model weights pulled from a private S3 bucket at boot; VPC endpoints for S3 and CloudWatch only.
- Client keeps ownership of fine-tuned adapters trained on their data (business terms still to confirm; see open questions).

### Security controls

- TLS everywhere; encryption at rest with KMS.
- API keys or SSO (OIDC) per user; role-based access.
- Redact names, DOBs, member IDs and addresses from any log line (Microsoft Presidio or similar).
- Audit log of every document processed and every result viewed.
- Delete documents after a configurable retention period (default 30 days).
- Ready for a Business Associate Agreement: document how each HIPAA safeguard is met before the first real client.

**Demo proof of zero egress:** show the VPC routing table and a blocked outbound `curl` from the inference box during the demo.

---

## Evaluation, demo UI, testing and plan

### Benchmark harness

A script that runs the same 100-document test set through our model and a frontier API (using the same JSON Schema and prompt), then writes a one-page report.

| Metric | How it's measured | POC target |
|---|---|---|
| Field-level F1 | Exact match after normalising dates, amounts and codes | Within 2 points of the frontier API, or better |
| Document-level accuracy | All required fields correct | Report only |
| Schema validity | Output parses and passes the schema | 100% (constrained decoding) |
| Calibration | High-confidence fields (≥ 0.9) are correct | ≥ 98% correct |
| Latency | p50 and p95 seconds per page | p95 under 5 s per page |
| Cost | $ per 1,000 documents (GPU hours vs API tokens) | At least 70% lower than the frontier API |
| Note-support | Precision and recall on the labelled note test set | Recall ≥ 90%, precision ≥ 85% |

Break results down by document type, by degradation level (clean, mild, heavy) and by source dataset, so the report shows where each model struggles. Report the external test slice (held-out open-source bills) separately.

### Demo UI

Standalone Next.js app (TypeScript, Tailwind).

1. **Live reading.** Drag in a PDF. The page renders on the left; extracted fields fill a form on the right. Each field highlights its box on the page, coloured by confidence.
2. **Side by side.** Pick 20 documents; run both models; two cost counters climb, ours slower.
3. **Review queue.** Low-confidence fields listed for a person to accept or correct; corrections saved as future training data.
4. **Benchmark report.** The one-page report, downloadable as PDF. This becomes the template for the paid 2-week benchmark sprint.
5. **Zero-egress panel.** Shows the deployment's network rules and a live blocked outbound call.

### Testing

- [ ] Unit tests for each schema validator.
- [ ] Data acceptance tests (licences approved, no CC BY-NC data in training, deterministic rebuild, labels match sources, test set never augmented).
- [ ] Regression test: every new model version must not drop field F1 on the test set by more than 0.5 points.
- [ ] Contract test: `/v1/note-review` returns the documented JSON shape (validated against its published JSON Schema).
- [ ] Terraform deploy to a fresh AWS account from scratch in under 1 hour.
- [ ] Egress test: outbound connections from the inference subnet fail.

### Week-by-week plan

| Week | Deliverable |
|---|---|
| Week 1 | Pydantic schemas for the 4 document types; download, snapshot and licence-check open datasets (`sources.yaml`); adapters converting D1 and warm-up sets to `labels.jsonl`; gap-fill generator templates for authorization letters, treatment plans and session sheets |
| Week 2 | Generator rendering with bounding boxes, seeded from Synthea / CMS / Kaggle claims; extra EOB/remit layouts; degradation (clean / mild / heavy); 300 / 100 / 100 split plus external test slice; note set with supports / partial / does-not-support labels; data acceptance tests |
| Week 3 | Schemas and validators; OCR + text model vs VLM baseline (no fine-tuning) on the validation set; choose approach; frontier API baseline |
| Week 4 | Augmentation; first LoRA run; constrained decoding; confidence scoring |
| Week 5 | Second training round; note-support adapter; vLLM serving with quantization; API gateway |
| Week 6 | Benchmark harness and report; demo UI screens 1–4; publish `/v1/note-review` contract and OpenAPI docs |
| Week 7 | Terraform zero-egress deploy; demo screen 5; security write-up; rehearse demo |

---

## Tech stack summary

| Layer | Choice |
|---|---|
| Language | Python 3.12 |
| Data sourcing | Kaggle API, Hugging Face `datasets`; open datasets listed in the Training data section |
| Gap-fill generator | Faker, NumPy, Jinja2 + WeasyPrint, Augraphy / OpenCV; seed values from Synthea / CMS synthetic data |
| Schemas | Pydantic → JSON Schema |
| OCR (approach 1) | PaddleOCR or docTR |
| Models | 3–8B open text model (Qwen / Llama / Mistral) or 3–8B open VLM (Qwen-VL family) |
| Fine-tuning | LoRA / QLoRA with Hugging Face PEFT + TRL or Unsloth |
| Constrained decoding | vLLM guided decoding or Outlines |
| Experiment tracking | MLflow |
| Serving | vLLM (multi-LoRA), AWQ / GPTQ 4-bit |
| API | FastAPI |
| Queue | Celery + Redis |
| Database | Postgres (job metadata, review queue, audit log) |
| PHI redaction | Microsoft Presidio |
| Auth | API keys or SSO (OIDC), role-based access |
| Frontend | Next.js (TypeScript, Tailwind) |
| Infra | Terraform; AWS EC2 g5/g6 or EKS GPU node group, S3 + KMS, VPC endpoints |
| Compute | One GPU, 24–80 GB (A10G, L4 or A100) |

---

## Risks

- Synthetic and open-source documents may be easier than real ones. Make heavy degradation part of the test set, and say plainly in sales that real-document accuracy is confirmed in the paid sprint.
- Frontier models improve and get cheaper fast. Re-run the benchmark before every sales meeting, and lean on data residency as well as cost.
- Open model licences vary. Check commercial-use terms before choosing a base model.
- No open dataset covers authorization letters, treatment plans or session sheets, so those come from our generator and may be cleaner than real ones. Keep the external test slice of open-source scans in every report.
- Dataset licences vary and Kaggle pages can change. Confirm each licence on its own page, keep `sources.yaml` and `NOTICE` current, and snapshot every dataset to private S3.
- Data preparation takes weeks 1–2; if it slips, the fine-tuning schedule slips with it. Keep the generator scoped to the 3 missing document types, extra EOB layouts and the note set.

## Open questions

- [ ] Choose the cloud account and budget for fine-tuning and serving.
- [ ] Choose the frontier API to benchmark against.
- [ ] Confirm business terms for client ownership of fine-tuned adapters.
- [ ] Confirm which engineers are free, and from which date.
- [ ] Lead approval to use mtsamples (D14) under the "no real patient data" rule.
- [ ] Lead confirmation that CC BY-NC datasets (TRACE, synthetic Australian medical PDFs) are excluded from training.
- [ ] Verify the licence of every dataset marked "Check" in the inventory.

---

## Changes from the original PRD

| Original (depends on Project 1 / 2) | Standalone version |
|---|---|
| Training data: 300 / 100 / 100 PDFs **from Project 1** with `labels.jsonl` | New section [Training data](#training-data-open-source-datasets--gap-fill-generator): open-source datasets (Kaggle, Hugging Face, CMS / Synthea) converted to one format, plus a small gap-fill generator for authorization letters, treatment plans and session sheets |
| Weeks 1–2: no Project 3 work (waiting on Project 1) | Weeks 1–2: source, licence-check and convert open datasets; build the gap-fill generator and note set. Weeks 3–7 are unchanged |
| User: "Project 2 engine" needing fields and verdicts **for check C08** | User: downstream systems (audit, billing-review, RCM tools) calling our API |
| "Note-support classification **for Project 2**" | Note-support classification as a standalone API capability |
| Note-support adapter "for **Project 2's C08** check" | Note-support adapter for classifying whether a note supports the billed service; trained on open-source and generated notes labelled by us |
| Model version ID "that **Project 2** stores with its results" | Model version ID returned with every API result |
| Architecture: gateway → "**Project 2 engine**" | Gateway → "Downstream consumers" |
| `/v1/note-review` "used by **Project 2**" | Public, documented contract with input/output spec in OpenAPI |
| Demo UI "Next.js page, **shares components with Project 2**" | Standalone Next.js app (TypeScript, Tailwind) |
| Shared Postgres and auth **with Project 2** | Project 3's own Postgres for job metadata, review queue and audit log |
| Testing: "Contract test **with Project 2**" | Contract test against the published JSON Schema; plus data acceptance tests |
| Week 6: "**Project 2 switches C08** to this model" | Week 6: publish `/v1/note-review` contract and OpenAPI docs |
| Metric "Note-support **(C08)**" | Metric "Note-support" |

---

## Data source references

- Noisy Medical Document Images (Kaggle mirror listing): https://hyper.ai/en/datasets/51709
- Synthea EOB files (CSIRO mirror): https://data.gov.au/data/dataset/fedora-pid_csiro-55835/resource/a77c754b-b820-4993-80c6-234046305541
- CMS Blue Button synthetic data: https://bluebutton.cms.gov/data/understanding-the-data
- CMS synthetic RIF files user guide: https://data.cms.gov/sites/default/files/2023-05/d51e1218-68c3-4c7c-9598-0b81f22fe903/User%20Guide%20-%20CMS%20Synthetic%20RIF%20Files%20May%202023_AM508_v2.pdf
- Kaggle health insurance claims: https://www.kaggle.com/datasets/yash9439/health-insurance-claims
- Kaggle healthcare-claims-dataset: https://www.kaggle.com/datasets/lakshmijetty/healthcare-claims-dataset
- X12 835 example: https://x12.org/examples/005010x221/example-1-dollars-and-data-sent-separately
- CMS 835 flat-file layout: https://www.cms.gov/medicare/billing/electronicbillingeditrans/downloads/835-flatfile.pdf
- CMS-1500 sample pack: https://gritworks.ai/resources/free-datasets/insurance
- FUNSD paper: https://arxiv.org/pdf/1905.13538
- SROIE v2 (Kaggle): https://www.kaggle.com/datasets/urbikn/sroie-datasetv2
- High-Quality Invoice Images for OCR (Kaggle): https://www.kaggle.com/datasets/osamahosamabdellatif/high-quality-invoice-images-for-ocr
- Scanned Images Dataset for OCR and VLM finetuning (Kaggle): https://www.kaggle.com/datasets/suvroo/scanned-images-dataset-for-ocr-and-vlm-finetuning
- RVL-CDIP (Hugging Face): https://huggingface.co/datasets/aharley/rvl_cdip
- Medical Transcriptions / mtsamples (Kaggle mirror): https://baselight.app/u/kaggle/dataset/tboyle10_medicaltranscriptions
- TRACE (Hugging Face): https://huggingface.co/datasets/PomboLabs/TRACE/blob/main/README.md
- Synthetic Australian medical PDF library (excluded, CC BY-NC): https://discuss.huggingface.co/t/synthetic-australian-medical-pdf-library-50-doc-free-sample-feedback-wanted-on-the-dataset/175820
