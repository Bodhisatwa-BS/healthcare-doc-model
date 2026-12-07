# Glossary

Domain and project terms used across the code and docs.

## Healthcare and ABA

| Term | Meaning |
|---|---|
| **ABA** | Applied Behavior Analysis: therapy for children with autism, billed in 15-minute units |
| **RBT** | Registered Behavior Technician: delivers direct 1:1 therapy (the "technician" on session sheets) |
| **BCBA** | Board Certified Behavior Analyst: supervisor who writes the treatment plan and signs it |
| **Authorization (auth) letter** | Payer approval for a client to receive given CPT codes, up to approved units, between start and end dates |
| **Treatment plan** | BCBA's plan: diagnosis, goals (domain, target, baseline), recommended weekly hours by CPT |
| **Session sheet** | Record of one session: date, times, client, technician, CPT, targets with trial counts, signature |
| **Session note** | Free-text narrative of a session; note review checks it supports the billed service |
| **EOB** | Explanation of Benefits: payer's statement of what was billed, allowed, paid, adjusted |
| **Remit / 835** | Electronic remittance advice (X12 835): machine-readable version of payment and adjustments |
| **CPT** | Procedure code. ABA: 97151 (assessment), 97153 (direct by technician), 97155 (protocol modification by BCBA), 97156 (family guidance). Also 92507 (speech), 97530 (OT therapeutic activities) |
| **Unit** | 15 minutes of service for these CPT codes |
| **Billed / allowed / paid** | Amount charged / amount the payer's contract allows / amount actually paid. Rule: paid ≤ allowed ≤ billed |
| **CARC** | Claim Adjustment Reason Code: why a payer adjusted a claim |
| **Group code** | CARC group: CO (contractual), PR (patient responsibility), OA (other), PI (payer initiated), CR (correction) |
| **Patient responsibility** | What the family owes (copay, coinsurance, deductible) |
| **NPI** | National Provider Identifier: 10 digits, last digit is a Luhn check computed with prefix 80840 |
| **Member ID** | The client's insurance ID |
| **Medicaid** | State-run public insurance; the main payer in the target market |
| **RCM** | Revenue Cycle Management: billing firms and teams; buyers of this model |
| **PHI** | Protected Health Information (HIPAA): names, DOBs, member IDs, addresses, dates of service tied to a person, etc. |
| **BAA** | Business Associate Agreement: HIPAA contract required before handling a client's PHI |

## ML and project

| Term | Meaning |
|---|---|
| **Field envelope** | `value`, `confidence`, `page`, `bbox` (+ `bbox_source`, `rule_failures`) on every extracted field |
| **Approach A / B** | A = OCR + text LLM; B = vision-language model reading the page image |
| **VLM** | Vision-language model |
| **LoRA / QLoRA** | Low-rank adapters for cheap fine-tuning; QLoRA trains them over a 4-bit base |
| **Adapter** | A trained LoRA. Two here: extraction and note-support |
| **Guided decoding** | Constraining generation to a JSON Schema so output always parses (vLLM / Outlines) |
| **AWQ / GPTQ** | 4-bit post-training quantization methods for serving |
| **Calibration** | Whether confidence matches accuracy; target: ≥ 98% of fields with confidence ≥ 0.9 are correct |
| **Field F1** | F1 over individual fields after normalisation; headline accuracy metric |
| **Frontier API / baseline** | Large hosted model used only for the benchmark comparison |
| **Degradation** | Scan noise level: clean, mild, heavy |
| **External test slice** | Held-out open-source bills (D1), reported separately |
| **Gap-fill generator** | Our renderer for document types no open dataset covers |
| **D1–D15** | Dataset IDs in `data/sources.yaml` |
| **Zero egress** | No outbound network route from the deployment |
| **Model version** | MLflow registry version of base + adapter, returned with every API result |
