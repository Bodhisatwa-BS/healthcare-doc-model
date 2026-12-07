"use client";

import { FileDown, RefreshCw } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Bars, ChartCard, DotCompare } from "@/components/charts/charts";
import { Button, Callout, Card, NextStep, PageHeader, StatusPill } from "@/components/ui/primitives";
import { MODELS } from "@/lib/config";
import { CALIBRATION, F1_BY_DEGRADATION, F1_BY_TYPE, HEADLINE } from "@/lib/mock/benchmark";
import { DOC_TYPE_LABEL } from "@/lib/mock/documents";
import { useStore } from "@/lib/store";
import { fmt, sleep } from "@/lib/utils";

const pct1 = (v: number) => fmt.pct(v, 1);

export default function BenchmarkPage() {
  const { log } = useStore();
  const [rerunning, setRerunning] = useState(false);
  const gap = (HEADLINE.frontierF1 - HEADLINE.oursF1) * 100;
  const saved = 1 - HEADLINE.oursCost / HEADLINE.frontierCost;

  const targets = [
    { label: "Field F1", value: `${pct1(HEADLINE.oursF1)}`, compare: `frontier ${pct1(HEADLINE.frontierF1)}`, target: "within 2 pts", ok: gap <= 2 },
    { label: "Cost / 1,000 docs", value: fmt.usd(HEADLINE.oursCost), compare: `frontier ${fmt.usd(HEADLINE.frontierCost)}`, target: "≥ 70% cheaper", ok: saved >= 0.7 },
    { label: "p95 latency / page", value: fmt.secs(HEADLINE.oursP95), compare: `frontier ${fmt.secs(HEADLINE.frontierP95)}`, target: "< 5 s", ok: HEADLINE.oursP95 < 5 },
    { label: "Schema validity", value: fmt.pct(HEADLINE.schemaValidity, 0), compare: `frontier ${pct1(HEADLINE.frontierSchemaValidity)}`, target: "100%", ok: HEADLINE.schemaValidity === 1 },
    { label: "Calibration (≥ 0.9)", value: pct1(HEADLINE.calibration), compare: "share correct", target: "≥ 98%", ok: HEADLINE.calibration >= 0.98 },
    { label: "Note support", value: `R ${fmt.pct(HEADLINE.noteRecall, 0)} · P ${fmt.pct(HEADLINE.notePrecision, 0)}`, compare: "recall · precision", target: "R ≥ 90% · P ≥ 85%", ok: HEADLINE.noteRecall >= 0.9 && HEADLINE.notePrecision >= 0.85 },
  ];

  async function rerun() {
    setRerunning(true);
    const id = toast.loading("Re-running the benchmark on 100 test documents…");
    await sleep(2200);
    setRerunning(false);
    toast.success("Benchmark re-run complete", { id, description: "Dummy mode: numbers unchanged. Re-run before every sales meeting; frontier models keep improving." });
    log({ kind: "info", title: "Benchmark re-run", detail: `Ours ${pct1(HEADLINE.oursF1)} vs ${pct1(HEADLINE.frontierF1)}`, href: "/benchmark" });
  }

  return (
    <>
      <PageHeader
        step="Step 8 · Prove it"
        demo="Demo screen 4"
        title="Benchmark report"
        description="One page a buyer can trust: the same 100 locked test documents through both models, same prompt and schema. This page becomes the template for the paid 2-week benchmark sprint on the client's real documents."
        actions={
          <>
            <Button variant="secondary" icon={<RefreshCw className="size-4" />} loading={rerunning} onClick={rerun}>
              Re-run
            </Button>
            <Button
              icon={<FileDown className="size-4" />}
              onClick={() => {
                toast.info("Opening print dialog", { description: "Choose “Save as PDF”. The sidebar and buttons are hidden in print." });
                setTimeout(() => window.print(), 400);
              }}
            >
              Download PDF
            </Button>
          </>
        }
      />

      <Card className="mb-6 p-5">
        <div className="border-b border-line pb-4">
          <div className="text-[12px] font-semibold tracking-wide text-ink-3 uppercase">Healthcare document extraction · benchmark</div>
          <div className="mt-1.5 text-[18px] font-semibold text-ink">
            {gap.toFixed(1)} points behind the frontier API on accuracy, {fmt.pct(saved, 0)} cheaper, and nothing leaves the client&apos;s cloud.
          </div>
          <div className="mt-1 text-[13px] text-ink-2">
            Test set: 100 documents (25 per type, clean / mild / heavy scans) · {MODELS.extractionAdapter} vs {MODELS.frontier.name} · run 2027-01-12 (dummy)
          </div>
        </div>
        <div className="grid gap-px bg-line pt-px sm:grid-cols-3 lg:grid-cols-6">
          {targets.map((t) => (
            <div key={t.label} className="bg-white p-3.5">
              <div className="text-[11.5px] font-medium text-ink-2">{t.label}</div>
              <div className="mt-1 text-[18px] font-semibold text-ink tabular-nums">{t.value}</div>
              <div className="text-[11.5px] text-ink-3">{t.compare}</div>
              <div className="mt-2">
                <StatusPill status={t.ok ? "good" : "crit"} label={`${t.ok ? "Meets" : "Misses"} ${t.target}`} />
              </div>
            </div>
          ))}
        </div>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <ChartCard
          title="Field F1 by document type"
          subtitle="Dots on a 88–100% axis; the gap is what matters"
          chart={<DotCompare rows={F1_BY_TYPE.map((r) => ({ label: DOC_TYPE_LABEL[r.type], ours: r.ours, frontier: r.frontier }))} domain={[0.88, 1]} format={pct1} />}
          table={{ head: ["Document type", "Ours", "Frontier", "Δ pts"], rows: F1_BY_TYPE.map((r) => [DOC_TYPE_LABEL[r.type], pct1(r.ours), pct1(r.frontier), ((r.ours - r.frontier) * 100).toFixed(1)]) }}
        />
        <ChartCard
          title="Field F1 by scan quality"
          subtitle="Heavy scans are where small models usually struggle"
          chart={<DotCompare rows={F1_BY_DEGRADATION.map((r) => ({ label: r.level, ...r }))} domain={[0.88, 1]} format={pct1} />}
          table={{ head: ["Scan quality", "Ours", "Frontier", "Δ pts"], rows: F1_BY_DEGRADATION.map((r) => [r.level, pct1(r.ours), pct1(r.frontier), ((r.ours - r.frontier) * 100).toFixed(1)]) }}
        />
        <ChartCard
          title="Cost per 1,000 documents"
          subtitle="GPU hours × instance price vs API tokens × list price"
          chart={
            <Bars
              rows={[
                { label: "Our model", value: HEADLINE.oursCost, color: "var(--color-series-1)" },
                { label: "Frontier API", value: HEADLINE.frontierCost, color: "var(--color-series-2)" },
              ]}
              max={7}
              format={(v) => fmt.usd(v)}
            />
          }
          table={{ head: ["Model", "$ per 1,000 docs"], rows: [["Our model", fmt.usd(HEADLINE.oursCost)], ["Frontier API", fmt.usd(HEADLINE.frontierCost)]] }}
        />
        <ChartCard
          title="Latency per page"
          subtitle="p50 and p95 seconds; target p95 under 5 s"
          chart={
            <Bars
              rows={[
                { label: "Our model", sub: "p50", value: HEADLINE.oursP50, color: "var(--color-series-1)" },
                { label: "Our model", sub: "p95", value: HEADLINE.oursP95, color: "var(--color-series-1)" },
                { label: "Frontier API", sub: "p50", value: HEADLINE.frontierP50, color: "var(--color-series-2)" },
                { label: "Frontier API", sub: "p95", value: HEADLINE.frontierP95, color: "var(--color-series-2)" },
              ].map((r) => ({ ...r, label: `${r.label} ${r.sub}`, sub: undefined }))}
              max={6}
              format={(v) => fmt.secs(v)}
              reference={{ value: 5, label: "5 s target" }}
            />
          }
          table={{
            head: ["Model", "p50", "p95"],
            rows: [
              ["Our model", fmt.secs(HEADLINE.oursP50), fmt.secs(HEADLINE.oursP95)],
              ["Frontier API", fmt.secs(HEADLINE.frontierP50), fmt.secs(HEADLINE.frontierP95)],
            ],
          }}
        />
        <ChartCard
          title="Calibration: can you trust the confidence score?"
          subtitle="Share of our fields that were correct, by confidence band"
          legend={false}
          chart={<Bars rows={CALIBRATION.map((c) => ({ label: `Confidence ${c.bucket}`, sub: `${fmt.num(c.count)} fields`, value: c.correct, color: "var(--color-series-1)" }))} max={1} format={(v) => fmt.pct(v, 1)} reference={{ value: 0.98, label: "98% target" }} />}
          table={{ head: ["Confidence", "Fields", "Correct"], rows: CALIBRATION.map((c) => [c.bucket, fmt.num(c.count), fmt.pct(c.correct, 1)]) }}
        />
        <Card className="p-5">
          <h3 className="text-[15px] font-semibold text-ink">Read this before quoting the numbers</h3>
          <ul className="mt-3 space-y-2.5 text-[13px] text-ink-2">
            <li>
              <b className="text-ink">External test slice:</b> on 100 held-out open-source hospital bills (messy real-world scans), our F1 is{" "}
              <b className="text-ink">{pct1(HEADLINE.externalSliceF1)}</b>. Reported separately.
            </li>
            <li>
              <b className="text-ink">Document-level accuracy:</b> {fmt.pct(HEADLINE.docAccuracy, 0)} of documents had every required field right.
            </li>
            <li>
              <b className="text-ink">Synthetic data:</b> 3 of 4 document types are generated. Accuracy on the client&apos;s real documents is confirmed in the paid
              sprint.
            </li>
          </ul>
          <Callout tone="warn" className="mt-4">
            All numbers on this page are dummy values. The real report is produced by <code className="font-mono">src/docmodel/benchmark</code> in week 6.
          </Callout>
        </Card>
      </div>

      <NextStep href="/egress" label="Step 9 · Zero egress">
        The last proof: show live that nothing can leave the private cloud.
      </NextStep>
    </>
  );
}
