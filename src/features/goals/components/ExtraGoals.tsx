"use client";

import { useState, useTransition } from "react";
import { formatDate } from "@/lib/dates";
import { he } from "@/lib/i18n/he";
import { Button, FormMessage, ProgressBar, TextField } from "@/components/ui";
import type { ItemGoalRow } from "@/types/database";
import { addGoal, deleteExtraGoal, updateExtraGoalProgress } from "../actions";

const g = he.stage2.goals;
const fmt = (n: number) => n.toLocaleString("he-IL", { maximumFractionDigits: 2 });

function GoalRow({ goal, canEdit }: { goal: ItemGoalRow; canEdit: boolean }) {
  const [value, setValue] = useState(String(goal.current));
  const [message, setMessage] = useState<string>();
  const [pending, startTransition] = useTransition();
  const percent = goal.target
    ? Math.min(100, Math.round((goal.current / goal.target) * 100))
    : null;
  const run = (fn: () => Promise<{ error?: string } | undefined>) =>
    startTransition(async () => setMessage((await fn())?.error));

  return (
    <li className="border-line space-y-2 border-b py-3 last:border-b-0">
      <p className="font-medium break-words">{goal.title}</p>
      {percent !== null && goal.target ? (
        <>
          <ProgressBar value={percent} label={goal.title} tone="brand" />
          <p className="text-muted text-sm">
            {g.progress(fmt(goal.current), fmt(goal.target), goal.unit ?? "")}
            {goal.reached_at ? ` · ${g.reached}` : ""}
          </p>
        </>
      ) : null}
      {goal.due_on ? (
        <p className="text-muted text-sm">
          {g.dueLabel}: <bdi dir="ltr">{formatDate(goal.due_on)}</bdi>
        </p>
      ) : null}
      {canEdit ? (
        <form
          className="flex flex-wrap items-end gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            run(() => updateExtraGoalProgress(goal.id, value));
          }}
        >
          {goal.target ? (
            <div className="w-32">
              <TextField
                id={`goal-current-${goal.id}`}
                label={g.currentLabel(goal.title)}
                inputMode="decimal"
                value={value}
                onChange={(e) => setValue(e.currentTarget.value)}
              />
            </div>
          ) : null}
          {goal.target ? (
            <Button type="submit" variant="secondary" disabled={pending}>
              {g.update}
            </Button>
          ) : null}
          <Button
            variant="ghost"
            aria-label={g.removeLabel(goal.title)}
            disabled={pending}
            onClick={() => run(() => deleteExtraGoal(goal.id))}
          >
            {g.remove}
          </Button>
        </form>
      ) : null}
      <FormMessage message={message} />
    </li>
  );
}

/** Extra measurable goals of an item (stage 2 part 2), under the main goal. */
export function ExtraGoals({
  itemId,
  goals,
  canEdit,
}: {
  itemId: string;
  goals: ItemGoalRow[];
  canEdit: boolean;
}) {
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState({ title: "", target: "", unit: "", dueOn: "" });
  const [message, setMessage] = useState<string>();
  const [pending, startTransition] = useTransition();
  const set = (k: keyof typeof form) => (e: { currentTarget: { value: string } }) => {
    const value = e.currentTarget.value;
    setForm((f) => ({ ...f, [k]: value }));
  };

  return (
    <div className="space-y-3">
      <p className="text-muted text-sm">{g.hint}</p>
      {goals.length ? (
        <ul aria-label={g.section}>
          {goals.map((goal) => (
            <GoalRow key={`${goal.id}-${goal.current}`} goal={goal} canEdit={canEdit} />
          ))}
        </ul>
      ) : (
        <p className="text-muted">{g.empty}</p>
      )}
      {canEdit ? (
        adding ? (
          <form
            className="space-y-2"
            onSubmit={(e) => {
              e.preventDefault();
              startTransition(async () => {
                const r = await addGoal(itemId, form);
                setMessage(r?.error);
                if (!r?.error) {
                  setForm({ title: "", target: "", unit: "", dueOn: "" });
                  setAdding(false);
                }
              });
            }}
          >
            <TextField
              id="extra-goal-title"
              label={g.titleLabel}
              value={form.title}
              maxLength={200}
              onChange={set("title")}
            />
            <TextField
              id="extra-goal-target"
              label={g.targetLabel}
              inputMode="decimal"
              value={form.target}
              onChange={set("target")}
            />
            <TextField
              id="extra-goal-unit"
              label={g.unitLabel}
              value={form.unit}
              maxLength={30}
              onChange={set("unit")}
            />
            <label className="block space-y-1">
              <span className="text-sm font-medium">{g.dueLabel}</span>
              <input
                type="date"
                value={form.dueOn}
                onChange={set("dueOn")}
                className="border-line block min-h-11 w-full rounded-xl border bg-white px-3 text-base"
              />
            </label>
            <div className="flex gap-2">
              <Button type="submit" disabled={pending}>
                {g.save}
              </Button>
              <Button variant="secondary" onClick={() => setAdding(false)}>
                {he.common.cancel}
              </Button>
            </div>
          </form>
        ) : (
          <Button variant="secondary" onClick={() => setAdding(true)}>
            {g.add}
          </Button>
        )
      ) : null}
      <FormMessage message={message} />
    </div>
  );
}
