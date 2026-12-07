"use client";

import { Award, Cpu, FlaskConical, Play, Rocket, Trophy } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { Badge, Button, Callout, Card, CardHeader, InfoTip, inputCls, Label, Modal, NextStep, PageHeader, Progress, StatusPill } from "@/components/ui/primitives";
import { MODELS } from "@/lib/config";
import { APPROACHES, PRD_START_CONFIG, type ApproachResult, type TrainingRun } from "@/lib/mock/training";
import { clock, useStore } from "@/lib/store";
import { cn, fmt } from "@/lib/utils";

const GPU_RATE = 1.21; // dummy $/h for one A10G

const versionNum = (r: TrainingRun) => Number(r.version?.split("@v")[1] ?? 0);

/** The version currently serving for an add-on = highest promoted version. */
function latestPromoted(runs: TrainingRun[], adapter: TrainingRun["adapter"]): TrainingRun | undefined {
  return runs.filter((r) => r.promoted && r.adapter === adapter).sort((a, b) => versionNum(b) - versionNum(a))[0];
}

export default function TrainingPage() {
  const { approach, runs, splitLocked, dispatch, log } = useStore();
  const [choosing, setChoosing] = useState<ApproachResult | null>(null);
  const [newRun, setNewRun] = useState(false);

  const current = latestPromoted(runs, "extraction");

  function choose() {
    if (!choosing || choosing.id === "F") return;
    dispatch({ type: "approach/choose", id: choosing.id });
    log({ kind: "success", title: `Approach ${choosing.id} chosen`, detail: "Recorded as ADR-0005 (dummy)", href: "/training" });
    toast.success(`Approach ${choosing.id} chosen`, { description: "In the real project this becomes ADR-0005 and adds the ocr/train/serve extras." });
    setChoosing(null);
  }

  function promote(run: TrainingRun) {
    const base = latestPromoted(runs, run.adapter)?.testF1 ?? latestPromoted(runs, run.adapter)?.valF1 ?? 0;
    const candidate = run.testF1 ?? (run.valF1 ?? 0) - 0.001;
    const drop = (base - candidate) * 100;
    if (drop > 0.5) {
      toast.error("Promotion blocked by the regression gate", { description: `Test F1 would drop ${drop.toFixed(1)} points (limit 0.5).` });
      return;
    }
    const prev = latestPromoted(runs, run.adapter);
    const version = `${run.adapter}@v${(prev ? versionNum(prev) : 0) + 1}`;
    dispatch({ type: "run/promote", id: run.id, version });
    log({ kind: "success", title: `${version} promoted`, detail: `From ${run.id} · regression gate passed`, href: "/system" });
    toast.success(`${version} promoted to the registry`, { description: `Regression gate passed (${drop <= 0 ? "+" : "−"}${Math.abs(drop).toFixed(1)} pts). The API now returns this model_version.` });
  }

  return (
    <>
      <PageHeader
        step="Step 2 · Weeks 3–5"
        title="Model training"
        description="First we test two ways of building the model without any training (week 3) and keep the winner. Then we teach it our four document types with a small LoRA add-on, and only promote a new version if it doesn't get worse."
        actions={
          <Button icon={<Play className="size-4" />} onClick={() => setNewRun(true)}>
            New training run
          </Button>
        }
      />

      {/* Week 3 bake-off */}
      <Card className="mb-6">
        <CardHeader
          title="Week 3 · Which approach wins?"
          subtitle="Same 100 validation documents, no fine-tuning yet, plus the frontier API for reference"
          icon={<Trophy className="size-4" />}
          action={approach ? <StatusPill status="good" label={`Approach ${approach} chosen`} /> : <StatusPill status="warn" label="Not decided" />}
        />
        <div className="grid gap-4 p-5 md:grid-cols-3">
          {APPROACHES.map((a) => {
            const isF = a.id === "F";
            const p95ok = a.p95 < 5;
            return (
              <div key={a.id} className={cn("flex flex-col rounded-xl border p-4", approach === a.id ? "border-good bg-good-bg/40" : isF ? "border-dashed border-line bg-canvas/50" : "border-line")}>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[14px] font-semibold text-ink">{a.name}</span>
                  {isF && <Badge>reference</Badge>}
                </div>
                <div className="mt-1 text-[12px] text-ink-2">{a.pipeline}</div>
                <dl className="mt-4 grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-lg bg-canvas p-2">
                    <dt className="text-[11px] text-ink-3">Field F1</dt>
                    <dd className="text-[15px] font-semibold tabular-nums">{fmt.pct(a.fieldF1)}</dd>
                  </div>
                  <div className="rounded-lg bg-canvas p-2">
                    <dt className="text-[11px] text-ink-3">p95 / page</dt>
                    <dd className={cn("text-[15px] font-semibold tabular-nums", !p95ok && "text-crit-ink")}>{fmt.secs(a.p95)}</dd>
                  </div>
                  <div className="rounded-lg bg-canvas p-2">
                    <dt className="text-[11px] text-ink-3">$ / 1k docs</dt>
                    <dd className="text-[15px] font-semibold tabular-nums">{fmt.usd(a.costPer1k)}</dd>
                  </div>
                </dl>
                <p className="mt-3 flex-1 text-[12.5px] text-ink-2">{a.note}</p>
                {!isF && (
                  <Button className="mt-4" size="sm" variant={approach === a.id ? "secondary" : "primary"} disabled={approach === a.id} onClick={() => setChoosing(a)} icon={<Award className="size-3.5" />}>
                    {approach === a.id ? "Chosen" : `Choose approach ${a.id}`}
                  </Button>
                )}
              </div>
            );
          })}
        </div>
        <div className="border-t border-line px-5 py-3 text-[12.5px] text-ink-2">
          Untrained models score below the frontier API. That&apos;s expected: fine-tuning (below) is what closes the gap. Latency target: p95 under 5 s per page.
        </div>
      </Card>

      {/* Runs */}
      <Card className="overflow-hidden">
        <CardHeader
          title="Training runs"
          subtitle="Tracked in MLflow. Tuned on validation only; the test set is locked away."
          icon={<FlaskConical className="size-4" />}
          action={current && <Badge tone="brand">Serving: {current.version}</Badge>}
        />
        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] text-[13px]">
            <thead>
              <tr className="border-b border-line bg-canvas/60 text-left text-[12px] text-ink-2">
                <th className="px-4 py-2.5 font-medium">Run</th>
                <th className="px-4 py-2.5 font-medium">Add-on</th>
                <th className="px-4 py-2.5 font-medium">Settings</th>
                <th className="px-4 py-2.5 font-medium">Status</th>
                <th className="px-4 py-2.5 font-medium">
                  Val F1 <InfoTip>Accuracy on the 100 validation documents, used for tuning. The test set is only scored when promoting.</InfoTip>
                </th>
                <th className="px-4 py-2.5 font-medium">GPU</th>
                <th className="px-4 py-2.5 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {runs.map((r) => (
                <tr key={r.id} className="border-b border-line/70 last:border-0">
                  <td className="px-4 py-3">
                    <div className="font-mono text-[12px] text-ink">{r.id}</div>
                    <div className="text-[11px] text-ink-3">{r.started}</div>
                  </td>
                  <td className="px-4 py-3">
                    <Badge tone={r.adapter === "extraction" ? "brand" : "neutral"}>{r.adapter}</Badge>
                  </td>
                  <td className="px-4 py-3 font-mono text-[11.5px] text-ink-2">{r.config}</td>
                  <td className="w-44 px-4 py-3">
                    {r.status === "running" ? (
                      <div>
                        <StatusPill status="running" label={`Training ${Math.round(r.progress * 100)}%`} />
                        <Progress value={r.progress} className="mt-1.5" />
                      </div>
                    ) : r.status === "failed" ? (
                      <StatusPill status="crit" label="Failed" />
                    ) : r.promoted ? (
                      <StatusPill status="good" label={r.version ?? "Promoted"} />
                    ) : (
                      <StatusPill status="info" label="Finished" />
                    )}
                  </td>
                  <td className="px-4 py-3 tabular-nums">{r.valF1 ? fmt.pct(r.valF1) : "—"}</td>
                  <td className="px-4 py-3 text-ink-2 tabular-nums">
                    {r.gpuHours.toFixed(1)} h · {fmt.usd(r.cost)}
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    {r.status === "failed" && (
                      <Button size="sm" variant="ghost" onClick={() => toast.error(`${r.id} failed at step 212`, { description: "CUDA out of memory with rank 32 on a 24 GB GPU. Try QLoRA or a shorter max sequence length." })}>
                        View error
                      </Button>
                    )}
                    {r.status === "finished" && !r.promoted && (
                      <Button size="sm" icon={<Rocket className="size-3.5" />} onClick={() => promote(r)}>
                        Promote
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Modal
        open={!!choosing}
        onClose={() => setChoosing(null)}
        title={`Choose ${choosing?.name ?? ""}?`}
        description="This decides the model stack for the rest of the project."
        footer={
          <>
            <Button variant="secondary" onClick={() => setChoosing(null)}>
              Cancel
            </Button>
            <Button onClick={choose}>Record decision</Button>
          </>
        }
      >
        <ul className="space-y-1.5 text-[13px] text-ink-2">
          <li>• Writes a decision record (ADR-0005) with these numbers.</li>
          <li>• Adds the matching training and serving packages.</li>
          <li>• Check the base model&apos;s licence allows commercial use before training.</li>
        </ul>
        {choosing && choosing.p95 >= 5 && (
          <Callout tone="warn" className="mt-3">
            This approach misses the p95 &lt; 5 s latency target ({fmt.secs(choosing.p95)}). You&apos;d need a bigger GPU or a smaller model.
          </Callout>
        )}
      </Modal>

      <NewRunModal open={newRun} onClose={() => setNewRun(false)} approachChosen={!!approach} splitLocked={splitLocked} />

      <NextStep href="/extract" label="Step 3 · Read a document">
        The promoted model is now serving. See what it does with a real-looking scan.
      </NextStep>
    </>
  );
}

function NewRunModal({ open, onClose, approachChosen, splitLocked }: { open: boolean; onClose: () => void; approachChosen: boolean; splitLocked: boolean }) {
  const { runs, dispatch } = useStore();
  const router = useRouter();
  const [adapter, setAdapter] = useState<"extraction" | "note-support">("extraction");
  const [rank, setRank] = useState(String(PRD_START_CONFIG.rank));
  const [epochs, setEpochs] = useState(String(PRD_START_CONFIG.epochs));
  const [qlora, setQlora] = useState(false);

  const hours = (Number(epochs) || 0) * (adapter === "extraction" ? 1.05 : 0.35) * (Number(rank) >= 32 ? 1.3 : 1) * (qlora ? 1.25 : 1);
  const oom = Number(rank) >= 32 && !qlora;

  function start() {
    if (!splitLocked) {
      toast.error("Lock the train/test split first", {
        description: "Training is blocked until split.json exists, so the test set can't leak in.",
        action: { label: "Go to splits", onClick: () => router.push("/data") },
      });
      return;
    }
    const now = new Date();
    const run: TrainingRun = {
      id: `run-00${12 + runs.length - 4}`,
      adapter,
      base: MODELS.extractor.name,
      config: `r${rank} α${Number(rank) * 2} lr${PRD_START_CONFIG.lr} · ${epochs} ep · ${PRD_START_CONFIG.maxSeq}${qlora ? " · QLoRA" : ""}`,
      status: "running",
      valF1: null,
      gpuHours: 0,
      cost: 0,
      started: `${now.toISOString().slice(0, 10)} ${clock()}`,
      progress: 0,
    };
    dispatch({ type: "run/start", run });
    toast.success(`${run.id} started`, { description: `About ${hours.toFixed(1)} GPU hours (${fmt.usd(hours * GPU_RATE)}). You'll get a notification when it finishes.` });
    onClose();
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="New training run"
      description="Starts a LoRA fine-tune on the training split. Settings default to the PRD's starting point."
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={start} icon={<Play className="size-4" />}>
            Start run · {fmt.usd(hours * GPU_RATE)}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {!approachChosen && <Callout tone="warn">No approach chosen yet (week 3). The run will use the placeholder extractor.</Callout>}
        {!splitLocked && (
          <Callout tone="crit" title="Split not locked">
            Lock the train/test split in{" "}
            <Link href="/data" className="underline" onClick={onClose}>
              Training data
            </Link>{" "}
            before training.
          </Callout>
        )}
        <div>
          <Label>Which add-on?</Label>
          <div className="grid grid-cols-2 gap-2">
            {(["extraction", "note-support"] as const).map((a) => (
              <button key={a} onClick={() => setAdapter(a)} className={cn("rounded-lg border p-3 text-left text-[13px]", adapter === a ? "border-brand-500 bg-brand-50" : "border-line hover:bg-canvas")}>
                <div className="font-medium text-ink">{a}</div>
                <div className="text-[12px] text-ink-2">{a === "extraction" ? "Reads the 4 document types" : "Judges session notes"}</div>
              </button>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <div>
            <Label hint="(16)">LoRA rank</Label>
            <select className={inputCls} value={rank} onChange={(e) => setRank(e.target.value)}>
              {[8, 16, 32].map((r) => (
                <option key={r}>{r}</option>
              ))}
            </select>
          </div>
          <div>
            <Label hint="(3)">Epochs</Label>
            <select className={inputCls} value={epochs} onChange={(e) => setEpochs(e.target.value)}>
              {[1, 2, 3, 4, 5].map((r) => (
                <option key={r}>{r}</option>
              ))}
            </select>
          </div>
          <div>
            <Label>Memory</Label>
            <label className="flex h-[38px] items-center gap-2 rounded-lg border border-line px-3 text-[13px]">
              <input type="checkbox" className="accent-brand-500" checked={qlora} onChange={(e) => setQlora(e.target.checked)} /> QLoRA (4-bit)
            </label>
          </div>
        </div>
        {oom && <Callout tone="warn">Rank 32 without QLoRA ran out of memory last time (run-0011) on a 24 GB GPU.</Callout>}
        <div className="flex items-center gap-3 rounded-lg bg-canvas p-3 text-[13px] text-ink-2">
          <Cpu className="size-4 text-ink-3" aria-hidden />
          Estimate: <b className="text-ink">{hours.toFixed(1)} GPU hours</b> on one A10G ≈ <b className="text-ink">{fmt.usd(hours * GPU_RATE)}</b> · learning rate {PRD_START_CONFIG.lr} · max length{" "}
          {PRD_START_CONFIG.maxSeq}
        </div>
      </div>
    </Modal>
  );
}
