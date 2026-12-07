"use client";

import { band, BAND_BOX } from "@/lib/confidence";
import { blockBox, PAGE_SIZE, type BBox, type ExtractedField, type SampleDoc } from "@/lib/mock/documents";
import { cn } from "@/lib/utils";

const pctX = (v: number) => `${(v / PAGE_SIZE.w) * 100}%`;
const pctY = (v: number) => `${(v / PAGE_SIZE.h) * 100}%`;
/** Font size in container-width units so the page scales as one image. */
const cq = (pt: number) => `${(pt / PAGE_SIZE.w) * 100}cqw`;

function boxStyle(b: BBox) {
  return { left: pctX(b[0]), top: pctY(b[1]), width: pctX(b[2] - b[0]), height: pctY(b[3] - b[1]) };
}

/**
 * Renders a mock scanned page from layout blocks, with optional overlays:
 * - `showTokens`: faint boxes around every text block (what the reader model "sees")
 * - `fields`: confidence-coloured boxes for extracted fields (what the extractor found)
 */
export function DocumentPage({
  doc,
  fields = [],
  showTokens = false,
  activeKey,
  onHoverField,
  onSelectField,
  scanning = false,
  className,
}: {
  doc: SampleDoc;
  fields?: ExtractedField[];
  showTokens?: boolean;
  activeKey?: string | null;
  onHoverField?: (key: string | null) => void;
  onSelectField?: (key: string) => void;
  scanning?: boolean;
  className?: string;
}) {
  const heavy = doc.degradation === "heavy";
  const mild = doc.degradation === "mild";
  const transform = heavy ? "rotate(-0.9deg) scale(1.01)" : mild ? "rotate(0.35deg)" : undefined;

  return (
    <div className={cn("doc-page relative aspect-[612/792] w-full overflow-hidden rounded-sm bg-white shadow-[0_2px_12px_rgb(0_0_0/0.12)] ring-1 ring-black/5", className)}>
      {/* the "paper": slight skew + noise for degraded scans */}
      <div
        className="absolute inset-0 origin-center"
        style={{
          transform,
          filter: heavy ? "contrast(1.15) grayscale(0.4) blur(0.25px)" : mild ? "grayscale(0.2)" : undefined,
          backgroundImage: heavy
            ? "repeating-linear-gradient(0deg, rgb(0 0 0 / 0.035) 0 1px, transparent 1px 3px), radial-gradient(circle at 20% 30%, rgb(0 0 0 / 0.05), transparent 40%)"
            : mild
              ? "repeating-linear-gradient(0deg, rgb(0 0 0 / 0.015) 0 1px, transparent 1px 4px)"
              : undefined,
        }}
        aria-hidden
      >
        {doc.blocks.map((b, i) => (
          <div
            key={i}
            className="absolute whitespace-nowrap leading-tight"
            style={{
              left: pctX(b.x),
              top: pctY(b.y),
              fontSize: cq(b.size ?? 10),
              fontWeight: b.bold ? 700 : 400,
              fontFamily: b.hand ? "var(--font-hand)" : "Georgia, 'Times New Roman', serif",
              color: b.color ?? "#1a1a1a",
            }}
          >
            {b.text}
          </div>
        ))}
        {doc.stamp && (
          <div
            className="absolute rounded-sm border-[0.4cqw] px-[1cqw] font-bold tracking-wider whitespace-nowrap"
            style={{
              left: pctX(doc.stamp.x),
              top: pctY(doc.stamp.y),
              fontSize: cq(doc.stamp.text.length < 6 ? 22 : 11),
              color: "rgb(190 30 45 / 0.7)",
              borderColor: "rgb(190 30 45 / 0.6)",
              transform: `rotate(${doc.stamp.rotate}deg)`,
              fontFamily: "Courier New, monospace",
            }}
          >
            {doc.stamp.text}
          </div>
        )}
      </div>

      {/* overlays share the paper's skew so boxes sit on the text */}
      <div className="absolute inset-0 origin-center" style={{ transform }}>
      {/* reader output: every text block it found */}
      {showTokens &&
        doc.blocks.map((b, i) => (
          <div key={`t${i}`} className="absolute rounded-[1px] border border-brand-500/35 bg-brand-500/5" style={boxStyle(blockBox(b))} aria-hidden />
        ))}

      {/* extractor output: field boxes coloured by confidence */}
      {fields.map((f) =>
        f.bbox ? (
          <button
            key={f.key}
            type="button"
            onMouseEnter={() => onHoverField?.(f.key)}
            onMouseLeave={() => onHoverField?.(null)}
            onFocus={() => onHoverField?.(f.key)}
            onBlur={() => onHoverField?.(null)}
            onClick={() => onSelectField?.(f.key)}
            aria-label={`${f.label}: ${f.value}, confidence ${f.confidence.toFixed(2)}`}
            className={cn(
              "absolute rounded-[2px] border-2 transition-all duration-200",
              BAND_BOX[band(f.confidence)],
              activeKey === f.key ? "z-10 scale-[1.04] ring-4 ring-brand-500/30" : activeKey ? "opacity-40" : "",
            )}
            style={boxStyle(f.bbox)}
          />
        ) : null,
      )}

      </div>

      {scanning && (
        <div className="scan-line pointer-events-none absolute inset-x-0 h-[3%] bg-gradient-to-b from-transparent via-brand-500/25 to-transparent" aria-hidden />
      )}
    </div>
  );
}
