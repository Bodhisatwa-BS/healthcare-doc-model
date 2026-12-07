---
paths:
  - "src/**/*.py"
  - "tests/**/*.py"
  - "scripts/**/*.py"
---

# Python rules

- Start modules with a docstring stating the module's job, then `from __future__ import annotations`.
- Full type hints; `mypy --strict` clean. `# type: ignore[code]` only with a reason comment.
- Pydantic v2 models for anything crossing a module boundary. Use `model_config = ConfigDict(frozen=True, extra="forbid")` for value objects and schema types.
- `pathlib.Path` only. Timezone-aware `datetime` only (`datetime.now(tz=UTC)`).
- Logging: `logger = logging.getLogger(__name__)`. Log IDs, counts, durations, codes. Never document text, field values, names, DOBs, member IDs. No `print()` outside `cli.py` and `scripts/`.
- Randomness: accept `seed: int` or a `numpy.random.Generator` parameter. No global `random.seed()` or module-level RNG.
- Heavy imports (torch, vllm, paddleocr, weasyprint, augraphy, presidio) go inside the function or module that needs them, so `import docmodel` stays fast and the gateway stays light.
- Respect the dependency direction in ARCHITECTURE.md (`common ← schemas ← validators ← …`; `inference` never imports `gateway`).
- Errors: define specific exception classes per subpackage (`errors.py`); never put document content in exception messages.
- No hard-coded thresholds, model names, paths or hyperparameters: read them from settings or `configs/*.yaml`.
- Keep functions small and pure where possible; do I/O at the edges.
- After editing, run `make check` (the post-edit hook only formats).
