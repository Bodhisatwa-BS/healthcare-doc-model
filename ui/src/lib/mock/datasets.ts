/** Mirrors data/sources.yaml (D1–D15). Licences are as listed, not yet verified. */
export type DatasetUse = "train" | "warmup" | "seed-values" | "eval-only" | "reference" | "excluded";

export interface Dataset {
  id: string;
  name: string;
  source: string;
  licence: string;
  verified: boolean;
  use: DatasetUse;
  size: string;
  purpose: string;
  blockedReason?: string;
}

export const TRAINING_LICENCES = ["CC0-1.0", "CC-BY-4.0", "CC-BY-SA-4.0", "Apache-2.0", "MIT", "US-Gov-Public"];

export const DATASETS: Dataset[] = [
  { id: "D1", name: "Noisy Medical Document Images", source: "Kaggle", licence: "CC-BY-SA-4.0", verified: false, use: "train", size: "1,000 images", purpose: "EOB-style bills + external test slice" },
  { id: "D2", name: "Synthea FHIR ExplanationOfBenefit", source: "GitHub / CSIRO", licence: "Apache-2.0", verified: false, use: "seed-values", size: "NDJSON records", purpose: "Seed values for EOBs and the generator" },
  { id: "D3", name: "CMS Blue Button 2.0 synthetic", source: "cms.gov", licence: "US-Gov-Public", verified: false, use: "seed-values", size: "10,000 enrollees", purpose: "Seed values for EOBs" },
  { id: "D4", name: "CMS synthetic Medicare claims", source: "data.cms.gov", licence: "US-Gov-Public", verified: false, use: "seed-values", size: "RIF files", purpose: "Payers, amounts, dates" },
  { id: "D5", name: "Kaggle health insurance claims", source: "Kaggle", licence: "check", verified: false, use: "seed-values", size: "Tabular", purpose: "Amounts, codes, dates" },
  { id: "D6", name: "X12 835 examples + CMS layout", source: "x12.org / cms.gov", licence: "reference", verified: false, use: "reference", size: "Docs", purpose: "Remit layout and CARC structure" },
  { id: "D7", name: "CMS-1500 sample pack", source: "gritworks.ai", licence: "check", verified: false, use: "eval-only", size: "10 PDFs", purpose: "Extra evaluation only" },
  { id: "D8", name: "FUNSD", source: "Research site", licence: "check", verified: false, use: "warmup", size: "199 forms", purpose: "Warm-up: form key-values with boxes" },
  { id: "D9", name: "SROIE v2", source: "Kaggle", licence: "check", verified: false, use: "warmup", size: "973 receipts", purpose: "Warm-up: key information extraction" },
  { id: "D10", name: "CORD", source: "GitHub", licence: "check", verified: false, use: "warmup", size: "1,000 receipts", purpose: "Warm-up: line items" },
  { id: "D11", name: "Invoice Images for OCR", source: "Kaggle", licence: "check", verified: false, use: "warmup", size: "~1,489 invoices", purpose: "Warm-up: billing documents" },
  { id: "D12", name: "Scanned Images for OCR/VLM", source: "Kaggle", licence: "check", verified: false, use: "warmup", size: "10 categories", purpose: "Warm-up and layout variety" },
  { id: "D13", name: "RVL-CDIP", source: "Hugging Face", licence: "other-research", verified: false, use: "eval-only", size: "400k images", purpose: "Optional pretraining / noise" },
  { id: "D14", name: "Medical Transcriptions (mtsamples)", source: "Kaggle", licence: "CC0-1.0", verified: false, use: "excluded", size: "~5,000 notes", purpose: "Note base text", blockedReason: "Waiting for lead approval (may come from real, de-identified reports)" },
  { id: "D15", name: "TRACE (ABA)", source: "Hugging Face", licence: "CC-BY-NC-4.0", verified: false, use: "eval-only", size: "2,999 examples", purpose: "ABA wording reference only", blockedReason: "Non-commercial licence: never used for training" },
];
