/** Stage 2 part 5: comparing a period with the one before it (pure). */
export type PeriodStats = { done: number; late: number; focusMinutes: number };

export type Change = {
  current: number;
  previous: number;
  /** current − previous */
  delta: number;
  /** Whole percent against the previous period; null when the previous period had none. */
  percent: number | null;
  direction: "up" | "down" | "same";
};

export function change(current: number, previous: number): Change {
  const delta = current - previous;
  return {
    current,
    previous,
    delta,
    percent: previous > 0 ? Math.round((delta / previous) * 100) : null,
    direction: delta > 0 ? "up" : delta < 0 ? "down" : "same",
  };
}

export type PeriodComparison = {
  done: Change;
  late: Change;
  focusMinutes: Change;
};

export function comparePeriods(current: PeriodStats, previous: PeriodStats): PeriodComparison {
  return {
    done: change(current.done, previous.done),
    late: change(current.late, previous.late),
    focusMinutes: change(current.focusMinutes, previous.focusMinutes),
  };
}
