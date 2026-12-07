# infra/

Terraform, AWS first (week 7). Layout:

```
infra/terraform/
  modules/
    network/      # VPC, private subnets, NO internet gateway / NAT, VPC endpoints (S3, CloudWatch)
    storage/      # S3 buckets (documents, results, weights) + client-owned KMS key
    gpu_node/     # EC2 g5/g6 (or EKS GPU node group) in a private subnet, boot pulls weights from S3
    gateway/      # API gateway service, Postgres, Redis
  envs/
    poc/          # our POC account
```

Target: a fresh AWS account deploys from scratch in under 1 hour. Full spec: [docs/DEPLOYMENT.md](../docs/DEPLOYMENT.md). Rules: `.claude/rules/terraform.md`.
