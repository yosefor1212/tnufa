import "server-only";
import { minutesNowIn, shortTime } from "@/lib/dates";
import { DEFAULT_WORK_END, DEFAULT_WORK_START, urgencyRank } from "@/lib/planning";
import { requireProfile } from "@/features/auth";
import { getTodayData } from "./queries";
import type { PlanCandidate, PlanData } from "./types";

/** "Plan my day": today's open tasks, more I can add, and my working hours. */
export async function getPlanData(): Promise<PlanData> {
  const [profile, data] = await Promise.all([requireProfile(), getTodayData()]);
  const tasks: PlanCandidate[] = data.open.map(({ task, itemName }) => ({
    id: task.id,
    title: task.title,
    itemName,
    urgency: task.urgency ?? null,
    durationMin: task.duration_min ?? null,
    fixedAt:
      task.scheduled_on === data.today && task.scheduled_at ? shortTime(task.scheduled_at) : null,
  }));
  // Mine or unassigned, the urgent and the soonest due first.
  const extras: PlanCandidate[] = data.picker
    .filter((t) => !t.assigneeId || t.assigneeId === data.currentUserId)
    .sort(
      (a, b) =>
        urgencyRank(a.urgency) - urgencyRank(b.urgency) ||
        (a.dueOn ?? "9999").localeCompare(b.dueOn ?? "9999"),
    )
    .slice(0, 40)
    .map((t) => ({
      id: t.id,
      title: t.title,
      itemName: t.itemName,
      urgency: t.urgency,
      durationMin: t.durationMin,
      fixedAt: null,
    }));
  return {
    today: data.today,
    tasks,
    extras,
    // Before migration 0017 runs the columns are missing: the defaults.
    workStart: shortTime(profile.work_start ?? DEFAULT_WORK_START),
    workEnd: shortTime(profile.work_end ?? DEFAULT_WORK_END),
    nowMinutes: minutesNowIn(profile.timezone),
  };
}
