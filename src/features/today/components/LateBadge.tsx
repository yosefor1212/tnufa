import { he } from "@/lib/i18n/he";
import { LateIcon } from "@/components/ui/icons";

/** 17ט: "באיחור של 2:35 שעות", red with an icon and words (never color alone). */
export function LateBadge({ minutes }: { minutes: number }) {
  return (
    <span
      data-testid="late-badge"
      className="inline-flex items-center gap-1 font-medium text-red-700"
    >
      <LateIcon className="size-4 shrink-0" />
      {he.today.late(minutes)}
    </span>
  );
}
