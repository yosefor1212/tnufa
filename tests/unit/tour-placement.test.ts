import { describe, expect, it } from "vitest";
import { EDGE, GAP, placeTourCard } from "@/lib/tour-placement";

const desktop = { width: 1280, height: 800, bottomBar: 0 };
const phone = { width: 390, height: 844, bottomBar: 80 };
const card = { height: 200 };

describe("placeTourCard (17ט)", () => {
  it("below the element, centered on it, the arrow pointing at its middle", () => {
    // the progress card on Today, in the middle of a computer screen
    const el = { top: 120, left: 300, width: 600, height: 150 };
    const p = placeTourCard(el, card, desktop);
    expect(p.side).toBe("below");
    expect(p.top).toBe(120 + 150 + GAP);
    expect(p.left + p.width / 2).toBe(600); // centered under the element
    expect(p.left + p.arrow).toBe(600);
  });

  it("above when there's no room below; on a phone, never over the bottom bar", () => {
    const el = { top: 560, left: 20, width: 350, height: 60 };
    const p = placeTourCard(el, card, phone);
    expect(p.side).toBe("above");
    expect(p.top + card.height).toBe(560 - GAP);
    expect(p.width).toBe(390 - EDGE * 2);
  });

  it("a tab in the phone's bottom bar: above it, the arrow over the tab", () => {
    const el = { top: 770, left: 300, width: 70, height: 60 };
    const p = placeTourCard(el, card, phone);
    expect(p.side).toBe("above");
    expect(p.left + p.arrow).toBe(335);
  });

  it("beside the element when it fills the height (the side menu)", () => {
    const el = { top: 40, left: 1000, width: 260, height: 720 };
    const p = placeTourCard(el, card, desktop);
    expect(p.side).toBe("left");
    expect(p.left + p.width).toBe(1000 - GAP);
    expect(p.top).toBeGreaterThanOrEqual(EDGE);
  });

  it("the card never leaves the screen, and the arrow stays on the card", () => {
    const el = { top: 100, left: 1240, width: 30, height: 30 };
    const p = placeTourCard(el, card, desktop);
    expect(p.left + p.width).toBeLessThanOrEqual(1280 - EDGE);
    expect(p.arrow).toBeLessThanOrEqual(p.width - 24);
  });

  it("too tall to fit anywhere: at the bottom without an arrow; no element: centered", () => {
    const tall = { top: 0, left: 0, width: 390, height: 2000 };
    const p = placeTourCard(tall, card, phone);
    expect(p.side).toBe("none");
    expect(p.top + card.height).toBe(844 - 80 - EDGE);
    expect(placeTourCard(null, card, desktop)).toMatchObject({ side: "none", top: 300 });
  });
});
