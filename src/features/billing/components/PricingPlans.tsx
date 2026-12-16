"use client";

import { useState } from "react";
import { formatShekels, monthlyOfYearly, yearlySavingPercent } from "@/lib/billing/price";
import { he } from "@/lib/i18n/he";
import { Button, Card, cn } from "@/components/ui";
import type { PlanRow } from "@/types/database";

type Period = "monthly" | "yearly";

/** The plans side by side, with a monthly / yearly switch. Paying isn't open yet: "בקרוב". */
export function PricingPlans({ plans, current }: { plans: PlanRow[]; current: string | null }) {
  const t = he.billing.pricing;
  const [period, setPeriod] = useState<Period>("monthly");
  return (
    <div className="space-y-6">
      <fieldset className="flex justify-center">
        <legend className="sr-only">{t.periodLegend}</legend>
        <div className="bg-surface border-line inline-flex rounded-full border p-1">
          {(["monthly", "yearly"] as const).map((p) => (
            <label
              key={p}
              className={cn(
                "flex min-h-11 cursor-pointer items-center rounded-full px-5 font-medium",
                "has-[:focus-visible]:outline-brand-700 has-[:focus-visible]:outline-2",
                period === p ? "bg-brand-900 text-white" : "text-ink",
              )}
            >
              <input
                type="radio"
                name="period"
                value={p}
                checked={period === p}
                onChange={() => setPeriod(p)}
                aria-label={t[p]}
                className="sr-only"
              />
              {t[p]}
            </label>
          ))}
        </div>
      </fieldset>
      <ul className="grid gap-4 md:grid-cols-3">
        {plans.map((plan) => (
          <li key={plan.id}>
            <PlanCard
              plan={plan}
              period={period}
              isCurrent={plan.id === current}
              founder={current === "founder"}
            />
          </li>
        ))}
      </ul>
      <p className="text-muted text-center text-sm">{t.vatNote}</p>
    </div>
  );
}

function PlanCard({
  plan,
  period,
  isCurrent,
  founder,
}: {
  plan: PlanRow;
  period: Period;
  isCurrent: boolean;
  /** 17ז: a founder has everything already: no "בקרוב" button. */
  founder: boolean;
}) {
  const t = he.billing.pricing;
  const monthly = plan.monthly_price_agorot ?? 0;
  const yearly = plan.yearly_price_agorot ?? 0;
  const isFree = monthly === 0 && yearly === 0;
  const price = period === "monthly" ? monthly : yearly;
  const saving = yearlySavingPercent(monthly, yearly);
  return (
    <Card className={cn("flex h-full flex-col gap-3", isCurrent && "ring-brand-700 ring-2")}>
      <h2 className="text-xl font-bold">{plan.name}</h2>
      {isCurrent ? (
        <p className="bg-brand-50 text-brand-800 self-start rounded-full px-3 py-1 text-sm font-medium">
          {t.current}
        </p>
      ) : null}
      <p className="text-3xl font-bold">
        {isFree ? (
          t.free
        ) : (
          <>
            <bdi dir="ltr">₪{formatShekels(price)}</bdi>{" "}
            <span className="text-muted text-base font-normal">
              {period === "monthly" ? t.perMonth : t.perYear}
            </span>
          </>
        )}
      </p>
      {!isFree && period === "yearly" ? (
        <p className="text-muted text-sm">
          {t.yearlyPerMonth(formatShekels(monthlyOfYearly(yearly)))}
          {saving ? ` · ${t.saving(saving)}` : null}
        </p>
      ) : null}
      <ul className="flex-1 list-disc space-y-1 ps-5">
        {(t.features[plan.id] ?? []).map((f) => (
          <li key={f}>{f}</li>
        ))}
      </ul>
      {!isFree && founder ? (
        <p className="bg-brand-50 text-brand-800 rounded-2xl p-3 font-medium">{t.founderHere}</p>
      ) : !isFree ? (
        <>
          <Button disabled aria-describedby={`soon-${plan.id}`} className="w-full">
            {t.soon}
          </Button>
          <p id={`soon-${plan.id}`} className="text-muted text-sm">
            {t.soonNote}
          </p>
        </>
      ) : null}
    </Card>
  );
}
