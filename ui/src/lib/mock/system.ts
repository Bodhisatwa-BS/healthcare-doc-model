import { PORTS } from "../config";

export interface Service {
  name: string;
  role: string;
  port: number;
  status: "up" | "degraded" | "down";
  detail: string;
}

export const SERVICES: Service[] = [
  { name: "Demo UI", role: "Next.js (this app)", port: PORTS.ui, status: "up", detail: "Dummy mode" },
  { name: "API gateway", role: "FastAPI /v1", port: PORTS.gateway, status: "up", detail: "Auth, redaction, audit log" },
  { name: "Model server", role: "vLLM · base + 2 LoRA adapters", port: PORTS.vllm, status: "up", detail: "AWQ 4-bit · GPU 17.8 / 24 GB" },
  { name: "Reader", role: "PaddleOCR-VL-1.8 (candidate)", port: PORTS.reader, status: "up", detail: "Offline image" },
  { name: "Experiment tracking", role: "MLflow", port: PORTS.mlflow, status: "up", detail: "Build environment only" },
  { name: "Database", role: "Postgres", port: PORTS.postgres, status: "up", detail: "Jobs, review queue, audit log" },
  { name: "Queue", role: "Redis + Celery", port: PORTS.redis, status: "degraded", detail: "Queue depth 37 (batch running)" },
];

export const AUDIT_LOG = [
  { at: "2027-01-08 09:41:12", who: "ops.reviewer", action: "result.viewed", target: "doc-eob-0311" },
  { at: "2027-01-08 09:40:55", who: "ops.reviewer", action: "field.corrected", target: "doc-eob-0311 · claim_number" },
  { at: "2027-01-08 09:38:02", who: "api-key:billing-sync", action: "document.extracted", target: "doc-auth-0142" },
  { at: "2027-01-08 09:30:47", who: "api-key:billing-sync", action: "batch.submitted", target: "job-0412 (50 docs)" },
  { at: "2027-01-08 09:12:09", who: "admin", action: "apikey.created", target: "billing-sync" },
  { at: "2027-01-08 02:00:00", who: "system", action: "retention.purge", target: "112 documents older than 30 days" },
];

export interface ApiKey {
  id: string;
  name: string;
  role: "reader" | "reviewer" | "admin";
  created: string;
  lastUsed: string;
  prefix: string;
}

export const API_KEYS: ApiKey[] = [
  { id: "k1", name: "billing-sync", role: "reader", created: "2027-01-08", lastUsed: "2 min ago", prefix: "dm_live_7Qx…" },
  { id: "k2", name: "ops-review-ui", role: "reviewer", created: "2027-01-02", lastUsed: "1 h ago", prefix: "dm_live_c2M…" },
];
