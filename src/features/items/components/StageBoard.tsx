"use client";

import Link from "next/link";
import { useOptimistic, useRef, useState, useTransition, type PointerEvent } from "react";
import { he } from "@/lib/i18n/he";
import { EmptyState, FormMessage, PageHeader, buttonClasses, cn } from "@/components/ui";
import type { ItemStage } from "@/types/database";
import { setItemStage } from "../actions";
import { boardColumns, canMoveStage } from "../board";
import { ITEM_STAGES } from "../filters";
import type { ItemListEntry } from "../types";
import { BoardCard } from "./BoardCard";

type Drag = { entry: ItemListEntry; x: number; y: number; target: ItemStage | null };

function stageAt(x: number, y: number): ItemStage | null {
  const value = document.elementFromPoint(x, y)?.closest<HTMLElement>("[data-stage]")
    ?.dataset.stage;
  return ITEM_STAGES.find((s) => s === value) ?? null;
}

/**
 * Columns by stage (13ב). Dragging a card (mouse or finger) moves it to another stage; the stage
 * buttons on every card do the same for the keyboard and screen readers.
 */
export function StageBoard({ entries }: { entries: ItemListEntry[] }) {
  const b = he.board;
  const [message, setMessage] = useState<{ text: string; error: boolean } | null>(null);
  const [drag, setDrag] = useState<Drag | null>(null);
  const start = useRef<{ x: number; y: number; entry: ItemListEntry } | null>(null);
  const [, startTransition] = useTransition();
  const [shown, applyMove] = useOptimistic(
    entries,
    (list: ItemListEntry[], m: { id: string; stage: ItemStage }) =>
      list.map((e) => (e.item.id === m.id ? { ...e, item: { ...e.item, stage: m.stage } } : e)),
  );

  const move = (entry: ItemListEntry, stage: ItemStage) => {
    if (stage === entry.item.stage) return;
    startTransition(async () => {
      applyMove({ id: entry.item.id, stage });
      const result = await setItemStage(entry.item.id, stage);
      setMessage(
        result?.error
          ? { text: result.error, error: true }
          : { text: b.moved(entry.item.name, he.items.stages[stage]), error: false },
      );
    });
  };

  const pointer = (entry: ItemListEntry) => ({
    onPointerDown: (e: PointerEvent) => {
      if (e.button !== 0 || !canMoveStage(entry)) return;
      if ((e.target as HTMLElement).closest("button")) return;
      start.current = { x: e.clientX, y: e.clientY, entry };
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    },
    onPointerMove: (e: PointerEvent) => {
      const s0 = start.current;
      if (!s0 || (!drag && Math.hypot(e.clientX - s0.x, e.clientY - s0.y) < 8)) return;
      setDrag({
        entry: s0.entry,
        x: e.clientX,
        y: e.clientY,
        target: stageAt(e.clientX, e.clientY),
      });
    },
    onPointerUp: () => {
      const d = drag;
      start.current = null;
      setDrag(null);
      if (d?.target) move(d.entry, d.target);
    },
    onPointerCancel: () => {
      start.current = null;
      setDrag(null);
    },
  });

  const columns = boardColumns(shown);
  return (
    <>
      <PageHeader
        accent="idea"
        title={b.title}
        actions={
          <Link href="/items" className={buttonClasses("secondary")}>
            {b.listLink}
          </Link>
        }
      />
      <p className="text-muted mb-3 text-sm">{b.intro}</p>
      <div aria-live="polite" className="mb-3">
        {message ? (
          <FormMessage message={message.text} tone={message.error ? "error" : "success"} />
        ) : null}
      </div>
      {entries.length === 0 ? (
        <EmptyState
          title={b.noItemsTitle}
          body={b.noItems}
          action={
            <Link href="/items" className={buttonClasses("primary")}>
              {b.noItemsAction}
            </Link>
          }
        />
      ) : null}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:ms-[calc((100%-var(--board-w))/2)] lg:w-(--board-w) lg:grid-cols-4 lg:[--board-w:max(100%,min(90rem,calc(100vw-21rem)))]">
        {columns.map(({ stage, entries: list }) => (
          <section
            key={stage}
            data-stage={stage}
            aria-labelledby={`stage-${stage}`}
            className={cn(
              "bg-surface min-w-0 rounded-3xl p-3 transition-colors",
              drag?.target === stage && "bg-brand-100 ring-brand-600 ring-2",
            )}
          >
            <h2 id={`stage-${stage}`} className="mb-2 px-1 font-semibold">
              {he.items.stages[stage]}{" "}
              <span className="text-muted font-normal">({list.length})</span>
            </h2>
            {list.length ? (
              <ul
                className="space-y-2"
                aria-label={b.columnLabel(he.items.stages[stage], list.length)}
              >
                {list.map((entry) => (
                  <BoardCard
                    key={entry.item.id}
                    entry={entry}
                    dragging={drag?.entry.item.id === entry.item.id}
                    onMove={(s) => move(entry, s)}
                    {...pointer(entry)}
                  />
                ))}
              </ul>
            ) : (
              <p className="text-muted px-1 py-4 text-sm">{b.empty}</p>
            )}
          </section>
        ))}
      </div>
      {drag ? (
        <div
          aria-hidden="true"
          className="border-brand-700 pointer-events-none fixed z-50 max-w-56 truncate rounded-2xl border-2 bg-white px-3 py-2 font-semibold shadow-lg"
          style={{ left: drag.x + 8, top: drag.y + 8 }}
        >
          {drag.entry.item.name}
        </div>
      ) : null}
    </>
  );
}
