import { cn } from "@/components/ui";
import type { A11yPrefs } from "../prefs";
import {
  isGraded,
  tileActive,
  tileLabel,
  tileLevel,
  tileLevels,
  tileState,
  type TileKey,
} from "../tiles";
import { TileIcon } from "./TileIcon";

/**
 * One tile: icon, name and its state in words ("כבוי" / "פעיל" / "125%"). On/off tiles are
 * toggle buttons (aria-pressed); graded ones step to the next level. The accessible name
 * holds the state too. Active: light green, a stronger border and ✓ (never color alone).
 */
export function A11yTile({
  name,
  prefs,
  big,
  onPress,
}: {
  name: TileKey;
  prefs: A11yPrefs;
  big: boolean;
  onPress: () => void;
}) {
  const label = tileLabel(name);
  const state = tileState(prefs, name);
  const active = tileActive(prefs, name);
  const graded = isGraded(name);
  const steps = name === "theme" ? 0 : tileLevels(name).length - 1;
  const level = tileLevel(prefs, name);
  return (
    <button
      type="button"
      aria-pressed={graded ? undefined : active}
      onClick={onPress}
      className={cn(
        "relative flex w-full flex-col items-center justify-center gap-1 rounded-2xl border-2 p-2 text-center",
        "focus-visible:outline-brand-700 focus-visible:outline-3 focus-visible:outline-offset-2",
        big ? "min-h-32 text-lg" : "min-h-26 text-sm",
        active
          ? "border-brand-700 bg-brand-50 text-ink"
          : "border-line text-ink hover:bg-surface bg-white",
      )}
    >
      {active ? (
        <span
          aria-hidden="true"
          className="bg-brand-700 absolute end-1.5 top-1.5 flex size-5 items-center justify-center rounded-full text-xs font-bold text-white"
        >
          ✓
        </span>
      ) : null}
      <span className={active ? "text-brand-800" : "text-ink"}>
        <TileIcon name={name} />
      </span>
      {/* the ":" is inline (sr-only is absolute, and Chrome adds a space before it), so the accessible name reads "גודל טקסט: רגיל" */}
      <span className="leading-tight font-semibold">
        {label}
        <span className="text-[0px]">:</span>
      </span>
      <span className={cn("leading-tight", active ? "text-brand-800 font-semibold" : "text-muted")}>
        {state}
      </span>
      {graded && steps > 1 ? (
        <span aria-hidden="true" className="flex gap-1">
          {Array.from({ length: steps }, (_, i) => (
            <span
              key={i}
              className={cn(
                "size-2 rounded-full border",
                i < level ? "border-brand-700 bg-brand-700" : "border-muted bg-white",
              )}
            />
          ))}
        </span>
      ) : null}
    </button>
  );
}
