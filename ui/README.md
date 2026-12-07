# ui/: demo app (Next.js) · dummy mode

A clickable walk-through of the whole project on **mock data**. No screen calls a model or the gateway yet. It exists so everyone can see the flow end to end before the backend is built.

```bash
make ui-install   # once
make ui           # http://localhost:4610   (never port 3000; see docs/LOCAL_PORTS.md)
make ui-check     # typecheck + lint + production build
```

Stack: Next.js 16 (App Router), React 19, TypeScript strict, Tailwind 4, `lucide-react` icons, `sonner` toasts. System fonts only (zero egress: no font CDNs).

## Screens (sidebar order = project flow)

| # | Route | Screen | PRD demo screen |
|---|---|---|---|
| – | `/` | Overview: how one document flows, targets, 7-week plan | |
| 1 | `/data` | Training data: dataset licence gate, gap-fill generator, train/test split | |
| 2 | `/training` | Model training: week-3 approach bake-off, LoRA runs, promote with regression gate | |
| 3 | `/extract` | Read a document: upload or sample → reader → extractor → boxes → rules → result | Demo 1 |
| 4 | `/batch` | Batch jobs: submit, live progress, per-document results | |
| 5 | `/review` | Review queue: accept / correct low-confidence fields (keys A, E, S) | Demo 3 |
| 6 | `/notes` | Note review: note + billing context → verdict with evidence spans | |
| 7 | `/compare` | Side by side: our model vs the frontier API, live cost counters | Demo 2 |
| 8 | `/benchmark` | Benchmark report: targets, F1 by type and scan quality, cost, latency, calibration; print to PDF | Demo 4 |
| 9 | `/egress` | Zero egress: network layout, route table, live blocked calls | Demo 5 |
| – | `/system` | Models & health: services and ports, loaded models, API keys, retention, audit log | |

## Code map

```
src/
  app/<route>/page.tsx       one file per screen
  components/
    shell/                   sidebar (flow order), top bar, activity bell
    ui/primitives.tsx        Button, Card, Badge, Modal, Tabs, StatusPill, Callout…
    document/document-page   mock scanned page + confidence-coloured field boxes
    charts/charts.tsx        dot plot, bars, chart/table toggle (dataviz rules)
  lib/
    config.ts                ports, dummy flag, placeholder model names
    api.ts                   mock client mirroring /v1/* (swap point for the real gateway)
    store.tsx                in-memory session state (review queue, jobs, runs, activity)
    mock/                    fictional documents, datasets, runs, benchmark numbers
```

## Going from dummy to real

1. Generate API types from the gateway's OpenAPI spec and replace the hand-written types in `lib/api.ts` and `lib/mock/*`.
2. Point `NEXT_PUBLIC_DOCMODEL_API_URL` at the gateway (default `http://localhost:4620`) and replace each mock function in `lib/api.ts` with a `fetch`.
3. Move session state from `lib/store.tsx` to server data; set `DUMMY_MODE = false` in `lib/config.ts`.

All names, payers, providers and IDs in `lib/mock/` are invented.
