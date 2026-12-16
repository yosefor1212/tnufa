"use client";

import { useState, useTransition } from "react";
import { formatDateTime } from "@/lib/dates";
import { he } from "@/lib/i18n/he";
import { Button, Explain, FormMessage, UpgradeLink } from "@/components/ui";
import { activateItem } from "../actions";
import type { ActionResult, ParkingInfo } from "../types";

/** Shown on a parked item: when it can be activated, and a gentle warning above the limit. */
export function ParkingNotice({
  itemId,
  info,
  canEdit,
  timeZone,
}: {
  itemId: string;
  info: ParkingInfo;
  canEdit: boolean;
  timeZone: string;
}) {
  const [pending, startTransition] = useTransition();
  const [result, setResult] = useState<ActionResult>();
  const { status, activeCount, activeLimit } = info;
  const overLimit = activeCount >= activeLimit;
  const p = he.parking;

  return (
    <section
      aria-label={p.banner}
      className="space-y-2 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-3 text-indigo-950"
    >
      <div className="flex items-center gap-1">
        <h2 className="font-semibold">{p.banner}</h2>
        <Explain term="waiting" />
      </div>
      <p>{p.bannerBody}</p>
      {status.canActivate ? (
        <p>{p.readyNow}</p>
      ) : (
        <p>
          {p.readyOn}
          <bdi dir="ltr">{formatDateTime(status.unlockAt, timeZone)}</bdi>
          {status.scoreUnlocks ? ` ${p.orScore}` : null}
        </p>
      )}
      {canEdit && status.canActivate ? (
        <>
          {overLimit ? <p className="text-sm">{p.limitWarning(activeCount, activeLimit)}</p> : null}
          <Button
            disabled={pending}
            onClick={() =>
              startTransition(async () => {
                setResult(await activateItem(itemId));
              })
            }
          >
            {overLimit ? p.activateAnyway : p.activate}
          </Button>
        </>
      ) : null}
      <FormMessage message={result?.error} />
      <UpgradeLink show={result?.upgrade} />
    </section>
  );
}
