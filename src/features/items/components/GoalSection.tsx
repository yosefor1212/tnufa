"use client";

import { useActionState, useState, useTransition } from "react";
import { formatDate, todayIn } from "@/lib/dates";
import { he } from "@/lib/i18n/he";
import { Button, FormMessage, ProgressBar, SubmitButton, TextField } from "@/components/ui";
import type { ItemRow } from "@/types/database";
import { clearGoal, updateGoal, updateGoalProgress } from "../actions";
import { formatGoalNumber, goalStatus } from "../goals";

type Props = { item: ItemRow; canEdit: boolean; timeZone: string };

/** The item's measurable goal: text, optional numeric target with a progress bar, due date. */
export function GoalSection({ item, canEdit, timeZone }: Props) {
  const g = he.goals;
  const goal = goalStatus(item, todayIn(timeZone));
  const [editing, setEditing] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState(false);
  const [state, action] = useActionState(updateGoal.bind(null, item.id), undefined);
  const [progressState, progressAction] = useActionState(
    updateGoalProgress.bind(null, item.id),
    undefined,
  );
  const [pending, startTransition] = useTransition();

  if (editing) {
    return (
      <form action={action} className="space-y-4">
        <TextField
          id="goal_text"
          label={g.text}
          hint={g.textHint}
          defaultValue={item.goal_text ?? ""}
          maxLength={300}
          required
        />
        <div className="grid gap-4 sm:grid-cols-3">
          <TextField
            id="goal_target"
            label={g.target}
            inputMode="decimal"
            defaultValue={item.goal_target ?? ""}
          />
          <TextField
            id="goal_unit"
            label={g.unit}
            hint={g.unitHint}
            maxLength={30}
            defaultValue={item.goal_unit ?? ""}
          />
          <TextField
            id="goal_current"
            label={g.current}
            inputMode="decimal"
            defaultValue={item.goal_current ?? ""}
          />
        </div>
        <TextField
          id="goal_due_on"
          label={g.dueOn}
          type="date"
          defaultValue={item.goal_due_on ?? ""}
        />
        <FormMessage message={state?.error} />
        <div className="flex flex-wrap gap-2">
          <SubmitButton>{he.common.save}</SubmitButton>
          <Button variant="secondary" onClick={() => setEditing(false)}>
            {he.common.cancel}
          </Button>
        </div>
      </form>
    );
  }

  if (!goal) {
    return (
      <div className="space-y-3">
        <p className="text-muted">{g.empty}</p>
        {canEdit ? (
          <Button variant="secondary" onClick={() => setEditing(true)}>
            {g.add}
          </Button>
        ) : null}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <p className="text-lg font-medium break-words">{goal.text}</p>
      {goal.percent !== null && goal.target !== null ? (
        <div className="space-y-1">
          <ProgressBar
            value={goal.percent}
            label={g.progressLabel}
            tone={goal.overdue ? "danger" : "brand"}
          />
          <p className="text-muted flex flex-wrap justify-between gap-2 text-sm">
            <span>
              {g.progress(formatGoalNumber(goal.current), formatGoalNumber(goal.target), goal.unit)}
            </span>
            <span>{g.percent(goal.percent)}</span>
          </p>
        </div>
      ) : null}
      {goal.reached ? <p className="text-brand-800 font-medium">{g.reached}</p> : null}
      {goal.dueOn ? (
        <p className={goal.overdue ? "font-medium text-red-700" : "text-muted"}>
          {goal.overdue ? g.overdue(formatDate(goal.dueOn)) : g.due(formatDate(goal.dueOn))}
        </p>
      ) : null}

      {canEdit && goal.target !== null ? (
        <form action={progressAction} className="flex items-end gap-2">
          <div className="min-w-0 flex-1">
            <TextField
              id="goal_progress"
              name="goal_current"
              label={g.updateProgress}
              inputMode="decimal"
              defaultValue={goal.current}
              key={goal.current}
            />
          </div>
          <SubmitButton>{he.common.save}</SubmitButton>
        </form>
      ) : null}
      <FormMessage message={progressState?.error} />

      {canEdit ? (
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" onClick={() => setEditing(true)}>
            {g.edit}
          </Button>
          {confirmRemove ? (
            <>
              <span>{g.removeConfirm}</span>
              <Button
                variant="danger"
                disabled={pending}
                onClick={() => startTransition(async () => void (await clearGoal(item.id)))}
              >
                {he.tasks.deleteYes}
              </Button>
            </>
          ) : (
            <Button variant="ghost" className="text-red-700" onClick={() => setConfirmRemove(true)}>
              {g.remove}
            </Button>
          )}
        </div>
      ) : null}
    </div>
  );
}
