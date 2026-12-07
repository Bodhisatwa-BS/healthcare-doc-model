# Contributing

## Setup

```bash
make install   # uv creates .venv with Python 3.12
make hooks     # pre-commit
cp .env.example .env
make check
```

## Workflow

1. Pick a roadmap item ([docs/ROADMAP.md](docs/ROADMAP.md)).
2. Branch from `main`: `feat/…`, `fix/…`, `data/…`, `ml/…`, `infra/…`, `docs/…`, `chore/…`.
3. Small commits in [Conventional Commits](https://www.conventionalcommits.org/) style: `feat(validators): add NPI Luhn check`.
4. `make check` green locally, then open a PR using the template. CI must pass.
5. Update docs (and add an ADR for significant decisions) in the same PR.
6. Squash-merge after review. Tick the roadmap item.

## What needs a second pair of eyes

- Schema or API contract changes.
- Anything under `data/sources.yaml` (licences).
- Model promotions (MLflow run + F1 delta in the PR).
- Terraform, IAM, network rules.

## Adding things

| Adding | Do |
|---|---|
| A dependency | `uv add <pkg>` (or `uv add --optional <extra> <pkg>`); commit `uv.lock`; say why in the PR |
| A dataset | Verify licence on its own page → `sources.yaml` → download → checksum → S3 snapshot → `NOTICE` → `make data-check` |
| A training run | New YAML in `configs/train/`; run through the CLI so MLflow captures config, data and git SHA |
| A decision | Copy `docs/adr/0000-template.md` to the next number |

## Code review checklist

See [AGENTS.md](AGENTS.md) (rules, boundaries, definition of done) and [SECURITY.md](SECURITY.md).
