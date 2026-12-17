import Link from "next/link";
import { he } from "@/lib/i18n/he";
import { EmptyState, PageHeader, buttonClasses } from "@/components/ui";
import type { CeoData, CeoDetailTask } from "../logic";

const c = he.stage2.ceo;
export const CEO_SHOWS = [
  "stuck",
  "parked",
  "open",
  "overdue",
  "waiting",
  "partner",
  "blocked",
] as const;
export type CeoShow = (typeof CEO_SHOWS)[number];

function NumberCard({
  label,
  value,
  href,
  active = false,
}: {
  label: string;
  value: number;
  href: string;
  active?: boolean;
}) {
  return (
    <li>
      <Link
        href={href}
        aria-current={active ? "true" : undefined}
        className={`border-line hover:bg-surface focus-visible:outline-brand-700 flex min-h-11 flex-col-reverse justify-end rounded-3xl border bg-white p-4 focus-visible:outline-2 ${active ? "border-ink border-2" : ""}`}
      >
        <span className="text-muted text-sm">{label}</span>
        <span className="text-ink text-3xl font-bold">{value}</span>
      </Link>
    </li>
  );
}

function TaskList({ list }: { list: CeoDetailTask[] }) {
  return (
    <ul className="divide-line divide-y">
      {list.map(({ task, itemName, note }) => (
        <li key={task.id}>
          <Link
            href={`/items/${task.item_id}`}
            className="hover:bg-surface flex min-h-11 flex-col justify-center rounded-xl px-2 py-1"
          >
            <span className="font-medium break-words">{task.title}</span>
            <span className="text-muted text-sm break-words">
              {itemName}
              {note ? ` · ${note}` : ""}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** Stage 2 part 3: the CEO screen. Every number is a link: to a list on this page, or to its screen. */
export function CeoView({ data, show }: { data: CeoData; show: CeoShow | null }) {
  const { totals: t, rows, lists } = data;
  const m = he.stage2.milestones;
  const here = (s: CeoShow) => `/ceo?show=${s}#ceo-details`;
  const itemList = show === "stuck" ? lists.stuck : show === "parked" ? lists.parked : null;
  const detailsList = show && !itemList ? lists[show as "open"] : null;

  return (
    <>
      <PageHeader title={c.title} subtitle={c.subtitle} />
      {rows.length || t.parked ? (
        <div className="space-y-6">
          <ul
            data-tour="ceo-numbers"
            aria-label={c.numbersLabel}
            className="grid grid-cols-2 gap-3 md:grid-cols-4"
          >
            <NumberCard label={c.items} value={t.items} href="/items" />
            <NumberCard label={c.inFocus} value={t.inFocus} href="/items" />
            <NumberCard
              label={c.parked}
              value={t.parked}
              href={here("parked")}
              active={show === "parked"}
            />
            <NumberCard
              label={c.stuck}
              value={t.stuck}
              href={here("stuck")}
              active={show === "stuck"}
            />
            <NumberCard
              label={c.open}
              value={t.open}
              href={here("open")}
              active={show === "open"}
            />
            <NumberCard
              label={c.overdue}
              value={t.overdue}
              href={here("overdue")}
              active={show === "overdue"}
            />
            <NumberCard
              label={c.waiting}
              value={t.waiting}
              href={here("waiting")}
              active={show === "waiting"}
            />
            <NumberCard
              label={c.partner}
              value={t.partner}
              href={here("partner")}
              active={show === "partner"}
            />
            <NumberCard
              label={c.blocked}
              value={t.blocked}
              href={here("blocked")}
              active={show === "blocked"}
            />
            <NumberCard label={c.doneWeek} value={t.doneWeek} href="/reports" />
          </ul>

          {show ? (
            <section
              id="ceo-details"
              aria-labelledby="ceo-details-title"
              className="border-line rounded-3xl border bg-white p-4"
            >
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <h2 id="ceo-details-title" className="text-lg font-semibold">
                  {c[show]}
                </h2>
                <Link href="/ceo" className={buttonClasses("secondary")}>
                  {c.detailsClose}
                </Link>
              </div>
              {itemList ? (
                itemList.length ? (
                  <ul className="divide-line divide-y">
                    {itemList.map((r) => (
                      <li key={r.item.id}>
                        <Link
                          href={`/items/${r.item.id}`}
                          className="hover:bg-surface flex min-h-11 items-center rounded-xl px-2 font-medium break-words"
                        >
                          {r.item.name}
                        </Link>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-muted">{c.detailsNone}</p>
                )
              ) : detailsList?.length ? (
                <TaskList list={detailsList} />
              ) : (
                <p className="text-muted">{c.detailsNone}</p>
              )}
            </section>
          ) : null}

          <section data-tour="ceo-businesses" aria-labelledby="ceo-items-title">
            <h2 id="ceo-items-title" className="mb-2 text-lg font-semibold">
              {c.businessesTitle}
            </h2>
            {rows.length ? null : <p className="text-muted">{c.businessesEmpty}</p>}
            <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {rows.map((r) => (
                <li key={r.item.id} className="border-line rounded-3xl border bg-white p-4">
                  <Link
                    href={`/items/${r.item.id}`}
                    aria-label={`${c.open_}: ${r.item.name}`}
                    className="inline-flex min-h-11 items-center text-lg font-semibold break-words underline-offset-2 hover:underline"
                  >
                    {r.item.name}
                  </Link>
                  <p className="text-muted flex flex-wrap gap-x-3 text-sm">
                    {r.inFocus ? <span>{c.inFocusBadge}</span> : null}
                    {r.isStuck ? <span>{c.stuckBadge}</span> : null}
                    <span>{c.colOpen(r.open)}</span>
                    {r.overdue ? (
                      <span className="text-late font-medium">{c.colOverdue(r.overdue)}</span>
                    ) : null}
                    {r.waiting ? <span>{c.colWaiting(r.waiting)}</span> : null}
                  </p>
                  <p className="text-muted text-sm">
                    {r.goalPercent !== null ? `${c.goal(r.goalPercent)} · ` : ""}
                    {c.milestones(r.milestonesDone)}
                    {r.nextMilestone ? ` · ${c.nextMilestone(m.kinds[r.nextMilestone])}` : ""}
                  </p>
                </li>
              ))}
            </ul>
          </section>
        </div>
      ) : (
        <div data-tour="ceo-numbers">
          <div data-tour="ceo-businesses">
            <EmptyState
              title={c.businessesTitle}
              body={c.businessesEmpty}
              action={
                <Link href="/items" className={buttonClasses("primary")}>
                  {c.emptyAction}
                </Link>
              }
            />
          </div>
        </div>
      )}
    </>
  );
}
