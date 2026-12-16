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
          className="bg-wash text-ink flex flex-wrap items-center justify-between gap-2 rounded-2xl px-4 py-3"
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
        <section className="border-late/30 bg-late-soft/60 rounded-2xl border px-4 py-3">
          <div className="flex items-center gap-1">
            <h2 className="text-late font-semibold">{a.stuckTitle(alerts.stuck.length)}</h2>
            <Explain term="stuck" />
          </div>
          <p className="text-late text-sm">{a.stuckBody(alerts.stuckDays)}</p>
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
