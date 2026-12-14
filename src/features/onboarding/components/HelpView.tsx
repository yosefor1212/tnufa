import Link from "next/link";
import { he } from "@/lib/i18n/he";
import { Card, PageHeader, buttonClasses } from "@/components/ui";

/** "How to use": one short paragraph per screen, and buttons to replay the welcome and the tour. */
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
      <Card>
        <dl className="space-y-4">
          {h.screens.map((s) => (
            <div key={s.title}>
              <dt className="font-semibold">{s.title}</dt>
              <dd className="text-muted mt-1 leading-relaxed">{s.body}</dd>
            </div>
          ))}
        </dl>
      </Card>
    </div>
  );
}
