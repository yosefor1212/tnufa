"use client";

import { useState } from "react";
import { he } from "@/lib/i18n/he";
import { TASK_KINDS, URGENCIES } from "@/lib/planning";
import {
  CopyLinkButton,
  FormErrors,
  FormMessage,
  SubmitButton,
  useFormAction,
} from "@/components/ui";
import { renewFeed, revokeFeed } from "../actions";
import { NO_FILTERS, feedQuery, type FeedFilters, type FeedScope } from "../filters";

const toggle = <T,>(list: T[], value: T) =>
  list.includes(value) ? list.filter((v) => v !== value) : [...list, value];

/** Settings → "יומן" (11c): the personal feed link, its filters, and how to add it. */
export function CalendarFeedSettings({
  token,
  items,
  siteUrl,
}: {
  token: string | null;
  items: { id: string; name: string }[];
  siteUrl: string;
}) {
  const t = he.calendarFeed;
  const [f, setF] = useState<FeedFilters>(NO_FILTERS);
  const {
    state: renewState,
    pending: renewing,
    onSubmit: onRenew,
    ref: renewRef,
  } = useFormAction(renewFeed);
  const {
    state: revokeState,
    pending: revoking,
    onSubmit: onRevoke,
    ref: revokeRef,
  } = useFormAction(revokeFeed);
  const url = token ? `${siteUrl}/api/calendar/${token}.ics${feedQuery(f)}` : null;
  const webcal = url?.replace(/^https?:/, "webcal:");
  const check = "accent-brand-700 size-5";
  const row = "flex min-h-11 items-center gap-2";

  return (
    <div className="space-y-4">
      <p>{t.intro}</p>
      <form ref={renewRef} onSubmit={onRenew} className="space-y-2">
        <FormErrors result={renewState} />
        <input type="hidden" name="had" value={token ? "1" : "0"} />
        <SubmitButton pending={renewing} variant={token ? "secondary" : "primary"}>
          {token ? t.renew : t.create}
        </SubmitButton>
        {token ? <p className="text-muted text-sm">{t.renewHint}</p> : null}
        <FormMessage tone="success" message={renewState?.success} />
      </form>
      {url ? (
        <>
          <div className="space-y-1">
            <label htmlFor="calendar-link" className="block text-sm font-medium">
              {t.linkLabel}
            </label>
            <input
              id="calendar-link"
              readOnly
              value={url}
              dir="ltr"
              onFocus={(e) => e.currentTarget.select()}
              className="border-line bg-surface block min-h-11 w-full rounded-xl border px-3 text-sm"
            />
            <CopyLinkButton link={url} label={t.copy} />
          </div>
          <fieldset className="border-line space-y-3 rounded-2xl border p-3">
            <legend className="px-1 font-semibold">{t.filtersLegend}</legend>
            <p className="text-muted text-sm">{t.filtersHint}</p>
            <fieldset>
              <legend className="text-sm font-medium">{t.kindsLegend}</legend>
              <div className="flex flex-wrap gap-x-4">
                {TASK_KINDS.map((k) => (
                  <label key={k} className={row}>
                    <input
                      type="checkbox"
                      className={check}
                      checked={f.kinds.includes(k)}
                      onChange={() => setF({ ...f, kinds: toggle(f.kinds, k) })}
                    />
                    {he.planning.kind[k]}
                  </label>
                ))}
              </div>
            </fieldset>
            <fieldset>
              <legend className="text-sm font-medium">{t.urgencyLegend}</legend>
              <div className="flex flex-wrap gap-x-4">
                {URGENCIES.map((u) => (
                  <label key={u} className={row}>
                    <input
                      type="checkbox"
                      className={check}
                      checked={f.urgency.includes(u)}
                      onChange={() => setF({ ...f, urgency: toggle(f.urgency, u) })}
                    />
                    {he.planning.urgency[u]}
                  </label>
                ))}
              </div>
            </fieldset>
            <label className={row}>
              <input
                type="checkbox"
                className={check}
                checked={f.timedOnly}
                onChange={() => setF({ ...f, timedOnly: !f.timedOnly })}
              />
              {t.timedOnly}
            </label>
            <fieldset>
              <legend className="text-sm font-medium">{t.scopeLegend}</legend>
              <div className="flex flex-wrap gap-x-4">
                {(["all", "personal", "shared"] as FeedScope[]).map((s) => (
                  <label key={s} className={row}>
                    <input
                      type="radio"
                      name="feed-scope"
                      className={check}
                      checked={f.scope === s}
                      onChange={() => setF({ ...f, scope: s })}
                    />
                    {t.scope[s]}
                  </label>
                ))}
              </div>
            </fieldset>
            {items.length ? (
              <fieldset>
                <legend className="text-sm font-medium">{t.itemsLegend}</legend>
                <div className="flex flex-wrap gap-x-4">
                  {items.map((i) => (
                    <label key={i.id} className={row}>
                      <input
                        type="checkbox"
                        className={check}
                        checked={f.items.includes(i.id)}
                        onChange={() => setF({ ...f, items: toggle(f.items, i.id) })}
                      />
                      {i.name}
                    </label>
                  ))}
                </div>
              </fieldset>
            ) : null}
          </fieldset>
          <section className="space-y-1">
            <h3 className="font-semibold">{t.googleTitle}</h3>
            <ol className="list-decimal space-y-1 ps-5">
              {t.googleSteps.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ol>
            <a
              href={`https://calendar.google.com/calendar/r?cid=${encodeURIComponent(webcal ?? "")}`}
              target="_blank"
              rel="noreferrer"
              className="text-brand-700 inline-flex min-h-11 items-center font-medium underline"
            >
              {t.googleOpen}
            </a>
          </section>
          <section className="space-y-1">
            <h3 className="font-semibold">{t.appleTitle}</h3>
            <ol className="list-decimal space-y-1 ps-5">
              {t.appleSteps.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ol>
            <a
              href={webcal}
              className="text-brand-700 inline-flex min-h-11 items-center font-medium underline"
            >
              {t.appleOpen}
            </a>
          </section>
          <form ref={revokeRef} onSubmit={onRevoke}>
            <FormErrors result={revokeState} />
            <SubmitButton pending={revoking} variant="secondary">
              {t.revoke}
            </SubmitButton>
          </form>
        </>
      ) : (
        <FormMessage tone="success" message={revokeState?.success} />
      )}
    </div>
  );
}
