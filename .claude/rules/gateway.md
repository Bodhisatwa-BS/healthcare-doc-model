---
paths:
  - "src/docmodel/gateway/**"
  - "src/docmodel/workers/**"
  - "tests/contract/**"
---

# Gateway and workers rules (read docs/API.md and SECURITY.md first)

- Endpoints live under `/v1`. Request and response bodies are Pydantic models from `docmodel.schemas`; the FastAPI OpenAPI spec is the published contract.
- Changing any request/response shape is ask-first, needs a contract test update in `tests/contract/` and an update to docs/API.md.
- Every response includes `model_version`. Every processed document and every result view writes an audit-log row.
- Auth on every endpoint except `/v1/health`. Role checks in dependencies, not inside handlers.
- Logs and errors: request ID, endpoint, status, latency, sizes only. Free text passes through Presidio redaction. Errors are RFC 9457 problem JSON and never echo document content.
- No outbound network calls. vLLM is reached on the private network only.
- Long work goes to Celery; handlers stay fast. Tasks are idempotent and keyed by job ID.
- Retention: deletion job honours `DOCMODEL_RETENTION_DAYS` (default 30).
