"use client";

import Link from "next/link";
import { useTransition } from "react";
import { he } from "@/lib/i18n/he";
import { Button } from "@/components/ui";
import { dismissAlert } from "../actions";
import { tipAlertKind, type Tip } from "../types";

function content(tip: Tip): { title: string; body: string; href?: string; action?: string } {
  const t = he.tips;
  switch (tip.kind) {
    case "overdue":
      return { title: t.overdue.title(tip.count), body: t.overdue.body };
    case "too-many-active":
      return {
        title: t.tooManyActive.title(tip.count, tip.limit),
        body: t.tooManyActive.body,
        href: "/items",
        action: t.tooManyActive.action,
      };
    case "no-focus":
      return {
        title: t.noFocus.title,
        body: t.noFocus.body,
        href: "/review",
        action: t.noFocus.action,
      };
    case "goal-no-task":
      return {
        title: t.goalNoTask.title(tip.item.name),
        body: t.goalNoTask.body,
        href: `/items/${tip.item.id}`,
        action: t.goalNoTask.action,
      };
    case "stuck":
      return {
        title: t.stuck.title(tip.item.name),
        body: t.stuck.body,
        href: `/items/${tip.item.id}`,
        action: t.stuck.action,
      };
  }
}

/** One short, practical tip that fits the current situation. Can be hidden for a week. */
export function TipCard({ tip }: { tip: Tip }) {
  const [pending, startTransition] = useTransition();
  const c = content(tip);
  return (
    <aside
      aria-labelledby="tip-title"
      className="mb-6 rounded-2xl border border-sky-100 bg-sky-50 px-4 py-3 text-sky-950 print:hidden"
      aria-busy={pending}
    >
      <p className="text-sm font-medium text-sky-800">{he.tips.label}</p>
      <h2 id="tip-title" className="font-semibold">
        {c.title}
      </h2>
      <p className="mt-1 text-sm leading-relaxed">{c.body}</p>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        {c.href ? (
          <Link
            href={c.href}
            className="inline-flex min-h-11 items-center font-medium text-sky-900 underline underline-offset-2"
          >
            {c.action}
          </Link>
        ) : null}
        <Button
          variant="ghost"
          className="text-sm"
          disabled={pending}
          onClick={() =>
            startTransition(async () => void (await dismissAlert(tipAlertKind(tip.kind))))
          }
        >
          {he.tips.hide}
        </Button>
      </div>
    </aside>
  );
}
