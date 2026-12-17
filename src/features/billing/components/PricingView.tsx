import Link from "next/link";
import { he } from "@/lib/i18n/he";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { getCurrentPlanId, getPublicPlans } from "../queries";
import { PricingPlans } from "./PricingPlans";

/** Public "plans and prices" page (10d). Prices incl. VAT; paying opens later. */
export async function PricingView() {
  const [plans, current] = await Promise.all([getPublicPlans(), getCurrentPlanId()]);
  const t = he.billing.pricing;
  return (
    <div className="flex min-h-dvh flex-col">
      <main id="main" className="mx-auto w-full max-w-5xl flex-1 px-4 py-10">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Link href="/" className="text-ink inline-flex min-h-11 items-center underline">
            {t.backHome}
          </Link>
          {current ? (
            <Link
              href="/subscription"
              className="text-ink inline-flex min-h-11 items-center underline"
            >
              {t.subscriptionLink}
            </Link>
          ) : null}
        </div>
        <h1 className="mt-4 text-center text-3xl font-bold">{t.title}</h1>
        <p className="text-muted mt-2 mb-8 text-center text-lg">{t.intro}</p>
        <PricingPlans plans={plans} current={current} />
        {!current ? <p className="mt-4 text-center">{t.trialNote}</p> : null}
        <section className="bg-wash mt-8 rounded-3xl p-5" aria-labelledby="limits-title">
          <h2 id="limits-title" className="font-semibold">
            {he.landing.plans.limitsTitle}
          </h2>
          <ul className="mt-2 list-disc space-y-1 ps-5">
            {he.landing.plans.limits.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </section>
      </main>
      <SiteFooter className="pb-6" />
    </div>
  );
}
