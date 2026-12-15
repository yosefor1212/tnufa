"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import { he } from "@/lib/i18n/he";
import {
  Button,
  Dialog,
  FieldError,
  FormErrors,
  cn,
  describedBy,
  fieldClasses,
} from "@/components/ui";
import type { FormResult } from "@/lib/forms";
import { PlusIcon } from "@/components/ui/icons";
import { TaskPlanFields } from "@/features/tasks";
import { listEditableItems, quickAddIdea, quickAddTask, type TaskTarget } from "../actions";

type Mode = "idea" | "task";
type Saved = { text: string; itemId: string } | null;

/**
 * The "+" button on every screen: a floating button on mobile (`fab`) or a
 * side-menu button on desktop (`sidebar`). Saves a new idea with one field and
 * Enter; a second tab adds a task to an existing item.
 */
export function QuickAdd({ variant }: { variant: "fab" | "sidebar" }) {
  const q = he.quickAdd;
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<Mode>("idea");
  const [text, setText] = useState("");
  const [itemId, setItemId] = useState("");
  const [target, setTarget] = useState<TaskTarget | null>(null);
  const items = target?.items ?? null;
  const [result, setResult] = useState<FormResult>();
  const formRef = useRef<HTMLFormElement>(null);
  const errors = result?.fieldErrors ?? {};
  // After an error, focus the first field to fix (what was typed stays: the fields are controlled).
  useEffect(() => {
    formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [result]);
  const [saved, setSaved] = useState<Saved>(null);
  const [pending, startTransition] = useTransition();
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!saved) return;
    const timer = setTimeout(() => setSaved(null), 5000);
    return () => clearTimeout(timer);
  }, [saved]);

  const close = () => {
    setOpen(false);
    setResult(undefined);
  };
  const switchMode = (next: Mode) => {
    setMode(next);
    setResult(undefined);
    if (next === "task" && target === null) {
      startTransition(async () => setTarget(await listEditableItems()));
    }
    requestAnimationFrame(() => inputRef.current?.focus());
  };
  const submit = (fd: FormData) =>
    startTransition(async () => {
      const r = mode === "idea" ? await quickAddIdea(text) : await quickAddTask(itemId, fd);
      if (r.error || r.fieldErrors || !r.itemId) {
        return setResult(r.error || r.fieldErrors ? r : { error: he.common.genericError });
      }
      setSaved({ text: mode === "idea" ? q.ideaSaved : q.taskSaved, itemId: r.itemId });
      setText("");
      close();
    });

  const trigger =
    variant === "fab" ? (
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={q.open}
        data-tour="quick-add"
        className="bg-brand-700 hover:bg-brand-800 fixed bottom-[calc(4.5rem+env(safe-area-inset-bottom))] left-4 z-30 flex size-14 items-center justify-center rounded-full text-white shadow-lg md:hidden print:hidden"
      >
        <PlusIcon width={28} height={28} />
      </button>
    ) : (
      <Button className="w-full" onClick={() => setOpen(true)}>
        <PlusIcon width={20} height={20} />
        {q.open}
      </Button>
    );

  return (
    <>
      {trigger}
      <Dialog open={open} onClose={close} title={q.title} closeLabel={q.close}>
        <form
          ref={formRef}
          noValidate
          className="space-y-4 pb-2"
          onSubmit={(e) => {
            e.preventDefault();
            submit(new FormData(e.currentTarget));
          }}
          aria-busy={pending}
        >
          <div role="tablist" aria-label={q.modesLabel} className="bg-surface flex rounded-xl p-1">
            {(["idea", "task"] as const).map((m) => (
              <button
                key={m}
                type="button"
                role="tab"
                aria-selected={mode === m}
                onClick={() => switchMode(m)}
                className={cn(
                  "min-h-10 flex-1 rounded-lg text-base",
                  mode === m ? "bg-white font-semibold shadow-sm" : "text-muted",
                )}
              >
                {m === "idea" ? q.ideaTab : q.taskTab}
              </button>
            ))}
          </div>

          {mode === "task" ? (
            items && !items.length ? (
              <p className="text-muted">{q.noItems}</p>
            ) : (
              <div className="space-y-1">
                <label htmlFor="quick-item" className="block text-sm font-medium">
                  {q.itemLabel}
                </label>
                <select
                  id="quick-item"
                  value={itemId}
                  onChange={(e) => setItemId(e.currentTarget.value)}
                  required
                  aria-invalid={errors["quick-item"] ? true : undefined}
                  aria-describedby={describedBy("quick-item", undefined, errors["quick-item"])}
                  className={fieldClasses(errors["quick-item"])}
                >
                  <option value="">{q.chooseItem}</option>
                  {(items ?? []).map((i) => (
                    <option key={i.id} value={i.id}>
                      {i.name}
                    </option>
                  ))}
                </select>
                <FieldError id="quick-item" error={errors["quick-item"]} />
              </div>
            )
          ) : null}

          <div className="space-y-1">
            <label htmlFor="quick-title" className="block text-sm font-medium">
              {mode === "idea" ? q.ideaLabel : q.taskLabel}
            </label>
            <input
              ref={inputRef}
              id="quick-title"
              name="title"
              aria-invalid={errors["quick-title"] ? true : undefined}
              aria-describedby={describedBy("quick-title", undefined, errors["quick-title"])}
              autoFocus
              value={text}
              onChange={(e) => setText(e.currentTarget.value)}
              placeholder={mode === "idea" ? q.ideaPlaceholder : ""}
              maxLength={mode === "idea" ? 120 : 200}
              enterKeyHint="done"
              required
              className={fieldClasses(errors["quick-title"])}
            />
            <FieldError id="quick-title" error={errors["quick-title"]} />
          </div>
          {mode === "task" && target?.items.length ? (
            <details>
              <summary className="text-brand-700 inline-flex min-h-11 cursor-pointer items-center font-medium">
                {he.planning.moreOptions}
              </summary>
              <div className="pt-2">
                <TaskPlanFields today={target.today} weekStart={target.weekStart} />
              </div>
            </details>
          ) : null}
          <FormErrors result={result} />
          <Button type="submit" className="w-full" disabled={pending || !text.trim()}>
            {pending ? he.common.saving : q.save}
          </Button>
        </form>
      </Dialog>

      {saved ? (
        <div
          role="status"
          className="bg-ink fixed inset-x-4 bottom-[calc(8.5rem+env(safe-area-inset-bottom))] z-40 mx-auto flex max-w-sm items-center justify-between gap-3 rounded-xl px-4 py-3 text-white shadow-lg md:bottom-6 print:hidden"
        >
          <span>{saved.text}</span>
          <Link
            href={`/items/${saved.itemId}`}
            onClick={() => setSaved(null)}
            className="font-semibold underline underline-offset-2"
          >
            {q.openIt}
          </Link>
        </div>
      ) : null}
    </>
  );
}
