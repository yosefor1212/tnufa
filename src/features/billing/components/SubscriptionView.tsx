import Link from "next/link";
import { formatDate, toLocalDate } from "@/lib/dates";
import { he } from "@/lib/i18n/he";
import { Card, PageHeader } from "@/components/ui";
import { requireProfile } from "@/features/auth";
import { formatShekels } from "@/lib/billing/price";
import { getMyBilling, getMyPayments } from "../queries";

/** "המנוי שלי" (10d): plan, free month, usage, and (later) payments and cancelling. */
export async function SubscriptionView() {
  const [billing, profile, payments] = await Promise.all([
    getMyBilling(),
    requireProfile(),
    getMyPayments(),
  ]);
  const t = he.billing.subscription;
  const link = "text-brand-700 inline-flex min-h-11 items-center font-medium underline";
  return (
    <>
      <PageHeader title={t.title} />
      <div className="space-y-6">
        {/* 17ז: my status first: the plan in words, the free month, and what I use */}
        <Card className="space-y-3" data-tour="subscription-status">
          <h2 id="status-title" className="text-lg font-semibold">
            {t.statusTitle}
          </h2>
          <p className="text-2xl font-bold">
            {billing.plan === "founder" ? t.founderHeadline : billing.planName}
          </p>
          {billing.plan === "founder" ? <p>{t.founder}</p> : null}
          {billing.trialEndsAt ? (
            <p className="bg-brand-50 text-brand-800 rounded-2xl p-3">
              {t.trial(formatDate(toLocalDate(billing.trialEndsAt, profile.timezone)))}
            </p>
          ) : null}
          <div>
            <h3 className="font-semibold">{t.usageLegend}</h3>
            <ul className="list-disc space-y-1 ps-5">
              <li>{t.activeItems(billing.activeCount, billing.limits.maxActiveItems)}</li>
              <li>{t.members(billing.limits.maxMembers)}</li>
            </ul>
          </div>
          {!billing.billingOn ? <p className="text-muted">{t.billingOff}</p> : null}
          <Link href="/pricing" className={link}>
            {t.seePlans}
          </Link>
        </Card>
        <Card className="space-y-2">
          <h2 className="text-lg font-semibold">{t.paymentsSection}</h2>
          {payments.length ? (
            <ul className="space-y-1">
              {payments.map((p) => (
                <li key={p.id} className="flex flex-wrap items-center gap-x-3">
                  <bdi dir="ltr">
                    {formatDate(toLocalDate(p.paid_at ?? p.created_at, profile.timezone))}
                  </bdi>
                  <span>
                    <bdi dir="ltr">₪{formatShekels(p.amount_agorot)}</bdi> ·{" "}
                    {t.paymentStatus[p.status]}
                  </span>
                  {p.invoice_url ? (
                    <a href={p.invoice_url} className={link} target="_blank" rel="noreferrer">
                      {t.invoice} {p.invoice_number}
                    </a>
                  ) : null}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-muted">{t.noPayments}</p>
          )}
        </Card>
        <Card className="space-y-2" data-tour="subscription-cancel">
          <h2 className="text-lg font-semibold">{t.cancelSection}</h2>
          <p>{t.cancelNote}</p>
        </Card>
      </div>
    </>
  );
}
