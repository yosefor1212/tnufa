import Link from "next/link";
import { formatDate, formatDateTime } from "@/lib/dates";
import { he } from "@/lib/i18n/he";
import { Card, Disclosure, EmptyState, buttonClasses } from "@/components/ui";
import { actorName, describeEvent, type HistoryContext } from "@/features/items";
import type { ReportData } from "../types";
import { reportBars } from "../chart";
import { reportHref } from "../params";
import { ReportChart } from "./ReportChart";
import { PeriodComparisonCard } from "./PeriodComparisonCard";

function Section({
  title,
  hint,
  children,
}: {
  title: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <Card>
      <h3 className="text-lg font-semibold">{title}</h3>
      {hint ? <p className="text-muted text-sm">{hint}</p> : null}
      <div className="mt-3">{children}</div>
    </Card>
  );
}

/** Totals, per-item and per-member lines, the completed tasks, and item changes. */
export function ReportBody({ data }: { data: ReportData }) {
  const { params, tasks, events, timeZone } = data;
  const r = he.reports;
  const when = (data.isCurrentPeriod ? r.inPeriod.current : r.inPeriod.past)[params.period];
  const bars = reportBars(tasks, params.period, params.date, data.weekStart, timeZone);
  const itemName = new Map(data.items.map((i) => [i.id, i.name]));
  const ctx: HistoryContext = {
    names: data.names,
    taskTitles: {},
    currentUserId: data.currentUserId,
  };

  const changes = (
    <Card>
      <Disclosure title={r.changes} count={events.length} level={3}>
        <p className="text-muted mb-3 text-sm">
          {params.mode === "mine" ? r.changesMineHint : r.changesItemHint}
        </p>
        {events.length ? (
          <ul className="space-y-3" aria-label={r.changes}>
            {events.map((e) => (
              <li key={e.id} className="border-line border-s-2 ps-3">
                <p>{describeEvent(e, ctx)}</p>
                <p className="text-muted text-sm">
                  {params.itemId ? null : <>{itemName.get(e.item_id)} · </>}
                  {actorName(e.user_id, ctx)} · {formatDateTime(e.created_at, timeZone)}
                </p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-muted">{r.noChanges}</p>
        )}
      </Disclosure>
    </Card>
  );

  const overdue = data.overdue.length ? (
    <Section title={r.overdueSection(data.overdue.length)} hint={r.overdueHint}>
      <ul aria-label={r.overdueListLabel} className="divide-line divide-y">
        {data.overdue.map((t) => (
          <li key={t.id} className="py-2">
            <p className="break-words">{t.title}</p>
            <p className="text-muted flex flex-wrap gap-x-3 text-sm">
              <span className="text-late font-medium">{he.tasks.overdue(formatDate(t.dueOn))}</span>
              <Link
                href={`/items/${t.itemId}`}
                className="hover:text-ink inline-flex min-h-11 items-center hover:underline"
              >
                {itemName.get(t.itemId)}
              </Link>
            </p>
          </li>
        ))}
      </ul>
    </Section>
  ) : null;

  const f = he.focus;
  const focus = data.focus?.total ? (
    <Section title={f.section} hint={f.sectionHint}>
      <p className="font-medium" data-testid="report-focus">
        {f.total(data.focus.total)}
      </p>
      {params.itemId ? null : (
        <ul className="mt-2 space-y-1" aria-label={f.section}>
          {data.focus.byItem.map((l) => (
            <li key={l.id ?? "none"}>
              {f.line((l.id && itemName.get(l.id)) || f.noItemName, l.minutes)}
            </li>
          ))}
        </ul>
      )}
    </Section>
  ) : null;

  const p = he.stage3.reports;
  const personal = data.focusedMember ? (
    <Card>
      <h3 className="text-lg font-semibold">{p.personalTitle(data.focusedMember.label)}</h3>
      <p className="text-muted text-sm">{p.personalHint}</p>
      <Link
        href={reportHref(params, { memberId: null })}
        className="text-ink inline-flex min-h-11 items-center underline"
      >
        {p.everyone}
      </Link>
    </Card>
  ) : null;

  if (!tasks.length) {
    return (
      <div className="space-y-5">
        {personal}
        <EmptyState
          title={r.emptyTitle}
          body={r.emptyBody}
          action={
            <Link href="/today" className={buttonClasses("secondary")}>
              {he.items.emptyGoToToday}
            </Link>
          }
        />
        {data.comparison ? (
          <PeriodComparisonCard
            comparison={data.comparison}
            period={params.period}
            showFocus={data.focus !== null}
          />
        ) : null}
        {focus}
        {overdue}
        {events.length ? changes : null}
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {personal}
      {bars ? <ReportChart bars={bars} year={params.period === "year"} /> : null}
      <Card>
        <p className="text-muted text-sm">{r.totalLabel}</p>
        <p className="text-ink text-4xl font-bold" data-testid="report-total">
          {tasks.length}
        </p>
        <p className="mt-1">
          {r.total(tasks.length)} {when}
        </p>
      </Card>

      {data.comparison ? (
        <PeriodComparisonCard
          comparison={data.comparison}
          period={params.period}
          showFocus={data.focus !== null}
        />
      ) : null}

      {focus}

      {params.itemId ? null : (
        <Section title={r.byItem}>
          <ul className="space-y-2">
            {data.byItem.map((line) => (
              <li key={line.id}>
                <Link
                  href={`/items/${line.id}`}
                  className="hover:text-ink inline-flex min-h-11 items-center underline-offset-2 hover:underline"
                >
                  {r.byItemLine(line.count, when, line.label)}
                  {line.plannedMin ? ` · ${he.focus.plannedLine(line.plannedMin)}` : ""}
                </Link>
              </li>
            ))}
          </ul>
        </Section>
      )}

      {data.byMember ? (
        <Section title={r.byMember}>
          <ul className="space-y-2">
            {data.byMember.map((line) => (
              <li key={line.id || "former"}>
                {r.byMemberLine(line.label, line.count)}
                {line.id ? (
                  <>
                    {" · "}
                    <Link
                      href={reportHref(params, { memberId: line.id })}
                      aria-label={he.stage3.reports.personalLabel(line.label)}
                      className="text-ink inline-flex min-h-11 items-center underline"
                    >
                      {he.stage3.reports.personalLink}
                    </Link>
                  </>
                ) : null}
              </li>
            ))}
          </ul>
        </Section>
      ) : null}

      <Section title={r.completedList}>
        <ul aria-label={r.completedList} className="divide-line divide-y">
          {tasks.map((t) => (
            <li key={t.id} className="py-2">
              <p className="break-words">{t.title}</p>
              <p className="text-muted flex flex-wrap gap-x-3 text-sm">
                <span>{formatDateTime(t.completedAt, timeZone)}</span>
                <Link
                  href={`/items/${t.itemId}`}
                  className="hover:text-ink inline-flex min-h-11 items-center hover:underline"
                >
                  {itemName.get(t.itemId)}
                </Link>
                <span>
                  {r.colWho}: {actorName(t.completedBy, ctx)}
                </span>
                {t.late ? <span className="text-ink">{r.completedLate}</span> : null}
              </p>
            </li>
          ))}
        </ul>
      </Section>

      {overdue}
      {changes}
    </div>
  );
}
