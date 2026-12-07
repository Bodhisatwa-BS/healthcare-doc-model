"use client";

/**
 * In-memory app state for the dummy UI, shared across screens (review queue, batch jobs,
 * training runs, datasets, activity feed). Resets on page reload. When the gateway exists,
 * these become API calls (see lib/api.ts) and this store becomes a cache.
 */

import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, type ReactNode } from "react";
import { toast } from "sonner";

import { DATASETS, type Dataset } from "./mock/datasets";
import { SAMPLE_DOCS, type ExtractedField } from "./mock/documents";
import { RUNS, type TrainingRun } from "./mock/training";
import { seeded } from "./utils";

// ------------------------------------------------------------------ types
export interface ReviewItem {
  id: string;
  docId: string;
  fieldKey: string;
  label: string;
  value: string;
  confidence: number;
  reason: string;
  ruleFailures: string[];
  status: "open" | "accepted" | "corrected";
  corrected?: string;
}

export interface BatchDoc {
  id: string;
  sampleId: string;
  status: "queued" | "done" | "needs_review" | "failed";
  fields: number;
  lowConfidence: number;
  seconds: number;
  error?: string;
}

export interface BatchJob {
  id: string;
  label: string;
  total: number;
  processed: number;
  status: "queued" | "running" | "completed";
  submittedAt: string;
  docs: BatchDoc[];
}

export interface Activity {
  id: string;
  at: string;
  kind: "success" | "info" | "warning" | "error";
  title: string;
  detail?: string;
  href?: string;
  /** Also show as a toast when it arrives (background events such as finished jobs). */
  notify?: boolean;
}

interface State {
  review: ReviewItem[];
  corrections: number;
  jobs: BatchJob[];
  runs: TrainingRun[];
  datasets: Dataset[];
  activity: Activity[];
  unread: number;
  approach: "A" | "B" | null;
  splitLocked: boolean;
  generatedDocs: number;
  counter: number;
}

// ------------------------------------------------------------------ seed
function reviewFromField(docId: string, f: ExtractedField, n: number): ReviewItem {
  return {
    id: `rv-${n}`,
    docId,
    fieldKey: f.key,
    label: f.label,
    value: f.value,
    confidence: f.confidence,
    reason: f.ruleFailures.length ? `Rule failed: ${f.ruleFailures.join(", ")}` : (f.note ?? "Below the 0.90 review threshold"),
    ruleFailures: f.ruleFailures,
    status: "open",
  };
}

const SEED_REVIEW: ReviewItem[] = [
  ["doc-eob-0311", "claim_number"],
  ["doc-plan-0087", "signed_date"],
  ["doc-sess-1207", "end"],
].map(([docId, key], i) => {
  const doc = SAMPLE_DOCS.find((d) => d.id === docId)!;
  return reviewFromField(docId, doc.fields.find((f) => f.key === key)!, i + 1);
});

const initial: State = {
  review: SEED_REVIEW,
  corrections: 0,
  jobs: [
    {
      id: "job-0411",
      label: "Morning fax inbox",
      total: 20,
      processed: 20,
      status: "completed",
      submittedAt: "Today 08:02",
      docs: makeBatchDocs("job-0411", 20),
    },
  ],
  runs: RUNS,
  datasets: DATASETS,
  activity: [
    { id: "a0", at: "08:05", kind: "success", title: "Batch job-0411 finished", detail: "20 documents · 17 complete · 2 need review · 1 failed", href: "/batch" },
    { id: "a1", at: "07:58", kind: "info", title: "Model extraction@v3 loaded", detail: "Promoted from run-0009 · val F1 94.6%", href: "/system" },
  ],
  unread: 2,
  approach: null,
  splitLocked: false,
  generatedDocs: 0,
  counter: 100,
};

function makeBatchDocs(jobId: string, n: number): BatchDoc[] {
  const rand = seeded(jobId.split("").reduce((a, c) => a + c.charCodeAt(0), 0));
  return Array.from({ length: n }, (_, i) => {
    const sample = SAMPLE_DOCS[i % SAMPLE_DOCS.length];
    const r = rand();
    const status: BatchDoc["status"] = r < 0.06 ? "failed" : r < 0.22 ? "needs_review" : "done";
    return {
      id: `${jobId}-d${String(i + 1).padStart(3, "0")}`,
      sampleId: sample.id,
      status,
      fields: sample.fields.length,
      lowConfidence: status === "needs_review" ? 1 + Math.floor(rand() * 3) : 0,
      seconds: 1.4 + rand() * 2.6,
      error: status === "failed" ? "Page unreadable: image below 100 DPI" : undefined,
    };
  });
}

// ------------------------------------------------------------------ reducer
type Action =
  | { type: "review/add"; docId: string; fields: ExtractedField[] }
  | { type: "review/resolve"; id: string; corrected?: string }
  | { type: "review/reopenAll" }
  | { type: "job/submit"; label: string; total: number; at: string }
  | { type: "tick"; at: string }
  | { type: "run/start"; run: TrainingRun }
  | { type: "run/promote"; id: string; version: string }
  | { type: "dataset/verify"; id: string }
  | { type: "approach/choose"; id: "A" | "B" }
  | { type: "split/lock" }
  | { type: "generator/done"; count: number }
  | { type: "activity/push"; item: Omit<Activity, "id"> }
  | { type: "activity/read" };

function push(state: State, item: Omit<Activity, "id">): State {
  return {
    ...state,
    counter: state.counter + 1,
    activity: [{ ...item, id: `a${state.counter}` }, ...state.activity].slice(0, 30),
    unread: state.unread + 1,
  };
}

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case "review/add": {
      let next = state;
      for (const f of action.fields) {
        if (next.review.some((r) => r.docId === action.docId && r.fieldKey === f.key && r.status === "open")) continue;
        next = { ...next, counter: next.counter + 1, review: [...next.review, reviewFromField(action.docId, f, next.counter)] };
      }
      return next;
    }
    case "review/resolve":
      return {
        ...state,
        corrections: action.corrected !== undefined ? state.corrections + 1 : state.corrections,
        review: state.review.map((r) =>
          r.id === action.id
            ? { ...r, status: action.corrected !== undefined ? "corrected" : "accepted", corrected: action.corrected }
            : r,
        ),
      };
    case "review/reopenAll":
      return { ...state, review: state.review.map((r) => ({ ...r, status: "open", corrected: undefined })) };
    case "job/submit": {
      const id = `job-0${412 + state.jobs.length - 1}`;
      const job: BatchJob = {
        id,
        label: action.label,
        total: action.total,
        processed: 0,
        status: "queued",
        submittedAt: `Today ${action.at}`,
        docs: makeBatchDocs(id, action.total),
      };
      return push({ ...state, jobs: [job, ...state.jobs] }, { at: action.at, kind: "info", title: `Batch ${id} queued`, detail: `${action.total} documents`, href: "/batch" });
    }
    case "tick": {
      let next = state;
      const jobs = state.jobs.map((j) => {
        if (j.status === "completed") return j;
        const processed = Math.min(j.total, j.processed + Math.max(1, Math.round(j.total / 12)));
        const done = processed >= j.total;
        if (done) {
          const c = (s: BatchDoc["status"]) => j.docs.filter((d) => d.status === s).length;
          next = push(next, {
            at: action.at,
            kind: c("failed") ? "warning" : "success",
            title: `Batch ${j.id} finished`,
            detail: `${j.total} documents · ${c("done")} complete · ${c("needs_review")} need review · ${c("failed")} failed`,
            href: "/batch",
            notify: true,
          });
        }
        return { ...j, processed, status: done ? ("completed" as const) : ("running" as const) };
      });
      const runs = next.runs.map((r) => {
        if (r.status !== "running") return r;
        const progress = Math.min(1, r.progress + 0.07);
        if (progress >= 1) {
          next = push(next, { at: action.at, kind: "success", title: `Training ${r.id} finished`, detail: "Validation F1 95.3% · ready to promote", href: "/training", notify: true });
          return { ...r, progress: 1, status: "finished" as const, valF1: 0.953, gpuHours: 3.1, cost: 3.8 };
        }
        return { ...r, progress };
      });
      return { ...next, jobs, runs };
    }
    case "run/start":
      return push({ ...state, runs: [action.run, ...state.runs] }, { at: action.run.started.slice(-5), kind: "info", title: `Training ${action.run.id} started`, detail: action.run.config, href: "/training" });
    case "run/promote":
      return {
        ...state,
        runs: state.runs.map((r) => (r.id === action.id ? { ...r, promoted: true, version: action.version } : r)),
      };
    case "dataset/verify":
      return { ...state, datasets: state.datasets.map((d) => (d.id === action.id ? { ...d, verified: true } : d)) };
    case "approach/choose":
      return { ...state, approach: action.id };
    case "split/lock":
      return { ...state, splitLocked: true };
    case "generator/done":
      return { ...state, generatedDocs: state.generatedDocs + action.count };
    case "activity/push":
      return push(state, action.item);
    case "activity/read":
      return { ...state, unread: 0 };
  }
}

// ------------------------------------------------------------------ context
interface Store extends State {
  dispatch: (a: Action) => void;
  log: (item: Omit<Activity, "id" | "at">) => void;
  openReview: number;
}

const Ctx = createContext<Store | null>(null);

export function clock(): string {
  return new Date().toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: false });
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initial);
  const busy = state.jobs.some((j) => j.status !== "completed") || state.runs.some((r) => r.status === "running");

  useEffect(() => {
    if (!busy) return;
    const t = setInterval(() => dispatch({ type: "tick", at: clock() }), 900);
    return () => clearInterval(t);
  }, [busy]);

  // Toast background events once, outside the (pure) reducer.
  const lastSeen = useRef(initial.activity[0]?.id);
  useEffect(() => {
    const fresh: Activity[] = [];
    for (const a of state.activity) {
      if (a.id === lastSeen.current) break;
      fresh.push(a);
    }
    lastSeen.current = state.activity[0]?.id;
    for (const a of fresh.reverse()) {
      if (!a.notify) continue;
      (a.kind === "warning" ? toast.warning : toast.success)(a.title, { description: a.detail });
    }
  }, [state.activity]);

  const log = useCallback((item: Omit<Activity, "id" | "at">) => dispatch({ type: "activity/push", item: { ...item, at: clock() } }), []);

  const value = useMemo<Store>(
    () => ({ ...state, dispatch, log, openReview: state.review.filter((r) => r.status === "open").length }),
    [state, log],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore(): Store {
  const s = useContext(Ctx);
  if (!s) throw new Error("useStore must be used inside <StoreProvider>");
  return s;
}
