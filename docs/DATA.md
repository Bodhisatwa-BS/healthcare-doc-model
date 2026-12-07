# Training data

How training, validation and test data is sourced, licensed, converted and split. Full rationale and dataset research: [PRD, "Training data"](prd/PRD_Project3_Document_Model.md#training-data-open-source-datasets--gap-fill-generator). Decision record: [ADR-0002](adr/0002-open-source-data-plus-gap-fill-generator.md).

## Strategy

No open dataset contains labelled authorization letters, ABA treatment plans or session sheets (real ones are PHI). So:

1. **Open datasets first** for what they cover: EOB-style bills (D1), seed values (D2–D5), remit structure (D6), general form-extraction warm-up (D8–D12).
2. **Gap-fill generator** only for the 3 uncovered types plus extra EOB/remit layouts, seeded with values from D2–D5 and Faker.

The registry of all 15 candidate datasets, their licences and permitted use is **`data/sources.yaml`**. It is the source of truth; this page explains the rules.

## Licence rules

| Licence | May train the commercial model? |
|---|---|
| CC0, CC BY, CC BY-SA, Apache-2.0, MIT, US government public | Yes (CC BY / BY-SA need an entry in `data/NOTICE`) |
| CC BY-NC (e.g. TRACE D15) | No. Internal evaluation only |
| "Check" / research-only | No, until verified on the dataset's own page |

Workflow for any dataset:

1. Read the licence on the dataset's **own** page (not a mirror). Record it in `sources.yaml` and set `licence_verified: true`.
2. Only then download into `data/raw/<id>/`, record `version`, `downloaded` date and `sha256`.
3. Snapshot to the private S3 bucket.
4. Add a `NOTICE` entry if attribution is required.
5. `make data-check` must pass.

Pending lead decisions: mtsamples (D14) is `use: excluded` until sign-off; CC BY-NC datasets stay out of training.

## Unified label format: `labels.jsonl`

One JSON object per document:

```json
{
  "doc_id": "gen-auth-000123",
  "doc_type": "authorization_letter",
  "source_dataset": "generator",
  "degradation": "heavy",
  "pdf_path": "processed/pdf/gen-auth-000123.pdf",
  "pages": [{"page": 1, "width": 612, "height": 792}],
  "fields": {
    "auth_number": {"value": "A-2026-118842", "page": 1, "bbox": [412, 188, 590, 206], "bbox_source": "rendered"}
  },
  "schema_version": "1"
}
```

- `doc_type` ∈ the 4 types (warm-up sets use `warmup_kv` and a generic key-value shape).
- `degradation` ∈ `clean` | `mild` | `heavy`.
- `source_dataset` ∈ `D1`…`D15` | `generator`.
- `bbox_source`: `rendered` (generator), `annotated` (dataset boxes), `aligned` (matched to OCR tokens).
- Fields absent from a source are `null` and excluded from scoring.

`notes.jsonl` (note support): `note_id`, `note_text`, `context` {cpt, billed_minutes, client_goals, rendering_staff_role}, `verdict`, `evidence_spans`, `source`, `planted_error` (e.g. `copy_paste`, `duration_mismatch`, `wrong_service`, `missing_data`, or `null`).

## Splits

| Split | Content | Rules |
|---|---|---|
| Warm-up | D8–D12 key-value | Optional stage 1 training |
| Train | 300 target-type docs, balanced across 4 types | Only split that is augmented (to about 3,000) |
| Validation | 100 docs, same mix | All tuning decisions |
| Test | 100 docs, 25 per type, includes heavy degradation | Never trained on, augmented or tuned against |
| External test | About 100 held-out D1 bills | Reported separately as "open-data messy scans" |
| Notes | About 1,500 labelled notes, 70 / 15 / 15 | Same isolation rules |

Split membership is written once to `split.json` and is deterministic for a given seed and source snapshot.

## Gap-fill generator

- Types: authorization letter, treatment plan, session sheet; extra EOB/remit layouts.
- Values: payers, dates, amounts, claim numbers from D2–D5; Faker for names, addresses, member IDs.
- Realism: fictional ABA / pediatric therapy providers in Indiana, Nebraska, North Carolina, Arizona; state Medicaid + commercial payers; CPT 97151, 97153, 97155, 97156, 92507, 97530; 15-minute units; Luhn-valid NPIs plus a few planted invalid ones.
- Messiness: several layouts per type; skew, fax noise, handwriting-style fonts, stamps (Augraphy / OpenCV).
- Tech: Jinja2 + WeasyPrint, recording each field's page and bbox **at render time**.
- CLI (planned): `uv run docmodel data generate --seed 42 --out data/generated`.

## Acceptance tests (`make data-check`)

- Every dataset has a licence approved for its `use`; no CC BY-NC data in any training split.
- Same seed + config + source snapshots ⇒ byte-identical processed output.
- Converted labels match source annotations (spot-check 20 per dataset); generated labels match their render record.
- Every document carries `doc_type`, `degradation`, `source_dataset`; the test set includes heavy degradation.
- Test and external test IDs never appear in train / augmentation.
- Manual: a person with ABA operations experience reviews 10 generated PDFs and 20 notes.

## Storage

Only `sources.yaml`, `NOTICE` and `README.md` are in git. Everything else is gitignored and lives in private S3 with checksums in `data/manifest.json`. See [data/README.md](../data/README.md).
