import Link from "next/link";
import { he } from "@/lib/i18n/he";
import { LogoMark } from "@/components/ui";
import { SiteFooter } from "@/components/layout/SiteFooter";

export const metadata = { title: he.errors.notFoundTitle };

/** 17ז: a Hebrew 404 in Tnufa's look, for any address that does not exist. */
export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col">
      <main id="main" className="flex flex-1 items-center justify-center px-4 py-10">
        <div className="border-line w-full max-w-md rounded-3xl border bg-white px-6 py-10 text-center shadow-sm">
          <LogoMark height={48} className="mx-auto" />
          <p className="text-brand-800 mt-4 text-sm font-semibold" dir="ltr">
            404
          </p>
          <h1 className="mt-1 text-2xl font-bold">{he.errors.notFoundTitle}</h1>
          <p className="text-muted mt-3">{he.errors.notFoundBody}</p>
          <div className="mt-6 flex flex-wrap justify-center gap-2">
            <Link
              href="/today"
              className="bg-brand-700 hover:bg-brand-800 focus-visible:outline-brand-700 inline-flex min-h-11 items-center rounded-xl px-5 font-medium text-white focus-visible:outline-2 focus-visible:outline-offset-2"
            >
              {he.errors.backToday}
            </Link>
            <Link
              href="/items"
              className="border-line text-ink hover:bg-surface inline-flex min-h-11 items-center rounded-xl border px-5 font-medium"
            >
              {he.errors.allItems}
            </Link>
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
