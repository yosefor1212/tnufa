"use client";

import Link from "next/link";
import { useOptimistic, useState, useTransition } from "react";
import { addDays, formatDate, formatShortDate, isOverdue } from "@/lib/dates";
import { haptic } from "@/lib/haptic";
import { he } from "@/lib/i18n/he";
import { CheckButton, FormMessage, cn, showToast } from "@/components/ui";
import { FocusIcon, TomorrowIcon } from "@/components/ui/icons";
import {
  TaskEditDialog,
  TaskMeta,
  TaskRowButton,
  URGENCY_TONE,
  UrgencyBar,
  postponeToTomorrow,
  setTaskDone,
  undoPostpone,
} from "@/features/tasks";
import { reorderToday } from "../actions";
import type { TodayEntry } from "../types";
import { lateMinutes } from "../next-up";
import { LateBadge } from "./LateBadge";
import { SwipeRow } from "./SwipeRow";
import { TaskActionSheet } from "./TaskActionSheet";

type Result = { error?: string } | undefined;

const ROW_ACTION =
  "text-muted hover:bg-surface hover:text-ink focus-visible:outline-brand-700 inline-flex min-h-11 min-w-12 flex-col items-center justify-center gap-0.5 rounded-xl px-1.5 text-xs font-medium focus-visible:outline-2 disabled:opacity-60 sm:flex-row sm:gap-1 sm:px-2 sm:text-sm print:hidden";

/**
 * One row of the today list: complete toggle, the task (a click opens editing), its item, and two
 * actions with words: focus on it, tomorrow (17ב). 17ו: swipe right = done, left = tomorrow, a
 * long press = all actions; done and tomorrow show a toast with "בטל".
 */
export function TodayTaskRow({
  entry,
  today,
  weekStart,
  nowMinutes,
  manual = null,
}: {
  /** Stage 2 part 4: the manual-order buttons (the whole open order and the neighbours in the group). */
  manual?: { order: string[]; upId: string | null; downId: string | null } | null;
  entry: TodayEntry;
  today: string;
  weekStart: number;
  /** 17ט: minutes since midnight now, for "באיחור". */
  nowMinutes: number;
}) {
  const { task } = entry;
  const lateBy = lateMinutes(task, today, nowMinutes);
  const [pending, startTransition] = useTransition();
  const [done, setDoneOptimistic] = useOptimistic(task.status === "done");
  const [result, setResult] = useState<Result>();
  const [editing, setEditing] = useState(false);
  const [menu, setMenu] = useState(false);
  const t = he.today;
  const s = t.swipe;
  const m = he.stage2.today;
  const move = (otherId: string | null) =>
    startTransition(async () => {
      if (!manual || !otherId) return;
      const next = [...manual.order];
      const a = next.indexOf(task.id);
      const b = next.indexOf(otherId);
      if (a < 0 || b < 0) return;
      [next[a], next[b]] = [next[b], next[a]];
      setResult(await reorderToday(next));
    });

  const toggleDone = (next: boolean, withUndo: boolean) =>
    startTransition(async () => {
      setDoneOptimistic(next);
      if (next) haptic();
      const r = await setTaskDone(task.id, next);
      setResult(r);
      if (!r?.error && withUndo && next) {
        showToast(`"${task.title}" ${s.doneToast}`, {
          label: s.undo,
          run: () => void setTaskDone(task.id, false).then(() => showToast(s.undone)),
        });
      }
    });
  const postpone = () =>
    startTransition(async () => {
      const before = task.scheduled_on;
      const r = await postponeToTomorrow(task.id);
      setResult(r);
      if (!r?.error) {
        showToast(`"${task.title}" ${s.postponedToast}`, {
          label: s.undo,
          run: () => void undoPostpone(task.id, before).then(() => showToast(s.undone)),
        });
      }
    });

  return (
    <SwipeRow
      enabled={!done && !pending}
      onDone={() => toggleDone(true, true)}
      onTomorrow={postpone}
      onMenu={() => setMenu(true)}
    >
      <div
        className={cn(
          "relative flex items-start gap-1 rounded-2xl border px-2 py-1",
          done ? "border-line bg-wash" : "border-line bg-white shadow-sm",
        )}
        aria-busy={pending}
      >
        {!done ? <UrgencyBar urgency={task.urgency} /> : null}
        <CheckButton
          checked={done}
          label={done ? he.tasks.reopen(task.title) : he.tasks.complete(task.title)}
          tone={task.urgency ? URGENCY_TONE[task.urgency] : null}
          disabled={pending}
          onClick={() => toggleDone(!done, false)}
        />
        <div className="min-w-0 flex-1">
          <TaskRowButton label={he.tasks.editLabel(task.title)} onClick={() => setEditing(true)}>
            <p className={cn("break-words", done ? "text-ink line-through" : "font-medium")}>
              {task.title}
            </p>
            {!done ? <TaskMeta task={task} today={today} /> : null}
          </TaskRowButton>
          <p className="text-muted flex flex-wrap items-center gap-x-3 px-1 text-sm">
            <Link
              href={`/items/${entry.itemId}`}
              className="hover:text-ink inline-flex min-h-11 items-center underline-offset-2 hover:underline"
            >
              {entry.itemName}
            </Link>
            {!done && lateBy !== null ? <LateBadge minutes={lateBy} /> : null}
            {entry.assigneeName ? <span>{t.assignee(entry.assigneeName)}</span> : null}
            {!done && entry.itemInFocus ? <span>{m.itemFocus}</span> : null}
            {!done && !entry.itemInFocus && entry.itemRank ? (
              <span>{m.itemRank(entry.itemRank)}</span>
            ) : null}
            {!done && task.due_on ? (
              isOverdue(task.due_on, today) ? (
                <span className="text-late font-medium">
                  {he.tasks.overdue(formatDate(task.due_on))}
                </span>
              ) : (
                <span>
                  {task.due_on === today
                    ? he.tasks.dueToday
                    : he.tasks.due(formatDate(task.due_on))}
                </span>
              )
            ) : null}
            {!done && entry.selectedOn < today ? (
              <span className="text-ink">
                {t.selectedOn(
                  formatShortDate(entry.selectedOn),
                  entry.selectedOn === addDays(today, -1),
                )}
              </span>
            ) : null}
          </p>
          <FormMessage message={result?.error} />
        </div>
        {!done && manual ? (
          <div className="flex shrink-0 items-center">
            <button
              type="button"
              aria-label={m.upLabel(task.title)}
              disabled={pending || !manual.upId}
              className={ROW_ACTION}
              onClick={() => move(manual.upId)}
            >
              <span aria-hidden="true">↑</span>
              <span>{m.up}</span>
            </button>
            <button
              type="button"
              aria-label={m.downLabel(task.title)}
              disabled={pending || !manual.downId}
              className={ROW_ACTION}
              onClick={() => move(manual.downId)}
            >
              <span aria-hidden="true">↓</span>
              <span>{m.down}</span>
            </button>
          </div>
        ) : null}
        {!done ? (
          <div className="flex shrink-0 items-center">
            <Link
              href={`/focus?item=${entry.itemId}`}
              aria-label={t.focusLabel(task.title)}
              className={ROW_ACTION}
            >
              <FocusIcon className="size-5" />
              <span>{t.focus}</span>
            </Link>
            <button
              type="button"
              aria-label={t.postponeLabel(task.title)}
              disabled={pending}
              className={ROW_ACTION}
              onClick={postpone}
            >
              <TomorrowIcon className="size-5" />
              <span>{t.postponeShort}</span>
            </button>
          </div>
        ) : null}
      </div>
      <TaskEditDialog
        task={task}
        today={today}
        weekStart={weekStart}
        open={editing}
        onClose={() => setEditing(false)}
      />
      {menu ? (
        <TaskActionSheet
          open
          onClose={() => setMenu(false)}
          taskId={task.id}
          title={task.title}
          itemId={entry.itemId}
          onEdit={() => setEditing(true)}
          onTomorrow={postpone}
        />
      ) : null}
    </SwipeRow>
  );
}
