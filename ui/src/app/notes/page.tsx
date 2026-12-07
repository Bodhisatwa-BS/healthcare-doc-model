"use client";

import { CheckCircle2, CircleAlert, MessageSquareText, Sparkles, XCircle } from "lucide-react";
import { useState, type ReactNode } from "react";
import { toast } from "sonner";

import { Button, Callout, Card, CardHeader, EmptyState, FieldError, inputCls, Label, NextStep, PageHeader, Tabs } from "@/components/ui/primitives";
import { ApiError, noteReview, type NoteReviewRequest, type NoteReviewResponse } from "@/lib/api";
import { GATEWAY_URL } from "@/lib/config";
import { NOTE_SAMPLES, VERDICT_LABEL, type NoteSample, type Verdict } from "@/lib/mock/notes";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

const CPTS = [
  ["97151", "Behavior assessment"],
  ["97153", "Direct treatment by technician"],
  ["97155", "Protocol modification (BCBA)"],
  ["97156", "Family guidance"],
  ["92507", "Speech therapy"],
  ["97530", "OT therapeutic activities"],
];

const VERDICT_STYLE: Record<Verdict, { cls: string; icon: ReactNode }> = {
  supports: { cls: "border-good/30 bg-good-bg text-good-ink", icon: <CheckCircle2 className="size-6" aria-hidden /> },
  partial: { cls: "border-warn/40 bg-warn-bg text-warn-ink", icon: <CircleAlert className="size-6" aria-hidden /> },
  does_not_support: { cls: "border-crit/30 bg-crit-bg text-crit-ink", icon: <XCircle className="size-6" aria-hidden /> },
};

function highlight(text: string, spans: Array<{ start: number; end: number }>): ReactNode[] {
  const sorted = [...spans].filter((s) => s.end > s.start).sort((a, b) => a.start - b.start);
  const out: ReactNode[] = [];
  let pos = 0;
  sorted.forEach((s, i) => {
    if (s.start > pos) out.push(text.slice(pos, s.start));
    out.push(
      <mark key={i} className="rounded bg-warn/35 px-0.5 text-ink">
        {text.slice(s.start, s.end)}
      </mark>,
    );
    pos = s.end;
  });
  out.push(text.slice(pos));
  return out;
}

export default function NotesPage() {
  const { log } = useStore();
  const [sample, setSample] = useState<NoteSample>(NOTE_SAMPLES[1]);
  const [text, setText] = useState(sample.text);
  const [cpt, setCpt] = useState(sample.context.cpt);
  const [minutes, setMinutes] = useState(String(sample.context.billedMinutes));
  const [goals, setGoals] = useState(sample.context.goals);
  const [role, setRole] = useState(sample.context.role);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{ req: NoteReviewRequest; res: NoteReviewResponse } | null>(null);
  const [tab, setTab] = useState<"result" | "api">("result");

  function load(s: NoteSample) {
    setSample(s);
    setText(s.text);
    setCpt(s.context.cpt);
    setMinutes(String(s.context.billedMinutes));
    setGoals(s.context.goals);
    setRole(s.context.role);
    setErrors({});
    setResult(null);
  }

  async function submit() {
    const e: Record<string, string> = {};
    if (text.trim().length < 20) e.text = "Paste the session note (at least 20 characters).";
    if (!/^\d+$/.test(minutes) || Number(minutes) <= 0) e.minutes = "Billed minutes must be a whole number above 0.";
    else if (Number(minutes) % 15 !== 0) e.minutes = "ABA codes bill in 15-minute units, so minutes should be a multiple of 15.";
    if (!goals.trim()) e.goals = "Add at least one treatment-plan goal so the model can check the note against it.";
    setErrors(e);
    if (Object.keys(e).length) {
      toast.error("Check the highlighted fields");
      return;
    }
    const req: NoteReviewRequest = {
      note_text: text,
      context: { cpt, billed_minutes: Number(minutes), client_goals: goals.split("\n").filter(Boolean), rendering_staff_role: role },
    };
    setLoading(true);
    setResult(null);
    try {
      const res = await noteReview(req, text === sample.text ? sample : undefined);
      setResult({ req, res });
      setTab("result");
      log({ kind: res.verdict === "supports" ? "success" : "warning", title: `Note reviewed: ${VERDICT_LABEL[res.verdict]}`, detail: `CPT ${cpt} · ${minutes} min billed`, href: "/notes" });
    } catch (err) {
      toast.error("Note review failed", { description: err instanceof ApiError ? err.message : "Try again." });
    } finally {
      setLoading(false);
    }
  }

  const edited = text !== sample.text;

  return (
    <>
      <PageHeader
        step="Step 6"
        title="Note review"
        description="The second skill, built on the same extractor with its own LoRA add-on. Give it a therapist's session note and what was billed; it answers whether the note supports the bill and points at the sentences that prove it. Auditors check exactly this."
      />

      <div className="mb-5 flex flex-wrap gap-2">
        {NOTE_SAMPLES.map((s) => (
          <button key={s.id} onClick={() => load(s)} className={cn("rounded-full border px-3 py-1.5 text-[12.5px] font-medium", sample.id === s.id && !edited ? "border-brand-500 bg-brand-50 text-brand-700" : "border-line bg-white text-ink-2 hover:bg-canvas")}>
            {s.label}
          </button>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title="Input" subtitle="Note text + billing context" icon={<MessageSquareText className="size-4" />} />
          <div className="space-y-4 p-5">
            <div>
              <Label htmlFor="note">Session note</Label>
              <textarea id="note" rows={6} className={inputCls} value={text} onChange={(e) => setText(e.target.value)} aria-invalid={!!errors.text} />
              <FieldError>{errors.text}</FieldError>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="cpt">Billed CPT code</Label>
                <select id="cpt" className={inputCls} value={cpt} onChange={(e) => setCpt(e.target.value)}>
                  {CPTS.map(([c, d]) => (
                    <option key={c} value={c}>
                      {c} · {d}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <Label htmlFor="min">Billed minutes</Label>
                <input id="min" className={inputCls} value={minutes} onChange={(e) => setMinutes(e.target.value)} aria-invalid={!!errors.minutes} />
                <FieldError>{errors.minutes}</FieldError>
              </div>
            </div>
            <div className="grid grid-cols-[1fr_140px] gap-3">
              <div>
                <Label htmlFor="goals" hint="(one per line)">
                  Treatment-plan goals
                </Label>
                <textarea id="goals" rows={2} className={inputCls} value={goals} onChange={(e) => setGoals(e.target.value)} aria-invalid={!!errors.goals} />
                <FieldError>{errors.goals}</FieldError>
              </div>
              <div>
                <Label htmlFor="role">Staff role</Label>
                <select id="role" className={inputCls} value={role} onChange={(e) => setRole(e.target.value)}>
                  {["RBT", "BCBA", "SLP", "OT"].map((r) => (
                    <option key={r}>{r}</option>
                  ))}
                </select>
              </div>
            </div>
            {edited && <Callout tone="warn">You edited the note. In dummy mode, edited notes get a placeholder answer. Pick a sample above to see a real-looking result.</Callout>}
            <Button className="w-full" onClick={submit} loading={loading} icon={<Sparkles className="size-4" />}>
              {loading ? "Reviewing note…" : "Review note"}
            </Button>
          </div>
        </Card>

        <Card>
          <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-3.5">
            <h2 className="text-[15px] font-semibold">Result</h2>
            {result && (
              <Tabs
                tabs={[
                  { id: "result", label: "Verdict" },
                  { id: "api", label: "API request / response" },
                ]}
                value={tab}
                onChange={setTab}
              />
            )}
          </div>
          {loading ? (
            <div className="space-y-3 p-5" aria-busy>
              {[80, 60, 90, 70].map((w, i) => (
                <div key={i} className="h-4 animate-pulse rounded bg-canvas" style={{ width: `${w}%` }} />
              ))}
              <p className="pt-2 text-[12.5px] text-ink-3">Running the note-support add-on…</p>
            </div>
          ) : !result ? (
            <EmptyState icon={<MessageSquareText className="size-6" />} title="No result yet">
              Pick a sample or paste a note, then press <b>Review note</b>.
            </EmptyState>
          ) : tab === "result" ? (
            <div className="space-y-4 p-5">
              <div className={cn("flex items-center gap-3 rounded-xl border px-4 py-3", VERDICT_STYLE[result.res.verdict].cls)}>
                {VERDICT_STYLE[result.res.verdict].icon}
                <div className="flex-1">
                  <div className="text-[16px] font-semibold">{VERDICT_LABEL[result.res.verdict]}</div>
                  <div className="text-[12.5px] opacity-80">
                    the billed service · confidence {result.res.confidence.toFixed(2)}
                  </div>
                </div>
              </div>
              <div>
                <div className="mb-1.5 text-[12px] font-semibold tracking-wide text-ink-3 uppercase">Reasons</div>
                <ul className="space-y-1.5 text-[13.5px] text-ink">
                  {result.res.reasons.map((r) => (
                    <li key={r} className="flex gap-2">
                      <span className="text-ink-3">•</span>
                      {r}
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <div className="mb-1.5 text-[12px] font-semibold tracking-wide text-ink-3 uppercase">Evidence in the note</div>
                <p className="rounded-lg border border-line bg-canvas/50 p-3 text-[13.5px] leading-relaxed text-ink-2">{highlight(result.req.note_text, result.res.evidence_spans)}</p>
              </div>
              {result.res.confidence < 0.7 && <Callout tone="warn">Low confidence: in production this verdict would go to a person instead of counting as a finding.</Callout>}
            </div>
          ) : (
            <div className="space-y-3 p-5">
              <div className="font-mono text-[12px] text-ink-2">POST {GATEWAY_URL}/v1/note-review</div>
              <pre className="overflow-auto rounded-lg bg-ink p-3 font-mono text-[11.5px] leading-relaxed text-[#e6e6e6]">{JSON.stringify(result.req, null, 2)}</pre>
              <div className="font-mono text-[12px] text-ink-2">200 OK</div>
              <pre className="overflow-auto rounded-lg bg-ink p-3 font-mono text-[11.5px] leading-relaxed text-[#e6e6e6]">{JSON.stringify(result.res, null, 2)}</pre>
            </div>
          )}
        </Card>
      </div>

      <NextStep href="/compare" label="Step 7 · Side by side">
        Now prove it: run the same documents through our model and the frontier API.
      </NextStep>
    </>
  );
}
