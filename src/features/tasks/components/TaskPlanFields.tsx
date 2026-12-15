"use client";

import { useId, useState, type ReactNode } from "react";
import { shortTime, type LocalDate } from "@/lib/dates";
import { he } from "@/lib/i18n/he";
import { cn } from "@/components/ui";
import type { TaskRemind, TaskUrgency } from "@/types/database";
import {
  LONG_DURATIONS,
  QUICK_DURATIONS,
  REMINDERS,
  URGENCIES,
  quickDayDate,
  quickDayOf,
  type PlanFields,
  type QuickDay,
} from "@/lib/planning";
import { URGENCY_CHECKED } from "./UrgencyChip";

const input =
  "border-line focus:border-brand-600 block min-h-11 w-full rounded-xl border bg-white px-3 text-base";

/**
 * Optional planning fields of a task: urgency, the day (quick choices or a date), an hour and a duration.
 * Renders plain form inputs (urgency, scheduled_on, scheduled_at, duration_min) for FormData.
 */
export function TaskPlanFields({
  initial,
  today,
  weekStart,
}: {
  initial?: Partial<PlanFields>;
  today: LocalDate;
  weekStart: number;
}) {
  const p = he.planning;
  const id = useId();
  const [day, setDay] = useState<string>(initial?.scheduled_on ?? "");
  const [dayKind, setDayKind] = useState<QuickDay | "date" | "">(
    quickDayOf(initial?.scheduled_on ?? null, today, weekStart) ?? "",
  );
  const [time, setTime] = useState(initial?.scheduled_at ? shortTime(initial.scheduled_at) : "");
  const initialDuration = initial?.duration_min ?? null;
  const [duration, setDuration] = useState(initialDuration ? String(initialDuration) : "");
  const [more, setMore] = useState(
    initialDuration !== null && !(QUICK_DURATIONS as readonly number[]).includes(initialDuration),
  );

  const [remindOn, setRemindOn] = useState(Boolean(initial?.remind));
  const [remind, setRemind] = useState<TaskRemind>(initial?.remind ?? "before15");
  // "At" / "before" need an hour; without one the reminder falls back to the morning.
  const needsTime = remind !== "morning";
  const effectiveRemind: TaskRemind = needsTime && !time ? "morning" : remind;
  const remindOptions = REMINDERS.includes(remind) ? REMINDERS : [...REMINDERS, remind];

  const chooseDay = (kind: QuickDay | "date" | "") => {
    setDayKind(kind);
    if (kind === "") {
      setDay("");
      setTime("");
    } else if (kind !== "date") setDay(quickDayDate(kind, today, weekStart));
  };

  return (
    <div className="space-y-4">
      <ChipGroup legend={p.urgency.legend}>
        <Chip name="urgency" value="" defaultChecked={!initial?.urgency}>
          {p.urgency.none}
        </Chip>
        {URGENCIES.map((u: TaskUrgency) => (
          <Chip
            key={u}
            name="urgency"
            value={u}
            defaultChecked={initial?.urgency === u}
            checkedClass={URGENCY_CHECKED[u]}
          >
            <span aria-hidden="true">{p.urgency.symbol[u]}</span> {p.urgency[u]}
          </Chip>
        ))}
      </ChipGroup>

      <ChipGroup legend={p.when.legend}>
        {(["", "today", "tomorrow", "week", "date"] as const).map((k) => (
          <Chip
            key={k || "none"}
            name={`${id}-day`}
            value={k}
            checked={dayKind === k}
            onChange={() => chooseDay(k)}
          >
            {k ? p.when[k] : p.when.none}
          </Chip>
        ))}
      </ChipGroup>
      <input type="hidden" name="scheduled_on" value={day} />
      {dayKind === "date" ? (
        <label className="block space-y-1">
          <span className="text-sm font-medium">{p.when.dateLabel}</span>
          <input
            type="date"
            value={day}
            min={today}
            onChange={(e) => setDay(e.currentTarget.value)}
            className={input}
          />
        </label>
      ) : null}
      {day ? (
        <label className="block space-y-1">
          <span className="text-sm font-medium">{p.when.timeLabel}</span>
          <input
            type="time"
            name="scheduled_at"
            value={time}
            step={300}
            onChange={(e) => setTime(e.currentTarget.value)}
            className={cn(input, "max-w-40")}
          />
        </label>
      ) : (
        <input type="hidden" name="scheduled_at" value="" />
      )}

      <div className="space-y-2">
        <label className="flex min-h-11 items-center gap-3">
          <input
            type="checkbox"
            checked={remindOn && Boolean(day)}
            disabled={!day}
            onChange={(e) => setRemindOn(e.currentTarget.checked)}
            className="accent-brand-700 size-5"
          />
          <span className="font-medium">{p.remind.toggle}</span>
        </label>
        {!day ? <p className="text-muted text-sm">{p.remind.needsDay}</p> : null}
        {remindOn && day ? (
          <>
            <ChipGroup legend={p.remind.legend}>
              {remindOptions.map((r) => (
                <Chip
                  key={r}
                  name={`${id}-remind`}
                  value={r}
                  checked={effectiveRemind === r}
                  disabled={r !== "morning" && !time}
                  onChange={() => setRemind(r)}
                >
                  {p.remind[r]}
                </Chip>
              ))}
            </ChipGroup>
            {!time ? <p className="text-muted text-sm">{p.remind.needsTime}</p> : null}
            <p className="text-muted text-sm">{p.remind.hint}</p>
          </>
        ) : null}
        <input type="hidden" name="remind" value={remindOn && day ? effectiveRemind : ""} />
      </div>

      <ChipGroup legend={p.duration.legend}>
        <Chip
          name={`${id}-dur`}
          value=""
          checked={!more && duration === ""}
          onChange={() => {
            setMore(false);
            setDuration("");
          }}
        >
          {p.duration.none}
        </Chip>
        {QUICK_DURATIONS.map((m) => (
          <Chip
            key={m}
            name={`${id}-dur`}
            value={String(m)}
            checked={!more && duration === String(m)}
            onChange={() => {
              setMore(false);
              setDuration(String(m));
            }}
          >
            {p.duration.minutes(m)}
          </Chip>
        ))}
        <Chip
          name={`${id}-dur`}
          value="more"
          checked={more}
          onChange={() => {
            setMore(true);
            setDuration(String(LONG_DURATIONS[0]));
          }}
        >
          {p.duration.more}
        </Chip>
      </ChipGroup>
      {more ? (
        <label className="block space-y-1">
          <span className="text-sm font-medium">{p.duration.moreLabel}</span>
          <select
            value={duration}
            onChange={(e) => setDuration(e.currentTarget.value)}
            className={cn(input, "max-w-48")}
          >
            {LONG_DURATIONS.map((m) => (
              <option key={m} value={m}>
                {p.duration.minutes(m)}
              </option>
            ))}
          </select>
        </label>
      ) : null}
      <input type="hidden" name="duration_min" value={duration} />
    </div>
  );
}

function ChipGroup({ legend, children }: { legend: string; children: ReactNode }) {
  return (
    <fieldset>
      <legend className="mb-1 text-sm font-medium">{legend}</legend>
      <div className="flex flex-wrap gap-2">{children}</div>
    </fieldset>
  );
}

/** A radio that looks like a chip. The native radio stays (keyboard, screen readers). */
function Chip({
  children,
  checkedClass = "has-[:checked]:bg-brand-50 has-[:checked]:text-brand-800 has-[:checked]:ring-brand-700",
  ...props
}: React.InputHTMLAttributes<HTMLInputElement> & { checkedClass?: string; children: ReactNode }) {
  return (
    <label
      className={cn(
        "text-ink inline-flex min-h-11 cursor-pointer items-center gap-1 rounded-full bg-white px-4 text-base ring-1 ring-slate-300 ring-inset",
        "has-[:focus-visible]:outline-brand-700 has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2",
        "has-[:checked]:font-semibold has-[:checked]:ring-2",
        "has-[:disabled]:text-muted has-[:disabled]:cursor-not-allowed has-[:disabled]:bg-slate-50",
        checkedClass,
      )}
    >
      <input type="radio" className="sr-only" {...props} />
      {children}
    </label>
  );
}
