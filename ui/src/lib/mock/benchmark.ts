/** One-page benchmark report numbers (invented). Real ones come from benchmark/ in week 6. */
import type { DocType } from "./documents";

export interface PerType {
  type: DocType;
  ours: number;
  frontier: number;
}

export const F1_BY_TYPE: PerType[] = [
  { type: "authorization_letter", ours: 0.962, frontier: 0.968 },
  { type: "treatment_plan", ours: 0.931, frontier: 0.951 },
  { type: "eob_remit", ours: 0.955, frontier: 0.949 },
  { type: "session_sheet", ours: 0.948, frontier: 0.962 },
];

export const F1_BY_DEGRADATION = [
  { level: "Clean", ours: 0.974, frontier: 0.979 },
  { level: "Mild", ours: 0.951, frontier: 0.961 },
  { level: "Heavy", ours: 0.914, frontier: 0.934 },
];

export const HEADLINE = {
  oursF1: 0.949,
  frontierF1: 0.958,
  oursCost: 0.58,
  frontierCost: 6.4,
  oursP50: 1.9,
  oursP95: 3.4,
  frontierP50: 2.8,
  frontierP95: 4.2,
  schemaValidity: 1.0,
  frontierSchemaValidity: 0.994,
  calibration: 0.984,
  docAccuracy: 0.81,
  externalSliceF1: 0.902,
  noteRecall: 0.93,
  notePrecision: 0.87,
};

/** Share of fields that were correct, per confidence bucket (calibration). */
export const CALIBRATION = [
  { bucket: "< 0.5", correct: 0.41, count: 38 },
  { bucket: "0.5–0.7", correct: 0.66, count: 112 },
  { bucket: "0.7–0.9", correct: 0.87, count: 406 },
  { bucket: "≥ 0.9", correct: 0.984, count: 2391 },
];

export const COST_PER_1K = [
  { model: "Our model (private)", value: 0.58 },
  { model: "Frontier API", value: 6.4 },
];
