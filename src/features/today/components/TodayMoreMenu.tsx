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
        className="border-line text-ink hover:bg-surface focus-visible:outline-brand-700 inline-flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-xl border bg-white px-4 font-medium focus-visible:outline-2 max-sm:min-w-16 max-sm:flex-col max-sm:justify-center max-sm:gap-0 max-sm:px-2 max-sm:text-xs [&::-webkit-details-marker]:hidden"
        aria-label={m.label}
      >
        <MoreIcon className="size-5" />
        {/* 17י: "פעולות" under the dots on a phone (the bottom bar has its own "עוד") */}
        <span className="max-sm:hidden">{m.title}</span>
        <span className="sm:hidden">{m.short}</span>
      </summary>
      <div className="border-line z-30 mt-2 w-full space-y-1 rounded-2xl border bg-white p-2 shadow-lg sm:absolute sm:start-0 sm:w-56">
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
