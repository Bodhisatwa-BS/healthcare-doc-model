---
paths:
  - "src/docmodel/train/**"
  - "src/docmodel/inference/**"
  - "src/docmodel/benchmark/**"
  - "configs/train/**"
  - "configs/serve/**"
---

# ML rules (read docs/ML_PIPELINE.md and docs/EVALUATION.md first)

- **Test set isolation is absolute.** Tune hyperparameters, prompts, thresholds and calibration on validation only. Load test / external-test data only inside `benchmark/`.
- Every run is driven by a YAML config in `configs/` and logs to MLflow: config + hash, data manifest hash, git SHA, metrics per doc type / degradation / source, and the adapter artifact.
- Starting LoRA config from the PRD: r=16, alpha=32, lr=2e-4, 3 epochs, max_seq_len=4096. Deviations are logged with the reason.
- Output must be schema-valid through guided decoding (vLLM / Outlines) against the JSON Schema exported from `docmodel.schemas`. No regex repair of model output.
- The model emits values, not coordinates; bbox comes from OCR alignment (ADR-0003).
- Confidence = token log-probs aggregated per field, lowered by validator failures; calibration target ≥ 98% correct at ≥ 0.9.
- Base model choice must have a licence allowing commercial use; changing it is ask-first.
- Serving code (`inference/`) must work offline: no hub downloads, no telemetry, weights from a local path.
- The frontier-API client lives only in `benchmark/` and is never importable from serving code.
- Regression gate: a new model version may not drop test field F1 by > 0.5 points; quantization may not lose > 1 point on validation.
- GPU tests carry `@pytest.mark.gpu`. Laptops and CI run without a GPU, so keep CPU-testable logic separate from model calls.
- GPU time costs money: stop idle instances and say how long a proposed run takes before starting it.
