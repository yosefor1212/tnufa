"use client";

import Link from "next/link";
import { he } from "@/lib/i18n/he";
import { FocusIcon, HabitsIcon, MoreIcon } from "@/components/ui/icons";

const ITEM =
  "hover:bg-surface focus-visible:outline-brand-700 flex min-h-11 w-full items-center gap-2 rounded-xl px-3 text-start focus-visible:outline-2";

/**
 * "עוד" (17ב): the less common actions of Today in one small menu: print/PDF and CSV. On mobile
 * also focus and habits, which the desktop side menu already has.
 */
export function TodayMoreMenu({ csvHref, printable }: { csvHref: string; printable: boolean }) {
  const m = he.today.more;
  return (
    <details className="group relative print:hidden">
      <summary
        className="border-line text-ink hover:bg-surface focus-visible:outline-brand-700 inline-flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-xl border bg-white px-4 font-medium focus-visible:outline-2 [&::-webkit-details-marker]:hidden"
        aria-label={m.label}
      >
        <MoreIcon className="size-5" />
        {m.title}
      </summary>
      <div className="border-line z-30 mt-2 w-56 max-w-[calc(100vw-2rem)] space-y-1 rounded-2xl border bg-white p-2 shadow-lg sm:absolute sm:start-0">
        {printable ? (
          <>
            <button type="button" className={ITEM} onClick={() => window.print()}>
              {he.export.print}
            </button>
            <a href={csvHref} className={ITEM}>
              {he.export.csv}
            </a>
          </>
        ) : null}
        <Link href="/focus" className={`${ITEM} md:hidden`}>
          <FocusIcon className="size-5" />
          {he.focus.link}
        </Link>
        <Link href="/habits" className={`${ITEM} md:hidden`}>
          <HabitsIcon className="size-5" />
          {he.habits.link}
        </Link>
      </div>
    </details>
  );
}
