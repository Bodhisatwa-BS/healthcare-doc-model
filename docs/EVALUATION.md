# Evaluation and benchmark

The benchmark is the sales proof. Code: `src/docmodel/benchmark/`. It runs the same 100-document test set through our model and a frontier API (same JSON Schema, same prompt) and writes a one-page report.

## Metrics and targets

| Metric | How measured | POC target |
|---|---|---|
| Field-level F1 | Exact match after normalising dates, amounts and codes | Within 2 points of the frontier API, or better |
| Document-level accuracy | All required fields correct | Report only |
| Schema validity | Output parses and passes the schema | 100% |
| Calibration | Share of fields with confidence ≥ 0.9 that are correct | ≥ 98% |
| Latency | p50 and p95 seconds per page | p95 < 5 s per page |
| Cost | $ per 1,000 documents (GPU hours vs API tokens) | ≥ 70% lower than frontier API |
| Note support | Precision and recall on the labelled note test set | Recall ≥ 90%, precision ≥ 85% |

## Breakdowns

Every metric is reported by document type, degradation level (clean / mild / heavy) and source dataset. The external test slice (held-out D1 bills) is reported separately as "open-data messy scans".

## Rules

- Scoring excludes fields that are `null` in ground truth because the source lacks them (see [DATA.md](DATA.md)).
- Normalisation code is shared with validators so the metric and the product agree.
- Cost uses measured GPU wall-clock × instance price for ours, and actual token counts × published price for the frontier API. Record prices and date in the report.
- The frontier API runs **only** from a separate environment with internet, never from inside the zero-egress VPC, and only on synthetic / licence-cleared data.
- Re-run before every sales meeting: frontier models get better and cheaper.
- Regression gate: a new model version may not drop field F1 by more than 0.5 points.

## Report

One page, downloadable as PDF (also demo screen 4). It becomes the template for the paid 2-week benchmark sprint, so keep it client-readable: headline numbers, per-type table, calibration plot, cost comparison, and a plain note that real-document accuracy is confirmed in the sprint.
