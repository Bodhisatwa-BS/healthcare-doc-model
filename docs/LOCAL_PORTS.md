# Local ports

Every docmodel service has its own fixed port in the **46xx** block, so it never collides with other projects. **Port 3000 is never used.** The same numbers apply in Docker Compose (host side) and in the Terraform security groups.

| Port | Service | Where it's set |
|---|---|---|
| **4610** | Demo UI (Next.js) | `ui/package.json` (`next dev -p 4610`), `ui/src/lib/config.ts` |
| **4620** | API gateway (FastAPI, `/v1/*`) | `DOCMODEL_GATEWAY_PORT`, `NEXT_PUBLIC_DOCMODEL_API_URL` |
| **4630** | Model server (vLLM, OpenAI-compatible) | `DOCMODEL_VLLM_BASE_URL` |
| **4640** | Reader service (OCR / PaddleOCR-VL candidate) | `DOCMODEL_READER_URL` |
| **4650** | MLflow tracking UI (build environment only) | `MLFLOW_TRACKING_URI` |
| **4660** | Postgres (host port; container stays 5432) | `DOCMODEL_DATABASE_URL` |
| **4670** | Redis (host port; container stays 6379) | `DOCMODEL_REDIS_URL` |

Rules:
- New services take the next free number in the block (4680, 4690…) and get a row here in the same change.
- Code reads ports from settings / env, never hard-codes them, except the UI's `config.ts`, which mirrors this table.
- Keep this table, `.env.example`, `src/docmodel/common/settings.py` and `ui/src/lib/config.ts` in sync.

Start the UI: `make ui` → http://localhost:4610
