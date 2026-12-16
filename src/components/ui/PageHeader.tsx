import { cloneElement, isValidElement, type ReactElement, type ReactNode } from "react";
import { ScreenTourButton } from "./ScreenTourButton";

export function PageHeader({
  title,
  subtitle,
  actions,
  accent,
  explain,
}: {
  /** The area's color as a bar next to the title (9e): reports blue, ideas purple. */
  accent?: "report" | "idea";
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  /** 17ז: next to the title, e.g. a "?" explanation. */
  explain?: ReactNode;
}) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-3" data-tour="page-header">
      <div
        className={
          accent === "report"
            ? "border-s-ink border-s-4 ps-3"
            : accent === "idea"
              ? "border-s-ink border-s-4 ps-3"
              : undefined
        }
      >
        {/* 18: one small "?" next to the title; the screen tour is inside it (or it is the tour itself) */}
        <div className="flex items-center gap-1">
          <h1 className="text-ink text-2xl font-bold">{title}</h1>
          {isValidElement(explain) ? (
            cloneElement(explain as ReactElement<{ tour?: boolean }>, { tour: true })
          ) : (
            <ScreenTourButton compact />
          )}
        </div>
        {subtitle ? <p className="text-muted mt-1">{subtitle}</p> : null}
      </div>
      <div className="flex flex-wrap items-center gap-2">{actions}</div>
    </header>
  );
}
