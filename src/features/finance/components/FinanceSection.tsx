"use client";

import { useState, useTransition } from "react";
import { formatDate } from "@/lib/dates";
import { he } from "@/lib/i18n/he";
import { Button, FormMessage, TextField, cn } from "@/components/ui";
import type { ItemFinanceRow } from "@/types/database";
import { addFinanceEntry, deleteFinanceEntry } from "../actions";
import { byMonth, formatAmount, summarize } from "../logic";

const f = he.stage3.finance;
const SHOWN = 20;
const money = (agorot: number) => f.sum(formatAmount(agorot));
const monthLabel = (month: string) => `${month.slice(5)}/${month.slice(0, 4)}`;

function Totals({
  income,
  expense,
  balance,
}: {
  income: number;
  expense: number;
  balance: number;
}) {
  return (
    <dl className="grid grid-cols-3 gap-2 text-center" data-testid="finance-totals">
      {(
        [
          [f.income, income],
          [f.expense, expense],
          [f.balance, balance],
        ] as const
      ).map(([label, value]) => (
        <div key={label} className="bg-wash rounded-2xl p-2">
          <dt className="text-muted text-xs">{label}</dt>
          <dd className="text-ink font-semibold">
            <bdi dir="ltr">{value < 0 ? `−${money(-value)}` : money(value)}</bdi>
          </dd>
        </div>
      ))}
    </dl>
  );
}

/** Basic income and expense tracking of an item (stage 3 part 2). Only editors see it. */
export function FinanceSection({
  itemId,
  entries,
  today,
}: {
  itemId: string;
  entries: ItemFinanceRow[];
  today: string;
}) {
  const empty = { kind: "income", amount: "", occurredOn: today, category: "", note: "" };
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState(empty);
  const [message, setMessage] = useState<string>();
  const [pending, startTransition] = useTransition();
  const set = (k: keyof typeof empty) => (e: { currentTarget: { value: string } }) => {
    const value = e.currentTarget.value;
    setForm((prev) => ({ ...prev, [k]: value }));
  };
  const total = summarize(entries);
  const months = byMonth(entries).slice(0, 6);

  return (
    <div className="space-y-3">
      <p className="text-muted text-sm">{f.hint}</p>
      {entries.length ? (
        <>
          <Totals {...total} />
          <div>
            <h3 className="text-sm font-semibold">{f.months}</h3>
            <ul className="text-sm" aria-label={f.months}>
              {months.map((m) => (
                <li
                  key={m.month}
                  className="border-line flex flex-wrap justify-between gap-2 border-b py-1"
                >
                  <bdi dir="ltr">{monthLabel(m.month)}</bdi>
                  <span>
                    {f.income}: <bdi dir="ltr">{money(m.income)}</bdi> · {f.expense}:{" "}
                    <bdi dir="ltr">{money(m.expense)}</bdi>
                  </span>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="text-sm font-semibold">{f.entries}</h3>
            <ul aria-label={f.entries}>
              {entries.slice(0, SHOWN).map((e) => {
                const what = [e.category, e.note].filter(Boolean).join(" · ") || f[e.kind];
                return (
                  <li
                    key={e.id}
                    className="border-line flex flex-wrap items-center justify-between gap-2 border-b py-2"
                  >
                    <span className="min-w-0 break-words">
                      <bdi dir="ltr">{formatDate(e.occurred_on)}</bdi> · {what}
                    </span>
                    <span className="flex items-center gap-2">
                      <span className={cn("font-medium", e.kind === "expense" && "text-late")}>
                        {e.kind === "expense" ? "−" : "+"}
                        <bdi dir="ltr">{money(e.amount_agorot)}</bdi>
                      </span>
                      <Button
                        variant="ghost"
                        aria-label={f.removeLabel(what)}
                        disabled={pending}
                        onClick={() =>
                          startTransition(async () =>
                            setMessage((await deleteFinanceEntry(e.id))?.error),
                          )
                        }
                      >
                        {f.remove}
                      </Button>
                    </span>
                  </li>
                );
              })}
            </ul>
            {entries.length > SHOWN ? <p className="text-muted text-xs">{f.shown(SHOWN)}</p> : null}
          </div>
        </>
      ) : (
        <p className="text-muted">{f.empty}</p>
      )}
      {adding ? (
        <form
          className="space-y-2"
          onSubmit={(e) => {
            e.preventDefault();
            startTransition(async () => {
              const r = await addFinanceEntry(itemId, form);
              setMessage(r?.error);
              if (!r?.error) {
                setForm(empty);
                setAdding(false);
              }
            });
          }}
        >
          <fieldset className="space-y-1">
            <legend className="text-sm font-medium">{f.kind}</legend>
            <div className="flex gap-2">
              {(["income", "expense"] as const).map((kind) => (
                <button
                  key={kind}
                  type="button"
                  aria-pressed={form.kind === kind}
                  onClick={() => setForm((prev) => ({ ...prev, kind }))}
                  className={cn(
                    "focus-visible:outline-brand-700 min-h-11 rounded-full border-2 px-4 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2",
                    form.kind === kind ? "border-brand-700 bg-wash" : "border-line bg-white",
                  )}
                >
                  {form.kind === kind ? <span aria-hidden="true">✓ </span> : null}
                  {f[kind]}
                </button>
              ))}
            </div>
          </fieldset>
          <TextField
            id="finance-amount"
            label={f.amount}
            inputMode="decimal"
            value={form.amount}
            onChange={set("amount")}
          />
          <label className="block space-y-1">
            <span className="text-sm font-medium">{f.date}</span>
            <input
              type="date"
              value={form.occurredOn}
              onChange={set("occurredOn")}
              className="border-line block min-h-11 w-full rounded-xl border bg-white px-3 text-base"
            />
          </label>
          <TextField
            id="finance-category"
            label={f.category}
            maxLength={40}
            value={form.category}
            onChange={set("category")}
          />
          <TextField
            id="finance-note"
            label={f.note}
            maxLength={200}
            value={form.note}
            onChange={set("note")}
          />
          <div className="flex gap-2">
            <Button type="submit" disabled={pending}>
              {f.save}
            </Button>
            <Button variant="secondary" onClick={() => setAdding(false)}>
              {he.common.cancel}
            </Button>
          </div>
        </form>
      ) : (
        <Button variant="secondary" onClick={() => setAdding(true)}>
          {f.add}
        </Button>
      )}
      <FormMessage message={message} />
    </div>
  );
}
