"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { cn } from "./cn";

export type TabSpec = { id: string; label: string; badge?: string | number; content: ReactNode };

/**
 * Tabs (WAI-ARIA tabs pattern): arrows move between tabs (right-to-left aware), Home/End,
 * the open tab is kept in the address (#id) so a reload or a shared link keeps it.
 * The other panels stay in the page, hidden, so their state is not lost.
 */
export function Tabs({ label, tabs }: { label: string; tabs: TabSpec[] }) {
  const [active, setActive] = useState(tabs[0]?.id ?? "");
  const refs = useRef<Record<string, HTMLButtonElement | null>>({});
  const ids = tabs.map((t) => t.id).join(",");

  useEffect(() => {
    const fromHash = () => {
      const id = window.location.hash.slice(1);
      if (ids.split(",").includes(id)) setActive(id);
    };
    fromHash();
    window.addEventListener("hashchange", fromHash);
    return () => window.removeEventListener("hashchange", fromHash);
  }, [ids]);

  const choose = (id: string, focus = false) => {
    setActive(id);
    const url = `${window.location.pathname}${window.location.search}${id === tabs[0]?.id ? "" : `#${id}`}`;
    window.history.replaceState(window.history.state, "", url);
    if (focus) refs.current[id]?.focus();
  };

  const onKey = (e: KeyboardEvent<HTMLButtonElement>) => {
    const i = tabs.findIndex((t) => t.id === active);
    const rtl = getComputedStyle(e.currentTarget).direction === "rtl";
    const step =
      e.key === "ArrowLeft" ? (rtl ? 1 : -1) : e.key === "ArrowRight" ? (rtl ? -1 : 1) : 0;
    let next = -1;
    if (step) next = (i + step + tabs.length) % tabs.length;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = tabs.length - 1;
    if (next < 0) return;
    e.preventDefault();
    choose(tabs[next]!.id, true);
  };

  return (
    <div>
      <div
        role="tablist"
        aria-label={label}
        className="bg-surface border-line sticky top-[calc(3rem+env(safe-area-inset-top))] z-10 mb-4 flex gap-1 overflow-x-auto rounded-2xl border p-1 shadow-sm md:top-2 md:flex-wrap md:overflow-visible print:hidden"
      >
        {tabs.map((t) => {
          const selected = t.id === active;
          return (
            <button
              key={t.id}
              ref={(el) => {
                refs.current[t.id] = el;
              }}
              type="button"
              role="tab"
              id={`tab-${t.id}`}
              aria-selected={selected}
              aria-controls={`panel-${t.id}`}
              tabIndex={selected ? 0 : -1}
              onClick={() => choose(t.id)}
              onKeyDown={onKey}
              className={cn(
                "focus-visible:outline-brand-700 min-h-11 shrink-0 grow rounded-xl px-3 text-base whitespace-nowrap focus-visible:outline-2",
                selected
                  ? "text-ink bg-white font-semibold shadow-sm"
                  : "text-muted hover:text-ink",
              )}
            >
              {t.label}{" "}
              {t.badge !== undefined ? (
                <span className="text-muted ms-1 text-sm font-normal">· {t.badge}</span>
              ) : null}
            </button>
          );
        })}
      </div>
      {tabs.map((t) => (
        <div
          key={t.id}
          role="tabpanel"
          id={`panel-${t.id}`}
          aria-labelledby={`tab-${t.id}`}
          hidden={t.id !== active}
          className="space-y-5"
        >
          {t.content}
        </div>
      ))}
    </div>
  );
}
