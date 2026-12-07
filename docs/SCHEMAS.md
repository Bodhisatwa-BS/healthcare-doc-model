# Output schemas and validation rules

The schema is the contract for training targets, guided decoding, API responses, the benchmark and the UI. Code: `src/docmodel/schemas/` (Pydantic v2, exported to JSON Schema). Rules: `src/docmodel/validators/`.

Changing a schema is an **ask-first** change: it invalidates labels, trained adapters and API consumers. Bump the schema version and note it in `CHANGELOG.md`.

## Field envelope

Every extracted field uses the same envelope:

| Key | Type | Meaning |
|---|---|---|
| `value` | typed (str, int, Decimal, date, enum, list) or `null` | Normalised value. `null` when the field is absent from the document |
| `confidence` | float 0–1 | From token log-probs, lowered by validator failures |
| `page` | int, 1-based | Page the value was found on |
| `bbox` | `[x0, y0, x1, y1]` | Box on that page |
| `bbox_source` | `rendered` \| `annotated` \| `aligned` | How the box was obtained (training labels and API output) |
| `rule_failures` | list[str] | Validator codes that fired (empty when clean) |

Coordinate convention (set at repo setup; confirm in week 1): PDF points, origin top-left, page size recorded per page so the UI can scale.

Normalisation: dates ISO `YYYY-MM-DD`; times `HH:MM` 24h; money as decimal strings with 2 places; CPT as 5-char strings; codes upper-case.

## Document types

| `doc_type` | Fields |
|---|---|
| `authorization_letter` | payer, member_id, client_name, dob, provider_npi, auth_number, cpt_codes[], approved_units per code, start_date, end_date, status |
| `treatment_plan` | client, diagnosis, goals[] (domain, target, baseline), recommended weekly hours by CPT, bcba_name, credential, signature_present, signed_date |
| `eob_remit` | payer, claim_number, date_of_service, cpt, units, billed, allowed, paid, adjustment group + reason codes[], patient_responsibility |
| `session_sheet` | date, start, end, client, technician, cpt, targets[] with trial counts, signature_present |

Example (from the PRD):

```json
{
  "doc_type": "authorization_letter",
  "auth_number": {"value": "A-2026-118842", "confidence": 0.98, "page": 1, "bbox": [412, 188, 590, 206]},
  "approved_units": [{"cpt": "97153", "units": {"value": 1040, "confidence": 0.95}}],
  "end_date": {"value": "2027-03-31", "confidence": 0.97}
}
```

## Note-review contract

Used by `POST /v1/note-review`. Full spec in [API.md](API.md).

- **Input:** `note_text`, `context` { `cpt`, `billed_minutes`, `client_goals[]`, `rendering_staff_role` }.
- **Output:** `verdict` (`supports` | `partial` | `does_not_support`), `reasons[]`, `evidence_spans[]` (`{start, end}` character offsets into `note_text`), `confidence`, `model_version`.

## Validation rules

Run after extraction. Each failure adds a code to `rule_failures`, lowers confidence and routes the field to review.

| Code | Applies to | Rule |
|---|---|---|
| `DATE_PARSE` | all dates | Parses to a valid date |
| `DATE_ORDER` | auth letter | `end_date` after `start_date` |
| `CPT_ALLOWED` | all CPT | In the allowed list (start: 97151, 97153, 97155, 97156, 92507, 97530; extend in config) |
| `UNITS_POSITIVE` | units | Positive integer (1 unit = 15 minutes) |
| `MONEY_ORDER` | EOB / remit | paid ≤ allowed ≤ billed |
| `CARC_VALID` | EOB / remit | Adjustment reason codes are valid CARC codes; group code in CO / PR / OA / PI / CR |
| `NPI_LUHN` | provider NPI | 10 digits, passes Luhn with the `80840` prefix |

Validators are pure functions with table-driven tests, including deliberate failures (the generator plants invalid NPIs for this).
