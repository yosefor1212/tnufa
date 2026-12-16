import type { ReactNode } from "react";
import type { TaskUrgency } from "@/types/database";

/**
 * The clickable body of a task row (17ב): the whole text area opens the task. A real button
 * stretched over the text (the text itself has no buttons or links), so a click anywhere on it
 * works and the keyboard reaches it with one Tab. The checkbox and the row's buttons stay separate.
 */
export function TaskRowButton({
  label,
  onClick,
  children,
}: {
  /** Starts with the visible verb, e.g. 'עריכה: "..."'. */
  label: string;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <div className="hover:bg-surface relative rounded-xl">
      <button
        type="button"
        aria-label={label}
        data-icon-ok="stretched over the task text"
        onClick={onClick}
        className="focus-visible:outline-brand-700 absolute inset-0 z-10 cursor-pointer rounded-xl focus-visible:outline-2"
      />
      <div className="flex min-h-11 flex-col justify-center px-1 py-2">{children}</div>
    </div>
  );
}

const BAR: Record<TaskUrgency, string> = {
  urgent: "bg-red-600",
  medium: "bg-amber-500",
  general: "bg-green-600",
};

/** A thin urgency color bar at the row's start (17ג). Decorative: the chip says it in words. */
export function UrgencyBar({ urgency }: { urgency: TaskUrgency | null }) {
  if (!urgency) return null;
  return (
    <span
      aria-hidden="true"
      className={`absolute inset-y-2 start-0 w-1 rounded-full ${BAR[urgency]}`}
    />
  );
}
