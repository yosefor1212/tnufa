"use client";

import Link from "next/link";
import type { PointerEventHandler } from "react";
import { he } from "@/lib/i18n/he";
import { cn } from "@/components/ui";
import type { ItemStage } from "@/types/database";
import { canMoveStage, neighborStages } from "../board";
import type { ItemListEntry } from "../types";

/** One item on the stage board: name, badges, and buttons to the stage before / after (13ב). */
export function BoardCard({
  entry,
  dragging,
  onMove,
  ...pointer
}: {
  entry: ItemListEntry;
  dragging: boolean;
  onMove: (stage: ItemStage) => void;
  onPointerDown: PointerEventHandler;
  onPointerMove: PointerEventHandler;
  onPointerUp: PointerEventHandler;
  onPointerCancel: PointerEventHandler;
}) {
  const b = he.board;
  const { item } = entry;
  const editable = canMoveStage(entry);
  const { prev, next } = neighborStages(item.stage);
  const moveButton = (stage: ItemStage | null, arrow: "→" | "←") =>
    stage ? (
      <button
        type="button"
        onClick={() => onMove(stage)}
        aria-label={b.moveTo(he.items.stages[stage], item.name)}
        className="border-line hover:bg-surface focus-visible:outline-brand-600 inline-flex min-h-11 items-center gap-1 rounded-xl border px-2 text-sm focus-visible:outline-2"
      >
        {arrow === "→" ? <span aria-hidden="true">→</span> : null}
        {he.items.stages[stage]}
        {arrow === "←" ? <span aria-hidden="true">←</span> : null}
      </button>
    ) : null;

  return (
    <li
      {...pointer}
      data-item-id={item.id}
      className={cn(
        "border-line rounded-2xl border border-s-4 bg-white p-3 shadow-sm",
        item.type === "idea" ? "border-s-idea-600" : "border-s-brand-900",
        editable && "cursor-grab touch-none select-none",
        dragging && "opacity-40",
      )}
    >
      <Link
        href={`/items/${item.id}`}
        className="focus-visible:outline-brand-600 block min-h-11 font-semibold break-words hover:underline focus-visible:outline-2"
      >
        {item.name}
      </Link>
      <p className="text-muted mt-1 text-sm">
        {he.items.types[item.type]} · {he.items.tasksProgress(entry.doneCount, entry.totalCount)}
        {item.parked ? (
          <span className="font-medium text-indigo-800"> · {he.parking.badge}</span>
        ) : null}
        {item.is_paused ? (
          <span className="font-medium text-orange-800"> · {he.items.paused}</span>
        ) : null}
        {entry.isStuck ? (
          <span className="font-medium text-red-700"> · {he.items.stuck}</span>
        ) : null}
        {!editable ? <span> · {b.viewOnly}</span> : null}
      </p>
      {editable && (prev || next) ? (
        <div className="mt-2 flex flex-wrap gap-2">
          {moveButton(prev, "→")}
          {moveButton(next, "←")}
        </div>
      ) : null}
    </li>
  );
}
