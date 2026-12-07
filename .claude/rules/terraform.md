---
paths:
  - "infra/**"
---

# Terraform rules (read docs/DEPLOYMENT.md and SECURITY.md first)

- Zero egress is the product: inference subnets have no internet gateway and no NAT. Only VPC endpoints for S3 and CloudWatch. Any change that adds an egress path is rejected.
- Single-tenant: one client = one VPC = one deployment; modules take the client's KMS key as input.
- Encrypt everything with the client-owned KMS key; TLS everywhere; S3 buckets block public access.
- No secrets in `.tf` / `.tfvars`; use Secrets Manager / SSM. Only `example.tfvars` is committed.
- Remote state in an encrypted, versioned S3 bucket with locking.
- Tag every resource: `project=docmodel`, `env`, `owner`, `cost-center`.
- Run `terraform fmt` and `terraform validate`; show `terraform plan` output before any apply. `terraform apply` and anything touching a real AWS account is ask-first.
- Target: fresh-account deploy in under 1 hour.
