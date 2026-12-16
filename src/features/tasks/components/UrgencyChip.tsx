import { he } from "@/lib/i18n/he";
import { cn, type CheckTone } from "@/components/ui";
import type { TaskUrgency } from "@/types/database";

/** Chip colors (text on light background, AA). The symbol + word carry the meaning, not the color. */
export const URGENCY_CHIP: Record<TaskUrgency, string> = {
  urgent: "bg-wash font-semibold text-ink ring-ink",
  medium: "bg-wash text-ink ring-line",
  general: "bg-wash text-ink ring-line",
};

/** The same colors on a selected urgency radio chip (static strings for Tailwind). */
export const URGENCY_CHECKED: Record<TaskUrgency, string> = {
  urgent: "has-[:checked]:bg-wash has-[:checked]:text-ink has-[:checked]:ring-ink",
  medium: "has-[:checked]:bg-wash has-[:checked]:text-ink has-[:checked]:ring-muted",
  general: "has-[:checked]:bg-wash has-[:checked]:text-ink has-[:checked]:ring-muted",
};

/** "● דחוף" / "▲ בינוני" / "■ כללי". */
export function UrgencyChip({ urgency, className }: { urgency: TaskUrgency; className?: string }) {
  const u = he.planning.urgency;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-sm font-medium ring-1 ring-inset",
        URGENCY_CHIP[urgency],
        className,
      )}
    >
      <span aria-hidden="true">{u.symbol[urgency]}</span> {u[urgency]}
    </span>
  );
}

/** Ring color of the completion circle. */
export const URGENCY_TONE: Record<TaskUrgency, CheckTone> = {
  urgent: "amber",
  medium: "amber",
  general: "green",
};
