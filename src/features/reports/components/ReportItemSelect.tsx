"use client";

import Form from "next/form";
import { he } from "@/lib/i18n/he";
import type { ReportParams, ReportItem } from "../types";

/** Item filter (GET form, submits on change so the choice stays in the URL). */
export function ReportItemSelect({ params, items }: { params: ReportParams; items: ReportItem[] }) {
  const r = he.reports;
  return (
    <Form action="/reports" replace className="max-w-sm">
      {params.mode !== "mine" ? <input type="hidden" name="mode" value={params.mode} /> : null}
      {params.period !== "week" ? (
        <input type="hidden" name="period" value={params.period} />
      ) : null}
      <input type="hidden" name="date" value={params.date} />
      <label htmlFor="report-item" className="mb-1 block text-sm font-medium">
        {r.itemFilter}
      </label>
      <select
        id="report-item"
        name="item"
        defaultValue={params.itemId ?? ""}
        onChange={(e) => e.currentTarget.form?.requestSubmit()}
        className="border-line text-ink focus:border-brand-600 focus:ring-brand-600/20 block min-h-11 w-full rounded-xl border bg-white px-3 text-base focus:ring-2 focus:outline-none"
      >
        <option value="">{params.mode === "item" ? r.chooseItem : r.allItems}</option>
        {items.map((i) => (
          <option key={i.id} value={i.id}>
            {i.name}
            {i.archived ? r.archivedSuffix : ""}
          </option>
        ))}
      </select>
      <noscript>
        <button type="submit">{r.itemFilter}</button>
      </noscript>
    </Form>
  );
}
