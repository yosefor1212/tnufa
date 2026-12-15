import Link from "next/link";
import { formatDate, toLocalDate } from "@/lib/dates";
import { he } from "@/lib/i18n/he";
import { Card, PageHeader } from "@/components/ui";
import { requireProfile } from "@/features/auth";
import { getMyBilling } from "../queries";

/** "המנוי שלי" (10d): plan, free month, usage, and (later) payments and cancelling. */
export async function SubscriptionView() {
  const [billing, profile] = await Promise.all([getMyBilling(), requireProfile()]);
  const t = he.billing.subscription;
  const link = "text-brand-700 inline-flex min-h-11 items-center font-medium underline";
  return (
    <>
      <PageHeader title={t.title} />
      <div className="space-y-6">
        <Card className="space-y-3">
          <h2 className="text-lg font-semibold">{t.planLabel}</h2>
          <p className="text-2xl font-bold">{billing.planName}</p>
          {billing.plan === "founder" ? <p>{t.founder}</p> : null}
          {billing.trialEndsAt ? (
            <p className="bg-brand-50 text-brand-800 rounded-2xl p-3">
              {t.trial(formatDate(toLocalDate(billing.trialEndsAt, profile.timezone)))}
            </p>
          ) : null}
          {!billing.billingOn ? <p className="text-muted">{t.billingOff}</p> : null}
          <Link href="/pricing" className={link}>
            {t.seePlans}
          </Link>
        </Card>
        <Card className="space-y-2">
          <h2 className="text-lg font-semibold">{t.usageLegend}</h2>
          <ul className="list-disc space-y-1 ps-5">
            <li>{t.activeItems(billing.activeCount, billing.limits.maxActiveItems)}</li>
            <li>{t.members(billing.limits.maxMembers)}</li>
          </ul>
        </Card>
        <Card className="space-y-2">
          <h2 className="text-lg font-semibold">{t.paymentsSection}</h2>
          <p className="text-muted">{t.noPayments}</p>
        </Card>
        <Card className="space-y-2">
          <h2 className="text-lg font-semibold">{t.cancelSection}</h2>
          <p>{t.cancelNote}</p>
        </Card>
      </div>
    </>
  );
}
