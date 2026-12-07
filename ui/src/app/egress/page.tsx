"use client";

import { Ban, CheckCircle2, Cloud, Database, Globe, HardDrive, Play, Server, ShieldCheck, Terminal, Trash2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { Badge, Card, CardHeader, NextStep, PageHeader, StatusPill } from "@/components/ui/primitives";
import { PORTS } from "@/lib/config";
import { useStore } from "@/lib/store";
import { cn, sleep } from "@/lib/utils";

interface Line {
  text: string;
  tone?: "cmd" | "ok" | "bad" | "muted";
}

const TESTS = [
  {
    id: "internet",
    label: "Reach a public AI API",
    cmd: "curl -m 5 https://api.frontier-llm.example/v1/chat",
    out: [
      { text: "curl: (28) Connection timed out after 5001 milliseconds", tone: "muted" },
      { text: "✔ BLOCKED: no route to the internet (no internet gateway, no NAT)", tone: "ok" },
    ],
    blocked: true,
  },
  {
    id: "hub",
    label: "Download weights from a model hub",
    cmd: "python -c \"from huggingface_hub import snapshot_download; snapshot_download('any/model')\"",
    out: [
      { text: "OfflineModeIsEnabled: HF_HUB_OFFLINE=1, refusing network access", tone: "muted" },
      { text: "✔ BLOCKED: models load only from the private S3 bucket", tone: "ok" },
    ],
    blocked: true,
  },
  {
    id: "dns",
    label: "Look up an outside address",
    cmd: "nslookup example.com",
    out: [
      { text: ";; connection timed out; no servers could be reached", tone: "muted" },
      { text: "✔ BLOCKED: only the VPC resolver for private names", tone: "ok" },
    ],
    blocked: true,
  },
  {
    id: "s3",
    label: "Read from S3 via the VPC endpoint",
    cmd: "aws s3 ls s3://client-docs-private/ --region us-east-1",
    out: [
      { text: "2027-01-08 09:30:47     184213 auth_letter_thompson_fax.pdf", tone: "muted" },
      { text: "✔ ALLOWED: private VPC endpoint, encrypted with the client's KMS key", tone: "ok" },
    ],
    blocked: false,
  },
] as const;

export default function EgressPage() {
  const { log } = useStore();
  const [lines, setLines] = useState<Line[]>([{ text: "ubuntu@inference-node:~$  # pick a test on the left", tone: "muted" }]);
  const [busy, setBusy] = useState<string | null>(null);
  const [passed, setPassed] = useState<string[]>([]);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "nearest" });
  }, [lines]);

  async function runTest(t: (typeof TESTS)[number]) {
    setBusy(t.id);
    setLines((l) => [...l, { text: `ubuntu@inference-node:~$ ${t.cmd}`, tone: "cmd" }]);
    await sleep(t.blocked ? 2000 : 900);
    for (const o of t.out) {
      setLines((l) => [...l, o]);
      await sleep(350);
    }
    setBusy(null);
    setPassed((p) => (p.includes(t.id) ? p : [...p, t.id]));
    if (t.blocked) toast.success("Outbound call blocked", { description: t.label });
    else toast.success("Private S3 access works", { description: "Only allowed through the VPC endpoint." });
    log({ kind: "success", title: `Egress test: ${t.label}`, detail: t.blocked ? "Blocked as expected" : "Allowed via VPC endpoint", href: "/egress" });
  }

  return (
    <>
      <PageHeader
        step="Step 9 · Prove it"
        demo="Demo screen 5"
        title="Zero egress"
        description="The privacy promise, shown live: the inference machine has no route to the internet. Documents, results and the model itself stay inside the client's cloud. Only private connections to their own S3 and CloudWatch are allowed."
        actions={<StatusPill status="good" label={`${passed.length} / ${TESTS.length} tests passed`} />}
      />

      <div className="grid gap-6 xl:grid-cols-[1.1fr_1fr]">
        <div className="space-y-6">
          {/* Diagram */}
          <Card>
            <CardHeader title="Network layout" subtitle="One client = one private network (VPC) = one deployment" icon={<ShieldCheck className="size-4" />} />
            <div className="p-5">
              <div className="rounded-xl border-2 border-dashed border-brand-500/40 bg-brand-50/30 p-4">
                <div className="mb-3 flex items-center justify-between text-[12px] font-semibold text-brand-700">
                  <span>Client VPC · 10.20.0.0/16 · private subnets only</span>
                  <Badge tone="brand">client-owned KMS key</Badge>
                </div>
                <div className="grid gap-2 sm:grid-cols-3">
                  {[
                    { icon: Server, name: "API gateway", port: PORTS.gateway },
                    { icon: Server, name: "Reader", port: PORTS.reader },
                    { icon: Server, name: "vLLM (GPU)", port: PORTS.vllm },
                    { icon: Database, name: "Postgres", port: PORTS.postgres },
                    { icon: Database, name: "Redis queue", port: PORTS.redis },
                    { icon: HardDrive, name: "Weights (from S3)", port: null },
                  ].map((b) => (
                    <div key={b.name} className="flex items-center gap-2 rounded-lg border border-line bg-white px-3 py-2 text-[12.5px]">
                      <b.icon className="size-4 text-ink-3" aria-hidden />
                      <span className="flex-1 text-ink">{b.name}</span>
                      {b.port && <span className="font-mono text-[11px] text-ink-3">:{b.port}</span>}
                    </div>
                  ))}
                </div>
                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  {["VPC endpoint → S3", "VPC endpoint → CloudWatch"].map((e) => (
                    <div key={e} className="flex items-center gap-2 rounded-lg border border-good/30 bg-good-bg px-3 py-2 text-[12.5px] text-good-ink">
                      <CheckCircle2 className="size-4" aria-hidden />
                      {e}
                    </div>
                  ))}
                </div>
              </div>
              <div className="mx-auto my-2 flex w-fit flex-col items-center text-crit">
                <div className="h-6 w-0.5 bg-crit/50" aria-hidden />
                <Ban className="size-5" aria-hidden />
                <div className="h-6 w-0.5 bg-crit/50" aria-hidden />
              </div>
              <div className="mx-auto flex w-fit items-center gap-2 rounded-lg border border-crit/25 bg-crit-bg px-4 py-2 text-[13px] text-crit-ink">
                <Globe className="size-4" aria-hidden />
                Internet, public AI APIs, model hubs: <b>no route</b>
                <Cloud className="size-4 opacity-60" aria-hidden />
              </div>
            </div>
          </Card>

          {/* Route table */}
          <Card className="overflow-hidden">
            <CardHeader title="Route table · inference subnet" subtitle="rtb-0a7c1e (dummy). Note what is missing." />
            <table className="w-full text-[13px]">
              <thead>
                <tr className="border-b border-line bg-canvas/60 text-left text-[12px] text-ink-2">
                  <th className="px-5 py-2 font-medium">Destination</th>
                  <th className="px-5 py-2 font-medium">Target</th>
                  <th className="px-5 py-2 text-right font-medium">Meaning</th>
                </tr>
              </thead>
              <tbody className="font-mono text-[12px]">
                <tr className="border-b border-line/70">
                  <td className="px-5 py-2.5">10.20.0.0/16</td>
                  <td className="px-5 py-2.5">local</td>
                  <td className="px-5 py-2.5 text-right font-sans text-ink-2">Inside the VPC</td>
                </tr>
                <tr className="border-b border-line/70">
                  <td className="px-5 py-2.5">pl-63a5400a (S3)</td>
                  <td className="px-5 py-2.5">vpce-0s3private</td>
                  <td className="px-5 py-2.5 text-right font-sans text-ink-2">Private S3 only</td>
                </tr>
                <tr className="bg-crit-bg/50">
                  <td className="px-5 py-2.5 text-crit-ink line-through">0.0.0.0/0</td>
                  <td className="px-5 py-2.5 text-crit-ink line-through">igw / nat</td>
                  <td className="px-5 py-2.5 text-right font-sans font-medium text-crit-ink">Not present: no way out</td>
                </tr>
              </tbody>
            </table>
          </Card>
        </div>

        {/* Terminal */}
        <div className="space-y-6">
          <Card>
            <CardHeader title="Live tests from the inference machine" subtitle="Run them in front of the buyer" icon={<Terminal className="size-4" />} />
            <div className="grid gap-2 p-4 sm:grid-cols-2">
              {TESTS.map((t) => (
                <button
                  key={t.id}
                  onClick={() => runTest(t)}
                  disabled={!!busy}
                  className={cn("flex items-center gap-2.5 rounded-lg border px-3 py-2.5 text-left text-[13px] transition-colors disabled:opacity-60", passed.includes(t.id) ? "border-good/30 bg-good-bg/50" : "border-line hover:bg-canvas")}
                >
                  {passed.includes(t.id) ? <CheckCircle2 className="size-4 shrink-0 text-good" aria-hidden /> : <Play className="size-4 shrink-0 text-brand-500" aria-hidden />}
                  <span className="flex-1 text-ink">{t.label}</span>
                  <Badge tone={t.blocked ? "crit" : "good"}>{t.blocked ? "should fail" : "should work"}</Badge>
                </button>
              ))}
            </div>
            <div className="relative mx-4 mb-4 h-80 overflow-y-auto rounded-lg bg-[#0f1115] p-4 font-mono text-[12px] leading-relaxed">
              {lines.map((l, i) => (
                <div key={i} className={cn("break-words", l.tone === "cmd" ? "text-[#e6e6e6]" : l.tone === "ok" ? "text-[#5ee07a]" : l.tone === "bad" ? "text-[#ff7b7b]" : "text-[#8b93a1]")}>
                  {l.text}
                </div>
              ))}
              {busy && <div className="text-[#8b93a1]">▍</div>}
              <div ref={endRef} />
              <button onClick={() => setLines([])} className="absolute top-2 right-2 rounded p-1 text-[#8b93a1] hover:text-white" aria-label="Clear terminal">
                <Trash2 className="size-3.5" />
              </button>
            </div>
          </Card>

          <Card>
            <CardHeader title="What makes it zero-egress" />
            <ul className="space-y-2 p-5 text-[13px] text-ink-2">
              {[
                "No internet gateway and no NAT on the inference subnet",
                "Model weights pulled from the client's private S3 at boot",
                "HF_HUB_OFFLINE=1 and TRANSFORMERS_OFFLINE=1: no hub downloads",
                "No telemetry, analytics or CDN fonts (this UI uses system fonts)",
                "Logs carry IDs and timings only; any free text is redacted first",
                "The frontier API is only ever called from a separate benchmark environment",
              ].map((x) => (
                <li key={x} className="flex gap-2">
                  <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-good" aria-hidden />
                  {x}
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>

      <NextStep href="/system" label="Models & health">
        Under the hood: services and their ports, loaded model versions, API keys and the audit log.
      </NextStep>
    </>
  );
}
