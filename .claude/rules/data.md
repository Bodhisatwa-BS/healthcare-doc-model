---
paths:
  - "src/docmodel/datasets/**"
  - "src/docmodel/augment/**"
  - "data/**"
  - "configs/data/**"
  - "tests/data/**"
---

# Data rules (read docs/DATA.md first)

- **Licence gate.** No download, adapter or generator input from a dataset unless `data/sources.yaml` has `licence_verified: true` and a `use` that allows it. Only CC0 / CC BY / CC BY-SA / Apache-2.0 / MIT / US-Gov-Public may feed `train` or `warmup`. CC BY-NC is `eval-only` at most. D14 (mtsamples) stays `excluded` until the lead signs off.
- Verify licences on the dataset's **own** page, not a mirror. Record version, download date and sha256.
- Changing any `use` or `licence` value in `sources.yaml` is an ask-first change.
- `data/raw/` is immutable: never edit downloads; fix things in the adapter.
- One adapter per dataset in `datasets/adapters/<id>_<name>.py`, emitting `labels.jsonl` rows exactly as specified in docs/DATA.md (`doc_type`, `degradation`, `source_dataset`, `bbox_source`, `schema_version`).
- Generator: deterministic for seed + config; record page + bbox at render time (`bbox_source: rendered`); fictional entities only (Faker), never names of real providers, payers' real members or real people.
- Splits are written once to `split.json`. Test and external-test IDs must never reach training or augmentation code: enforce with an assertion, not a convention.
- Augmentation touches the train split only.
- Never commit data files, generated PDFs or processed outputs; they go to private S3 with checksums in `manifest.json`.
- Every change here keeps `make data-check` green.
