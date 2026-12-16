"use client";

import Link from "next/link";
import { useTransition } from "react";
import { he } from "@/lib/i18n/he";
import { Button, Explain } from "@/components/ui";
import { dismissAlert } from "../actions";
import { FOCUS_ALERT, stuckAlertKind, type TodayData } from "../types";

/** Gentle in-app alerts: too many things at once, and items with no progress. Never blocking. */
export function TodayAlerts({ alerts }: { alerts: TodayData["alerts"] }) {
  const [pending, startTransition] = useTransition();
  const a = he.today.alerts;
  const hide = (kind: string) => startTransition(async () => void (await dismissAlert(kind)));
  if (!alerts.focusCount && !alerts.stuck.length) return null;

  return (
    <div className="mb-6 space-y-3 print:hidden" aria-busy={pending}>
      {alerts.focusCount ? (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-amber-50 px-4 py-3 text-amber-950"
        >
          <p className="min-w-0 flex-1">
            {a.focus(alerts.focusCount)}
            <Explain term="active" />
          </p>
          <Button
            variant="ghost"
            className="text-sm"
            aria-label={a.focusDismissLabel}
            disabled={pending}
            onClick={() => hide(FOCUS_ALERT)}
          >
            {a.focusDismiss}
          </Button>
        </div>
      ) : null}

      {alerts.stuck.length ? (
        <section className="rounded-2xl border border-red-100 bg-red-50/60 px-4 py-3">
          <div className="flex items-center gap-1">
            <h2 className="font-semibold text-red-900">{a.stuckTitle(alerts.stuck.length)}</h2>
            <Explain term="stuck" />
          </div>
          <p className="text-sm text-red-900/80">{a.stuckBody(alerts.stuckDays)}</p>
          <ul className="mt-2">
            {alerts.stuck.map((item) => (
              <li key={item.id} className="flex items-center justify-between gap-2">
                <Link
                  href={`/items/${item.id}`}
                  className="flex min-h-11 min-w-0 items-center font-medium break-words underline-offset-2 hover:underline"
                >
                  {item.name}
                </Link>
                <Button
                  variant="ghost"
                  className="text-muted shrink-0 px-3 text-sm"
                  aria-label={a.stuckHideLabel(item.name)}
                  disabled={pending}
                  onClick={() => hide(stuckAlertKind(item.id))}
                >
                  {a.stuckHide}
                </Button>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
