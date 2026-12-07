/** Confidence bands used everywhere (docs/EVALUATION.md: >= 0.9 should be >= 98% correct). */
export type Band = "high" | "medium" | "low";

export const REVIEW_THRESHOLD = 0.9;

export function band(confidence: number): Band {
  if (confidence >= 0.9) return "high";
  if (confidence >= 0.7) return "medium";
  return "low";
}

export const BAND_LABEL: Record<Band, string> = {
  high: "High",
  medium: "Check",
  low: "Low",
};

/** Overlay colours for boxes drawn on the document page. */
export const BAND_BOX: Record<Band, string> = {
  high: "border-good bg-good/10",
  medium: "border-warn bg-warn/15",
  low: "border-crit bg-crit/12",
};
