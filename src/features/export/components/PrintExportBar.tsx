"use client";

import { he } from "@/lib/i18n/he";
import { Button, buttonClasses } from "@/components/ui";

/** "Print / PDF" (browser print dialog, which can also save as PDF) and CSV download. */
export function PrintExportBar({ csvHref, printedOn }: { csvHref: string; printedOn: string }) {
  return (
    <>
      <div className="flex flex-wrap gap-2 print:hidden">
        <Button variant="secondary" onClick={() => window.print()}>
          {he.export.print}
        </Button>
        <a href={csvHref} className={buttonClasses("secondary")}>
          {he.export.csv}
        </a>
      </div>
      <p className="text-muted hidden text-sm print:block">
        {he.app.name} · {he.export.printedOn(printedOn)}
      </p>
    </>
  );
}
