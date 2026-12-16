/**
 * 17ט: where a tour card goes, next to the highlighted element with an arrow that points at it.
 * Pure (numbers in, numbers out), so it's checked in tests/unit/tour-placement.test.ts.
 *
 * Order: below the element, above it, then beside it (left, right: the side menu on a computer).
 * When none fits (an element taller than the screen, e.g. the calendar), the card sits at the
 * bottom of the screen without an arrow. The card never leaves the screen, and on a phone it
 * stays above the bottom bar.
 */
export type Box = { top: number; left: number; width: number; height: number };

export type Side = "below" | "above" | "left" | "right" | "none";

export type Placement = {
  top: number;
  left: number;
  width: number;
  /** Where the card is, as seen from the element ("below": the card is under it). */
  side: Side;
  /** The arrow's distance from the card's left edge ("below"/"above") or top ("left"/"right"). */
  arrow: number;
};

export const CARD_MAX_WIDTH = 384; // max-w-sm
export const EDGE = 12; // from the screen's edges
export const GAP = 20; // between the element and the card (the highlight ring and the arrow sit in it)
const ARROW_MARGIN = 24; // the arrow stays away from the card's rounded corners

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(v, max));

export function placeTourCard(
  el: Box | null,
  card: { height: number },
  view: { width: number; height: number; bottomBar: number },
): Placement {
  const width = Math.min(CARD_MAX_WIDTH, view.width - EDGE * 2);
  const h = card.height;
  const floor = view.height - view.bottomBar - EDGE; // the lowest the card may reach
  const centered = (side: Side, top: number): Placement => ({
    top: clamp(top, EDGE, Math.max(EDGE, floor - h)),
    left: (view.width - width) / 2,
    width,
    side,
    arrow: width / 2,
  });
  if (!el) return centered("none", (view.height - h) / 2);

  const bottom = el.top + el.height;
  const right = el.left + el.width;
  const centerX = el.left + el.width / 2;
  const centerY = el.top + el.height / 2;
  const horizontal = () => {
    const left = clamp(centerX - width / 2, EDGE, view.width - EDGE - width);
    return { left, arrow: clamp(centerX - left, ARROW_MARGIN, width - ARROW_MARGIN) };
  };
  const vertical = () => {
    const top = clamp(centerY - h / 2, EDGE, Math.max(EDGE, floor - h));
    return { top, arrow: clamp(centerY - top, ARROW_MARGIN, h - ARROW_MARGIN) };
  };

  if (bottom + GAP + h <= floor)
    return { top: bottom + GAP, width, side: "below", ...horizontal() };
  if (el.top - GAP - h >= EDGE)
    return { top: el.top - GAP - h, width, side: "above", ...horizontal() };
  if (el.left - GAP - width >= EDGE) {
    return { left: el.left - GAP - width, width, side: "left", ...vertical() };
  }
  if (right + GAP + width <= view.width - EDGE) {
    return { left: right + GAP, width, side: "right", ...vertical() };
  }
  return centered("none", floor - h);
}
