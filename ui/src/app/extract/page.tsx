"use client";

import { Brain, CheckCircle2, ClipboardCopy, Eye, FileUp, ListChecks, Loader2, RotateCcw, ScanLine, Send, Tags, UploadCloud, XCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState, type DragEvent } from "react";
import { toast } from "sonner";

import { DocumentPage } from "@/components/document/document-page";
import { Badge, Button, Callout, Card, CardHeader, ConfidencePill, NextStep, PageHeader, StatusPill, Tabs } from "@/components/ui/primitives";
import { ApiError, validateUpload } from "@/lib/api";
import { band, REVIEW_THRESHOLD } from "@/lib/confidence";
import { MODELS } from "@/lib/config";
import { DOC_TYPE_LABEL, SAMPLE_DOCS, toApiResponse, type SampleDoc } from "@/lib/mock/documents";
import { rulesFor } from "@/lib/mock/rules";
import { useStore } from "@/lib/store";
import { cn, fmt, sleep } from "@/lib/utils";

type Phase = "pick" | "running" | "result";

const STEPS = [
  { id: "upload", icon: UploadCloud, title: "Upload", who: "API gateway", done: (d: SampleDoc) => `Stored encrypted in the client's S3 · ${d.pages} page` },
  { id: "reader", icon: Eye, title: "Reader reads the page", who: `${MODELS.reader.name} (${MODELS.reader.status})`, done: (d: SampleDoc) => `Found ${d.blocks.length} text blocks with their positions` },
  { id: "classify", icon: Tags, title: "Detect document type", who: "Extractor", done: (d: SampleDoc) => `${DOC_TYPE_LABEL[d.docType]} (0.99)` },
  { id: "extract", icon: Brain, title: "Extractor fills the form", who: `${MODELS.extractor.name} + ${MODELS.extractionAdapter}`, done: (d: SampleDoc) => `${d.fields.length} fields, output always matches the schema` },
  { id: "align", icon: ScanLine, title: "Match values to boxes", who: "Alignment (code)", done: (d: SampleDoc) => `${d.fields.filter((f) => f.bbox).length} of ${d.fields.length} fields located on the page` },
  { id: "rules", icon: ListChecks, title: "Rule checks", who: "Validators (code)", done: (d: SampleDoc) => { const r = rulesFor(d); const f = r.filter((x) => !x.passed).length; return f ? `${f} of ${r.length} rules failed, confidence lowered` : `All ${r.length} rules passed`; } },
] as const;

export default function ExtractPage() {
  const { dispatch, log } = useStore();
  const router = useRouter();
  const [phase, setPhase] = useState<Phase>("pick");
  const [doc, setDoc] = useState<SampleDoc>(SAMPLE_DOCS[0]);
  const [fileName, setFileName] = useState<string | null>(null);
  const [step, setStep] = useState(0);
  const [revealed, setRevealed] = useState(0);
  const [active, setActive] = useState<string | null>(null);
  const [tab, setTab] = useState<"fields" | "rules" | "json">("fields");
  const [dragOver, setDragOver] = useState(false);
  const [sent, setSent] = useState(false);
  const runId = useRef(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const totalSecs = (doc.timingsMs.reader + doc.timingsMs.extractor + doc.timingsMs.rules + 300) / 1000;
  const lowFields = doc.fields.filter((f) => f.confidence < REVIEW_THRESHOLD);

  async function run(d: SampleDoc, name: string | null) {
    const id = ++runId.current;
    const alive = () => runId.current === id;
    setDoc(d);
    setFileName(name);
    setPhase("running");
    setStep(0);
    setRevealed(0);
    setActive(null);
    setTab("fields");
    setSent(false);
    const waits = [500, d.timingsMs.reader, 400, 0, 500, d.timingsMs.rules + 400];
    for (let i = 0; i < STEPS.length; i++) {
      if (!alive()) return;
      setStep(i);
      if (STEPS[i].id === "extract") {
        for (let k = 1; k <= d.fields.length; k++) {
          await sleep(d.timingsMs.extractor / d.fields.length);
          if (!alive()) return;
          setRevealed(k);
        }
      } else {
        await sleep(waits[i]);
      }
    }
    if (!alive()) return;
    setStep(STEPS.length);
    setPhase("result");
    const low = d.fields.filter((f) => f.confidence < REVIEW_THRESHOLD).length;
    log({ kind: low ? "warning" : "success", title: `Extracted ${d.id}`, detail: `${d.fields.length} fields · ${low} need review`, href: "/extract" });
    if (low) toast.warning(`${low} field${low > 1 ? "s" : ""} need a human check`, { description: "They're below 0.90 confidence or failed a rule. Send them to the review queue." });
    else toast.success("All fields extracted with high confidence");
  }

  function onFiles(files: FileList | null) {
    const file = files?.[0];
    if (!file) return;
    try {
      validateUpload(file);
    } catch (e) {
      toast.error("Can't read this file", { description: e instanceof ApiError ? e.message : "Unknown error" });
      return;
    }
    const n = file.name.toLowerCase();
    const match =
      SAMPLE_DOCS.find((d) => (n.includes("auth") && d.docType === "authorization_letter") || (n.includes("plan") && d.docType === "treatment_plan") || ((n.includes("eob") || n.includes("remit")) && d.docType === "eob_remit") || (n.includes("session") && d.docType === "session_sheet")) ??
      SAMPLE_DOCS[file.size % SAMPLE_DOCS.length];
    toast.info("Dummy mode: your file isn't actually read", { description: `Showing the ${DOC_TYPE_LABEL[match.docType].toLowerCase()} sample instead of ${file.name}.` });
    void run(match, file.name);
  }

  function sendToReview() {
    dispatch({ type: "review/add", docId: doc.id, fields: lowFields });
    setSent(true);
    log({ kind: "info", title: `${lowFields.length} fields sent to review`, detail: doc.id, href: "/review" });
    toast.success(`${lowFields.length} fields added to the review queue`, { action: { label: "Open queue", onClick: () => router.push("/review") } });
  }

  async function copyJson() {
    try {
      await navigator.clipboard.writeText(JSON.stringify(toApiResponse(doc), null, 2));
      toast.success("JSON copied", { description: "Same shape as POST /v1/extract will return." });
    } catch {
      toast.error("Couldn't copy to the clipboard", { description: "Your browser blocked it. Select the JSON and copy it by hand." });
    }
  }

  function reset() {
    runId.current++;
    setPhase("pick");
  }

  const shownFields = phase === "result" ? doc.fields : doc.fields.slice(0, revealed);

  return (
    <>
      <PageHeader
        step="Step 3 · What the client sees"
        demo="Demo screen 1"
        title="Read a document"
        description="Drop in a scan. The reader (eyes) finds the text, the extractor (brain) fills the form, the rules check it, and every field gets a confidence score and a box on the page."
        actions={
          phase !== "pick" && (
            <Button variant="secondary" icon={<RotateCcw className="size-4" />} onClick={reset}>
              Read another document
            </Button>
          )
        }
      />

      {phase === "pick" ? (
        <div className="grid gap-6 lg:grid-cols-[1fr_1.4fr]">
          <Card>
            <CardHeader title="Upload a document" subtitle="PDF, PNG, JPG or TIFF · up to 20 MB" icon={<FileUp className="size-4" />} />
            <div className="p-5">
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOver(true);
                }}
                onDragLeave={() => setDragOver(false)}
                onDrop={(e: DragEvent) => {
                  e.preventDefault();
                  setDragOver(false);
                  onFiles(e.dataTransfer.files);
                }}
                className={cn(
                  "flex h-64 w-full flex-col items-center justify-center rounded-xl border-2 border-dashed text-center transition-colors",
                  dragOver ? "border-brand-500 bg-brand-50" : "border-line hover:border-brand-500/50 hover:bg-canvas",
                )}
              >
                <UploadCloud className={cn("mb-3 size-9", dragOver ? "text-brand-500" : "text-ink-3")} aria-hidden />
                <div className="text-[14px] font-medium text-ink">{dragOver ? "Drop to read it" : "Drag a scan here, or click to choose"}</div>
                <div className="mt-1 text-[12px] text-ink-3">Try a .txt file to see the error message</div>
              </button>
              <input ref={inputRef} type="file" className="hidden" onChange={(e) => onFiles(e.target.files)} />
              <Callout tone="info" className="mt-4">
                Dummy mode: uploads are checked (type and size) but not read. A matching sample is shown instead. Nothing leaves your browser.
              </Callout>
            </div>
          </Card>
          <Card>
            <CardHeader title="…or pick a sample" subtitle="Fictional documents, one per type, with different scan quality" />
            <div className="grid grid-cols-2 gap-4 p-5 sm:grid-cols-4">
              {SAMPLE_DOCS.map((d) => (
                <button key={d.id} onClick={() => run(d, null)} className="group text-left" aria-label={`Read the ${DOC_TYPE_LABEL[d.docType].toLowerCase()} sample (${d.degradation} scan)`}>
                  <DocumentPage doc={d} className="transition-transform group-hover:-translate-y-0.5 group-hover:shadow-lg" />
                  <div className="mt-2 text-[12.5px] font-medium text-ink group-hover:text-brand-600">{DOC_TYPE_LABEL[d.docType]}</div>
                  <div className="text-[11.5px] text-ink-3">{d.degradation[0].toUpperCase() + d.degradation.slice(1)} scan</div>
                </button>
              ))}
            </div>
          </Card>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
          {/* left: the page */}
          <div>
            <div className="mb-2 flex items-center justify-between text-[12.5px] text-ink-2">
              <span className="truncate">
                {fileName ?? doc.filename} · page 1 of {doc.pages}
              </span>
              <span className="flex items-center gap-3">
                {(["high", "medium", "low"] as const).map((b) => (
                  <span key={b} className="flex items-center gap-1">
                    <span className={cn("size-2.5 rounded-sm border-2", b === "high" ? "border-good" : b === "medium" ? "border-warn" : "border-crit")} aria-hidden />
                    {b === "high" ? "≥ 0.90" : b === "medium" ? "0.70–0.89" : "< 0.70"}
                  </span>
                ))}
              </span>
            </div>
            <div className="lg:sticky lg:top-20">
              <DocumentPage
                doc={doc}
                showTokens={phase === "running" && step >= 1 && step < 3}
                fields={step >= 4 || phase === "result" ? shownFields : []}
                activeKey={active}
                onHoverField={setActive}
                onSelectField={(k) => {
                  setActive(k);
                  setTab("fields");
                  document.getElementById(`field-${k}`)?.scrollIntoView({ block: "nearest", behavior: "smooth" });
                }}
                scanning={phase === "running" && step === 1}
              />
            </div>
          </div>

          {/* right: pipeline + results */}
          <div className="space-y-5">
            <Card>
              <CardHeader
                title={phase === "running" ? "Reading…" : "Pipeline finished"}
                subtitle={phase === "result" ? `${fmt.secs(totalSecs)} end to end · model_version ${MODELS.extractionAdapter}` : "Each step below runs inside the private cloud"}
                action={phase === "result" ? <StatusPill status="good" label="Done" /> : <StatusPill status="running" label={`Step ${Math.min(step + 1, STEPS.length)} of ${STEPS.length}`} />}
              />
              <ol className="space-y-0.5 p-3">
                {STEPS.map((s, i) => {
                  const state = step > i || phase === "result" ? "done" : step === i ? "active" : "todo";
                  const Icon = s.icon;
                  const failed = s.id === "rules" && state === "done" && rulesFor(doc).some((r) => !r.passed);
                  return (
                    <li key={s.id} className={cn("flex items-start gap-3 rounded-lg px-2.5 py-2", state === "active" && "bg-brand-50/70")}>
                      <div className="mt-0.5">
                        {state === "done" ? (
                          failed ? <XCircle className="size-[18px] text-warn" aria-label="Done with warnings" /> : <CheckCircle2 className="size-[18px] text-good" aria-label="Done" />
                        ) : state === "active" ? (
                          <Loader2 className="size-[18px] animate-spin text-brand-500" aria-label="Running" />
                        ) : (
                          <Icon className="size-[18px] text-ink-3" aria-hidden />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-baseline justify-between gap-x-2">
                          <span className={cn("text-[13.5px] font-medium", state === "todo" ? "text-ink-3" : "text-ink")}>{s.title}</span>
                          <span className="text-[11.5px] text-ink-3">{s.who}</span>
                        </div>
                        {state === "done" && <div className="text-[12.5px] text-ink-2">{s.done(doc)}</div>}
                        {state === "active" && s.id === "extract" && (
                          <div className="text-[12.5px] text-brand-700">
                            Filling field {revealed} of {doc.fields.length}…
                          </div>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ol>
            </Card>

            {phase === "result" && (
              <div className={cn("flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3", lowFields.length ? "border-warn/40 bg-warn-bg" : "border-good/25 bg-good-bg")}>
                <div className="text-[13.5px]">
                  <b>
                    {doc.fields.length} fields · {lowFields.length} need review
                  </b>
                  <div className="text-[12.5px] text-ink-2">{lowFields.length ? "Low-confidence fields go to a person before they reach the client's system." : "Everything can flow straight to the client's system."}</div>
                </div>
                {lowFields.length > 0 && (
                  <Button size="sm" icon={<Send className="size-3.5" />} onClick={sendToReview} disabled={sent}>
                    {sent ? "Sent to review" : `Send ${lowFields.length} to review`}
                  </Button>
                )}
              </div>
            )}

            {(phase === "result" || revealed > 0) && (
              <Card>
                <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
                  <Tabs
                    tabs={[
                      { id: "fields", label: `Fields (${shownFields.length})` },
                      { id: "rules", label: "Rule checks" },
                      { id: "json", label: "API JSON" },
                    ]}
                    value={tab}
                    onChange={setTab}
                  />
                  {tab === "json" && (
                    <Button size="sm" variant="secondary" icon={<ClipboardCopy className="size-3.5" />} onClick={copyJson}>
                      Copy
                    </Button>
                  )}
                </div>
                {tab === "fields" && (
                  <ul className="max-h-[520px] divide-y divide-line overflow-y-auto">
                    {shownFields.map((f) => (
                      <li
                        key={f.key}
                        id={`field-${f.key}`}
                        onMouseEnter={() => setActive(f.key)}
                        onMouseLeave={() => setActive(null)}
                        className={cn("flex items-start justify-between gap-3 px-4 py-2.5 transition-colors", active === f.key && "bg-brand-50/70", band(f.confidence) === "low" && "bg-crit-bg/40")}
                      >
                        <div className="min-w-0">
                          <div className="text-[11.5px] text-ink-3">{f.label}</div>
                          <div className="truncate font-mono text-[13px] text-ink">{f.value}</div>
                          {(f.note || f.ruleFailures.length > 0) && (
                            <div className="mt-0.5 text-[12px] text-warn-ink">
                              {f.ruleFailures.length > 0 && <Badge tone="crit" className="mr-1.5">{f.ruleFailures.join(", ")}</Badge>}
                              {f.note}
                            </div>
                          )}
                          {!f.bbox && <div className="mt-0.5 text-[11.5px] text-ink-3">No box: value inferred, not read from one spot</div>}
                        </div>
                        <ConfidencePill value={f.confidence} />
                      </li>
                    ))}
                  </ul>
                )}
                {tab === "rules" && (
                  <ul className="divide-y divide-line">
                    {rulesFor(doc).map((r) => (
                      <li key={r.code} className="flex items-start gap-3 px-4 py-3">
                        {r.passed ? <CheckCircle2 className="mt-0.5 size-4 text-good" aria-hidden /> : <XCircle className="mt-0.5 size-4 text-crit" aria-hidden />}
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 text-[13px] font-medium text-ink">
                            {r.description}
                            <span className="font-mono text-[11px] text-ink-3">{r.code}</span>
                          </div>
                          <div className={cn("text-[12.5px]", r.passed ? "text-ink-2" : "text-crit-ink")}>{r.detail}</div>
                        </div>
                        <StatusPill status={r.passed ? "good" : "crit"} label={r.passed ? "Pass" : "Fail"} />
                      </li>
                    ))}
                  </ul>
                )}
                {tab === "json" && (
                  <pre className="max-h-[520px] overflow-auto bg-ink px-4 py-3 font-mono text-[11.5px] leading-relaxed text-[#e6e6e6]">{JSON.stringify(toApiResponse(doc, shownFields), null, 2)}</pre>
                )}
              </Card>
            )}
          </div>
        </div>
      )}

      <NextStep href="/batch" label="Step 4 · Batch jobs">
        Clients send hundreds of documents at once. See how a batch is queued and tracked.
      </NextStep>
    </>
  );
}
