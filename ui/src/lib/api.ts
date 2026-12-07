/**
 * Mock API client. Function names and response shapes mirror the real gateway endpoints
 * (docs/API.md), so swapping to real calls later means changing only this file:
 *   extract()     -> POST {GATEWAY_URL}/v1/extract
 *   noteReview()  -> POST {GATEWAY_URL}/v1/note-review
 *   health()      -> GET  {GATEWAY_URL}/v1/health
 * In dummy mode nothing leaves the browser.
 */

import { MODELS } from "./config";
import { NOTE_SAMPLES, type NoteSample, type Verdict } from "./mock/notes";
import { sleep } from "./utils";

export class ApiError extends Error {
  constructor(
    public readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

const ACCEPTED = ["application/pdf", "image/png", "image/jpeg", "image/tiff"];
const MAX_BYTES = 20 * 1024 * 1024;

/** Client-side checks the real gateway also enforces (415 / 413). */
export function validateUpload(file: File): void {
  const okType = ACCEPTED.includes(file.type) || /\.(pdf|png|jpe?g|tiff?)$/i.test(file.name);
  if (!okType) throw new ApiError("unsupported_media_type", "Unsupported file type. Upload a PDF, PNG, JPG or TIFF.");
  if (file.size > MAX_BYTES) throw new ApiError("payload_too_large", "File is larger than 20 MB. Split it or lower the scan resolution.");
}

export interface NoteReviewRequest {
  note_text: string;
  context: { cpt: string; billed_minutes: number; client_goals: string[]; rendering_staff_role: string };
}

export interface NoteReviewResponse {
  verdict: Verdict;
  reasons: string[];
  evidence_spans: Array<{ start: number; end: number }>;
  confidence: number;
  model_version: string;
}

/** Picks the closest canned answer; a real model would read the note. */
export async function noteReview(req: NoteReviewRequest, sample?: NoteSample): Promise<NoteReviewResponse> {
  await sleep(1400);
  if (req.note_text.trim().length < 20) throw new ApiError("validation_error", "Note text must be at least 20 characters.");
  const match = sample ?? NOTE_SAMPLES.find((s) => s.text === req.note_text);
  if (!match) {
    // Free-typed note: return a neutral, clearly-dummy answer.
    return {
      verdict: "partial",
      reasons: [
        "Dummy mode: free-typed notes get a placeholder answer.",
        "The real note-support adapter will compare the note with the CPT code, billed minutes and goals.",
      ],
      evidence_spans: [{ start: 0, end: Math.min(40, req.note_text.length) }],
      confidence: 0.5,
      model_version: MODELS.noteAdapter,
    };
  }
  const minutesChanged = req.context.billed_minutes !== match.context.billedMinutes;
  return {
    verdict: match.result.verdict,
    reasons: minutesChanged
      ? [...match.result.reasons, `Note: billed minutes changed to ${req.context.billed_minutes}; a real model would re-check the time.`]
      : match.result.reasons,
    evidence_spans: match.result.spans.map(([start, end]) => ({ start, end })),
    confidence: match.result.confidence,
    model_version: MODELS.noteAdapter,
  };
}
