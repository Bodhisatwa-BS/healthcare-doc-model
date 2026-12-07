/**
 * Local port plan for every docmodel service. Port 3000 is deliberately avoided.
 * Keep in sync with .env.example, docs/LOCAL_PORTS.md and src/docmodel/common/settings.py.
 */
export const PORTS = {
  ui: 4610,
  gateway: 4620,
  vllm: 4630,
  reader: 4640,
  mlflow: 4650,
  postgres: 4660,
  redis: 4670,
} as const;

/** Where the real gateway will live. The dummy UI never calls it (see lib/api.ts). */
export const GATEWAY_URL =
  process.env.NEXT_PUBLIC_DOCMODEL_API_URL ?? `http://localhost:${PORTS.gateway}`;

/** True while every screen runs on mock data. Flip once lib/api.ts calls the gateway. */
export const DUMMY_MODE = true;

/**
 * Model names shown in the UI. These are placeholders: the reader is a week-3 candidate
 * and the extractor is chosen in week 3 (docs/ML_PIPELINE.md).
 */
export const MODELS = {
  reader: { name: "PaddleOCR-VL-1.8", size: "0.9B", status: "candidate" },
  extractor: { name: "Extractor 7B (TBD week 3)", size: "3–8B", status: "placeholder" },
  extractionAdapter: "extraction@v3",
  noteAdapter: "note-support@2",
  frontier: { name: "Frontier API (TBD)", status: "comparison only" },
} as const;
