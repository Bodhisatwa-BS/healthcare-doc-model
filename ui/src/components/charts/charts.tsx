"use client";

/**
 * Small, dependency-free charts for the benchmark screens.
 * Follows the dataviz method: series 1 = blue (ours), series 2 = orange (frontier),
 * validated palette; legend + direct value labels (orange is < 3:1 contrast, so values
 * are always printed and a table view is available); hairline grid; hover tooltips;
 * bars start at zero, comparisons near the top of the scale use a dot plot instead.
 */

import { useState, type ReactNode } from "react";

import { Card, Tabs } from "@/components/ui/primitives";
import { cn } from "@/lib/utils";

export const SERIES = [
  { key: "ours", label: "Our model (private)", color: "var(--color-series-1)" },
  { key: "frontier", label: "Frontier API", color: "var(--color-series-2)" },
] as const;

export function Legend({ items = SERIES }: { items?: ReadonlyArray<{ label: string; color: string }> }) {
  return (
    <div className="flex flex-wrap items-center gap-4 text-[12px] text-ink-2">
      {items.map((s) => (
        <span key={s.label} className="inline-flex items-center gap-1.5">
          <span className="size-2.5 rounded-full" style={{ background: s.color }} aria-hidden />
          {s.label}
        </span>
      ))}
    </div>
  );
}

/** Card with a chart / table toggle (the table view is the accessible fallback). */
export function ChartCard({
  title,
  subtitle,
  legend = true,
  chart,
  table,
}: {
  title: string;
  subtitle?: string;
  legend?: boolean;
  chart: ReactNode;
  table: { head: string[]; rows: Array<Array<ReactNode>> };
}) {
  const [view, setView] = useState<"chart" | "table">("chart");
  return (
    <Card className="p-5">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-[15px] font-semibold text-ink">{title}</h3>
          {subtitle && <p className="mt-0.5 text-[12.5px] text-ink-2">{subtitle}</p>}
        </div>
        <div className="no-print">
          <Tabs
            tabs={[
              { id: "chart", label: "Chart" },
              { id: "table", label: "Table" },
            ]}
            value={view}
            onChange={setView}
          />
        </div>
      </div>
      {view === "chart" ? (
        <>
          {legend && (
            <div className="mb-3">
              <Legend />
            </div>
          )}
          {chart}
        </>
      ) : (
        <table className="w-full text-[13px]">
          <thead>
            <tr className="border-b border-line text-left text-ink-2">
              {table.head.map((h) => (
                <th key={h} className="py-2 pr-3 font-medium">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {table.rows.map((r, i) => (
              <tr key={i} className="border-b border-line/70 last:border-0">
                {r.map((c, j) => (
                  <td key={j} className={cn("py-2 pr-3 tabular-nums", j === 0 ? "text-ink" : "text-ink-2")}>
                    {c}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </Card>
  );
}

function Tooltip({ x, y, children }: { x: string; y: string; children: ReactNode }) {
  return (
    <div className="pointer-events-none absolute z-20 -translate-x-1/2 -translate-y-[calc(100%+10px)] rounded-lg bg-ink px-2.5 py-1.5 text-[12px] whitespace-nowrap text-white shadow-lg" style={{ left: x, top: y }}>
      {children}
    </div>
  );
}

/**
 * Dot plot: two values per row on a shared axis that does not start at zero
 * (fine for dots, never for bars). Used for F1, where the gaps are a few points.
 */
export function DotCompare({
  rows,
  domain,
  format,
}: {
  rows: Array<{ label: string; ours: number; frontier: number }>;
  domain: [number, number];
  format: (v: number) => string;
}) {
  const [hover, setHover] = useState<{ row: number; key: "ours" | "frontier" } | null>(null);
  const pos = (v: number) => ((v - domain[0]) / (domain[1] - domain[0])) * 100;
  const ticks = Array.from({ length: 5 }, (_, i) => domain[0] + ((domain[1] - domain[0]) * i) / 4);

  return (
    <div>
      <div className="grid grid-cols-[150px_1fr_92px] items-center gap-x-3">
        {rows.map((r, i) => {
          const lo = Math.min(r.ours, r.frontier);
          const hi = Math.max(r.ours, r.frontier);
          const delta = (r.ours - r.frontier) * 100;
          return (
            <div key={r.label} className="contents">
              <div className="truncate py-3 text-[13px] text-ink">{r.label}</div>
              <div className="relative h-10">
                {ticks.map((t) => (
                  <div key={t} className="absolute top-0 bottom-0 w-px bg-line" style={{ left: `${pos(t)}%` }} aria-hidden />
                ))}
                <div className="absolute top-1/2 h-0.5 -translate-y-1/2 bg-ink-3/40" style={{ left: `${pos(lo)}%`, width: `${pos(hi) - pos(lo)}%` }} aria-hidden />
                {SERIES.map((s) => {
                  const v = r[s.key];
                  return (
                    <button
                      key={s.key}
                      type="button"
                      aria-label={`${r.label}, ${s.label}: ${format(v)}`}
                      onMouseEnter={() => setHover({ row: i, key: s.key })}
                      onMouseLeave={() => setHover(null)}
                      onFocus={() => setHover({ row: i, key: s.key })}
                      onBlur={() => setHover(null)}
                      className="absolute top-1/2 grid size-6 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full focus:outline-none"
                      style={{ left: `${pos(v)}%` }}
                    >
                      <span className="size-3 rounded-full ring-2 ring-white" style={{ background: s.color }} />
                    </button>
                  );
                })}
                {hover?.row === i && (
                  <Tooltip x={`${pos(r[hover.key])}%`} y="50%">
                    <b>{hover.key === "ours" ? "Our model" : "Frontier API"}</b> · {r.label}: {format(r[hover.key])}
                  </Tooltip>
                )}
              </div>
              <div className="text-right text-[12.5px] tabular-nums">
                <span className="text-ink">{format(r.ours)}</span>
                <span className={cn("ml-1.5", delta >= 0 ? "text-good-ink" : "text-ink-3")}>
                  {delta >= 0 ? "+" : "−"}
                  {Math.abs(delta).toFixed(1)}
                </span>
              </div>
            </div>
          );
        })}
        <div />
        <div className="relative h-5">
          {ticks.map((t) => (
            <span key={t} className="absolute -translate-x-1/2 text-[11px] text-ink-3 tabular-nums" style={{ left: `${pos(t)}%` }}>
              {format(t)}
            </span>
          ))}
        </div>
        <div className="text-right text-[11px] text-ink-3">ours · Δ pts</div>
      </div>
    </div>
  );
}

/** Horizontal bars from zero, value at the tip, ≤ 24px thick, 4px rounded data end. */
export function Bars({
  rows,
  max,
  format,
  reference,
}: {
  rows: Array<{ label: string; value: number; color: string; sub?: string }>;
  max: number;
  format: (v: number) => string;
  reference?: { value: number; label: string };
}) {
  const [hover, setHover] = useState<number | null>(null);
  return (
    <div className="grid grid-cols-[150px_1fr] items-center gap-x-3 gap-y-2.5">
      {rows.map((r, i) => (
        <div key={r.label} className="contents">
          <div className="text-[13px] leading-tight text-ink">
            {r.label}
            {r.sub && <div className="text-[11px] text-ink-3">{r.sub}</div>}
          </div>
          <div
            className="relative flex h-7 items-center"
            onMouseEnter={() => setHover(i)}
            onMouseLeave={() => setHover(null)}
            tabIndex={0}
            onFocus={() => setHover(i)}
            onBlur={() => setHover(null)}
            aria-label={`${r.label}: ${format(r.value)}`}
          >
            <div className="absolute inset-y-0 left-0 w-px bg-ink-3/50" aria-hidden />
            {reference && <div className="absolute -inset-y-1 w-px bg-ink/50" style={{ left: `${(reference.value / max) * 100}%` }} aria-hidden />}
            <div className="h-5 rounded-r-[4px] transition-[width] duration-700" style={{ width: `${Math.max(0.5, (r.value / max) * 100)}%`, background: r.color }} />
            <span className="ml-2 text-[12.5px] font-medium text-ink tabular-nums">{format(r.value)}</span>
            {hover === i && (
              <Tooltip x={`${Math.min(85, (r.value / max) * 100)}%`} y="0%">
                {r.label}: <b>{format(r.value)}</b>
              </Tooltip>
            )}
          </div>
        </div>
      ))}
      {reference && (
        <>
          <div />
          <div className="relative h-4">
            <span className="absolute -translate-x-1/2 text-[11px] text-ink-2" style={{ left: `${(reference.value / max) * 100}%` }}>
              ▲ {reference.label}
            </span>
          </div>
        </>
      )}
    </div>
  );
}
