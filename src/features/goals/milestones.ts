import type { ItemMilestoneRow, MilestoneKind } from "@/types/database";

/** The fixed path of a business, in order (stage 2 part 2). */
export const MILESTONE_KINDS: MilestoneKind[] = [
  "spec",
  "setup",
  "launch",
  "first_customer",
  "profitability",
  "expansion",
];

export function isMilestoneKind(value: unknown): value is MilestoneKind {
  return MILESTONE_KINDS.includes(value as MilestoneKind);
}

export type MilestoneView = {
  kind: MilestoneKind;
  doneOn: string | null;
  dueOn: string | null;
  /** Planned date passed and not reached. */
  overdue: boolean;
};

/** All six milestones in order, filled from the saved rows. */
export function milestoneViews(rows: ItemMilestoneRow[], today: string): MilestoneView[] {
  const byKind = new Map(rows.map((r) => [r.kind, r]));
  return MILESTONE_KINDS.map((kind) => {
    const r = byKind.get(kind);
    const dueOn = r?.due_on ?? null;
    const doneOn = r?.done_on ?? null;
    return { kind, doneOn, dueOn, overdue: !doneOn && Boolean(dueOn) && (dueOn as string) < today };
  });
}

/** The first milestone not reached yet, or null when all are. */
export function nextMilestone(views: MilestoneView[]): MilestoneView | null {
  return views.find((v) => !v.doneOn) ?? null;
}
