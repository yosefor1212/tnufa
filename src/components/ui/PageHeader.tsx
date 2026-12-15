import type { ReactNode } from "react";

export function PageHeader({
  title,
  subtitle,
  actions,
  accent,
}: {
  /** The area's color as a bar next to the title (9e): reports blue, ideas purple. */
  accent?: "report" | "idea";
  title: string;
  subtitle?: string;
  actions?: ReactNode;
}) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div
        className={
          accent === "report"
            ? "border-s-report-600 border-s-4 ps-3"
            : accent === "idea"
              ? "border-s-idea-600 border-s-4 ps-3"
              : undefined
        }
      >
        <h1 className="text-ink text-2xl font-bold">{title}</h1>
        {subtitle ? <p className="text-muted mt-1">{subtitle}</p> : null}
      </div>
      {actions}
    </header>
  );
}
