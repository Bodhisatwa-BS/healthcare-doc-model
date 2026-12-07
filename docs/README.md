# Documentation index

| Doc | What it covers | Read when |
|---|---|---|
| [prd/PRD_Project3_Document_Model.md](prd/PRD_Project3_Document_Model.md) | Standalone PRD: requirements, dataset research, targets | Questions of *what* and *why* |
| [prd/source/](prd/source/) | Original PRD 3 PDF from the Dev Brief | Checking the original wording |
| [../ARCHITECTURE.md](../ARCHITECTURE.md) | System design, module map, invariants | Before structural changes |
| [SCHEMAS.md](SCHEMAS.md) | Field envelope, 4 doc schemas, note-review shape, validation rules | Touching `schemas/`, `validators/`, labels |
| [DATA.md](DATA.md) | Dataset strategy, licence rules, `labels.jsonl`, splits, generator | Touching `datasets/`, `augment/`, `data/` |
| [ML_PIPELINE.md](ML_PIPELINE.md) | Approaches A/B, training, decoding, confidence, serving | Touching `train/`, `inference/`, `configs/` |
| [API.md](API.md) | Endpoints and the `/v1/note-review` contract | Touching `gateway/`, `workers/` |
| [EVALUATION.md](EVALUATION.md) | Metrics, targets, breakdowns, report | Touching `benchmark/` |
| [DEPLOYMENT.md](DEPLOYMENT.md) | Terraform, zero egress, AWS topology | Touching `infra/` |
| [ROADMAP.md](ROADMAP.md) | Week-by-week plan, status, open questions, decisions log | Planning, status updates |
| [LOCAL_PORTS.md](LOCAL_PORTS.md) | Port plan for every service (46xx, never 3000) | Starting or adding a service |
| [../ui/README.md](../ui/README.md) | Dummy demo UI: screens, code map, path to real API | Touching `ui/` |
| [GLOSSARY.md](GLOSSARY.md) | ABA / billing / ML terms | Unfamiliar term |
| [adr/](adr/) | Architecture Decision Records | Before re-opening a settled decision |
| [../SECURITY.md](../SECURITY.md) | PHI, zero egress, HIPAA safeguards | Anything touching data, logs, network |
| [../CONTRIBUTING.md](../CONTRIBUTING.md) | Workflow, branches, commits, PRs | Before your first PR |

Precedence when documents disagree: PRD (requirements) → ADRs (decisions) → design docs → code comments. Fix the lower one, or write an ADR to change the higher one.
