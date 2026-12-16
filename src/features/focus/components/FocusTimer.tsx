"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { he } from "@/lib/i18n/he";
import { Button, FormMessage, cn } from "@/components/ui";
import { saveFocusSession } from "../actions";
import {
  BREAK_MINUTES,
  canExtend,
  clock,
  extendFocus,
  minutesSpent,
  parseRunning,
  secondsLeft,
  type RunningFocus,
} from "../logic";
import { onRunningChange, readLast, readRunningRaw, saveLast, setRunning } from "../store";
import type { FocusItem } from "../queries";
import { FocusPicker } from "./FocusPicker";

type Message = { text: string; error: boolean };

/** The clock, read only in event handlers and timers. */
const nowMs = () => Date.now();

/**
 * "טיימר ריכוז" (14א, 17ז). The running timer lives on the device (localStorage), so it keeps
 * going across pages and reloads; when time is up it saves itself, even after coming back later.
 * Any length from 5 to 180 minutes, the last choice remembered, +5 minutes while running, and a
 * 5-minute break offered at the end (a break is never saved).
 */
export function FocusTimer({
  items,
  defaultItemId,
}: {
  items: FocusItem[];
  defaultItemId: string | null;
}) {
  const f = he.focus;
  const router = useRouter();
  const raw = useSyncExternalStore(onRunningChange, readRunningRaw, () => null);
  const running = parseRunning(raw);
  const [now, setNow] = useState(() => Date.now());
  const [itemId, setItemId] = useState(defaultItemId ?? "");
  const [message, setMessage] = useState<Message | null>(null);
  const last = useSyncExternalStore(onRunningChange, readLast, () => null);
  /** After a focus round ends: offer a break. */
  const [offerBreak, setOfferBreak] = useState(false);
  const saving = useRef(false);

  const finish = async (r: RunningFocus, minutes: number) => {
    if (saving.current) return;
    saving.current = true;
    setRunning(null);
    if (r.kind === "break") {
      setMessage({ text: f.breakOver, error: false });
    } else if (minutes < 1) {
      setMessage({ text: f.tooShort, error: false });
    } else {
      const result = await saveFocusSession({
        startedAt: r.startedAt,
        minutes,
        itemId: r.itemId,
      });
      setMessage(
        result.ok
          ? { text: f.saved(minutes, r.itemName), error: false }
          : { text: result.error, error: true },
      );
      setOfferBreak(result.ok);
      if (result.ok) router.refresh();
    }
    saving.current = false;
  };

  useEffect(() => {
    if (!running) return;
    const tick = () => {
      const t = nowMs();
      setNow(t);
      if (secondsLeft(running, t) === 0) void finish(running, running.minutes);
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- restart only when the timer changes
  }, [raw]);

  const start = (minutes: number) => {
    const item = items.find((i) => i.id === itemId) ?? null;
    saveLast(minutes);
    setOfferBreak(false);
    setMessage({ text: f.started(minutes), error: false });
    setRunning({
      startedAt: nowMs(),
      minutes,
      itemId: item?.id ?? null,
      itemName: item?.name ?? null,
      kind: "focus",
    });
  };

  const startBreak = () => {
    setOfferBreak(false);
    setMessage({ text: f.breakStarted, error: false });
    setRunning({
      startedAt: nowMs(),
      minutes: BREAK_MINUTES,
      itemId: null,
      itemName: null,
      kind: "break",
    });
  };

  if (running) {
    const isBreak = running.kind === "break";
    const left = secondsLeft(running, now);
    const progress = 1 - left / (running.minutes * 60);
    return (
      <div className="space-y-4">
        <div
          className={cn(
            "tnufa-hero rounded-3xl p-6 text-center text-white",
            isBreak ? "bg-idea-600" : "bg-brand-900",
          )}
        >
          {isBreak ? (
            <p className="font-medium">{f.breakTitle}</p>
          ) : running.itemName ? (
            <p className="font-medium">{f.on(running.itemName)}</p>
          ) : null}
          <p className="sr-only">{f.remaining}</p>
          <p
            role="timer"
            aria-live="off"
            className="my-2 text-6xl font-bold tabular-nums"
            dir="ltr"
          >
            {clock(left)}
          </p>
          <div
            className="mx-auto h-2 max-w-xs overflow-hidden rounded-full bg-white/20"
            aria-hidden="true"
          >
            <div className="bg-lime h-full" style={{ width: `${Math.round(progress * 100)}%` }} />
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {isBreak ? (
            <Button onClick={() => void finish(running, 0)}>{f.another}</Button>
          ) : (
            <>
              <Button onClick={() => void finish(running, minutesSpent(running, nowMs()))}>
                {f.finishNow}
              </Button>
              {canExtend(running) ? (
                <Button
                  variant="secondary"
                  onClick={() => {
                    const next = extendFocus(running);
                    setRunning(next);
                    setMessage({ text: f.extended(next.minutes), error: false });
                  }}
                >
                  {f.extend}
                </Button>
              ) : null}
              <Button
                variant="secondary"
                onClick={() => {
                  setRunning(null);
                  setMessage({ text: f.cancelled, error: false });
                }}
              >
                {f.cancel}
              </Button>
            </>
          )}
        </div>
        <Live message={message} />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {offerBreak ? (
        <div className="flex flex-wrap gap-2 rounded-2xl bg-sky-50 p-3">
          <Button onClick={startBreak}>{f.breakStart}</Button>
          <Button variant="secondary" onClick={() => setOfferBreak(false)}>
            {f.breakSkip}
          </Button>
        </div>
      ) : null}
      <div>
        <label htmlFor="focus-item" className="mb-1 block font-medium">
          {f.item}
        </label>
        <select
          id="focus-item"
          value={itemId}
          onChange={(e) => setItemId(e.target.value)}
          className="border-line focus-visible:outline-brand-600 min-h-11 w-full max-w-md rounded-xl border bg-white px-3 text-base"
        >
          <option value="">{f.noItem}</option>
          {items.map((i) => (
            <option key={i.id} value={i.id}>
              {i.name}
            </option>
          ))}
        </select>
      </div>
      <FocusPicker key={last ?? "none"} last={last} onStart={start} />
      <Live message={message} />
    </div>
  );
}

function Live({ message }: { message: Message | null }) {
  return (
    <div aria-live="polite" className={cn(!message && "sr-only")}>
      {message ? (
        <FormMessage message={message.text} tone={message.error ? "error" : "success"} />
      ) : null}
    </div>
  );
}
