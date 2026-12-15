"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { he } from "@/lib/i18n/he";
import { Button, FormMessage, cn } from "@/components/ui";
import { saveFocusSession } from "../actions";
import {
  FOCUS_LENGTHS,
  clock,
  minutesSpent,
  parseRunning,
  secondsLeft,
  type RunningFocus,
} from "../logic";
import { onRunningChange, readRunningRaw, setRunning } from "../store";
import type { FocusItem } from "../queries";

type Message = { text: string; error: boolean };

/** The clock, read only in event handlers and timers. */
const nowMs = () => Date.now();

/**
 * The 25/50-minute timer (14א). The running timer lives on the device (localStorage), so it keeps
 * going across pages and reloads; when time is up it saves itself, even after coming back later.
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
  const saving = useRef(false);

  const finish = async (r: RunningFocus, minutes: number) => {
    if (saving.current) return;
    saving.current = true;
    setRunning(null);
    if (minutes < 1) {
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
    setMessage({ text: f.started(minutes), error: false });
    setRunning({
      startedAt: nowMs(),
      minutes,
      itemId: item?.id ?? null,
      itemName: item?.name ?? null,
    });
  };

  if (running) {
    const left = secondsLeft(running, now);
    const progress = 1 - left / (running.minutes * 60);
    return (
      <div className="space-y-4">
        <div className="tnufa-hero bg-brand-900 rounded-3xl p-6 text-center text-white">
          {running.itemName ? <p className="font-medium">{f.on(running.itemName)}</p> : null}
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
          <Button onClick={() => void finish(running, minutesSpent(running, nowMs()))}>
            {f.finishNow}
          </Button>
          <Button
            variant="secondary"
            onClick={() => {
              setRunning(null);
              setMessage({ text: f.cancelled, error: false });
            }}
          >
            {f.cancel}
          </Button>
        </div>
        <Live message={message} />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div>
        <label htmlFor="focus-item" className="mb-1 block font-medium">
          {f.item}
        </label>
        <select
          id="focus-item"
          value={itemId}
          onChange={(e) => setItemId(e.target.value)}
          className="border-line focus-visible:outline-brand-600 min-h-11 w-full max-w-md rounded-xl border bg-white px-3"
        >
          <option value="">{f.noItem}</option>
          {items.map((i) => (
            <option key={i.id} value={i.id}>
              {i.name}
            </option>
          ))}
        </select>
      </div>
      <div className="flex flex-wrap gap-2">
        {FOCUS_LENGTHS.map((m, i) => (
          <Button
            key={m}
            variant={i === 0 ? "primary" : "secondary"}
            onClick={() => start(m)}
            aria-label={f.startLabel(m)}
          >
            {f.start(m)}
          </Button>
        ))}
      </div>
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
