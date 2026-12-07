"use client";

import { Ban, CheckCircle2, Database, Download, FileStack, Lock, ShieldAlert, Sparkles, Wand2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { DocumentPage } from "@/components/document/document-page";
import {
  Badge,
  Button,
  Callout,
  Card,
  CardHeader,
  FieldError,
  InfoTip,
  inputCls,
  Label,
  Modal,
  NextStep,
  PageHeader,
  Progress,
  Stat,
  StatusPill,
  Tabs,
} from "@/components/ui/primitives";
import { TRAINING_LICENCES, type Dataset } from "@/lib/mock/datasets";
import { DOC_TYPE_LABEL, SAMPLE_DOCS } from "@/lib/mock/documents";
import { useStore } from "@/lib/store";
import { sleep } from "@/lib/utils";

type Tab = "datasets" | "generator" | "splits";

export default function DataPage() {
  const [tab, setTab] = useState<Tab>("datasets");
  return (
    <>
      <PageHeader
        step="Step 1 · Weeks 1–2"
        title="Training data"
        description="The model learns from example documents that come with the right answers. We can't use real patient documents, so we use licence-checked open datasets (Kaggle and others) plus our own generator for the document types nobody publishes."
      />
      <div className="mb-5">
        <Tabs
          tabs={[
            { id: "datasets", label: "1. Open datasets" },
            { id: "generator", label: "2. Gap-fill generator" },
            { id: "splits", label: "3. Train / test split" },
          ]}
          value={tab}
          onChange={setTab}
        />
      </div>
      {tab === "datasets" && <DatasetsTab />}
      {tab === "generator" && <GeneratorTab />}
      {tab === "splits" && <SplitsTab />}
      <NextStep href="/training" label="Step 2 · Model training">
        Use this data to choose between the two model approaches and fine-tune the winner.
      </NextStep>
    </>
  );
}

// ------------------------------------------------------------------ datasets
const USE_TONE: Record<Dataset["use"], "good" | "brand" | "neutral" | "warn" | "crit"> = {
  train: "good",
  warmup: "brand",
  "seed-values": "neutral",
  "eval-only": "warn",
  reference: "neutral",
  excluded: "crit",
};

function DatasetsTab() {
  const { datasets, dispatch, log } = useStore();
  const [verifying, setVerifying] = useState<Dataset | null>(null);
  const [checks, setChecks] = useState([false, false, false]);
  const [downloading, setDownloading] = useState<string | null>(null);
  const [downloaded, setDownloaded] = useState<string[]>([]);

  const verified = datasets.filter((d) => d.verified).length;
  const blocked = datasets.filter((d) => d.blockedReason).length;

  function openVerify(d: Dataset) {
    if (d.blockedReason) {
      toast.error(`${d.id} can't be used for training`, { description: d.blockedReason });
      return;
    }
    setChecks([false, false, false]);
    setVerifying(d);
  }

  function confirmVerify() {
    if (!verifying) return;
    dispatch({ type: "dataset/verify", id: verifying.id });
    log({ kind: "success", title: `Licence verified: ${verifying.id}`, detail: `${verifying.name} · ${verifying.licence}`, href: "/data" });
    toast.success(`${verifying.id} licence verified`, { description: "Recorded in data/sources.yaml. You can download it now." });
    setVerifying(null);
  }

  async function download(d: Dataset) {
    setDownloading(d.id);
    const id = toast.loading(`Downloading ${d.id} · ${d.name}…`);
    await sleep(1800);
    setDownloading(null);
    setDownloaded((x) => [...x, d.id]);
    toast.success(`${d.id} downloaded`, { id, description: "Saved to data/raw/ with a sha256 checksum. Snapshot to private S3 still to do." });
  }

  const licenceOk = verifying ? TRAINING_LICENCES.includes(verifying.licence) || ["seed-values", "reference", "eval-only"].includes(verifying.use) : false;

  return (
    <>
      <div className="mb-5 grid gap-4 sm:grid-cols-4">
        <Stat label="Sources found" value={datasets.length} hint="Kaggle, Hugging Face, CMS, Synthea" />
        <Stat label="Licence verified" value={`${verified} / ${datasets.length}`} hint={verified ? "Checked on each dataset's own page" : "Nothing verified yet"} tone={verified ? "good" : "warn"} />
        <Stat label="Blocked" value={blocked} hint="Non-commercial or waiting for the lead" tone="crit" />
        <Stat label="Target documents" value="500" hint="300 train · 100 validation · 100 test" />
      </div>

      <Callout tone="info" title="The licence gate" className="mb-5">
        No dataset is downloaded until its licence is checked on its own page. Only CC0, CC BY, CC BY-SA, Apache, MIT and US-government data may train
        the model we sell. Non-commercial data (CC BY-NC) is for internal checks at most.
      </Callout>

      <Card className="overflow-hidden">
        <CardHeader title="Dataset registry" subtitle="Mirrors data/sources.yaml" icon={<Database className="size-4" />} />
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-[13px]">
            <thead>
              <tr className="border-b border-line bg-canvas/60 text-left text-[12px] text-ink-2">
                <th className="px-4 py-2.5 font-medium">ID</th>
                <th className="px-4 py-2.5 font-medium">Dataset</th>
                <th className="px-4 py-2.5 font-medium">Licence</th>
                <th className="px-4 py-2.5 font-medium">
                  Use <InfoTip>train = fine-tuning; warmup = general form practice; seed-values = realistic numbers for the generator; eval-only = never trained on.</InfoTip>
                </th>
                <th className="px-4 py-2.5 font-medium">Status</th>
                <th className="px-4 py-2.5 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {datasets.map((d) => (
                <tr key={d.id} className="border-b border-line/70 last:border-0 hover:bg-canvas/40">
                  <td className="px-4 py-3 font-mono text-[12px] text-ink-2">{d.id}</td>
                  <td className="px-4 py-3">
                    <div className="font-medium text-ink">{d.name}</div>
                    <div className="text-[12px] text-ink-3">
                      {d.source} · {d.size} · {d.purpose}
                    </div>
                  </td>
                  <td className="px-4 py-3 font-mono text-[12px] text-ink-2">{d.licence}</td>
                  <td className="px-4 py-3">
                    <Badge tone={USE_TONE[d.use]}>{d.use}</Badge>
                  </td>
                  <td className="px-4 py-3">
                    {d.blockedReason ? (
                      <span title={d.blockedReason}>
                        <StatusPill status="crit" label="Blocked" />
                      </span>
                    ) : d.verified ? (
                      <StatusPill status="good" label={downloaded.includes(d.id) ? "Downloaded" : "Verified"} />
                    ) : (
                      <StatusPill status="warn" label="Not verified" />
                    )}
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    {!d.verified ? (
                      <Button size="sm" variant="secondary" icon={d.blockedReason ? <Ban className="size-3.5" /> : <ShieldAlert className="size-3.5" />} onClick={() => openVerify(d)}>
                        {d.blockedReason ? "Why blocked?" : "Verify licence"}
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        variant="secondary"
                        icon={<Download className="size-3.5" />}
                        loading={downloading === d.id}
                        disabled={downloaded.includes(d.id) || d.use === "reference"}
                        onClick={() => download(d)}
                      >
                        {downloaded.includes(d.id) ? "Done" : d.use === "reference" ? "Reference" : "Download"}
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
        open={!!verifying}
        onClose={() => setVerifying(null)}
        title={`Verify licence · ${verifying?.id ?? ""}`}
        description={verifying ? `${verifying.name} · listed as ${verifying.licence}` : undefined}
        footer={
          <>
            <Button variant="secondary" onClick={() => setVerifying(null)}>
              Cancel
            </Button>
            <Button onClick={confirmVerify} disabled={!checks.every(Boolean) || !licenceOk} icon={<CheckCircle2 className="size-4" />}>
              Mark as verified
            </Button>
          </>
        }
      >
        {!licenceOk && (
          <Callout tone="crit" className="mb-3">
            &quot;{verifying?.licence}&quot; isn&apos;t on the allowed list for training. Find the real licence on the dataset&apos;s own page first, or keep it out of training.
          </Callout>
        )}
        <p className="mb-3 text-[13px] text-ink-2">Tick each item once you&apos;ve checked it. This is recorded in data/sources.yaml.</p>
        {[
          "I read the licence on the dataset's own page (not a mirror).",
          "The licence allows the use listed (training a commercial model, or seed values / evaluation).",
          "Attribution is added to data/NOTICE if the licence is CC BY or CC BY-SA.",
        ].map((text, i) => (
          <label key={text} className="mb-2 flex cursor-pointer items-start gap-2.5 rounded-lg border border-line p-3 text-[13px] hover:bg-canvas">
            <input type="checkbox" className="mt-0.5 accent-brand-500" checked={checks[i]} onChange={(e) => setChecks((c) => c.map((v, j) => (j === i ? e.target.checked : v)))} />
            {text}
          </label>
        ))}
      </Modal>
    </>
  );
}

// ------------------------------------------------------------------ generator
const GEN_STEPS = ["Sample values from Synthea / CMS / Kaggle claims", "Fill templates (Jinja2)", "Render PDFs and record each field's box (WeasyPrint)", "Add scan noise: skew, fax, stamps (Augraphy)", "Write labels.jsonl + manifest"];

function GeneratorTab() {
  const { generatedDocs, dispatch, log } = useStore();
  const [seed, setSeed] = useState("42");
  const [counts, setCounts] = useState({ auth: "100", plan: "100", session: "100", eob: "40" });
  const [mix, setMix] = useState({ clean: "40", mild: "35", heavy: "25" });
  const [step, setStep] = useState(-1);
  const [done, setDone] = useState(false);

  const mixSum = Number(mix.clean) + Number(mix.mild) + Number(mix.heavy);
  const total = Object.values(counts).reduce((a, v) => a + (Number(v) || 0), 0);
  const seedErr = !/^\d+$/.test(seed) ? "Seed must be a whole number. The same seed always gives the same documents." : undefined;
  const mixErr = mixSum !== 100 ? `Degradation mix must add up to 100% (now ${mixSum}%).` : undefined;
  const countErr = Object.values(counts).some((v) => !/^\d+$/.test(v) || Number(v) > 1000) ? "Counts must be whole numbers up to 1,000." : undefined;
  const running = step >= 0 && !done;

  async function generate() {
    if (seedErr || mixErr || countErr) {
      toast.error("Fix the highlighted settings first");
      return;
    }
    setDone(false);
    for (let i = 0; i < GEN_STEPS.length; i++) {
      setStep(i);
      await sleep(750);
    }
    setDone(true);
    dispatch({ type: "generator/done", count: total });
    log({ kind: "success", title: `Generated ${total} documents`, detail: `seed ${seed} · manifest 7c41e0a`, href: "/data" });
    toast.success(`${total} documents generated`, { description: `Written to data/generated/ with seed ${seed}. Same seed → identical files.` });
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[380px_1fr]">
      <Card>
        <CardHeader title="Generator settings" subtitle="Only for types no open dataset covers" icon={<Wand2 className="size-4" />} />
        <div className="space-y-4 p-5">
          <div>
            <Label htmlFor="seed" hint="(reproducible)">
              Random seed
            </Label>
            <input id="seed" className={inputCls} value={seed} onChange={(e) => setSeed(e.target.value)} aria-invalid={!!seedErr} />
            <FieldError>{seedErr}</FieldError>
          </div>
          <div>
            <Label>Documents per type</Label>
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  ["auth", "Authorization letters"],
                  ["plan", "Treatment plans"],
                  ["session", "Session sheets"],
                  ["eob", "Extra EOB layouts"],
                ] as const
              ).map(([k, label]) => (
                <label key={k} className="text-[12px] text-ink-2">
                  {label}
                  <input className={`${inputCls} mt-1`} value={counts[k]} onChange={(e) => setCounts((c) => ({ ...c, [k]: e.target.value }))} aria-invalid={!!countErr} />
                </label>
              ))}
            </div>
            <FieldError>{countErr}</FieldError>
          </div>
          <div>
            <Label hint="(must total 100%)">Degradation mix</Label>
            <div className="grid grid-cols-3 gap-2">
              {(["clean", "mild", "heavy"] as const).map((k) => (
                <label key={k} className="text-[12px] text-ink-2 capitalize">
                  {k} %
                  <input className={`${inputCls} mt-1`} value={mix[k]} onChange={(e) => setMix((m) => ({ ...m, [k]: e.target.value }))} aria-invalid={!!mixErr} />
                </label>
              ))}
            </div>
            <FieldError>{mixErr}</FieldError>
          </div>
          <Button className="w-full" onClick={generate} loading={running} icon={<Sparkles className="size-4" />}>
            {running ? "Generating…" : `Generate ${total} documents`}
          </Button>
          <p className="text-[12px] text-ink-3">
            CLI equivalent: <code className="font-mono text-ink-2">docmodel data generate --seed {seed || "?"}</code>
          </p>
        </div>
      </Card>

      <div className="space-y-6">
        <Card>
          <CardHeader title="What the generator does" subtitle={generatedDocs ? `${generatedDocs} documents generated this session` : "Nothing generated yet"} />
          <ol className="space-y-2.5 p-5">
            {GEN_STEPS.map((s, i) => {
              const state = done || step > i ? "done" : step === i ? "active" : "todo";
              return (
                <li key={s} className="flex items-center gap-3 text-[13.5px]">
                  {state === "done" ? (
                    <CheckCircle2 className="size-5 text-good" aria-hidden />
                  ) : state === "active" ? (
                    <span className="grid size-5 place-items-center">
                      <span className="size-2.5 animate-pulse-ring rounded-full bg-brand-500" />
                    </span>
                  ) : (
                    <span className="grid size-5 place-items-center text-[11px] text-ink-3">{i + 1}</span>
                  )}
                  <span className={state === "todo" ? "text-ink-3" : "text-ink"}>{s}</span>
                </li>
              );
            })}
          </ol>
          {running && <Progress value={(step + 1) / GEN_STEPS.length} className="rounded-none" />}
        </Card>

        <Card>
          <CardHeader title="Sample output" subtitle="One example per document type, with its degradation level" icon={<FileStack className="size-4" />} />
          <div className="grid grid-cols-2 gap-4 p-5 md:grid-cols-4">
            {SAMPLE_DOCS.map((d) => (
              <figure key={d.id}>
                <DocumentPage doc={d} className={done ? "" : "opacity-60"} />
                <figcaption className="mt-2 text-[12px]">
                  <div className="font-medium text-ink">{DOC_TYPE_LABEL[d.docType]}</div>
                  <div className="text-ink-3">{d.degradation[0].toUpperCase() + d.degradation.slice(1)} scan</div>
                </figcaption>
              </figure>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ splits
const SPLITS = [
  { name: "Train", n: 300, color: "bg-brand-500", note: "Only split that is augmented (to ~3,000)" },
  { name: "Validation", n: 100, color: "bg-brand-500/60", note: "All tuning decisions" },
  { name: "Test", n: 100, color: "bg-ink", note: "25 per type, incl. heavy scans. Never trained on." },
  { name: "External test", n: 100, color: "bg-ink-3", note: "Held-out open-source bills (D1)" },
];

function SplitsTab() {
  const { splitLocked, dispatch, log } = useStore();
  const [confirm, setConfirm] = useState(false);
  const total = SPLITS.reduce((a, s) => a + s.n, 0);

  function lock() {
    dispatch({ type: "split/lock" });
    log({ kind: "success", title: "Split locked", detail: "split.json written · test IDs blocked from training", href: "/data" });
    toast.success("Split locked", { description: "split.json written. Training and augmentation code will refuse test IDs." });
    setConfirm(false);
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader
          title="Document split"
          subtitle="Deterministic from the seed and source snapshots"
          action={
            splitLocked ? (
              <StatusPill status="good" label="Locked" />
            ) : (
              <Button size="sm" icon={<Lock className="size-3.5" />} onClick={() => setConfirm(true)}>
                Lock split
              </Button>
            )
          }
        />
        <div className="p-5">
          <div className="flex h-4 gap-0.5 overflow-hidden rounded-full">
            {SPLITS.map((s) => (
              <div key={s.name} className={s.color} style={{ width: `${(s.n / total) * 100}%` }} title={`${s.name}: ${s.n}`} />
            ))}
          </div>
          <div className="mt-4 grid gap-4 sm:grid-cols-4">
            {SPLITS.map((s) => (
              <div key={s.name}>
                <div className="flex items-center gap-2 text-[13px] font-medium text-ink">
                  <span className={`size-2.5 rounded-full ${s.color}`} aria-hidden />
                  {s.name}
                  <span className="text-ink-2 tabular-nums">{s.n}</span>
                </div>
                <div className="mt-0.5 text-[12px] text-ink-2">{s.note}</div>
              </div>
            ))}
          </div>
        </div>
      </Card>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader title="Note-support set" subtitle="For the second add-on (note review)" />
          <div className="space-y-2 p-5 text-[13px] text-ink-2">
            <p>
              <b className="text-ink">~1,500 notes</b>, split 70 / 15 / 15. Each note is paired with a CPT code, billed minutes, goals and staff role, and
              labelled by us as <Badge tone="good">supports</Badge> <Badge tone="warn">partial</Badge> <Badge tone="crit">does_not_support</Badge>.
            </p>
            <p>Problems are planted on purpose: copy-pasted notes, missing data, wrong service, time mismatches.</p>
          </div>
        </Card>
        <Card>
          <CardHeader title="Rules this protects" />
          <ul className="space-y-2 p-5 text-[13px] text-ink-2">
            <li>• Test documents are never trained on, augmented, or used for tuning.</li>
            <li>• Every document records its type, scan quality and source dataset.</li>
            <li>• Same seed + same downloads → byte-identical files.</li>
          </ul>
        </Card>
      </div>

      <Modal
        open={confirm}
        onClose={() => setConfirm(false)}
        title="Lock the split?"
        description="This writes split.json. From now on, training and augmentation code refuse any test or external-test document."
        footer={
          <>
            <Button variant="secondary" onClick={() => setConfirm(false)}>
              Cancel
            </Button>
            <Button onClick={lock} icon={<Lock className="size-4" />}>
              Lock split
            </Button>
          </>
        }
      >
        <Callout tone="warn">You can&apos;t unlock it later without rebuilding the dataset and re-running every benchmark.</Callout>
      </Modal>
    </div>
  );
}
