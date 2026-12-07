# configs/

YAML configs, one file per run or job. Code reads configs; it does not hard-code hyperparameters, thresholds or paths.

- `data/`: generator, augmentation and split configs (seed, counts per doc type, degradation mix).
- `train/`: LoRA / QLoRA run configs. Starting point from the PRD: rank 16, alpha 32, lr 2e-4, 3 epochs, max_seq_len 4096.
- `serve/`: vLLM serving config (base model, adapters, quantization, guided decoding backend).

A config's content hash is logged to MLflow with every run.
