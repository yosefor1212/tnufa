"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { he } from "@/lib/i18n/he";
import { Button } from "@/components/ui";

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

const CARD_WIDTH = 384; // max-w-sm
const GAP = 16;

/**
 * Where the card goes: beside the element when there's room on its left (the side menu on
 * desktop), otherwise below it or above it (mobile); centered when there's no element.
 */
function placeCard(rect: Rect | null): React.CSSProperties {
  // no element yet (also while rendering on the server, where there is no window)
  if (!rect) {
    return { insetInline: GAP, marginInline: "auto", top: "50%", transform: "translateY(-50%)" };
  }
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  if (rect.left > CARD_WIDTH + GAP * 2) {
    return {
      right: vw - rect.left + GAP,
      top: Math.max(GAP, Math.min(rect.top - GAP, vh - 260)),
      width: CARD_WIDTH,
    };
  }
  // below it, above it, or (a tall element, e.g. the calendar) at the bottom of the screen,
  // above the mobile bottom bar
  const vertical =
    rect.top + rect.height + 240 < vh
      ? { top: rect.top + rect.height + 12 }
      : rect.top - 240 > GAP
        ? { bottom: vh - rect.top + 12 }
        : { bottom: vw < 768 ? 96 : GAP };
  return { insetInline: GAP, marginInline: "auto", ...vertical };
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
  const card = useRef<HTMLDivElement>(null);
  const step = STEPS[index];
  const last = index === STEPS.length - 1;

  const measure = useCallback(() => {
    const el = visibleAnchor(step.anchor);
    if (!el) return setRect(null);
    const r = el.getBoundingClientRect();
    setRect({ top: r.top, left: r.left, width: r.width, height: r.height });
  }, [step.anchor]);

  useEffect(() => {
    visibleAnchor(step.anchor)?.scrollIntoView({ block: "nearest" });
    const frame = requestAnimationFrame(measure);
    return () => cancelAnimationFrame(frame);
  }, [measure, step.anchor]);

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
  const cardStyle = placeCard(rect);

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
        className="text-ink fixed max-w-sm rounded-2xl bg-white p-5 shadow-xl outline-none focus-visible:ring-4 focus-visible:ring-amber-400"
        style={cardStyle}
      >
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
