---
paths:
  - "ui/**"
---

# Frontend rules (demo UI, read ui/README.md first)

- Next.js 16 App Router, React 19, TypeScript strict, Tailwind 4. **Read `ui/AGENTS.md` and the bundled docs in `ui/node_modules/next/dist/docs/` before using a Next.js API**: this version differs from older training data (Cache Components are on).
- Runs on port **4610**, never 3000 (docs/LOCAL_PORTS.md). The gateway is on 4620.
- **Dummy phase (now):** every screen uses mock data from `src/lib/mock/` through `src/lib/api.ts` and `src/lib/store.tsx`. Keep the mock shapes identical to docs/API.md so swapping to the real gateway only touches `lib/api.ts`. Once the gateway exists, generate API types from its OpenAPI spec instead of hand-writing them.
- Never call `Date.now()`, `new Date()` or `Math.random()` during render (prerendering fails). Use fixed mock values, `seeded()` from `lib/utils.ts`, or call them in event handlers / effects.
- Static routes only; avoid `useSearchParams` unless wrapped in `<Suspense>`.
- No third-party analytics, fonts or scripts from CDNs: the UI must run inside the zero-egress deployment. System fonts only.
- One shared confidence scale (`lib/confidence.ts`): ≥ 0.90 high, 0.70–0.89 check, < 0.70 low. Status colours always come with an icon and a word (`StatusPill`).
- Boxes are drawn from `page` + `bbox` in PDF points (612 × 792, top-left origin) scaled to the rendered page.
- Charts follow the dataviz rules in `components/charts/charts.tsx`: blue = ours, orange = frontier, legend + value labels + table view, bars start at zero.
- Every user action gives feedback: a toast for results, an inline `FieldError` for invalid input, a `Modal` to confirm anything destructive or costly, an `EmptyState` when a list is empty.
- Demo data is synthetic only. Screen list and flow order live in `src/components/shell/nav.ts`; add new screens there.
- Before saying done: `make ui-check` (typecheck, lint, production build).
