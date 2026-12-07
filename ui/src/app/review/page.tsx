"use client";

import { Check, CheckCheck, PartyPopper, Pencil, RotateCcw, SkipForward } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { DocumentPage } from "@/components/document/document-page";
import { Badge, Button, Card, CardHeader, ConfidencePill, EmptyState, FieldError, inputCls, Label, NextStep, PageHeader, Stat, StatusPill, Tabs } from "@/components/ui/primitives";
import { DOC_TYPE_LABEL, docById } from "@/lib/mock/documents";
import { useStore, type ReviewItem } from "@/lib/store";
import { cn } from "@/lib/utils";

/** NPI check digit: Luhn over "80840" + the 10 digits (docs/SCHEMAS.md, NPI_LUHN). */
function npiValid(npi: string): boolean {
  if (!/^\d{10}$/.test(npi)) return false;
  const digits = `80840${npi}`.split("").map(Number);
  let sum = 0;
  for (let i = digits.length - 1, alt = false; i >= 0; i--, alt = !alt) {
    let d = digits[i];
    if (alt) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
  }
  return sum % 10 === 0;
}

/** Same checks the validators run, so a correction can't introduce a rule failure. */
function validate(item: ReviewItem, value: string): string | undefined {
  const v = value.trim();
  if (!v) return "Enter the correct value, or use Accept if the extracted value is right.";
  if (item.fieldKey.includes("npi") && !npiValid(v)) return "Not a valid NPI: needs 10 digits and a correct check digit.";
  if (/date|dob|^date$/.test(item.fieldKey) && !/^\d{4}-\d{2}-\d{2}$/.test(v)) return "Use the format YYYY-MM-DD, for example 2026-11-14.";
  if (/units|hours/.test(item.fieldKey) && !/^[1-9]\d*$/.test(v)) return "Units must be a whole number above 0.";
  if (/^(start|end)$/.test(item.fieldKey) && !/^([01]\d|2[0-3]):[0-5]\d$/.test(v)) return "Use 24-hour time HH:MM, for example 17:00.";
  return undefined;
}

export default function ReviewPage() {
  const { review, corrections, dispatch, log } = useStore();
  const [view, setView] = useState<"open" | "resolved">("open");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState<string | undefined>();
  const inputRef = useRef<HTMLInputElement>(null);

  const open = review.filter((r) => r.status === "open");
  const resolved = review.filter((r) => r.status !== "open");
  const list = view === "open" ? open : resolved;
  const item = list.find((r) => r.id === selectedId) ?? list[0];
  const doc = item ? docById(item.docId) : null;
  const field = doc?.fields.find((f) => f.key === item?.fieldKey);

  const select = useCallback((id: string | undefined) => {
    setSelectedId(id ?? null);
    setEditing(false);
    setError(undefined);
  }, []);

  const nextAfter = useCallback(
    (id: string) => {
      const idx = open.findIndex((r) => r.id === id);
      return open[idx + 1]?.id ?? open[idx - 1]?.id;
    },
    [open],
  );

  const accept = useCallback(() => {
    if (!item || item.status !== "open") return;
    const next = nextAfter(item.id);
    dispatch({ type: "review/resolve", id: item.id });
    toast.success(`Accepted · ${item.label}`, { description: `"${item.value}" confirmed as correct.` });
    select(next);
  }, [item, nextAfter, dispatch, select]);

  const startEdit = useCallback(() => {
    if (!item || item.status !== "open") return;
    setDraft(item.value);
    setError(undefined);
    setEditing(true);
    setTimeout(() => inputRef.current?.select(), 0);
  }, [item]);

  function saveCorrection() {
    if (!item) return;
    const err = validate(item, draft);
    if (err) {
      setError(err);
      return;
    }
    if (draft.trim() === item.value) {
      setError("That's the same as the extracted value. Use Accept instead.");
      return;
    }
    const next = nextAfter(item.id);
    dispatch({ type: "review/resolve", id: item.id, corrected: draft.trim() });
    log({ kind: "success", title: `Corrected ${item.label}`, detail: `${item.docId}: "${item.value}" → "${draft.trim()}"`, href: "/review" });
    toast.success("Correction saved", { description: "Stored with the document and added to the training set for the next fine-tuning round." });
    select(next);
  }

  const skip = useCallback(() => {
    if (!item) return;
    const idx = open.findIndex((r) => r.id === item.id);
    select(open[(idx + 1) % open.length]?.id);
  }, [item, open, select]);

  // Keyboard shortcuts: A accept, E edit, S skip (ignored while typing).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (editing || view !== "open" || e.metaKey || e.ctrlKey) return;
      const tag = (e.target as HTMLElement).tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (e.key === "a") accept();
      if (e.key === "e") {
        e.preventDefault();
        startEdit();
      }
      if (e.key === "s") skip();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [editing, view, accept, startEdit, skip]);

  return (
    <>
      <PageHeader
        step="Step 5"
        demo="Demo screen 3"
        title="Review queue"
        description="Fields below 0.90 confidence, or that failed a rule, wait here. A person accepts or fixes each one. Every fix is saved as a new training example, so the model keeps getting better."
        actions={
          resolved.length > 0 && (
            <Button
              variant="ghost"
              size="sm"
              icon={<RotateCcw className="size-3.5" />}
              onClick={() => {
                dispatch({ type: "review/reopenAll" });
                toast.info("Demo reset", { description: "All items are open again." });
              }}
            >
              Reset demo
            </Button>
          )
        }
      />

      <div className="mb-5 grid gap-4 sm:grid-cols-3">
        <Stat label="Waiting for review" value={open.length} hint={open.length ? "Oldest first" : "Queue is empty"} tone={open.length ? "warn" : "good"} />
        <Stat label="Resolved this session" value={resolved.length} />
        <Stat label="Corrections saved for training" value={corrections} hint="Feed the next fine-tuning round" tone="good" />
      </div>

      <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
        <Card className="self-start">
          <div className="border-b border-line px-4 py-3">
            <Tabs
              tabs={[
                { id: "open", label: `Open (${open.length})` },
                { id: "resolved", label: `Resolved (${resolved.length})` },
              ]}
              value={view}
              onChange={(v) => {
                setView(v);
                select(undefined);
              }}
            />
          </div>
          {list.length === 0 ? (
            <EmptyState icon={view === "open" ? <PartyPopper className="size-6" /> : <CheckCheck className="size-6" />} title={view === "open" ? "All caught up" : "Nothing resolved yet"}>
              {view === "open" ? "No fields are waiting. New ones arrive from single reads and batch jobs." : "Accept or correct a field and it shows up here."}
            </EmptyState>
          ) : (
            <ul className="max-h-[560px] divide-y divide-line overflow-y-auto">
              {list.map((r) => (
                <li key={r.id}>
                  <button onClick={() => select(r.id)} className={cn("w-full px-4 py-3 text-left hover:bg-canvas", item?.id === r.id && "bg-brand-50/70")}>
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-[13.5px] font-medium text-ink">{r.label}</span>
                      {r.status === "open" ? <ConfidencePill value={r.confidence} /> : <StatusPill status="good" label={r.status === "corrected" ? "Corrected" : "Accepted"} />}
                    </div>
                    <div className="mt-0.5 truncate font-mono text-[12px] text-ink-2">{r.corrected ? `${r.value} → ${r.corrected}` : r.value}</div>
                    <div className="mt-0.5 text-[11.5px] text-ink-3">
                      {DOC_TYPE_LABEL[docById(r.docId).docType]} · {r.docId}
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Card>

        {item && doc && field ? (
          <div className="grid gap-6 xl:grid-cols-[1fr_340px]">
            <div>
              <div className="mb-2 text-[12.5px] text-ink-2">
                {doc.filename} · the box shows where the value was read
              </div>
              <DocumentPage doc={doc} fields={[field]} activeKey={field.key} />
            </div>
            <Card className="self-start">
              <CardHeader title={item.label} subtitle={`${DOC_TYPE_LABEL[doc.docType]} · ${doc.id}`} />
              <div className="space-y-4 p-5">
                <div>
                  <div className="text-[12px] text-ink-3">Extracted value</div>
                  <div className="mt-0.5 font-mono text-[16px] text-ink">{item.value}</div>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[12px] text-ink-3">Confidence</span>
                  <ConfidencePill value={item.confidence} />
                </div>
                <div className="rounded-lg bg-warn-bg px-3 py-2 text-[12.5px] text-warn-ink">
                  <b>Why it&apos;s here:</b> {item.reason}
                  {item.ruleFailures.map((c) => (
                    <Badge key={c} tone="crit" className="ml-1.5">
                      {c}
                    </Badge>
                  ))}
                </div>

                {item.status !== "open" ? (
                  <StatusPill status="good" label={item.status === "corrected" ? `Corrected to "${item.corrected}"` : "Accepted as correct"} />
                ) : editing ? (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      saveCorrection();
                    }}
                  >
                    <Label htmlFor="fix">Correct value</Label>
                    <input
                      id="fix"
                      ref={inputRef}
                      className={cn(inputCls, "font-mono")}
                      value={draft}
                      onChange={(e) => {
                        setDraft(e.target.value);
                        setError(undefined);
                      }}
                      onKeyDown={(e) => e.key === "Escape" && setEditing(false)}
                      aria-invalid={!!error}
                    />
                    <FieldError>{error}</FieldError>
                    {item.fieldKey.includes("npi") && <p className="mt-1 text-[11.5px] text-ink-3">Hint: the letter&apos;s NPI is probably 1234567893.</p>}
                    <div className="mt-3 flex gap-2">
                      <Button type="submit" size="sm" icon={<Check className="size-3.5" />}>
                        Save correction
                      </Button>
                      <Button type="button" size="sm" variant="ghost" onClick={() => setEditing(false)}>
                        Cancel
                      </Button>
                    </div>
                  </form>
                ) : (
                  <div className="space-y-2">
                    <div className="grid grid-cols-2 gap-2">
                      <Button onClick={accept} icon={<Check className="size-4" />}>
                        Accept <kbd className="ml-1 rounded bg-white/20 px-1 text-[10px]">A</kbd>
                      </Button>
                      <Button variant="secondary" onClick={startEdit} icon={<Pencil className="size-4" />}>
                        Correct <kbd className="ml-1 rounded bg-canvas px-1 text-[10px]">E</kbd>
                      </Button>
                    </div>
                    <Button variant="ghost" size="sm" className="w-full" onClick={skip} icon={<SkipForward className="size-3.5" />} disabled={open.length < 2}>
                      Skip for now (S)
                    </Button>
                  </div>
                )}
              </div>
            </Card>
          </div>
        ) : (
          <Card>
            <EmptyState icon={<PartyPopper className="size-6" />} title="Nothing to review">
              Read a document in step 3 and send its low-confidence fields here, or run a batch.
            </EmptyState>
          </Card>
        )}
      </div>

      <NextStep href="/notes" label="Step 6 · Note review">
        The second skill: does a therapist&apos;s session note actually support what was billed?
      </NextStep>
    </>
  );
}
