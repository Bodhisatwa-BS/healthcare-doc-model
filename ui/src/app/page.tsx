"use client";

import { ArrowRight, Brain, Circle, Eye, FileInput, ListChecks, ScanLine, ShieldCheck } from "lucide-react";
import Link from "next/link";

import { NAV } from "@/components/shell/nav";
import { Badge, Card, CardHeader, PageHeader, StatusPill } from "@/components/ui/primitives";
import { MODELS } from "@/lib/config";
import { HEADLINE } from "@/lib/mock/benchmark";
import { useStore } from "@/lib/store";
import { cn, fmt } from "@/lib/utils";

const PIPELINE = [
  { icon: FileInput, title: "Scan arrives", who: "Client's S3 bucket", text: "A fax, PDF or photo of an authorization letter, plan, EOB or session sheet." },
  { icon: Eye, title: "Reader (the eyes)", who: `${MODELS.reader.name} · ${MODELS.reader.size} · candidate`, text: "Reads every word on the page and where it sits. Does not know what the words mean." },
  { icon: Brain, title: "Extractor (the brain)", who: `${MODELS.extractor.size} open model + our LoRA add-on`, text: "Understands the document and fills our fixed form: auth number, dates, units, amounts…" },
  { icon: ScanLine, title: "Rule checks", who: "Plain code, no AI", text: "Dates in order? Real CPT codes? Paid ≤ billed? Valid NPI? Any failure lowers confidence." },
  { icon: ListChecks, title: "Result", who: "API + review screen", text: "Every field has value, confidence, page and box. Low confidence goes to a human." },
];

const WEEKS = [
  { w: 1, label: "Schemas + data sourcing" },
  { w: 2, label: "Generator + splits" },
  { w: 3, label: "Baselines, pick approach" },
  { w: 4, label: "First fine-tune" },
  { w: 5, label: "Serving + API" },
  { w: 6, label: "Benchmark + demo UI" },
  { w: 7, label: "Zero-egress deploy" },
];

export default function OverviewPage() {
  const { openReview, jobs, runs } = useStore();
  const running = jobs.filter((j) => j.status !== "completed").length + runs.filter((r) => r.status === "running").length;
  const cheaper = 1 - HEADLINE.oursCost / HEADLINE.frontierCost;

  return (
    <>
      <PageHeader
        title="Private document model: the whole flow"
        description={
          <>
            We teach a small, private AI to read messy healthcare paperwork and turn it into clean, checked data, about as accurately as a big
            commercial AI, <b>at least 70% cheaper</b>, and <b>without the documents ever leaving the client&apos;s cloud</b>. Use the sidebar in
            order (steps 1 → 9) to walk the whole project.
          </>
        }
        actions={
          <Link href="/data" className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-brand-500 px-4 text-sm font-medium text-white shadow-sm hover:bg-brand-600">
            Start the walkthrough <ArrowRight className="size-4" />
          </Link>
        }
      />

      {/* How one document flows */}
      <Card className="mb-6">
        <CardHeader title="How one document flows through the system" subtitle="Runs entirely inside the client's private cloud. Nothing can reach the internet." />
        <div className="grid gap-3 p-5 md:grid-cols-5">
          {PIPELINE.map((s, i) => {
            const Icon = s.icon;
            const isModel = i === 1 || i === 2;
            return (
              <div key={s.title} className="relative">
                <div className={cn("h-full rounded-lg border p-3.5", isModel ? "border-brand-100 bg-brand-50/60" : "border-line bg-white")}>
                  <div className="mb-2 flex items-center gap-2">
                    <div className={cn("grid size-7 place-items-center rounded-md", isModel ? "bg-brand-500 text-white" : "bg-canvas text-ink-2")}>
                      <Icon className="size-4" aria-hidden />
                    </div>
                    <span className="text-[13.5px] font-semibold text-ink">{s.title}</span>
                  </div>
                  <div className={cn("mb-1.5 text-[11.5px] font-medium", isModel ? "text-brand-700" : "text-ink-3")}>{s.who}</div>
                  <p className="text-[12.5px] leading-snug text-ink-2">{s.text}</p>
                </div>
                {i < PIPELINE.length - 1 && (
                  <ArrowRight className="absolute top-1/2 -right-3 z-10 hidden size-4 -translate-y-1/2 text-ink-3 md:block" aria-hidden />
                )}
              </div>
            );
          })}
        </div>
        <div className="border-t border-line px-5 py-3 text-[12.5px] text-ink-2">
          <b className="text-ink">Note review</b> uses the same extractor with a second add-on: given a session note and the bill, it answers
          supports / partial / does not support. The <b className="text-ink">frontier API</b> is never part of this flow; it&apos;s only the benchmark
          we compare against.
        </div>
      </Card>

      <div className="mb-6 grid gap-6 lg:grid-cols-3">
        {/* Done when */}
        <Card className="lg:col-span-2">
          <CardHeader title="The project is done when…" subtitle="Targets from the PRD. Numbers here are dummy values to show the shape." />
          <div className="grid gap-px bg-line sm:grid-cols-3">
            {[
              {
                t: "Accuracy",
                goal: "Within 2 points of the frontier API",
                now: `${fmt.pct(HEADLINE.oursF1)} vs ${fmt.pct(HEADLINE.frontierF1)}`,
                ok: HEADLINE.frontierF1 - HEADLINE.oursF1 <= 0.02,
              },
              { t: "Cost", goal: "At least 70% cheaper per 1,000 docs", now: `${fmt.pct(cheaper, 0)} cheaper`, ok: cheaper >= 0.7 },
              { t: "Privacy", goal: "No outbound network calls, shown live", now: "Outbound curl blocked", ok: true },
            ].map((k) => (
              <div key={k.t} className="bg-white p-5">
                <div className="text-[12px] font-medium text-ink-2">{k.t}</div>
                <div className="mt-1 text-[13.5px] text-ink">{k.goal}</div>
                <div className="mt-3 flex items-center justify-between gap-2">
                  <span className="text-[15px] font-semibold text-ink tabular-nums">{k.now}</span>
                  <StatusPill status={k.ok ? "good" : "crit"} label={k.ok ? "On target" : "Off target"} />
                </div>
              </div>
            ))}
          </div>
        </Card>

        {/* Right now */}
        <Card>
          <CardHeader title="Right now" subtitle="Live state of this dummy session" />
          <ul className="divide-y divide-line text-[13.5px]">
            <li className="flex items-center justify-between px-5 py-3">
              <span className="text-ink-2">Fields waiting for review</span>
              <Link href="/review" className="font-semibold text-brand-600 hover:underline">
                {openReview}
              </Link>
            </li>
            <li className="flex items-center justify-between px-5 py-3">
              <span className="text-ink-2">Jobs / training runs in progress</span>
              <span className="font-semibold text-ink">{running}</span>
            </li>
            <li className="flex items-center justify-between px-5 py-3">
              <span className="text-ink-2">Serving model</span>
              <Badge tone="brand">{MODELS.extractionAdapter}</Badge>
            </li>
            <li className="flex items-center justify-between px-5 py-3">
              <span className="text-ink-2">Network egress</span>
              <StatusPill status="good" label="Blocked" />
            </li>
          </ul>
        </Card>
      </div>

      {/* The journey */}
      <div className="mb-6 grid gap-6 lg:grid-cols-3">
        {NAV.filter((g) => g.items.some((i) => i.step)).map((g) => (
          <Card key={g.title}>
            <CardHeader title={g.title} subtitle={g.hint} />
            <ul className="p-2">
              {g.items.map((item) => {
                const Icon = item.icon;
                return (
                  <li key={item.href}>
                    <Link href={item.href} className="group flex items-start gap-3 rounded-lg p-3 hover:bg-canvas">
                      <span className="grid size-7 shrink-0 place-items-center rounded-full bg-brand-50 text-[12px] font-semibold text-brand-700">{item.step}</span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 text-[14px] font-medium text-ink">
                          <Icon className="size-4 text-ink-3" aria-hidden />
                          {item.label}
                          {item.demo && <Badge>{item.demo}</Badge>}
                        </div>
                        <div className="mt-0.5 text-[12.5px] text-ink-2">{item.blurb}</div>
                      </div>
                      <ArrowRight className="mt-1 size-4 text-ink-3 opacity-0 transition-opacity group-hover:opacity-100" aria-hidden />
                    </Link>
                  </li>
                );
              })}
            </ul>
          </Card>
        ))}
      </div>

      {/* Timeline */}
      <Card>
        <CardHeader title="7-week plan" subtitle="From docs/ROADMAP.md. Week 1 started Mon 7 Dec 2026." icon={<ShieldCheck className="size-4" />} />
        <ol className="grid gap-px bg-line sm:grid-cols-7">
          {WEEKS.map((w) => (
            <li key={w.w} className={cn("bg-white p-4", w.w === 1 && "bg-brand-50/60")}>
              <div className="flex items-center gap-1.5 text-[12px] font-semibold text-ink-2">
                {w.w === 1 ? <Circle className="size-3.5 fill-brand-500 text-brand-500" aria-hidden /> : <Circle className="size-3.5 text-ink-3" aria-hidden />}
                Week {w.w}
                {w.w === 1 && <span className="text-brand-600">· now</span>}
              </div>
              <div className="mt-1 text-[12.5px] text-ink">{w.label}</div>
            </li>
          ))}
        </ol>
      </Card>
    </>
  );
}
