"use client";

import { AlertTriangle, CheckCircle2, CircleAlert, Info, Loader2, X, XCircle } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, type ButtonHTMLAttributes, type ReactNode } from "react";

import { band, BAND_LABEL, type Band } from "@/lib/confidence";
import { cn } from "@/lib/utils";

// ------------------------------------------------------------------ Button
type Variant = "primary" | "secondary" | "ghost" | "danger";

const VARIANT: Record<Variant, string> = {
  primary: "bg-brand-500 text-white hover:bg-brand-600 shadow-sm disabled:bg-brand-500/50",
  secondary: "bg-white text-ink border border-line hover:bg-canvas disabled:text-ink-3",
  ghost: "text-ink-2 hover:bg-canvas hover:text-ink disabled:text-ink-3",
  danger: "bg-crit text-white hover:bg-crit-ink disabled:bg-crit/50",
};

export function Button({
  variant = "primary",
  size = "md",
  loading,
  icon,
  className,
  children,
  disabled,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  size?: "sm" | "md";
  loading?: boolean;
  icon?: ReactNode;
}) {
  return (
    <button
      {...rest}
      disabled={disabled || loading}
      className={cn(
        "inline-flex items-center justify-center gap-1.5 rounded-lg font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500 disabled:cursor-not-allowed",
        size === "sm" ? "h-8 px-3 text-[13px]" : "h-9 px-4 text-sm",
        VARIANT[variant],
        className,
      )}
    >
      {loading ? <Loader2 className="size-4 animate-spin" aria-hidden /> : icon}
      {children}
    </button>
  );
}

// ------------------------------------------------------------------ Card
export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn("rounded-xl border border-line bg-surface shadow-[0_1px_2px_rgb(0_0_0/0.04)]", className)}>{children}</div>;
}

export function CardHeader({ title, subtitle, action, icon }: { title: ReactNode; subtitle?: ReactNode; action?: ReactNode; icon?: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-line px-5 py-4">
      <div className="flex min-w-0 items-start gap-3">
        {icon && <div className="mt-0.5 text-brand-500">{icon}</div>}
        <div className="min-w-0">
          <h2 className="text-[15px] font-semibold text-ink">{title}</h2>
          {subtitle && <p className="mt-0.5 text-[13px] text-ink-2">{subtitle}</p>}
        </div>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

// ------------------------------------------------------------------ Page header
export function PageHeader({
  step,
  title,
  description,
  actions,
  demo,
}: {
  step?: string;
  title: string;
  description: ReactNode;
  actions?: ReactNode;
  demo?: string;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="max-w-3xl">
        <div className="mb-1.5 flex items-center gap-2">
          {step && <span className="text-xs font-semibold tracking-wide text-brand-500 uppercase">{step}</span>}
          {demo && <Badge tone="brand">{demo}</Badge>}
        </div>
        <h1 className="text-2xl font-semibold tracking-tight text-ink">{title}</h1>
        <p className="mt-1.5 text-[14px] leading-relaxed text-ink-2">{description}</p>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

// ------------------------------------------------------------------ Badge
type Tone = "neutral" | "brand" | "good" | "warn" | "crit";
const TONE: Record<Tone, string> = {
  neutral: "bg-canvas text-ink-2 border-line",
  brand: "bg-brand-50 text-brand-700 border-brand-100",
  good: "bg-good-bg text-good-ink border-good/25",
  warn: "bg-warn-bg text-warn-ink border-warn/40",
  crit: "bg-crit-bg text-crit-ink border-crit/25",
};

export function Badge({ tone = "neutral", children, className }: { tone?: Tone; children: ReactNode; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[11px] font-medium whitespace-nowrap", TONE[tone], className)}>
      {children}
    </span>
  );
}

/** Status always pairs colour with an icon and a word (never colour alone). */
export function StatusPill({ status, label }: { status: "good" | "warn" | "crit" | "info" | "running"; label: string }) {
  const icon = {
    good: <CheckCircle2 className="size-3.5" aria-hidden />,
    warn: <AlertTriangle className="size-3.5" aria-hidden />,
    crit: <XCircle className="size-3.5" aria-hidden />,
    info: <Info className="size-3.5" aria-hidden />,
    running: <Loader2 className="size-3.5 animate-spin" aria-hidden />,
  }[status];
  const tone: Tone = status === "info" || status === "running" ? "brand" : status;
  return (
    <Badge tone={tone}>
      {icon}
      {label}
    </Badge>
  );
}

export function ConfidencePill({ value }: { value: number }) {
  const b: Band = band(value);
  const tone: Record<Band, "good" | "warn" | "crit"> = { high: "good", medium: "warn", low: "crit" };
  return <StatusPill status={tone[b]} label={`${BAND_LABEL[b]} · ${value.toFixed(2)}`} />;
}

// ------------------------------------------------------------------ Progress
export function Progress({ value, tone = "brand", className }: { value: number; tone?: "brand" | "good" | "warn" | "crit"; className?: string }) {
  const color = { brand: "bg-brand-500", good: "bg-good", warn: "bg-warn", crit: "bg-crit" }[tone];
  return (
    <div className={cn("h-1.5 w-full overflow-hidden rounded-full bg-line", className)} role="progressbar" aria-valuenow={Math.round(value * 100)} aria-valuemin={0} aria-valuemax={100}>
      <div className={cn("h-full rounded-full transition-[width] duration-500", color)} style={{ width: `${Math.max(0, Math.min(1, value)) * 100}%` }} />
    </div>
  );
}

// ------------------------------------------------------------------ Stat tile
export function Stat({ label, value, hint, tone }: { label: string; value: ReactNode; hint?: ReactNode; tone?: "good" | "warn" | "crit" }) {
  return (
    <Card className="px-4 py-3.5">
      <div className="text-[12px] font-medium text-ink-2">{label}</div>
      <div className="mt-1 text-2xl font-semibold tracking-tight text-ink tabular-nums">{value}</div>
      {hint && (
        <div className={cn("mt-1 text-[12px]", tone === "good" ? "text-good-ink" : tone === "crit" ? "text-crit-ink" : tone === "warn" ? "text-warn-ink" : "text-ink-3")}>{hint}</div>
      )}
    </Card>
  );
}

// ------------------------------------------------------------------ Callout
export function Callout({ tone = "info", title, children, className }: { tone?: "info" | "warn" | "crit" | "good"; title?: string; children: ReactNode; className?: string }) {
  const cfg = {
    info: { cls: "bg-brand-50 border-brand-100 text-brand-700", icon: <Info className="size-4" aria-hidden /> },
    warn: { cls: "bg-warn-bg border-warn/40 text-warn-ink", icon: <AlertTriangle className="size-4" aria-hidden /> },
    crit: { cls: "bg-crit-bg border-crit/25 text-crit-ink", icon: <CircleAlert className="size-4" aria-hidden /> },
    good: { cls: "bg-good-bg border-good/25 text-good-ink", icon: <CheckCircle2 className="size-4" aria-hidden /> },
  }[tone];
  return (
    <div className={cn("flex gap-2.5 rounded-lg border px-3.5 py-3 text-[13px] leading-relaxed", cfg.cls, className)}>
      <div className="mt-0.5 shrink-0">{cfg.icon}</div>
      <div>
        {title && <div className="font-semibold">{title}</div>}
        <div className={title ? "mt-0.5" : undefined}>{children}</div>
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ Empty state
export function EmptyState({ icon, title, children, action }: { icon: ReactNode; title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
      <div className="mb-3 rounded-full bg-canvas p-3 text-ink-3">{icon}</div>
      <div className="text-[15px] font-semibold text-ink">{title}</div>
      {children && <p className="mt-1 max-w-sm text-[13px] text-ink-2">{children}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

// ------------------------------------------------------------------ Tabs
export function Tabs<T extends string>({ tabs, value, onChange }: { tabs: Array<{ id: T; label: ReactNode }>; value: T; onChange: (id: T) => void }) {
  return (
    <div className="inline-flex rounded-lg border border-line bg-canvas p-0.5" role="tablist">
      {tabs.map((t) => (
        <button
          key={t.id}
          role="tab"
          aria-selected={value === t.id}
          onClick={() => onChange(t.id)}
          className={cn(
            "rounded-md px-3 py-1.5 text-[13px] font-medium transition-colors",
            value === t.id ? "bg-white text-ink shadow-sm" : "text-ink-2 hover:text-ink",
          )}
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}

// ------------------------------------------------------------------ Modal
export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  width = "max-w-lg",
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: ReactNode;
  children?: ReactNode;
  footer?: ReactNode;
  width?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    ref.current?.focus();
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4 backdrop-blur-[2px]" onMouseDown={onClose}>
      <div
        ref={ref}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onMouseDown={(e) => e.stopPropagation()}
        className={cn("w-full rounded-xl bg-white shadow-2xl outline-none", width)}
      >
        <div className="flex items-start justify-between gap-4 border-b border-line px-5 py-4">
          <div>
            <h2 className="text-[16px] font-semibold text-ink">{title}</h2>
            {description && <p className="mt-1 text-[13px] text-ink-2">{description}</p>}
          </div>
          <button onClick={onClose} className="rounded-md p-1 text-ink-3 hover:bg-canvas hover:text-ink" aria-label="Close">
            <X className="size-4" />
          </button>
        </div>
        {children && <div className="max-h-[65vh] overflow-y-auto px-5 py-4">{children}</div>}
        {footer && <div className="flex justify-end gap-2 border-t border-line bg-canvas/60 px-5 py-3 rounded-b-xl">{footer}</div>}
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ Form bits
export function Label({ children, hint, htmlFor }: { children: ReactNode; hint?: ReactNode; htmlFor?: string }) {
  return (
    <label htmlFor={htmlFor} className="mb-1 block text-[13px] font-medium text-ink">
      {children}
      {hint && <span className="ml-1 font-normal text-ink-3">{hint}</span>}
    </label>
  );
}

export const inputCls =
  "w-full rounded-lg border border-line bg-white px-3 py-2 text-sm text-ink placeholder:text-ink-3 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20 aria-[invalid=true]:border-crit aria-[invalid=true]:ring-crit/20";

export function FieldError({ children }: { children?: ReactNode }) {
  if (!children) return null;
  return (
    <p className="mt-1 flex items-center gap-1 text-[12px] text-crit-ink" role="alert">
      <CircleAlert className="size-3.5" aria-hidden />
      {children}
    </p>
  );
}

// ------------------------------------------------------------------ Info tip
export function InfoTip({ children }: { children: ReactNode }) {
  return (
    <span className="group relative inline-flex align-middle">
      <button type="button" className="rounded-full text-ink-3 hover:text-ink-2 focus:text-ink-2 focus:outline-none" aria-label="More info">
        <Info className="size-3.5" />
      </button>
      <span className="pointer-events-none invisible absolute bottom-full left-1/2 z-40 mb-2 w-64 -translate-x-1/2 rounded-lg bg-ink px-3 py-2 text-[12px] leading-snug font-normal text-white opacity-0 shadow-lg transition-opacity group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100">
        {children}
      </span>
    </span>
  );
}

// ------------------------------------------------------------------ Next-step footer
export function NextStep({ href, label, children }: { href: string; label: string; children: ReactNode }) {
  return (
    <Link
      href={href}
      className="no-print group mt-8 flex items-center justify-between gap-4 rounded-xl border border-dashed border-brand-100 bg-brand-50/60 px-5 py-4 transition-colors hover:border-brand-500/40 hover:bg-brand-50"
    >
      <div>
        <div className="text-[12px] font-semibold tracking-wide text-brand-500 uppercase">Next in the flow</div>
        <div className="mt-0.5 text-[15px] font-semibold text-ink">{label}</div>
        <div className="mt-0.5 text-[13px] text-ink-2">{children}</div>
      </div>
      <span className="text-xl text-brand-500 transition-transform group-hover:translate-x-1">→</span>
    </Link>
  );
}
