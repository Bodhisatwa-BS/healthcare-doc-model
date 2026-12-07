# Deployment (zero egress)

Terraform module, AWS first; Azure and GCP later. Code: `infra/terraform/`. Built in week 7. Rules: `.claude/rules/terraform.md`.

## Target topology

- **Single-tenant:** one client = one VPC = one deployment.
- **GPU node:** EC2 g5 or g6 (or EKS with a GPU node group) in a private subnet.
- **Storage:** S3 for documents, results and model weights, encrypted with a client-owned KMS key.
- **Network:** no internet gateway and no NAT on the inference subnet. VPC endpoints for S3 and CloudWatch only.
- **Boot:** weights pulled from the private S3 bucket; vLLM and Hugging Face in offline mode.
- **Supporting services:** gateway, Postgres (jobs, review queue, audit log), Redis (Celery broker), all private.

## Acceptance

- `terraform apply` on a fresh AWS account brings up a working stack in under 1 hour.
- Egress test: an outbound connection from the inference subnet fails (automated test + live in demo).
- Demo screen 5 shows the route table and a live blocked `curl`.

## Rules

- Plan before apply; `terraform apply` against any account is an ask-first action.
- No secrets in `.tf` or `.tfvars`; use Secrets Manager / SSM. Only `example.tfvars` is committed.
- Remote state in an encrypted S3 bucket with locking.
- Tag every resource: `project=docmodel`, `env`, `owner`, `cost-center`.
- Client keeps ownership of adapters trained on their data (business terms still open).

## Open items

- Which AWS account and GPU budget (see [ROADMAP.md](ROADMAP.md#open-questions)).
- Exact GPU (A10G vs L4 vs A100) depends on the week 3 approach decision and latency.
