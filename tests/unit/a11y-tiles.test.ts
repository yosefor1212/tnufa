import { describe, expect, it } from "vitest";
import { DEFAULT_PREFS } from "@/features/accessibility/prefs";
import {
  TILE_ORDER,
  activeSummary,
  pressTile,
  tileActive,
  tileLabel,
  tileState,
} from "@/features/accessibility/tiles";

describe("accessibility menu tiles (17ד)", () => {
  it("text size steps through four sizes and back", () => {
    let p = DEFAULT_PREFS;
    const seen: string[] = [];
    for (let i = 0; i < 4; i++) {
      p = pressTile(p, "text");
      seen.push(tileState(p, "text"));
    }
    expect(seen).toEqual(["125%", "150%", "200%", "רגיל"]);
  });

  it("colors and saturation cycle; on/off tiles flip", () => {
    const dark = pressTile(pressTile(DEFAULT_PREFS, "theme"), "theme");
    expect(dark.theme).toBe("dark");
    expect(tileState(dark, "theme")).toBe("כהה");
    expect(pressTile(dark, "theme").theme).toBe("auto");
    expect(tileState(pressTile(DEFAULT_PREFS, "saturation"), "saturation")).toBe("מופחתת");
    const focus = pressTile(DEFAULT_PREFS, "focus");
    expect(focus.focus).toBe(true);
    expect(tileState(focus, "focus")).toBe("פעיל");
    expect(tileState(DEFAULT_PREFS, "focus")).toBe("כבוי");
    expect(pressTile(focus, "focus").focus).toBe(false);
  });

  it("every tile has a name and starts inactive", () => {
    for (const key of TILE_ORDER) {
      expect(tileLabel(key)).not.toBe("");
      expect(tileActive(DEFAULT_PREFS, key)).toBe(false);
    }
    expect(TILE_ORDER).toHaveLength(14);
  });

  it("the status line lists what is on", () => {
    expect(activeSummary(DEFAULT_PREFS)).toBe("אין התאמות פעילות.");
    expect(activeSummary({ ...DEFAULT_PREFS, text: 1, contrast: true })).toBe(
      "פעיל: גודל טקסט 125%, ניגודיות גבוהה.",
    );
    expect(activeSummary({ ...DEFAULT_PREFS, bigMenu: true })).toBe("אין התאמות פעילות.");
  });
});
