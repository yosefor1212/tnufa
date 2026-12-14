import { addDays, daysBetween, planningWeekStart } from "@/lib/dates";
import type { ReviewData, ReviewInput } from "./types";

/** Days ahead in which an unreached goal counts as "at risk". */
export const GOAL_RISK_DAYS = 7;
export const FOCUS_SIZE = 3;

const PROGRESS_KINDS = new Set(["task_complete", "stage", "goal_progress"]);

/**
 * The weekly review (stage 8d): what moved in the last 7 days, what's stuck,
 * what was left alone, which goals are at risk, and the focus for the coming week.
 */
export function buildReview(input: ReviewInput): ReviewData {
  const { items, events, today } = input;
  const open = items.filter((i) => !i.archived_at);
  const works = (role: string) => role === "owner" || role === "editor";

  const progress = new Map<
    string,
    { completed: number; stageMoves: number; goalUpdates: number }
  >();
  const touched = new Set<string>();
  for (const e of events) {
    touched.add(e.item_id);
    if (!PROGRESS_KINDS.has(e.kind)) continue;
    const p = progress.get(e.item_id) ?? { completed: 0, stageMoves: 0, goalUpdates: 0 };
    if (e.kind === "task_complete") p.completed += 1;
    if (e.kind === "stage") p.stageMoves += 1;
    if (e.kind === "goal_progress") p.goalUpdates += 1;
    progress.set(e.item_id, p);
  }
  const progressed = open
    .filter((i) => progress.has(i.id))
    .map((i) => ({ id: i.id, name: i.name, ...progress.get(i.id)! }))
    .sort(
      (a, b) =>
        b.completed + b.stageMoves + b.goalUpdates - (a.completed + a.stageMoves + a.goalUpdates),
    );

  const stuckIds = new Set(open.filter((i) => works(i.role) && i.stuck).map((i) => i.id));
  const ref = (i: { id: string; name: string }) => ({ id: i.id, name: i.name });

  const goalsAtRisk = open
    .filter((i) => !i.is_paused)
    .flatMap((i) => {
      const goal = i.goal;
      if (!goal || goal.reached || !goal.dueOn) return [];
      const soon = goal.overdue || daysBetween(today, goal.dueOn) <= GOAL_RISK_DAYS;
      return soon ? [{ ...ref(i), goal }] : [];
    })
    .sort((a, b) => (a.goal.dueOn ?? "").localeCompare(b.goal.dueOn ?? ""));

  const focusWeekOf = planningWeekStart(today, input.weekStart);
  const candidates = open.filter((i) => !i.is_paused);
  const candidateIds = new Set(candidates.map((i) => i.id));

  return {
    from: addDays(today, -6),
    to: today,
    progressed,
    stuck: open.filter((i) => stuckIds.has(i.id)).map(ref),
    neglected: open
      .filter((i) => works(i.role) && i.active && !touched.has(i.id) && !stuckIds.has(i.id))
      .map(ref),
    goalsAtRisk,
    focusWeekOf,
    focusIds: input.focus
      .filter((f) => f.week_of === focusWeekOf && candidateIds.has(f.item_id))
      .sort((a, b) => a.position - b.position)
      .map((f) => f.item_id),
    candidates: candidates.map((i) => ({ ...ref(i), parked: i.parked })),
  };
}
