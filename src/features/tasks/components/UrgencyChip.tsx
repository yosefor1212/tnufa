import { he } from "@/lib/i18n/he";
import { cn, type CheckTone } from "@/components/ui";
import type { TaskUrgency } from "@/types/database";

/** Chip colors (text on light background, AA). The symbol + word carry the meaning, not the color. */
export const URGENCY_CHIP: Record<TaskUrgency, string> = {
  urgent: "bg-red-50 text-red-800 ring-red-200",
  medium: "bg-amber-50 text-amber-900 ring-amber-200",
  general: "bg-green-50 text-green-800 ring-green-200",
};

/** The same colors on a selected urgency radio chip (static strings for Tailwind). */
export const URGENCY_CHECKED: Record<TaskUrgency, string> = {
  urgent: "has-[:checked]:bg-red-50 has-[:checked]:text-red-800 has-[:checked]:ring-red-600",
  medium: "has-[:checked]:bg-amber-50 has-[:checked]:text-amber-900 has-[:checked]:ring-amber-600",
  general: "has-[:checked]:bg-green-50 has-[:checked]:text-green-800 has-[:checked]:ring-green-600",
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
  urgent: "red",
  medium: "amber",
  general: "green",
};
