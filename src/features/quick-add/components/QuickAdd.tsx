"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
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
import { parseTaskText } from "@/lib/planning";
import { FreeTextPreview } from "./FreeTextPreview";
import { QuickChips } from "./QuickChips";
import { VoiceButton } from "./VoiceButton";
import { listEditableItems, quickAddIdea, quickAddTask, type TaskTarget } from "../actions";
import { LAST_ITEM_KEY, defaultItemFor, modeForPath, type QuickMode } from "../defaults";

type Mode = QuickMode;
type Saved = { text: string; itemId: string } | null;

function readLastItem(): string | null {
  try {
    return window.localStorage.getItem(LAST_ITEM_KEY);
  } catch {
    return null;
  }
}

function saveLastItem(id: string) {
  try {
    window.localStorage.setItem(LAST_ITEM_KEY, id);
  } catch {
    // private mode: nothing to remember
  }
}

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
  const [itemId, setItemId] = useState<string | null>(null);
  const [target, setTarget] = useState<TaskTarget | null>(null);
  const items = target?.items ?? null;
  const [smart, setSmart] = useState(true);
  // Where it was opened from and the last item used (17ב): the starting tab and item.
  const [origin, setOrigin] = useState({ path: "", last: null as string | null });
  const parsed = useMemo(
    () =>
      mode === "task" && smart && target
        ? parseTaskText(text, {
            today: target.today,
            // "כללי" is also an urgency word: the general item is never picked by its name.
            items: target.items.filter((i) => i.id !== target.generalId),
          })
        : null,
    [mode, smart, target, text],
  );
  const fallbackItem = target
    ? defaultItemFor(origin.path, target.items, target.generalId, origin.last)
    : "";
  // An item chosen in the list wins, then a name typed in the text, then the default.
  const chosenItem = itemId ?? (parsed?.itemId || fallbackItem);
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
  const openDialog = () => {
    const path = window.location.pathname;
    const next = modeForPath(path);
    setOrigin({ path, last: readLastItem() });
    setItemId(null);
    setOpen(true);
    setMode(next);
    setResult(undefined);
    // The item list is read again on every opening: items made since then are in it.
    setTarget(null);
    if (next === "task") startTransition(async () => setTarget(await listEditableItems()));
    requestAnimationFrame(() => inputRef.current?.focus());
  };
  const submit = (fd: FormData) =>
    startTransition(async () => {
      const r = mode === "idea" ? await quickAddIdea(text) : await quickAddTask(chosenItem, fd);
      if (r.error || r.fieldErrors || !r.itemId) {
        return setResult(r.error || r.fieldErrors ? r : { error: he.common.genericError });
      }
      if (mode === "task") saveLastItem(r.itemId);
      setSaved({ text: mode === "idea" ? q.ideaSaved : q.taskSaved, itemId: r.itemId });
      setText("");
      close();
    });

  const trigger =
    variant === "fab" ? (
      <button
        type="button"
        onClick={openDialog}
        aria-label={q.open}
        data-tour="quick-add"
        className="group text-brand-800 -mt-5 flex flex-col items-center gap-0.5 text-xs font-semibold print:hidden"
      >
        <span className="bg-brand-900 group-hover:bg-brand-800 flex size-13 items-center justify-center rounded-full text-white shadow-lg ring-4 ring-white">
          <PlusIcon width={28} height={28} />
        </span>
        <span>{q.fabLabel}</span>
      </button>
    ) : (
      <Button className="w-full" onClick={openDialog}>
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
                  "min-h-11 flex-1 rounded-lg text-base",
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
                  value={chosenItem}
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
            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={inputRef}
                id="quick-title"
                name="title"
                aria-invalid={errors["quick-title"] ? true : undefined}
                aria-describedby={describedBy(
                  "quick-title",
                  parsed ? "hint" : undefined,
                  errors["quick-title"],
                )}
                autoFocus
                value={text}
                onChange={(e) => setText(e.currentTarget.value)}
                placeholder={mode === "idea" ? q.ideaPlaceholder : q.taskPlaceholder}
                maxLength={mode === "idea" ? 120 : 200}
                enterKeyHint="done"
                required
                className={fieldClasses(errors["quick-title"], "min-w-0 flex-1")}
              />
              <VoiceButton base={text} onText={setText} />
            </div>
            <FieldError id="quick-title" error={errors["quick-title"]} />
          </div>
          {mode === "task" && target?.items.length ? (
            <QuickChips
              text={text}
              onText={(next) => {
                setSmart(true);
                setText(next);
              }}
              onPickItem={() => {
                const select = document.getElementById("quick-item") as HTMLSelectElement | null;
                select?.focus();
                try {
                  select?.showPicker();
                } catch {
                  // not supported: the focused list is enough
                }
              }}
            />
          ) : null}
          {mode === "task" && target?.items.length ? (
            <div className="space-y-2">
              <label className="flex min-h-11 items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  name="smart"
                  value="1"
                  checked={smart}
                  onChange={(e) => setSmart(e.currentTarget.checked)}
                  className="size-5"
                />
                {q.smart}
              </label>
              {parsed ? (
                <FreeTextPreview
                  parsed={parsed}
                  today={target.today}
                  itemName={
                    itemId === null && parsed.itemId
                      ? (target.items.find((i) => i.id === parsed.itemId)?.name ?? null)
                      : null
                  }
                />
              ) : null}
            </div>
          ) : null}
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
          {/* in reach of the thumb: stays at the bottom of the sheet while the form scrolls */}
          <div className="sticky -bottom-3 -mx-4 bg-white px-4 pt-2 pb-3">
            <Button
              type="submit"
              className="min-h-13 w-full text-lg"
              disabled={pending || !text.trim()}
            >
              {pending ? he.common.saving : q.save}
            </Button>
          </div>
        </form>
      </Dialog>

      {saved ? (
        <div
          role="status"
          className="bg-ink fixed inset-x-4 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-40 mx-auto flex max-w-sm items-center justify-between gap-3 rounded-xl px-4 py-3 text-white shadow-lg md:bottom-6 print:hidden"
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
