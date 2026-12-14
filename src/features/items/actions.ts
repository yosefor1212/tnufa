"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { he } from "@/lib/i18n/he";
import { createClient } from "@/lib/supabase/server";
import { requireProfile } from "@/features/auth";
import type { ItemRow } from "@/types/database";
import { isLocalDate } from "@/lib/dates";
import { ITEM_STAGES, ITEM_TYPES } from "./filters";
import { parseGoalNumber } from "./goals";
import { SCORE_KEYS, parseScore, scoreColumn } from "./scorecard";
import type { ActionResult } from "./types";

const text = (fd: FormData, key: string) => String(fd.get(key) ?? "").trim();
const optional = (value: string) => (value ? value : null);

function refresh(itemId?: string) {
  revalidatePath("/items");
  if (itemId) revalidatePath(`/items/${itemId}`);
}

/** Runs an update; RLS/triggers decide. Zero rows updated = no permission. */
async function updateItem(itemId: string, patch: Partial<ItemRow>): Promise<ActionResult> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("items").update(patch).eq("id", itemId).select("id");
  if (error && error.code !== "42501") return { error: he.common.genericError };
  if (error || !data?.length) return { error: he.items.errors.noPermission };
  refresh(itemId);
  return { success: he.common.saved };
}

export async function createItem(_prev: ActionResult, fd: FormData): Promise<ActionResult> {
  const name = text(fd, "name").slice(0, 120);
  const type = ITEM_TYPES.find((t) => t === text(fd, "type")) ?? "idea";
  if (!name) return { error: he.items.errors.nameRequired };

  const profile = await requireProfile();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("items")
    .insert({
      owner_id: profile.id,
      name,
      type,
      description: optional(text(fd, "description").slice(0, 500)),
    })
    .select("id")
    .single();
  if (error || !data) return { error: he.common.genericError };
  refresh();
  redirect(`/items/${data.id}`);
}

export async function updateItemDetails(
  itemId: string,
  _prev: ActionResult,
  fd: FormData,
): Promise<ActionResult> {
  const name = text(fd, "name").slice(0, 120);
  if (!name) return { error: he.items.errors.nameRequired };
  return updateItem(itemId, {
    name,
    description: optional(text(fd, "description").slice(0, 500)),
    notes: optional(String(fd.get("notes") ?? "").slice(0, 20000)),
  });
}

export async function setItemStage(itemId: string, stage: string): Promise<ActionResult> {
  const valid = ITEM_STAGES.find((s) => s === stage);
  return valid ? updateItem(itemId, { stage: valid }) : { error: he.common.genericError };
}

export async function setItemType(itemId: string, type: string): Promise<ActionResult> {
  const valid = ITEM_TYPES.find((t) => t === type);
  return valid ? updateItem(itemId, { type: valid }) : { error: he.common.genericError };
}

export async function setItemPaused(itemId: string, paused: boolean): Promise<ActionResult> {
  return updateItem(itemId, { is_paused: paused });
}

export async function setItemArchived(itemId: string, archived: boolean): Promise<ActionResult> {
  return updateItem(itemId, { archived_at: archived ? new Date().toISOString() : null });
}

/** Activates a parked item. The database refuses while the waiting period is not over. */
export async function activateItem(itemId: string): Promise<ActionResult> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("items")
    .update({ parked: false })
    .eq("id", itemId)
    .select("id");
  if (error?.message.includes("parking_locked")) return { error: he.parking.locked };
  if (error && error.code !== "42501") return { error: he.common.genericError };
  if (error || !data?.length) return { error: he.items.errors.noPermission };
  refresh(itemId);
  revalidatePath("/today");
  return { success: he.common.saved };
}

export async function parkItem(itemId: string): Promise<ActionResult> {
  return updateItem(itemId, { parked: true });
}

export async function deleteItem(itemId: string): Promise<ActionResult> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("items").delete().eq("id", itemId).select("id");
  if (error || !data?.length) return { error: he.items.errors.noPermission };
  refresh();
  redirect("/items");
}

/** Sets the item's goal (text required; target, unit, current and due date optional). */
export async function updateGoal(
  itemId: string,
  _prev: ActionResult,
  fd: FormData,
): Promise<ActionResult> {
  const g = he.goals.errors;
  const goalText = text(fd, "goal_text").slice(0, 300);
  if (!goalText) return { error: g.textRequired };
  const target = parseGoalNumber(text(fd, "goal_target"));
  const current = parseGoalNumber(text(fd, "goal_current"));
  if (Number.isNaN(target) || (target !== null && target <= 0)) return { error: g.number };
  if (Number.isNaN(current) || (current !== null && current < 0)) return { error: g.number };
  const due = text(fd, "goal_due_on");
  if (due && !isLocalDate(due)) return { error: he.tasks.errors.invalidDate };
  return updateItem(itemId, {
    goal_text: goalText,
    goal_target: target,
    goal_unit: optional(text(fd, "goal_unit").slice(0, 30)),
    goal_current: target === null ? null : (current ?? 0),
    goal_due_on: due || null,
  });
}

/** Quick progress update ("where are we now"). */
export async function updateGoalProgress(
  itemId: string,
  _prev: ActionResult,
  fd: FormData,
): Promise<ActionResult> {
  const current = parseGoalNumber(text(fd, "goal_current"));
  if (current === null || Number.isNaN(current) || current < 0) {
    return { error: he.goals.errors.number };
  }
  return updateItem(itemId, { goal_current: current });
}

export async function clearGoal(itemId: string): Promise<ActionResult> {
  return updateItem(itemId, {
    goal_text: null,
    goal_target: null,
    goal_current: null,
    goal_unit: null,
    goal_due_on: null,
  });
}

/** Saves the 7 scorecard answers (each 1–5, or empty = not answered). */
export async function saveScorecard(
  itemId: string,
  _prev: ActionResult,
  fd: FormData,
): Promise<ActionResult> {
  const patch: Partial<ItemRow> = {};
  for (const key of SCORE_KEYS) {
    const value = parseScore(text(fd, key));
    if (value === undefined) return { error: he.common.genericError };
    patch[scoreColumn(key)] = value;
  }
  return updateItem(itemId, patch);
}
