## What and why

<!-- One or two sentences. Link the roadmap item or ADR. -->

## How it was checked

- [ ] `make check` passes (ruff, mypy --strict, pytest)
- [ ] New behaviour has tests (validators, adapters, API contract as relevant)
- [ ] Model change? MLflow run ID: `...` and field-F1 delta vs current: `...` (must not drop > 0.5 pt)

## Safety checklist

- [ ] No real patient data, client data or PHI in code, tests, fixtures, logs or this PR
- [ ] No new outbound network call in the serving path (zero egress)
- [ ] Any new dataset is in `data/sources.yaml` with an approved licence (and `data/NOTICE` if CC BY / BY-SA)
- [ ] Test set / external test slice untouched by training and augmentation
- [ ] Docs updated (ARCHITECTURE, API, SCHEMAS, DATA, ROADMAP, ADR) where behaviour changed
