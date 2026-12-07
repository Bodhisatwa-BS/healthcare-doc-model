"use client";

import { Cloud, Lock, Play, RotateCcw } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";

import { Badge, Button, Callout, Card, NextStep, PageHeader, Progress, StatusPill } from "@/components/ui/primitives";
import { MODELS } from "@/lib/config";
import { HEADLINE } from "@/lib/mock/benchmark";
import { DOC_TYPE_LABEL, SAMPLE_DOCS } from "@/lib/mock/documents";
import { useStore } from "@/lib/store";
import { cn, fmt, seeded } from "@/lib/utils";

interface Lane {
  key: "ours" | "frontier";
  title: string;
  sub: string;
  perDocCost: number;
  msPerDoc: number;
  f1: number;
  latency: number;
  icon: typeof Lock;
}

const LANES: Lane[] = [
  { key: "ours", title: "Our model", sub: `Private · ${MODELS.extractor.size} + LoRA · inside the client's cloud`, perDocCost: HEADLINE.oursCost / 1000, msPerDoc: 260, f1: HEADLINE.oursF1, latency: HEADLINE.oursP50, icon: Lock },
  { key: "frontier", title: "Frontier API", sub: "Hosted large model · same prompt and schema", perDocCost: HEADLINE.frontierCost / 1000, msPerDoc: 360, f1: HEADLINE.frontierF1, latency: HEADLINE.frontierP50, icon: Cloud },
];

export default function ComparePage() {
  const { log } = useStore();
  const [n, setN] = useState(20);
  const [phase, setPhase] = useState<"idle" | "running" | "done">("idle");
  const [counts, setCounts] = useState({ ours: 0, frontier: 0 });
  const done = useRef({ ours: 0, frontier: 0 });
  const finished = useRef(false);

  // Deterministic per-document scores so the demo is repeatable.
  const scores = useMemo(() => {
    const r = seeded(7);
    return LANES.reduce(
      (acc, l) => ({ ...acc, [l.key]: Array.from({ length: 100 }, () => Math.min(1, l.f1 + (r() - 0.5) * 0.08)) }),
      {} as Record<Lane["key"], number[]>,
    );
  }, []);

  useEffect(() => {
    if (phase !== "running") return;
    const timers = LANES.map((l) =>
      setInterval(() => {
        done.current[l.key] = Math.min(n, done.current[l.key] + 1);
        setCounts({ ...done.current });
        if (!finished.current && done.current.ours >= n && done.current.frontier >= n) {
          finished.current = true;
          setPhase("done");
          const saved = 1 - HEADLINE.oursCost / HEADLINE.frontierCost;
          toast.success("Both models finished", { description: `Accuracy within ${((HEADLINE.frontierF1 - HEADLINE.oursF1) * 100).toFixed(1)} points, ${fmt.pct(saved, 0)} cheaper.` });
          log({ kind: "success", title: `Side-by-side run on ${n} documents`, detail: `Ours ${fmt.pct(HEADLINE.oursF1)} vs ${fmt.pct(HEADLINE.frontierF1)} · ${fmt.pct(saved, 0)} cheaper`, href: "/compare" });
        }
      }, l.msPerDoc),
    );
    return () => timers.forEach(clearInterval);
  }, [phase, n, log]);

  function start() {
    done.current = { ours: 0, frontier: 0 };
    finished.current = false;
    setCounts({ ours: 0, frontier: 0 });
    setPhase("running");
  }

  const saved = 1 - HEADLINE.oursCost / HEADLINE.frontierCost;

  return (
    <>
      <PageHeader
        step="Step 7 · Prove it"
        demo="Demo screen 2"
        title="Side by side"
        description="The sales moment: the same documents go through our private model and a big commercial AI at the same time. Watch accuracy stay close while the cost counters split apart."
        actions={
          <>
            <select className="h-9 rounded-lg border border-line bg-white px-3 text-sm" value={n} onChange={(e) => setN(Number(e.target.value))} disabled={phase === "running"} aria-label="Number of documents">
              {[20, 50, 100].map((x) => (
                <option key={x} value={x}>
                  {x} documents
                </option>
              ))}
            </select>
            <Button onClick={start} loading={phase === "running"} icon={phase === "done" ? <RotateCcw className="size-4" /> : <Play className="size-4" />}>
              {phase === "running" ? "Running…" : phase === "done" ? "Run again" : "Run both"}
            </Button>
          </>
        }
      />

      {phase === "idle" && (
        <Callout tone="info" className="mb-5">
          In the real demo the frontier API runs from a separate environment with internet access. It is never called from inside the private cloud.
        </Callout>
      )}

      <div className="grid gap-6 md:grid-cols-2">
        {LANES.map((l) => {
          const count = counts[l.key];
          const processed = scores[l.key].slice(0, count);
          const f1 = processed.length ? processed.reduce((a, b) => a + b, 0) / processed.length : 0;
          const Icon = l.icon;
          const isOurs = l.key === "ours";
          return (
            <Card key={l.key} className={cn("overflow-hidden", isOurs && "ring-2 ring-series-1/30")}>
              <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
                <div className="flex items-center gap-3">
                  <span className="size-3 rounded-full" style={{ background: isOurs ? "var(--color-series-1)" : "var(--color-series-2)" }} aria-hidden />
                  <div>
                    <div className="flex items-center gap-2 text-[15px] font-semibold text-ink">
                      <Icon className="size-4 text-ink-3" aria-hidden />
                      {l.title}
                    </div>
                    <div className="text-[12px] text-ink-2">{l.sub}</div>
                  </div>
                </div>
                {phase === "running" && count < n ? <StatusPill status="running" label="Running" /> : count >= n && phase !== "idle" ? <StatusPill status="good" label="Done" /> : <Badge>Idle</Badge>}
              </div>
              <div className="p-5">
                <div className="text-[12px] font-medium text-ink-2">Cost so far</div>
                <div className="mt-1 text-[44px] leading-none font-semibold tracking-tight text-ink tabular-nums">{fmt.usd(count * l.perDocCost, 4)}</div>
                <div className="mt-1 text-[12px] text-ink-3">{fmt.usd(l.perDocCost * 1000)} per 1,000 documents</div>

                <div className="mt-5 grid grid-cols-3 gap-3 text-center">
                  <div className="rounded-lg bg-canvas p-2.5">
                    <div className="text-[11px] text-ink-3">Documents</div>
                    <div className="text-[15px] font-semibold tabular-nums">
                      {count}/{n}
                    </div>
                  </div>
                  <div className="rounded-lg bg-canvas p-2.5">
                    <div className="text-[11px] text-ink-3">Field F1</div>
                    <div className="text-[15px] font-semibold tabular-nums">{count ? fmt.pct(f1) : "—"}</div>
                  </div>
                  <div className="rounded-lg bg-canvas p-2.5">
                    <div className="text-[11px] text-ink-3">p50 / page</div>
                    <div className="text-[15px] font-semibold tabular-nums">{count ? fmt.secs(l.latency) : "—"}</div>
                  </div>
                </div>
                <Progress value={count / n} className="mt-5" />
                <ul className="mt-4 space-y-1 text-[12.5px]">
                  {Array.from({ length: Math.min(count, 4) }, (_, k) => count - 1 - k).map((i) => {
                    const d = SAMPLE_DOCS[i % SAMPLE_DOCS.length];
                    const s = scores[l.key][i];
                    return (
                      <li key={i} className="flex justify-between text-ink-2">
                        <span>
                          #{i + 1} · {DOC_TYPE_LABEL[d.docType]}
                        </span>
                        <span className="tabular-nums">{fmt.pct(s)} fields correct</span>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </Card>
          );
        })}
      </div>

      {phase === "done" && (
        <Card className="mt-6 p-5">
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <div className="text-[12px] text-ink-2">Accuracy gap</div>
              <div className="text-xl font-semibold tabular-nums">−{((HEADLINE.frontierF1 - HEADLINE.oursF1) * 100).toFixed(1)} pts</div>
              <StatusPill status="good" label="Within the 2-point target" />
            </div>
            <div>
              <div className="text-[12px] text-ink-2">Cost saving</div>
              <div className="text-xl font-semibold tabular-nums">{fmt.pct(saved, 0)} cheaper</div>
              <StatusPill status="good" label="Beats the 70% target" />
            </div>
            <div>
              <div className="text-[12px] text-ink-2">At 100,000 documents / month</div>
              <div className="text-xl font-semibold tabular-nums">
                {fmt.usd(HEADLINE.oursCost * 100, 0)} vs {fmt.usd(HEADLINE.frontierCost * 100, 0)}
              </div>
              <span className="text-[12px] text-ink-3">and no patient data leaves the client</span>
            </div>
          </div>
        </Card>
      )}

      <NextStep href="/benchmark" label="Step 8 · Benchmark report">
        The full 100-document test, broken down by document type and scan quality, as a one-page report.
      </NextStep>
    </>
  );
}
