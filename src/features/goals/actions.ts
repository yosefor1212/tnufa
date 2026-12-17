"use server";

import { revalidatePath } from "next/cache";
import { isLocalDate, todayIn } from "@/lib/dates";
import { he } from "@/lib/i18n/he";
import { requireProfile } from "@/features/auth";
import { isMissingTable } from "@/lib/supabase/missing-column";
import { createClient } from "@/lib/supabase/server";
import { isMilestoneKind } from "@/lib/planning";

type Result = { error?: string; success?: string } | undefined;
const UUID = /^[0-9a-f-]{36}$/i;

function refresh(itemId: string) {
  revalidatePath(`/items/${itemId}`);
  revalidatePath("/items");
}

function number(value: unknown): number | null {
  const n = Number(String(value ?? "").replace(",", "."));
  return String(value ?? "").trim() !== "" && Number.isFinite(n) ? n : null;
}

/** An extra goal for an item (the item's own goal fields stay the main goal). */
export async function addGoal(
  itemId: string,
  input: {
    title: string;
    target: string;
    unit: string;
    dueOn: string;
  },
): Promise<Result> {
  const g = he.stage2.goals;
  const title = input.title.trim().slice(0, 200);
  if (!UUID.test(itemId)) return { error: he.common.genericError };
  if (!title) return { error: g.errors.title };
  const target = number(input.target);
  if (input.target.trim() && (target === null || target <= 0)) return { error: g.errors.target };
  const dueOn = input.dueOn && isLocalDate(input.dueOn) ? input.dueOn : null;
  const supabase = await createClient();
  const { error } = await supabase.from("item_goals").insert({
    item_id: itemId,
    title,
    target,
    unit: input.unit.trim().slice(0, 30) || null,
    due_on: dueOn,
  });
  if (isMissingTable(error)) return { error: g.errors.unavailable };
  if (error) return { error: he.items.errors.noPermission };
  refresh(itemId);
  return { success: he.common.saved };
}

export async function updateExtraGoalProgress(goalId: string, current: string): Promise<Result> {
  const value = number(current);
  if (!UUID.test(goalId) || value === null || value < 0) {
    return { error: he.stage2.goals.errors.target };
  }
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("item_goals")
    .update({ current: value })
    .eq("id", goalId)
    .select("item_id");
  if (error || !data?.length) return { error: he.items.errors.noPermission };
  refresh(data[0].item_id);
  return { success: he.common.saved };
}

export async function deleteExtraGoal(goalId: string): Promise<Result> {
  if (!UUID.test(goalId)) return { error: he.common.genericError };
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("item_goals")
    .delete()
    .eq("id", goalId)
    .select("item_id");
  if (error || !data?.length) return { error: he.items.errors.noPermission };
  refresh(data[0].item_id);
  return undefined;
}

/** Marks a milestone reached (today, in my time zone) or not, and keeps its planned date. */
export async function setMilestone(
  itemId: string,
  kind: string,
  patch: { done?: boolean; dueOn?: string | null },
): Promise<Result> {
  if (!UUID.test(itemId) || !isMilestoneKind(kind)) return { error: he.common.genericError };
  const supabase = await createClient();
  const { data: existing, error: readError } = await supabase
    .from("item_milestones")
    .select("due_on, done_on")
    .eq("item_id", itemId)
    .eq("kind", kind)
    .maybeSingle();
  if (isMissingTable(readError)) return { error: he.stage2.milestones.unavailable };
  const profile = await requireProfile();
  const dueOn =
    patch.dueOn === undefined
      ? (existing?.due_on ?? null)
      : patch.dueOn && isLocalDate(patch.dueOn)
        ? patch.dueOn
        : null;
  const doneOn =
    patch.done === undefined
      ? (existing?.done_on ?? null)
      : patch.done
        ? (existing?.done_on ?? todayIn(profile.timezone))
        : null;
  const { error } = await supabase.from("item_milestones").upsert(
    {
      item_id: itemId,
      kind,
      due_on: dueOn,
      done_on: doneOn,
      updated_by: profile.id,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "item_id,kind" },
  );
  if (error) return { error: he.items.errors.noPermission };
  refresh(itemId);
  return undefined;
}
