import Link from "next/link";
import { formatDate } from "@/lib/dates";
import { he } from "@/lib/i18n/he";
import { Card, PageHeader } from "@/components/ui";
import type { ItemRef, ReviewData } from "../types";
import { FocusPicker } from "./FocusPicker";
import { WeeklyEmailToggle } from "./WeeklyEmailToggle";

const r = he.review;

function Block({
  id,
  title,
  hint,
  empty,
  children,
  tour,
}: {
  /** 17ז: the screen tour's mark. */
  tour?: string;
  id: string;
  title: string;
  hint?: string;
  empty: string | null;
  children?: React.ReactNode;
}) {
  return (
    <Card>
      <section aria-labelledby={id} data-tour={tour}>
        <h2 id={id} className="text-lg font-semibold">
          {title}
        </h2>
        {hint ? <p className="text-muted mb-3 text-sm">{hint}</p> : <div className="mb-3" />}
        {empty ? <p className="text-muted">{empty}</p> : children}
      </section>
    </Card>
  );
}

function ItemLink({ item }: { item: ItemRef }) {
  return (
    <Link
      href={`/items/${item.id}`}
      className="text-brand-700 inline-flex min-h-11 items-center font-medium hover:underline"
    >
      {item.name}
    </Link>
  );
}

function SimpleList({ items, label }: { items: ItemRef[]; label: string }) {
  return (
    <ul className="space-y-2" aria-label={label}>
      {items.map((i) => (
        <li key={i.id}>
          <ItemLink item={i} />
        </li>
      ))}
    </ul>
  );
}

export function ReviewView({ data }: { data: ReviewData & { weeklyEmail: boolean } }) {
  return (
    <div className="space-y-5">
      <PageHeader title={r.title} subtitle={r.subtitle} />
      <p className="text-muted -mt-4">
        {r.range}{" "}
        <bdi dir="ltr">
          {formatDate(data.from)}–{formatDate(data.to)}
        </bdi>
      </p>

      <Block
        tour="review-week"
        id="review-progressed"
        title={r.progressed}
        empty={data.progressed.length ? null : r.progressedEmpty}
      >
        <ul className="space-y-2" aria-label={r.progressed}>
          {data.progressed.map((p) => (
            <li key={p.id} className="flex flex-wrap items-baseline gap-x-2">
              <ItemLink item={p} />
              <span className="text-muted text-sm">
                {r.progressLine(p.completed, p.stageMoves, p.goalUpdates)}
              </span>
            </li>
          ))}
        </ul>
      </Block>

      {data.focus?.total ? (
        <Block
          id="review-focus"
          title={he.focus.section}
          hint={he.focus.total(data.focus.total)}
          empty={null}
        >
          <ul className="space-y-1" aria-label={he.focus.section}>
            {data.focus.byItem.map((l) => (
              <li key={l.id ?? "none"}>
                {he.focus.line(l.name ?? he.focus.noItemName, l.minutes)}
              </li>
            ))}
          </ul>
        </Block>
      ) : null}

      <Block
        id="review-stuck"
        title={r.stuck}
        hint={r.stuckHint}
        empty={data.stuck.length ? null : r.stuckEmpty}
      >
        <SimpleList items={data.stuck} label={r.stuck} />
      </Block>

      <Block
        id="review-neglected"
        title={r.neglected}
        hint={r.neglectedHint}
        empty={data.neglected.length ? null : r.neglectedEmpty}
      >
        <SimpleList items={data.neglected} label={r.neglected} />
      </Block>

      <Block
        id="review-goals"
        title={r.goals}
        hint={r.goalsHint}
        empty={data.goalsAtRisk.length ? null : r.goalsEmpty}
      >
        <ul className="space-y-2" aria-label={r.goals}>
          {data.goalsAtRisk.map((g) => (
            <li key={g.id}>
              <ItemLink item={g} />
              <span className="text-muted block text-sm">
                {g.goal.text} · {r.goalDue}{" "}
                <bdi dir="ltr">{g.goal.dueOn ? formatDate(g.goal.dueOn) : ""}</bdi>
                {g.goal.overdue ? (
                  <span className="font-medium text-red-700"> · {r.goalOverdue}</span>
                ) : null}
              </span>
            </li>
          ))}
        </ul>
      </Block>

      <Block id="review-top3" tour="review-top3" title={r.focus} hint={r.focusHint} empty={null}>
        <p className="mb-3 text-sm">
          {r.focusFor}
          <bdi dir="ltr">{formatDate(data.focusWeekOf)}</bdi>
        </p>
        {data.candidates.length ? (
          <FocusPicker
            key={data.focusWeekOf}
            weekOf={data.focusWeekOf}
            candidates={data.candidates}
            initial={data.focusIds}
          />
        ) : (
          <p className="text-muted">{r.focusEmpty}</p>
        )}
      </Block>

      <Block id="review-email" title={r.email} hint={r.emailHint} empty={null}>
        <WeeklyEmailToggle on={data.weeklyEmail} />
      </Block>
    </div>
  );
}
