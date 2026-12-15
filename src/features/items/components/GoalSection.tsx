"use client";

import { useState, useTransition } from "react";
import { formatDate, toLocalDate, todayIn } from "@/lib/dates";
import { parseNumberInput } from "@/lib/forms";
import { he } from "@/lib/i18n/he";
import {
  Button,
  FormErrors,
  NumberField,
  ProgressBar,
  SubmitButton,
  TextField,
  useFormAction,
} from "@/components/ui";
import type { ItemRow } from "@/types/database";
import { clearGoal, updateGoal, updateGoalProgress } from "../actions";
import { formatGoalNumber, goalPace, goalStatus } from "../goals";

type Props = { item: ItemRow; canEdit: boolean; timeZone: string };

/** The item's measurable goal: text, optional numeric target with a progress bar, due date. */
export function GoalSection({ item, canEdit, timeZone }: Props) {
  const g = he.goals;
  const today = todayIn(timeZone);
  const goal = goalStatus(item, today);
  const pace = goal ? goalPace(goal, toLocalDate(item.created_at, timeZone), today) : null;
  const [editing, setEditing] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState(false);
  const [pending, startTransition] = useTransition();

  if (editing) return <GoalForm item={item} onCancel={() => setEditing(false)} />;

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
            <span className="flex items-center gap-2">
              {pace ? (
                <span
                  className={
                    pace === "good"
                      ? "bg-brand-100 text-brand-900 rounded-full px-2 font-semibold"
                      : "rounded-full bg-amber-100 px-2 font-semibold text-amber-900"
                  }
                >
                  {g.pace[pace]}
                </span>
              ) : null}
              {g.percent(goal.percent)}
            </span>
          </p>
        </div>
      ) : null}
      {goal.note ? <p className="break-words">{goal.note}</p> : null}
      {goal.reached ? <p className="text-brand-800 font-medium">{g.reached}</p> : null}
      {goal.dueOn ? (
        <p className={goal.overdue ? "font-medium text-red-700" : "text-muted"}>
          {goal.overdue ? g.overdue(formatDate(goal.dueOn)) : g.due(formatDate(goal.dueOn))}
        </p>
      ) : null}

      {canEdit && goal.target !== null ? (
        <ProgressForm
          key={`${goal.current}|${goal.note}`}
          itemId={item.id}
          current={goal.current}
          note={goal.note}
          suffix={g.currentOf(formatGoalNumber(goal.target), goal.unit)}
        />
      ) : null}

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

function GoalForm({ item, onCancel }: { item: ItemRow; onCancel: () => void }) {
  const g = he.goals;
  const { state, pending, onSubmit, ref } = useFormAction(updateGoal.bind(null, item.id));
  const errors = state?.fieldErrors ?? {};
  // "Where are we now" shows the target and unit beside it, as they're typed.
  const [target, setTarget] = useState(item.goal_target == null ? "" : String(item.goal_target));
  const [unit, setUnit] = useState(item.goal_unit ?? "");
  const parsedTarget = parseNumberInput(target);
  const suffix =
    parsedTarget.ok && parsedTarget.value
      ? g.currentOf(formatGoalNumber(parsedTarget.value), unit.trim())
      : null;

  return (
    <form ref={ref} onSubmit={onSubmit} className="space-y-4" noValidate>
      <FormErrors result={state} />
      <TextField
        id="goal_text"
        label={g.text}
        hint={g.textHint}
        defaultValue={item.goal_text ?? ""}
        maxLength={300}
        required
        error={errors.goal_text}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <NumberField
          id="goal_target"
          label={g.target}
          defaultValue={item.goal_target}
          onValueChange={setTarget}
          error={errors.goal_target}
        />
        <TextField
          id="goal_unit"
          label={g.unit}
          hint={g.unitHint}
          maxLength={30}
          value={unit}
          onChange={(e) => setUnit(e.currentTarget.value)}
        />
      </div>
      <NumberField
        id="goal_current"
        label={g.current}
        hint={g.currentHint}
        defaultValue={item.goal_current}
        suffix={suffix}
        error={errors.goal_current}
      />
      <TextField
        id="goal_note"
        label={g.note}
        hint={g.noteHint}
        maxLength={200}
        defaultValue={item.goal_note ?? ""}
      />
      <TextField
        id="goal_due_on"
        label={g.dueOn}
        type="date"
        defaultValue={item.goal_due_on ?? ""}
        error={errors.goal_due_on}
      />
      <div className="flex flex-wrap gap-2">
        <SubmitButton pending={pending}>{he.common.save}</SubmitButton>
        <Button variant="secondary" onClick={onCancel}>
          {he.common.cancel}
        </Button>
      </div>
    </form>
  );
}

function ProgressForm({
  itemId,
  current,
  note,
  suffix,
}: {
  itemId: string;
  current: number;
  note: string | null;
  suffix: string;
}) {
  const g = he.goals;
  const { state, pending, onSubmit, ref } = useFormAction(updateGoalProgress.bind(null, itemId));
  const errors = state?.fieldErrors ?? {};
  return (
    <form ref={ref} onSubmit={onSubmit} className="space-y-3" noValidate>
      <FormErrors result={state} />
      <NumberField
        id="goal_progress"
        name="goal_current"
        label={g.updateProgress}
        defaultValue={current}
        suffix={suffix}
        error={errors.goal_progress}
      />
      <TextField
        id="goal_progress_note"
        name="goal_note"
        label={g.note}
        hint={g.noteHint}
        maxLength={200}
        defaultValue={note ?? ""}
      />
      <SubmitButton pending={pending}>{he.common.save}</SubmitButton>
    </form>
  );
}
