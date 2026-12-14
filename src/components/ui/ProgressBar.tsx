import { cn } from "./cn";

/** Accessible progress bar (0–100). */
export function ProgressBar({
  value,
  label,
  tone = "brand",
  className,
}: {
  value: number;
  label: string;
  tone?: "brand" | "danger";
  className?: string;
}) {
  const v = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={v}
      className={cn("bg-brand-50 h-2.5 w-full overflow-hidden rounded-full", className)}
    >
      <div
        className={cn("h-full rounded-full", tone === "danger" ? "bg-red-600" : "bg-brand-600")}
        style={{ width: `${v}%` }}
      />
    </div>
  );
}
