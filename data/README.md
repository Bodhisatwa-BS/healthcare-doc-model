# data/

Only metadata lives in git. Everything else is gitignored and snapshotted to private S3.

| Path | In git? | What |
|---|---|---|
| `sources.yaml` | yes | Licence + provenance registry for every dataset (D1–D15) |
| `NOTICE` | yes | Attributions required by CC BY / CC BY-SA data |
| `raw/<dataset>/` | no | Untouched downloads |
| `generated/` | no | Gap-fill generator output (PDFs) |
| `processed/` | no | `pdf/`, `labels.jsonl`, `split.json`, `warmup/` |
| `notes/` | no | `notes.jsonl` + `split.json` for note-support |
| `manifest.json` | no | Seed, config hash, counts per source |

Full spec: [docs/DATA.md](../docs/DATA.md).
