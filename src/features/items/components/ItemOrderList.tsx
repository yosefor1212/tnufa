"use client";

import { useRef, useState, useTransition } from "react";
import { he } from "@/lib/i18n/he";
import { cn } from "@/components/ui";
import { ArrowDownIcon, ArrowUpIcon } from "@/components/ui/icons";
import { moveId } from "../importance";
import { reorderItems } from "../order-actions";

export type OrderRow = { id: string; name: string; type: "idea" | "business"; inFocus: boolean };

/**
 * The manual importance order (18): drag a row by its handle, or use the arrows (the accessible
 * way, also the easy one on a phone). Every change is saved at once.
 */
export function ItemOrderList({ rows }: { rows: OrderRow[] }) {
  const t = he.stage1.order;
  const [ids, setIds] = useState(rows.map((r) => r.id));
  const [dragging, setDragging] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [, startTransition] = useTransition();
  const listRef = useRef<HTMLUListElement>(null);
  const byId = new Map(rows.map((r) => [r.id, r]));

  const save = (next: string[]) => {
    setIds(next);
    startTransition(async () => {
      const r = await reorderItems(next);
      setMessage(r?.error ?? r?.success ?? "");
    });
  };
  const move = (id: string, to: number) => save(moveId(ids, id, to));

  /** Which row the pointer is over: the index to drop on. */
  const indexAt = (y: number) => {
    const els = [...(listRef.current?.querySelectorAll<HTMLElement>("[data-row]") ?? [])];
    const i = els.findIndex((el) => {
      const r = el.getBoundingClientRect();
      return y >= r.top && y <= r.bottom;
    });
    return i;
  };

  return (
    <div>
      <ul ref={listRef} aria-label={t.list} className="space-y-2">
        {ids.map((id, i) => {
          const row = byId.get(id)!;
          return (
            <li
              key={id}
              data-row
              data-item-id={id}
              className={cn(
                "border-line flex items-center gap-2 rounded-2xl border bg-white p-2 ps-3",
                dragging === id && "opacity-50",
              )}
            >
              <span aria-hidden="true" className="text-muted w-6 shrink-0 text-center tabular-nums">
                {i + 1}
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-semibold break-words">{row.name}</p>
                <p className="text-muted text-sm">
                  {he.items.types[row.type]}
                  {row.inFocus ? ` · ◎ ${he.stage1.focus.badge}` : ""}
                </p>
              </div>
              <button
                type="button"
                aria-label={`${t.drag}: ${row.name}`}
                data-icon-ok
                data-no-click-ok
                className="text-muted flex min-h-11 min-w-11 touch-none items-center justify-center rounded-xl text-xl select-none"
                onPointerDown={(e) => {
                  e.currentTarget.setPointerCapture(e.pointerId);
                  setDragging(id);
                }}
                onPointerMove={(e) => {
                  if (dragging !== id) return;
                  const to = indexAt(e.clientY);
                  if (to >= 0 && ids.indexOf(id) !== to) setIds((cur) => moveId(cur, id, to));
                }}
                onPointerUp={() => {
                  if (dragging === id) {
                    setDragging(null);
                    save(ids);
                  }
                }}
                onPointerCancel={() => setDragging(null)}
              >
                <span aria-hidden="true">⠿</span>
              </button>
              <div className="flex">
                <button
                  type="button"
                  disabled={i === 0}
                  aria-label={`${t.up}: ${row.name}`}
                  data-icon-ok
                  onClick={() => move(id, i - 1)}
                  className="flex min-h-11 min-w-11 items-center justify-center rounded-xl disabled:opacity-30"
                >
                  <ArrowUpIcon width={20} height={20} />
                </button>
                <button
                  type="button"
                  disabled={i === ids.length - 1}
                  aria-label={`${t.down}: ${row.name}`}
                  data-icon-ok
                  onClick={() => move(id, i + 1)}
                  className="flex min-h-11 min-w-11 items-center justify-center rounded-xl disabled:opacity-30"
                >
                  <ArrowDownIcon width={20} height={20} />
                </button>
              </div>
            </li>
          );
        })}
      </ul>
      <p role="status" className="text-muted mt-3 min-h-6 text-sm">
        {message}
      </p>
    </div>
  );
}
