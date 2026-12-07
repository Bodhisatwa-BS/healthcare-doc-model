"use client";

import { Copy, Cpu, KeyRound, Plus, RefreshCw, ScrollText, Server, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Badge, Button, Callout, Card, CardHeader, FieldError, inputCls, Label, Modal, PageHeader, Progress, StatusPill } from "@/components/ui/primitives";
import { GATEWAY_URL, MODELS } from "@/lib/config";
import { API_KEYS, AUDIT_LOG, SERVICES, type ApiKey } from "@/lib/mock/system";
import { useStore } from "@/lib/store";
import { sleep } from "@/lib/utils";

export default function SystemPage() {
  const { runs, log } = useStore();
  const [keys, setKeys] = useState<ApiKey[]>(API_KEYS);
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState("");
  const [newRole, setNewRole] = useState<ApiKey["role"]>("reader");
  const [nameErr, setNameErr] = useState<string>();
  const [shownKey, setShownKey] = useState<string | null>(null);
  const [revoking, setRevoking] = useState<ApiKey | null>(null);
  const [retention, setRetention] = useState("30");
  const [checking, setChecking] = useState(false);

  const latest = (a: "extraction" | "note-support") =>
    runs.filter((r) => r.promoted && r.adapter === a).sort((x, y) => Number(y.version?.split("@v")[1]) - Number(x.version?.split("@v")[1]))[0]?.version ?? "—";

  const retentionErr = !/^\d+$/.test(retention) || Number(retention) < 1 || Number(retention) > 365 ? "Enter a number of days between 1 and 365." : undefined;

  function createKey() {
    const name = newName.trim();
    if (!/^[a-z0-9-]{3,32}$/.test(name)) {
      setNameErr("Use 3–32 lowercase letters, numbers or dashes, e.g. billing-sync.");
      return;
    }
    if (keys.some((k) => k.name === name)) {
      setNameErr("A key with that name already exists.");
      return;
    }
    const secret = `dm_live_${name.slice(0, 3)}${(keys.length * 7919).toString(36)}Xq4vR9tLm2`;
    setKeys((k) => [...k, { id: `k${k.length + 1}`, name, role: newRole, created: "today", lastUsed: "never", prefix: `${secret.slice(0, 11)}…` }]);
    setShownKey(secret);
    setCreating(false);
    setNewName("");
    log({ kind: "info", title: `API key created: ${name}`, detail: `role ${newRole}`, href: "/system" });
  }

  async function healthCheck() {
    setChecking(true);
    await sleep(1200);
    setChecking(false);
    toast.warning("6 of 7 services healthy", { description: "Redis queue depth is high (37) because a batch is running. Not an error." });
  }

  return (
    <>
      <PageHeader
        step="System"
        title="Models & health"
        description="Everything the deployment runs, on its own port (never 3000), plus the controls an operator needs: which model version is live, who has API access, how long documents are kept, and who did what."
        actions={
          <Button variant="secondary" icon={<RefreshCw className="size-4" />} loading={checking} onClick={healthCheck}>
            Run health check
          </Button>
        }
      />

      <div className="mb-6 grid grid-cols-1 gap-6 lg:grid-cols-[1.4fr_1fr]">
        <Card className="overflow-hidden">
          <CardHeader title="Services" subtitle={`GET ${GATEWAY_URL}/v1/health`} icon={<Server className="size-4" />} />
          <table className="w-full text-[13px]">
            <thead>
              <tr className="border-b border-line bg-canvas/60 text-left text-[12px] text-ink-2">
                <th className="px-5 py-2 font-medium">Service</th>
                <th className="px-5 py-2 font-medium">Port</th>
                <th className="px-5 py-2 font-medium">Detail</th>
                <th className="px-5 py-2 text-right font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {SERVICES.map((s) => (
                <tr key={s.name} className="border-b border-line/70 last:border-0">
                  <td className="px-5 py-2.5">
                    <div className="font-medium text-ink">{s.name}</div>
                    <div className="text-[12px] text-ink-3">{s.role}</div>
                  </td>
                  <td className="px-5 py-2.5 font-mono text-[12.5px] text-ink">:{s.port}</td>
                  <td className="px-5 py-2.5 text-[12.5px] text-ink-2">{s.detail}</td>
                  <td className="px-5 py-2.5 text-right">
                    <StatusPill status={s.status === "up" ? "good" : s.status === "degraded" ? "warn" : "crit"} label={s.status === "up" ? "Up" : s.status === "degraded" ? "Busy" : "Down"} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>

        <Card>
          <CardHeader title="Loaded models" subtitle="GET /v1/models · returned as model_version on every result" icon={<Cpu className="size-4" />} />
          <ul className="divide-y divide-line text-[13px]">
            {[
              { name: "Reader", value: MODELS.reader.name, tag: MODELS.reader.status },
              { name: "Base model", value: MODELS.extractor.name, tag: "AWQ 4-bit" },
              { name: "Extraction add-on", value: latest("extraction"), tag: "LoRA" },
              { name: "Note-support add-on", value: latest("note-support"), tag: "LoRA" },
            ].map((m) => (
              <li key={m.name} className="flex items-center justify-between gap-3 px-5 py-3">
                <span className="text-ink-2">{m.name}</span>
                <span className="flex items-center gap-2">
                  <span className="font-mono text-[12.5px] text-ink">{m.value}</span>
                  <Badge>{m.tag}</Badge>
                </span>
              </li>
            ))}
          </ul>
          <div className="border-t border-line px-5 py-4">
            <div className="mb-1.5 flex justify-between text-[12.5px]">
              <span className="text-ink-2">GPU memory (A10G, 24 GB)</span>
              <span className="text-ink tabular-nums">17.8 / 24 GB</span>
            </div>
            <Progress value={17.8 / 24} tone="warn" />
          </div>
        </Card>
      </div>

      <div className="mb-6 grid grid-cols-1 gap-6 lg:grid-cols-[1.4fr_1fr]">
        <Card>
          <CardHeader
            title="API keys"
            subtitle="Per client system; role-based access"
            icon={<KeyRound className="size-4" />}
            action={
              <Button size="sm" icon={<Plus className="size-3.5" />} onClick={() => setCreating(true)}>
                New key
              </Button>
            }
          />
          <ul className="divide-y divide-line">
            {keys.map((k) => (
              <li key={k.id} className="flex items-center gap-4 px-5 py-3 text-[13px]">
                <div className="min-w-0 flex-1">
                  <div className="font-medium text-ink">{k.name}</div>
                  <div className="font-mono text-[12px] text-ink-3">{k.prefix}</div>
                </div>
                <Badge tone={k.role === "admin" ? "crit" : k.role === "reviewer" ? "warn" : "neutral"}>{k.role}</Badge>
                <div className="hidden w-28 text-right text-[12px] text-ink-3 sm:block">used {k.lastUsed}</div>
                <Button size="sm" variant="ghost" icon={<Trash2 className="size-3.5" />} onClick={() => setRevoking(k)} aria-label={`Revoke ${k.name}`} />
              </li>
            ))}
          </ul>
        </Card>

        <Card>
          <CardHeader title="Retention" subtitle="Documents are deleted automatically" />
          <form
            className="space-y-3 p-5"
            onSubmit={(e) => {
              e.preventDefault();
              if (retentionErr) return;
              toast.success("Retention updated", { description: `Documents older than ${retention} days are purged nightly at 02:00.` });
              log({ kind: "info", title: "Retention changed", detail: `${retention} days`, href: "/system" });
            }}
          >
            <Label htmlFor="ret" hint="(default 30)">
              Keep documents for (days)
            </Label>
            <div className="flex gap-2">
              <input id="ret" className={inputCls} value={retention} onChange={(e) => setRetention(e.target.value)} aria-invalid={!!retentionErr} />
              <Button type="submit" variant="secondary">
                Save
              </Button>
            </div>
            <FieldError>{retentionErr}</FieldError>
            <p className="text-[12px] text-ink-3">Corrections from the review queue are kept as training data without the original scan.</p>
          </form>
        </Card>
      </div>

      <Card className="overflow-hidden">
        <CardHeader title="Audit log" subtitle="Every document processed and every result viewed" icon={<ScrollText className="size-4" />} />
        <table className="w-full text-[13px]">
          <thead>
            <tr className="border-b border-line bg-canvas/60 text-left text-[12px] text-ink-2">
              <th className="px-5 py-2 font-medium">Time</th>
              <th className="px-5 py-2 font-medium">Who</th>
              <th className="px-5 py-2 font-medium">Action</th>
              <th className="px-5 py-2 font-medium">Target</th>
            </tr>
          </thead>
          <tbody>
            {AUDIT_LOG.map((a) => (
              <tr key={a.at + a.action} className="border-b border-line/70 last:border-0">
                <td className="px-5 py-2 font-mono text-[12px] text-ink-2">{a.at}</td>
                <td className="px-5 py-2 text-ink">{a.who}</td>
                <td className="px-5 py-2">
                  <Badge>{a.action}</Badge>
                </td>
                <td className="px-5 py-2 text-ink-2">{a.target}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="border-t border-line px-5 py-2.5 text-[12px] text-ink-3">The log stores IDs only. Names, dates of birth and member IDs never appear here.</div>
      </Card>

      <Modal
        open={creating}
        onClose={() => setCreating(false)}
        title="New API key"
        description="For a client system that calls /v1/extract, /v1/batch or /v1/note-review."
        footer={
          <>
            <Button variant="secondary" onClick={() => setCreating(false)}>
              Cancel
            </Button>
            <Button onClick={createKey}>Create key</Button>
          </>
        }
      >
        <div className="space-y-4">
          <div>
            <Label htmlFor="kname">Name</Label>
            <input
              id="kname"
              className={inputCls}
              placeholder="billing-sync"
              value={newName}
              onChange={(e) => {
                setNewName(e.target.value);
                setNameErr(undefined);
              }}
              aria-invalid={!!nameErr}
            />
            <FieldError>{nameErr}</FieldError>
          </div>
          <div>
            <Label htmlFor="krole">Role</Label>
            <select id="krole" className={inputCls} value={newRole} onChange={(e) => setNewRole(e.target.value as ApiKey["role"])}>
              <option value="reader">reader: extract and read results</option>
              <option value="reviewer">reviewer: also correct fields</option>
              <option value="admin">admin: also manage keys and retention</option>
            </select>
          </div>
        </div>
      </Modal>

      <Modal
        open={!!shownKey}
        onClose={() => setShownKey(null)}
        title="Copy your key now"
        description="It's shown only once. Store it in your secrets manager, never in code."
        footer={<Button onClick={() => setShownKey(null)}>I&apos;ve stored it</Button>}
      >
        <div className="flex items-center gap-2 rounded-lg border border-line bg-canvas p-3 font-mono text-[13px]">
          <span className="flex-1 break-all">{shownKey}</span>
          <Button
            size="sm"
            variant="secondary"
            icon={<Copy className="size-3.5" />}
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(shownKey ?? "");
                toast.success("Key copied");
              } catch {
                toast.error("Couldn't copy", { description: "Select the key and copy it by hand." });
              }
            }}
          >
            Copy
          </Button>
        </div>
        <Callout tone="warn" className="mt-3">
          Dummy key: it doesn&apos;t work anywhere.
        </Callout>
      </Modal>

      <Modal
        open={!!revoking}
        onClose={() => setRevoking(null)}
        title={`Revoke ${revoking?.name ?? ""}?`}
        description="Any system using this key gets 401 Unauthorized immediately. This can't be undone."
        footer={
          <>
            <Button variant="secondary" onClick={() => setRevoking(null)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                if (!revoking) return;
                setKeys((k) => k.filter((x) => x.id !== revoking.id));
                toast.success(`Key ${revoking.name} revoked`);
                log({ kind: "warning", title: `API key revoked: ${revoking.name}`, href: "/system" });
                setRevoking(null);
              }}
            >
              Revoke key
            </Button>
          </>
        }
      />
    </>
  );
}
