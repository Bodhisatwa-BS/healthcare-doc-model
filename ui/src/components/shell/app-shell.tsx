"use client";

import { Bell, CheckCircle2, CircleAlert, FlaskConical, Info, AlertTriangle } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";

import { PORTS } from "@/lib/config";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

import { NAV } from "./nav";

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { openReview } = useStore();

  return (
    <div className="flex min-h-screen">
      <aside className="no-print sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-line bg-white lg:flex">
        <Link href="/" className="flex items-center gap-2.5 px-5 pt-5 pb-4">
          <div className="grid size-8 place-items-center rounded-lg bg-brand-500 text-[13px] font-bold text-white">dm</div>
          <div className="leading-tight">
            <div className="text-[14px] font-semibold text-ink">docmodel</div>
            <div className="text-[11px] text-ink-3">Private document model · POC</div>
          </div>
        </Link>
        <nav className="flex-1 overflow-y-auto px-3 pb-4" aria-label="Main">
          {NAV.map((group) => (
            <div key={group.title} className="mt-3 first:mt-0">
              {group.title !== "Start" && (
                <div className="flex items-baseline justify-between px-2 pt-2 pb-1">
                  <span className="text-[11px] font-semibold tracking-wide text-ink-3 uppercase">{group.title}</span>
                  {group.hint && <span className="text-[10px] text-ink-3">{group.hint}</span>}
                </div>
              )}
              {group.items.map((item) => {
                const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "group flex items-center gap-2.5 rounded-lg px-2 py-1.5 text-[13.5px] transition-colors",
                      active ? "bg-brand-50 font-medium text-brand-700" : "text-ink-2 hover:bg-canvas hover:text-ink",
                    )}
                  >
                    <Icon className={cn("size-4 shrink-0", active ? "text-brand-500" : "text-ink-3 group-hover:text-ink-2")} aria-hidden />
                    <span className="flex-1 truncate">{item.label}</span>
                    {item.href === "/review" && openReview > 0 && (
                      <span className="rounded-full bg-crit px-1.5 text-[11px] font-semibold text-white tabular-nums">{openReview}</span>
                    )}
                    {item.demo && item.href !== "/review" && <span className="text-[10px] text-ink-3">{item.demo}</span>}
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>
        <div className="border-t border-line px-5 py-3 text-[11px] leading-relaxed text-ink-3">
          UI on <span className="font-mono text-ink-2">:{PORTS.ui}</span> · API on <span className="font-mono text-ink-2">:{PORTS.gateway}</span>
          <br />
          All data on screen is synthetic.
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar />
        <main className="print-full mx-auto w-full max-w-[1280px] flex-1 px-6 py-7 lg:px-8">{children}</main>
      </div>
    </div>
  );
}

function TopBar() {
  const pathname = usePathname();
  const router = useRouter();
  return (
    <header className="no-print sticky top-0 z-30 flex h-14 items-center justify-between gap-4 border-b border-line bg-white/85 px-6 backdrop-blur lg:px-8">
      {/* small screens: the sidebar is hidden, so navigate with a menu */}
      <select
        className="h-9 rounded-lg border border-line bg-white px-2 text-sm lg:hidden"
        value={NAV.flatMap((g) => g.items).find((i) => (i.href === "/" ? pathname === "/" : pathname.startsWith(i.href)))?.href ?? "/"}
        onChange={(e) => router.push(e.target.value)}
        aria-label="Go to screen"
      >
        {NAV.flatMap((g) => g.items).map((i) => (
          <option key={i.href} value={i.href}>
            {i.step ? `${i.step}. ` : ""}
            {i.label}
          </option>
        ))}
      </select>
      <div className="hidden items-center gap-2 rounded-full border border-warn/40 sm:flex bg-warn-bg px-3 py-1 text-[12px] text-warn-ink">
        <FlaskConical className="size-3.5" aria-hidden />
        <span>
          <b>Dummy mode</b>: every screen runs on mock data, nothing calls a model.
        </span>
      </div>
      <div className="flex items-center gap-3">
        <span className="hidden items-center gap-1.5 text-[12px] text-ink-2 md:flex">
          <span className="size-2 rounded-full bg-good" aria-hidden />
          Week 1 of 7
        </span>
        <ActivityBell />
        <div className="grid size-8 place-items-center rounded-full bg-canvas text-[12px] font-semibold text-ink-2" title="Signed in as ops.reviewer (dummy)">
          OR
        </div>
      </div>
    </header>
  );
}

const KIND_ICON = {
  success: <CheckCircle2 className="size-4 text-good" aria-hidden />,
  info: <Info className="size-4 text-brand-500" aria-hidden />,
  warning: <AlertTriangle className="size-4 text-warn" aria-hidden />,
  error: <CircleAlert className="size-4 text-crit" aria-hidden />,
};

function ActivityBell() {
  const { activity, unread, dispatch } = useStore();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener("mousedown", onDown);
    return () => window.removeEventListener("mousedown", onDown);
  }, [open]);

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => {
          setOpen((o) => !o);
          dispatch({ type: "activity/read" });
        }}
        className="relative rounded-lg p-2 text-ink-2 hover:bg-canvas hover:text-ink"
        aria-label={`Activity, ${unread} unread`}
      >
        <Bell className="size-[18px]" />
        {unread > 0 && (
          <span className="absolute -top-0.5 -right-0.5 grid min-w-4 place-items-center rounded-full bg-crit px-1 text-[10px] font-semibold text-white">{unread}</span>
        )}
      </button>
      {open && (
        <div className="absolute right-0 mt-2 w-96 overflow-hidden rounded-xl border border-line bg-white shadow-xl">
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <span className="text-[14px] font-semibold">Activity</span>
            <span className="text-[11px] text-ink-3">Jobs, training runs, decisions</span>
          </div>
          <ul className="max-h-96 overflow-y-auto">
            {activity.map((a) => (
              <li key={a.id}>
                <Link href={a.href ?? "#"} onClick={() => setOpen(false)} className="flex gap-3 px-4 py-3 hover:bg-canvas">
                  <div className="mt-0.5">{KIND_ICON[a.kind]}</div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="truncate text-[13px] font-medium text-ink">{a.title}</span>
                      <span className="shrink-0 text-[11px] text-ink-3 tabular-nums">{a.at}</span>
                    </div>
                    {a.detail && <div className="mt-0.5 text-[12px] text-ink-2">{a.detail}</div>}
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
