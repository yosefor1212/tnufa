"use client";

import { useId, useState } from "react";
import { he } from "@/lib/i18n/he";
import { fieldClasses } from "@/components/ui";

const CHIP =
  "border-line text-ink hover:bg-surface focus-visible:outline-brand-700 inline-flex min-h-11 items-center rounded-full border bg-white px-4 text-base font-medium focus-visible:outline-2";

/**
 * 17ו: one-tap words under the task field, instead of typing them: "היום", "מחר", "דחוף",
 * a time (the system's time picker) and the item. They go into the text, where the free-text
 * reading (12א) picks them up, so the preview shows what was understood.
 */
export function QuickChips({
  leading,
  text,
  onText,
  onPickItem,
}: {
  /** 17י: the microphone, first in the row. */
  leading?: React.ReactNode;
  text: string;
  onText: (text: string) => void;
  onPickItem: () => void;
}) {
  const c = he.quickAdd.chips;
  const [timeOpen, setTimeOpen] = useState(false);
  const timeId = useId();
  const add = (word: string) => {
    if (text.includes(word)) return;
    onText(`${text.trim()} ${word}`.trim().slice(0, 200));
  };
  return (
    <div className="space-y-2">
      <ul aria-label={c.label} className="flex flex-wrap gap-2">
        {leading ? <li className="empty:hidden">{leading}</li> : null}
        {[c.today, c.tomorrow, c.urgent].map((word) => (
          <li key={word}>
            <button type="button" className={CHIP} onClick={() => add(word)}>
              {word}
            </button>
          </li>
        ))}
        <li>
          <button
            type="button"
            className={CHIP}
            aria-expanded={timeOpen}
            onClick={() => setTimeOpen((o) => !o)}
          >
            {c.time}
          </button>
        </li>
        <li>
          <button type="button" className={CHIP} onClick={onPickItem}>
            {c.item}
          </button>
        </li>
      </ul>
      {timeOpen ? (
        <div className="flex items-center gap-2">
          <label htmlFor={timeId} className="font-medium">
            {c.timeLabel}
          </label>
          <input
            id={timeId}
            type="time"
            className={fieldClasses(undefined, "w-36")}
            onChange={(e) => {
              const v = e.currentTarget.value;
              if (!v) return;
              onText(`${text.replace(/\s*ב[-־]?\d{1,2}:\d{2}/, "").trim()} ב-${v}`.trim());
            }}
          />
        </div>
      ) : null}
    </div>
  );
}
