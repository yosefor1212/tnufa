"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { he } from "@/lib/i18n/he";
import { minutesToTime } from "@/lib/dates";
import { defaultPlanOrder, moveInOrder, planDay, slotLabel } from "@/lib/planning";
import { Button, FormErrors, SubmitButton, buttonClasses, useFormAction } from "@/components/ui";
import { savePlan } from "../plan-actions";
import type { PlanCandidate, PlanData } from "../types";
import { PlanRow } from "./PlanRow";

const t = he.planning.planner;

/**
 * "Plan my day" (stage 9c): a suggested timeline inside working hours. Tasks can be moved
 * (up/down buttons: works with a keyboard and a screen reader) or taken off the plan;
 * "That's my day" saves the hours and puts the tasks on today's list.
 */
export function DayPlanner({ data }: { data: PlanData }) {
  const [added, setAdded] = useState<PlanCandidate[]>([]);
  const [removed, setRemoved] = useState<string[]>([]);
  const [order, setOrder] = useState<string[]>(() => defaultPlanOrder(data.tasks));
  const [pick, setPick] = useState("");
  /** Once a task was moved by hand, new tasks go to the end instead of re-sorting. */
  const [touched, setTouched] = useState(false);
  const { state, pending, onSubmit, ref } = useFormAction(savePlan);

  const all = useMemo(() => [...data.tasks, ...added], [data.tasks, added]);
  const byId = useMemo(() => new Map(all.map((c) => [c.id, c])), [all]);
  const inPlan = all.filter((c) => !removed.includes(c.id));
  const plan = planDay(
    inPlan.map((c) => ({ ...c })),
    order.filter((id) => !removed.includes(id)),
    { workStart: data.workStart, workEnd: data.workEnd, nowMinutes: data.nowMinutes },
  );
  const movable = order.filter((id) => !removed.includes(id));
  const remaining = data.extras.filter((e) => !added.some((a) => a.id === e.id));

  const move = (id: string, by: -1 | 1) => {
    setTouched(true);
    setOrder((o) => moveInOrder(o, id, by));
  };
  const canMove = (id: string, by: -1 | 1) => {
    const i = movable.indexOf(id);
    return i >= 0 && i + by >= 0 && i + by < movable.length;
  };
  const remove = (id: string) => setRemoved((r) => [...r, id]);
  const restore = (id: string) => {
    setRemoved((r) => r.filter((x) => x !== id));
    if (!byId.get(id)?.fixedAt) setOrder((o) => [...o.filter((x) => x !== id), id]);
  };
  const row = (id: string, time: string | null) => {
    const task = byId.get(id);
    if (!task) return null;
    return (
      <PlanRow
        key={id}
        task={task}
        time={time}
        onUp={canMove(id, -1) ? () => move(id, -1) : null}
        onDown={canMove(id, 1) ? () => move(id, 1) : null}
        onRemove={() => remove(id)}
      />
    );
  };
  const submission = JSON.stringify(
    plan.slots.map((s) => ({ id: s.id, at: minutesToTime(s.start) })),
  );

  return (
    <form ref={ref} onSubmit={onSubmit} className="space-y-6">
      <p className="text-muted">
        {t.intro(data.workStart, data.workEnd)}{" "}
        <Link href="/settings" className="text-brand-800 underline">
          {t.workHoursLink}
        </Link>
      </p>
      <FormErrors result={state} />

      <section
        aria-labelledby="plan-timeline"
        className="border-line rounded-2xl border bg-white px-3 py-2"
      >
        <h2 id="plan-timeline" className="text-ink px-1 pt-1 text-lg font-semibold">
          {t.timeline}
        </h2>
        {plan.slots.length ? (
          <ol aria-labelledby="plan-timeline">{plan.slots.map((s) => row(s.id, slotLabel(s)))}</ol>
        ) : (
          <p className="text-muted px-1 py-4">{all.length ? t.noRoom : t.empty}</p>
        )}
      </section>

      {plan.overflow.length ? (
        <section
          aria-labelledby="plan-overflow"
          className="rounded-2xl border border-amber-300 bg-amber-50 px-3 py-2"
        >
          <h2 id="plan-overflow" className="text-ink px-1 pt-1 font-semibold">
            {t.overflowTitle}
          </h2>
          <p className="text-muted px-1 text-sm">{t.overflowHint}</p>
          <ul aria-labelledby="plan-overflow">{plan.overflow.map((id) => row(id, null))}</ul>
        </section>
      ) : null}

      {removed.length ? (
        <section aria-labelledby="plan-removed">
          <h2 id="plan-removed" className="text-ink mb-2 font-semibold">
            {t.removedTitle}
          </h2>
          <ul className="flex flex-wrap gap-2">
            {removed.map((id) => {
              const task = byId.get(id);
              return task ? (
                <li key={id}>
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => restore(id)}
                    aria-label={t.restore(task.title)}
                  >
                    {task.title}
                  </Button>
                </li>
              ) : null;
            })}
          </ul>
        </section>
      ) : null}

      <section aria-labelledby="plan-add">
        <h2 id="plan-add" className="text-ink mb-2 font-semibold">
          {t.addTitle}
        </h2>
        {remaining.length ? (
          <div className="flex flex-wrap items-end gap-2">
            <label className="flex min-w-0 flex-1 flex-col gap-1">
              <span className="text-sm font-medium">{t.addLabel}</span>
              <select
                className="border-line min-h-11 rounded-xl border bg-white px-3"
                value={pick || remaining[0].id}
                onChange={(e) => setPick(e.target.value)}
              >
                {remaining.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.title} · {e.itemName}
                  </option>
                ))}
              </select>
            </label>
            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                const id = pick || remaining[0].id;
                const task = remaining.find((e) => e.id === id);
                if (!task) return;
                setAdded((a) => [...a, task]);
                setOrder((o) => (touched ? [...o, task.id] : defaultPlanOrder([...all, task])));
                setPick("");
              }}
            >
              {t.addButton}
            </Button>
          </div>
        ) : (
          <p className="text-muted">{t.nothingLeft}</p>
        )}
      </section>

      <input type="hidden" name="plan" value={submission} />
      <label className="flex min-h-11 items-center gap-3">
        <input type="checkbox" name="remind10" className="accent-brand-700 size-5" />
        <span>{t.remind10}</span>
      </label>
      <div className="flex flex-wrap gap-3">
        <SubmitButton pending={pending} pendingText={t.saving} disabled={!plan.slots.length}>
          {t.save}
        </SubmitButton>
        <Link href="/today" className={buttonClasses("ghost")}>
          {t.back}
        </Link>
      </div>
    </form>
  );
}
