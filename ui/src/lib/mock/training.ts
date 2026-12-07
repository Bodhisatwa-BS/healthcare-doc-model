/** Week-3 bake-off and training runs. All numbers are invented for the dummy UI. */
export interface ApproachResult {
  id: "A" | "B" | "F";
  name: string;
  pipeline: string;
  fieldF1: number;
  p95: number;
  costPer1k: number;
  note: string;
}

export const APPROACHES: ApproachResult[] = [
  { id: "A", name: "Approach A · Reader + text model", pipeline: "PaddleOCR-VL-1.8 → 7B text model", fieldF1: 0.884, p95: 3.1, costPer1k: 0.42, note: "Fast; boxes come straight from the reader" },
  { id: "B", name: "Approach B · Vision model", pipeline: "7B vision model reads the page image (+ reader for boxes)", fieldF1: 0.902, p95: 5.8, costPer1k: 0.71, note: "Better on stamps; misses the 5 s p95 target" },
  { id: "F", name: "Frontier API (baseline)", pipeline: "Hosted large model, same prompt + schema", fieldF1: 0.958, p95: 4.2, costPer1k: 6.4, note: "Comparison only; never deployed" },
];

export type RunStatus = "running" | "finished" | "failed" | "queued";

export interface TrainingRun {
  id: string;
  adapter: "extraction" | "note-support";
  base: string;
  config: string;
  status: RunStatus;
  valF1: number | null;
  testF1?: number | null;
  gpuHours: number;
  cost: number;
  started: string;
  progress: number;
  promoted?: boolean;
  version?: string;
}

export const RUNS: TrainingRun[] = [
  { id: "run-0007", adapter: "extraction", base: "Extractor 7B", config: "r16 α32 lr2e-4 · 3 ep · 4096", status: "finished", valF1: 0.931, testF1: 0.941, gpuHours: 2.6, cost: 3.2, started: "2026-12-29 10:12", progress: 1, promoted: true, version: "extraction@v2" },
  { id: "run-0009", adapter: "extraction", base: "Extractor 7B", config: "r16 α32 lr2e-4 · 3 ep · 4096 · aug ×10", status: "finished", valF1: 0.946, testF1: 0.949, gpuHours: 3.4, cost: 4.15, started: "2027-01-05 14:40", progress: 1, promoted: true, version: "extraction@v3" },
  { id: "run-0010", adapter: "note-support", base: "Extractor 7B", config: "r16 α32 lr1e-4 · 4 ep · 2048", status: "finished", valF1: 0.912, testF1: null, gpuHours: 1.1, cost: 1.35, started: "2027-01-06 09:05", progress: 1, promoted: true, version: "note-support@2" },
  { id: "run-0011", adapter: "extraction", base: "Extractor 7B", config: "r32 α64 lr1e-4 · 3 ep · 4096", status: "failed", valF1: null, gpuHours: 0.4, cost: 0.5, started: "2027-01-07 11:30", progress: 0.22 },
];

export const PRD_START_CONFIG = { rank: 16, alpha: 32, lr: "2e-4", epochs: 3, maxSeq: 4096 };
