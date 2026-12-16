"use client";

import { useRef, useState, type ReactNode } from "react";
import { he } from "@/lib/i18n/he";
import { cn } from "@/components/ui";
import { TomorrowIcon } from "@/components/ui/icons";

const THRESHOLD = 90;
const MAX = 140;
const LONG_PRESS_MS = 550;

/**
 * 17ו: a task row you can swipe (touch only, in addition to the buttons): right = done (green ✓),
 * left = tomorrow (amber, calendar). The word shows while swiping. A long press (or the context
 * menu key / right click) opens the actions sheet. Keyboard and screen readers use the row's
 * buttons and the edit dialog, which hold the same actions.
 */
export function SwipeRow({
  enabled,
  onDone,
  onTomorrow,
  onMenu,
  className,
  children,
}: {
  enabled: boolean;
  onDone: () => void;
  onTomorrow: () => void;
  onMenu: () => void;
  className?: string;
  children: ReactNode;
}) {
  const s = he.today.swipe;
  const [dx, setDx] = useState(0);
  const start = useRef<{ x: number; y: number; id: number } | null>(null);
  const mode = useRef<"idle" | "swipe" | "scroll">("idle");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const swallowClick = useRef(false);

  const clearTimer = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  };
  const reset = () => {
    clearTimer();
    start.current = null;
    mode.current = "idle";
    setDx(0);
  };

  return (
    <li
      className={cn("relative overflow-hidden rounded-2xl", className)}
      onContextMenu={(e) => {
        if (!enabled) return;
        e.preventDefault();
        onMenu();
      }}
      onClickCapture={(e) => {
        if (swallowClick.current) {
          swallowClick.current = false;
          e.preventDefault();
          e.stopPropagation();
        }
      }}
    >
      {enabled && dx !== 0 ? (
        <div aria-hidden="true" className="absolute inset-0 flex items-stretch">
          {dx > 0 ? (
            <span className="flex flex-1 items-center justify-end gap-2 bg-green-700 px-4 font-semibold text-white">
              <span className="text-xl">✓</span>
              {s.done}
            </span>
          ) : (
            <span className="flex flex-1 items-center justify-start gap-2 bg-amber-500 px-4 font-semibold text-black">
              <TomorrowIcon width={20} height={20} />
              {s.tomorrow}
            </span>
          )}
        </div>
      ) : null}
      <div
        className={cn("relative", dx === 0 && "motion-safe:transition-transform")}
        style={{ transform: dx ? `translateX(${dx}px)` : undefined, touchAction: "pan-y" }}
        onPointerDown={(e) => {
          if (!enabled || e.pointerType === "mouse") return;
          start.current = { x: e.clientX, y: e.clientY, id: e.pointerId };
          mode.current = "idle";
          clearTimer();
          timer.current = setTimeout(() => {
            if (mode.current !== "idle") return;
            swallowClick.current = true;
            reset();
            onMenu();
          }, LONG_PRESS_MS);
        }}
        onPointerMove={(e) => {
          const st = start.current;
          if (!st || st.id !== e.pointerId) return;
          const mx = e.clientX - st.x;
          const my = e.clientY - st.y;
          if (mode.current === "idle") {
            if (Math.abs(my) > 10 && Math.abs(my) > Math.abs(mx)) {
              mode.current = "scroll";
              clearTimer();
            } else if (Math.abs(mx) > 10) {
              mode.current = "swipe";
              clearTimer();
              try {
                e.currentTarget.setPointerCapture(e.pointerId);
              } catch {
                // a pointer the browser no longer tracks: the swipe still works
              }
            }
          }
          if (mode.current === "swipe") setDx(Math.max(-MAX, Math.min(MAX, mx)));
        }}
        onPointerUp={() => {
          const wasSwipe = mode.current === "swipe";
          const final = dx;
          reset();
          if (!wasSwipe) return;
          swallowClick.current = true;
          setTimeout(() => (swallowClick.current = false), 400);
          if (final >= THRESHOLD) onDone();
          else if (final <= -THRESHOLD) onTomorrow();
        }}
        onPointerCancel={reset}
      >
        {children}
      </div>
    </li>
  );
}
