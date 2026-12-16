"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { he } from "@/lib/i18n/he";
import { Button } from "@/components/ui";
import { placeTourCard, type Placement } from "@/lib/tour-placement";

const t = he.tour;

/** Steps point at elements marked with data-tour; a step whose element isn't visible is centered. */
export const MAIN_STEPS: TourStep[] = [
  { anchor: "today", ...t.steps.today },
  { anchor: "calendar", ...t.steps.calendar },
  { anchor: "quick-add", ...t.steps.quickAdd },
  { anchor: "items", ...t.steps.items },
  { anchor: "reports", ...t.steps.reports },
  { anchor: "review", ...t.steps.review },
  { anchor: "profile", ...t.steps.profile },
];

export type TourStep = { anchor: string; title: string; body: string };

type Rect = { top: number; left: number; width: number; height: number };

function visibleAnchor(name: string): HTMLElement | null {
  const all = document.querySelectorAll<HTMLElement>(`[data-tour="${name}"]`);
  for (const el of all) {
    const r = el.getBoundingClientRect();
    if (r.width > 0 && r.height > 0) return el;
  }
  return null;
}

/**
 * A short guided tour over the app's navigation. Non-blocking card with a highlight;
 * Esc or "סיום הסיור" ends it. Focus moves to the card on every step.
 */
export function Tour({
  onClose,
  steps = MAIN_STEPS,
  label = t.label,
}: {
  onClose: () => void;
  /** 17ז: a screen's own tour; the main tour (the navigation) by default. */
  steps?: TourStep[];
  label?: string;
}) {
  const STEPS = steps;
  const [index, setIndex] = useState(0);
  const [rect, setRect] = useState<Rect | null>(null);
  const [place, setPlace] = useState<Placement | null>(null);
  const card = useRef<HTMLDivElement>(null);
  const step = STEPS[index];
  const last = index === STEPS.length - 1;

  const measure = useCallback(() => {
    const el = visibleAnchor(step.anchor);
    const r = el?.getBoundingClientRect();
    const box = r ? { top: r.top, left: r.left, width: r.width, height: r.height } : null;
    setRect(box);
    // 17ט: next to the element, with an arrow; on a phone above the bottom bar
    const bar = document.querySelector<HTMLElement>("[data-bottom-nav]")?.getBoundingClientRect();
    setPlace(
      placeTourCard(
        box,
        { height: card.current?.offsetHeight ?? 240 },
        {
          width: window.innerWidth,
          height: window.innerHeight,
          bottomBar: bar && bar.height > 0 ? window.innerHeight - bar.top : 0,
        },
      ),
    );
  }, [step.anchor]);

  useEffect(() => {
    visibleAnchor(step.anchor)?.scrollIntoView({ block: "nearest" });
    const frame = requestAnimationFrame(measure);
    return () => cancelAnimationFrame(frame);
  }, [measure, step.anchor]);

  // 17ט: the card's height changes with each step's text: place it again when it does
  useEffect(() => {
    if (!card.current || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => measure());
    observer.observe(card.current);
    return () => observer.disconnect();
  }, [measure]);

  useEffect(() => {
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", measure, true);
    return () => {
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", measure, true);
    };
  }, [measure]);

  useEffect(() => {
    card.current?.focus();
  }, [index]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const pad = 6;
  const cardStyle: React.CSSProperties = place
    ? { top: place.top, left: place.left, width: place.width }
    : // before the first measure (and on the server): centered
      { insetInline: 16, marginInline: "auto", top: "50%", transform: "translateY(-50%)" };

  return (
    <div
      className="fixed inset-0 z-50"
      data-testid="tour"
      data-anchor={step.anchor}
      data-anchor-found={rect ? "true" : "false"}
    >
      {rect ? (
        <div
          aria-hidden="true"
          data-testid="tour-highlight"
          className="pointer-events-none fixed rounded-xl ring-4 ring-amber-400"
          style={{
            top: rect.top - pad,
            left: rect.left - pad,
            width: rect.width + pad * 2,
            height: rect.height + pad * 2,
            boxShadow: "0 0 0 9999px rgba(0,0,0,0.45)",
          }}
        />
      ) : (
        <div aria-hidden="true" className="fixed inset-0 bg-black/45" />
      )}
      <div
        ref={card}
        role="dialog"
        aria-modal="true"
        aria-labelledby="tour-title"
        aria-describedby="tour-body"
        tabIndex={-1}
        data-side={place?.side ?? "none"}
        className="text-ink fixed max-w-sm rounded-2xl bg-white p-5 shadow-xl outline-none focus-visible:ring-4 focus-visible:ring-amber-400"
        style={cardStyle}
      >
        {place && place.side !== "none" ? <Arrow side={place.side} at={place.arrow} /> : null}
        <p className="text-muted text-sm">
          {label} · {t.progress(index + 1, STEPS.length)}
        </p>
        <h2 id="tour-title" className="mt-1 text-lg font-bold">
          {step.title}
        </h2>
        <p id="tour-body" className="mt-1 leading-relaxed">
          {step.body}
        </p>
        <div className="mt-4 flex items-center justify-between gap-2">
          <Button variant="ghost" onClick={onClose}>
            {t.skip}
          </Button>
          <div className="flex gap-2">
            {index > 0 ? (
              <Button variant="secondary" onClick={() => setIndex(index - 1)}>
                {t.back}
              </Button>
            ) : null}
            <Button onClick={() => (last ? onClose() : setIndex(index + 1))}>
              {last ? t.done : t.next}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

/** 17ט: the arrow on the card's edge, pointing at the highlighted element. */
function Arrow({ side, at }: { side: Exclude<Placement["side"], "none">; at: number }) {
  const edge: React.CSSProperties =
    side === "below"
      ? { top: -7, left: at - 7 }
      : side === "above"
        ? { bottom: -7, left: at - 7 }
        : side === "left"
          ? { right: -7, top: at - 7 }
          : { left: -7, top: at - 7 };
  return (
    <span
      aria-hidden="true"
      data-testid="tour-arrow"
      className="absolute size-3.5 rotate-45 bg-white"
      style={edge}
    />
  );
}
