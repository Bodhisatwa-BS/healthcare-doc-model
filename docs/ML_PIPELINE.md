# ML pipeline

Model choice, training, decoding, confidence and serving. Requirements: [PRD, "Document schemas and training pipeline"](prd/PRD_Project3_Document_Model.md#document-schemas-and-training-pipeline).

## Two candidate approaches (decide in week 3)

| | A: OCR + text model | B: Vision-language model |
|---|---|---|
| Input | OCR tokens + layout (PaddleOCR or docTR) | Page image |
| Model | 3–8B text LLM (Qwen / Llama / Mistral family) | 3–8B open VLM (e.g. Qwen-VL family) |
| Strength | Cheap, fast, OCR boxes come for free | Reads layout, stamps, handwriting directly |
| Risk | OCR errors on heavy degradation | p95 < 5 s/page on A10G / L4 may be tight |

Week 3 protocol: run both **without fine-tuning** on the validation set, plus the frontier baseline with the same prompt and schema. Compare field F1, p95 latency per page, and cost. Record the decision in an ADR. Pick current best open models at kickoff and **verify each licence allows commercial use** (ask-first change).

## Bounding boxes

The model emits values, not coordinates. After extraction, each value is matched to OCR tokens (fuzzy, normalised) to recover `page` + `bbox` (`bbox_source: aligned`). This works for both approaches. Status: proposed, [ADR-0003](adr/0003-bbox-via-ocr-alignment.md).

## Training

1. **Data:** 300 / 100 / 100 target docs + optional warm-up sets. See [DATA.md](DATA.md).
2. **Augmentation:** re-render generated train docs with new layouts and fonts; Augraphy on open-source train images; about 3,000 examples. Never the test set or external test slice.
3. **Fine-tuning:** LoRA (QLoRA if memory-bound) with Hugging Face PEFT + TRL, or Unsloth. Starting config: rank 16, alpha 32, lr 2e-4, 3 epochs, max sequence length 4,096. Optional stage 1 warm-up on form-extraction data, then stage 2 on target docs.
4. **Tune on validation only.** Round 2 (week 5) targets the error buckets from round 1.
5. **Note-support adapter:** second LoRA on the text model, trained on labelled notes (`supports` / `partial` / `does_not_support`). Target recall ≥ 90%, precision ≥ 85%.

Configs live in `configs/train/<run>.yaml`. Each run logs to **MLflow**: config + hash, data manifest hash, git SHA, metrics per doc type and degradation level, and the adapter as an artifact. Promoted adapters go to the MLflow model registry; the registry version is the `model_version` returned by the API.

Compute: one GPU, 24–80 GB (A10G, L4 or A100). Budget: a few hundred dollars for the POC. Stop idle instances.

## Constrained decoding

vLLM guided decoding (or Outlines) against the doc type's JSON Schema exported from `docmodel.schemas`. Target: 100% schema validity with no repair step.

## Confidence

Field confidence = aggregate of token log-probs over the value's tokens, then adjusted by validators (any rule failure lowers it). Calibrate on validation so that fields with confidence ≥ 0.9 are ≥ 98% correct on test. Low-confidence fields go to the review queue.

## Serving

- vLLM with the base model + 2 LoRA adapters (extraction, note-support) loaded side by side.
- AWQ or GPTQ 4-bit; confirm accuracy loss < 1 point on validation before adopting.
- Offline mode (`HF_HUB_OFFLINE=1`, `TRANSFORMERS_OFFLINE=1`); weights pulled from private S3 at boot.
- Config: `configs/serve/`.

## Regression gate

A new model version may not drop test-set field F1 by more than 0.5 points. Enforced by the benchmark harness before registry promotion.
