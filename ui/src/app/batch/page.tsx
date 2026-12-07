"use client";

import { Boxes, Inbox, Send, Terminal } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";

import { Badge, Button, Card, CardHeader, EmptyState, FieldError, inputCls, Label, NextStep, PageHeader, Progress, StatusPill } from "@/components/ui/primitives";
import { GATEWAY_URL } from "@/lib/config";
import { DOC_TYPE_LABEL, docById } from "@/lib/mock/documents";
import { clock, useStore, type BatchDoc } from "@/lib/store";
import { cn } from "@/lib/utils";

const STATUS: Record<BatchDoc["status"], { s: "good" | "warn" | "crit" | "info"; label: string }> = {
  done: { s: "good", label: "Complete" },
  needs_review: { s: "warn", label: "Needs review" },
  failed: { s: "crit", label: "Failed" },
  queued: { s: "info", label: "Queued" },
};

export default function BatchPage() {
  const { jobs, dispatch } = useStore();
  const [label, setLabel] = useState("Afternoon fax inbox");
  const [count, setCount] = useState(50);
  const [selected, setSelected] = useState<string | null>(null);
  const [touched, setTouched] = useState(false);

  const labelErr = touched && label.trim().length < 3 ? "Give the batch a name (at least 3 characters) so people can find it." : undefined;
  const job = jobs.find((j) => j.id === (selected ?? jobs[0]?.id));

  function submit() {
    setTouched(true);
    if (label.trim().length < 3) return;
    const running = jobs.filter((j) => j.status !== "completed").length;
    if (running >= 2) {
      toast.error("Two batches are already running", { description: "Wait for one to finish. The demo GPU handles two batches at a time." });
      return;
    }
    dispatch({ type: "job/submit", label: label.trim(), total: count, at: clock() });
    setSelected(null);
    toast.success("Batch queued", { description: `${count} documents. You'll get a notification when it finishes; you can leave this page.` });
  }

  const processedDocs = job ? job.docs.slice(0, job.processed) : [];
  const counts = (s: BatchDoc["status"]) => processedDocs.filter((d) => d.status === s).length;

  return (
    <>
      <PageHeader
        step="Step 4"
        title="Batch jobs"
        description="Billing firms send documents in bulk. A batch goes into a queue (Celery + Redis); workers run each document through the same pipeline and the results are stored for the client's system to collect."
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[340px_1fr]">
        <div className="space-y-6">
          <Card>
            <CardHeader title="Submit a batch" icon={<Send className="size-4" />} />
            <div className="space-y-4 p-5">
              <div>
                <Label htmlFor="label">Batch name</Label>
                <input id="label" className={inputCls} value={label} onChange={(e) => setLabel(e.target.value)} onBlur={() => setTouched(true)} aria-invalid={!!labelErr} />
                <FieldError>{labelErr}</FieldError>
              </div>
              <div>
                <Label>Documents</Label>
                <div className="grid grid-cols-3 gap-2">
                  {[20, 50, 100].map((n) => (
                    <button key={n} onClick={() => setCount(n)} className={cn("rounded-lg border py-2 text-[13px] font-medium tabular-nums", count === n ? "border-brand-500 bg-brand-50 text-brand-700" : "border-line hover:bg-canvas")}>
                      {n}
                    </button>
                  ))}
                </div>
                <p className="mt-1.5 text-[12px] text-ink-3">Dummy: uses the 4 sample documents in rotation.</p>
              </div>
              <Button className="w-full" onClick={submit} icon={<Boxes className="size-4" />}>
                Submit {count} documents
              </Button>
            </div>
          </Card>
          <Card>
            <CardHeader title="How a client calls it" icon={<Terminal className="size-4" />} />
            <pre className="overflow-x-auto rounded-b-xl bg-ink p-4 font-mono text-[11px] leading-relaxed text-[#e6e6e6]">
              {`curl -X POST ${GATEWAY_URL}/v1/batch \\
  -H "Authorization: Bearer $KEY" \\
  -F files=@auth_letter.pdf \\
  -F files=@eob_0311.pdf

→ {"job_id": "job-0412"}

curl ${GATEWAY_URL}/v1/batch/job-0412
→ {"status": "running", "processed": 18, "total": 50}`}
            </pre>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader title="Jobs" subtitle="Click a job to see each document" />
            {jobs.length === 0 ? (
              <EmptyState icon={<Inbox className="size-6" />} title="No batches yet">
                Submit one on the left.
              </EmptyState>
            ) : (
              <ul className="divide-y divide-line">
                {jobs.map((j) => {
                  const isSel = j.id === job?.id;
                  return (
                    <li key={j.id}>
                      <button onClick={() => setSelected(j.id)} className={cn("flex w-full items-center gap-4 px-5 py-3 text-left hover:bg-canvas", isSel && "bg-brand-50/60")}>
                        <div className="w-28 shrink-0">
                          <div className="font-mono text-[12.5px] text-ink">{j.id}</div>
                          <div className="text-[11.5px] text-ink-3">{j.submittedAt}</div>
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-[13.5px] font-medium text-ink">{j.label}</div>
                          <Progress value={j.processed / j.total} tone={j.status === "completed" ? "good" : "brand"} className="mt-1.5" />
                        </div>
                        <div className="w-16 text-right text-[12.5px] text-ink-2 tabular-nums">
                          {j.processed}/{j.total}
                        </div>
                        <div className="w-28 text-right">
                          {j.status === "completed" ? <StatusPill status="good" label="Finished" /> : j.status === "queued" ? <StatusPill status="info" label="Queued" /> : <StatusPill status="running" label="Running" />}
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>

          {job && (
            <Card className="overflow-hidden">
              <CardHeader
                title={`${job.id} · ${job.label}`}
                subtitle={`${counts("done")} complete · ${counts("needs_review")} need review · ${counts("failed")} failed · ${job.total - job.processed} still queued`}
                action={
                  counts("needs_review") > 0 && (
                    <Link href="/review" className="text-[13px] font-medium text-brand-600 hover:underline">
                      Open review queue →
                    </Link>
                  )
                }
              />
              <div className="max-h-[420px] overflow-y-auto">
                <table className="w-full text-[13px]">
                  <thead className="sticky top-0 bg-white">
                    <tr className="border-b border-line text-left text-[12px] text-ink-2">
                      <th className="px-5 py-2 font-medium">Document</th>
                      <th className="px-5 py-2 font-medium">Type</th>
                      <th className="px-5 py-2 font-medium">Fields</th>
                      <th className="px-5 py-2 font-medium">Time</th>
                      <th className="px-5 py-2 text-right font-medium">Result</th>
                    </tr>
                  </thead>
                  <tbody>
                    {job.docs.map((d, i) => {
                      const processed = i < job.processed;
                      const st = processed ? STATUS[d.status] : STATUS.queued;
                      return (
                        <tr key={d.id} className={cn("border-b border-line/70 last:border-0", !processed && "text-ink-3")}>
                          <td className="px-5 py-2 font-mono text-[12px]">{d.id}</td>
                          <td className="px-5 py-2">{DOC_TYPE_LABEL[docById(d.sampleId).docType]}</td>
                          <td className="px-5 py-2 tabular-nums">
                            {processed ? (
                              <>
                                {d.status === "failed" ? "—" : d.fields}
                                {d.lowConfidence > 0 && <Badge tone="warn" className="ml-1.5">{d.lowConfidence} low</Badge>}
                              </>
                            ) : (
                              "—"
                            )}
                          </td>
                          <td className="px-5 py-2 tabular-nums">{processed && d.status !== "failed" ? `${d.seconds.toFixed(1)} s` : "—"}</td>
                          <td className="px-5 py-2 text-right">
                            <span title={processed ? d.error : undefined}>
                              <StatusPill status={st.s} label={st.label} />
                            </span>
                            {processed && d.error && <div className="mt-0.5 text-[11.5px] text-crit-ink">{d.error}</div>}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </Card>
          )}
        </div>
      </div>

      <NextStep href="/review" label="Step 5 · Review queue">
        Fields the model isn&apos;t sure about wait here for a person to accept or fix them.
      </NextStep>
    </>
  );
}
