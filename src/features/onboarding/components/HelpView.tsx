import Link from "next/link";
import { he } from "@/lib/i18n/he";
import { PageHeader, buttonClasses } from "@/components/ui";

/** "How to use" (17ז): one short card per feature, with an icon; buttons to replay the welcome and the tour. */
export function HelpView() {
  const h = he.help;
  return (
    <div className="space-y-5">
      <PageHeader
        title={h.title}
        subtitle={h.subtitle}
        actions={
          <div className="flex flex-wrap gap-2">
            <Link href="/help?welcome=1" className={buttonClasses("secondary")}>
              {h.showWelcome}
            </Link>
            <Link href="/today?tour=1" className={buttonClasses("primary")}>
              {h.startTour}
            </Link>
          </div>
        }
      />
      <ul className="grid gap-3 sm:grid-cols-2" aria-label={h.title}>
        {h.screens.map((s) => (
          <li key={s.title} className="border-line flex gap-3 rounded-3xl border bg-white p-4">
            <span
              aria-hidden="true"
              className="bg-brand-50 flex size-11 shrink-0 items-center justify-center rounded-2xl text-xl"
            >
              {s.icon}
            </span>
            <div className="min-w-0">
              <h2 className="font-semibold">{s.title}</h2>
              <p className="text-muted mt-1 text-sm leading-relaxed">{s.body}</p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
