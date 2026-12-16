"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { he } from "@/lib/i18n/he";
import { Button, Dialog, FormMessage, showToast } from "@/components/ui";
import { FocusIcon, TomorrowIcon } from "@/components/ui/icons";
import { MoveToItem, deleteTask } from "@/features/tasks";

const ACTION =
  "border-line text-ink hover:bg-surface focus-visible:outline-brand-700 flex min-h-12 w-full items-center gap-3 rounded-xl border bg-white px-4 text-start font-medium focus-visible:outline-2";

/**
 * 17ו: what a long press on a task opens: every action in words (edit, tomorrow, focus, move to
 * another item, delete). The same actions are on the row and in the edit dialog.
 */
export function TaskActionSheet({
  open,
  onClose,
  taskId,
  title,
  itemId,
  onEdit,
  onTomorrow,
}: {
  open: boolean;
  onClose: () => void;
  taskId: string;
  title: string;
  itemId: string;
  onEdit: () => void;
  onTomorrow: () => void;
}) {
  const s = he.today.swipe;
  const [moving, setMoving] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();
  const close = () => {
    setMoving(false);
    setConfirm(false);
    setError(undefined);
    onClose();
  };

  return (
    <Dialog open={open} onClose={close} title={s.sheetTitle} closeLabel={he.common.close}>
      <p className="mb-3 font-semibold break-words">{title}</p>
      <ul className="space-y-2 pb-2">
        <li>
          <button
            type="button"
            className={ACTION}
            onClick={() => {
              close();
              onEdit();
            }}
          >
            {s.edit}
          </button>
        </li>
        <li>
          <button
            type="button"
            className={ACTION}
            onClick={() => {
              close();
              onTomorrow();
            }}
          >
            <TomorrowIcon width={20} height={20} />
            {he.today.postpone}
          </button>
        </li>
        <li>
          <Link href={`/focus?item=${itemId}`} className={ACTION} onClick={close}>
            <FocusIcon width={20} height={20} />
            {s.focus}
          </Link>
        </li>
        <li>
          <button
            type="button"
            className={ACTION}
            aria-expanded={moving}
            onClick={() => setMoving((m) => !m)}
          >
            {he.tasks.move.title}
          </button>
          {moving ? (
            <div className="pt-2">
              <MoveToItem
                taskId={taskId}
                currentItemId={itemId}
                onMoved={() => {
                  close();
                  showToast(he.tasks.move.moved);
                }}
              />
            </div>
          ) : null}
        </li>
        <li>
          {confirm ? (
            <div className="space-y-2">
              <p>{he.tasks.deleteConfirm}</p>
              <Button
                variant="danger"
                className="w-full"
                disabled={pending}
                onClick={() =>
                  startTransition(async () => {
                    const r = await deleteTask(taskId);
                    if (r?.error) return setError(r.error);
                    close();
                    showToast(s.deleted);
                  })
                }
              >
                {pending ? he.common.saving : s.confirmDelete}
              </Button>
            </div>
          ) : (
            <button
              type="button"
              className={`${ACTION} text-red-700`}
              onClick={() => setConfirm(true)}
            >
              {s.delete}
            </button>
          )}
          <FormMessage message={error} />
        </li>
      </ul>
    </Dialog>
  );
}
