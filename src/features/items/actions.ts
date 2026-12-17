"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { he } from "@/lib/i18n/he";
import { createClient } from "@/lib/supabase/server";
import { requireProfile } from "@/features/auth";
import { getMyBilling } from "@/features/billing";
import { becomesActive, canAddActiveItem } from "@/lib/permissions";
import type { ItemRow } from "@/types/database";
import { isLocalDate } from "@/lib/dates";
import { applyTemplate } from "@/features/templates";
import { parseTags } from "./tags";
import { ITEM_STAGES, ITEM_TYPES } from "./filters";
import { fieldErrors, parseNumberInput } from "@/lib/forms";
import { isMissingColumn } from "@/lib/supabase/missing-column";
import { SCORE_KEYS, parseScore, scoreColumn, type ScoreKey } from "./scorecard";
import { readBasisForm } from "./score-basis";
import type { ActionResult } from "./types";

const text = (fd: FormData, key: string) => String(fd.get(key) ?? "").trim();
const optional = (value: string) => (value ? value : null);

function refresh(itemId?: string) {
  revalidatePath("/items");
  if (itemId) revalidatePath(`/items/${itemId}`);
}

/** Runs an update; RLS/triggers decide. Zero rows updated = no permission. */
async function updateItem(
  itemId: string,
  patch: Partial<ItemRow>,
): Promise<(ActionResult & { missingColumn?: boolean }) | undefined> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("items").update(patch).eq("id", itemId).select("id");
  if (isMissingColumn(error)) return { error: he.common.genericError, missingColumn: true };
  if (error && error.code !== "42501") return { error: he.common.genericError };
  if (error || !data?.length) return { error: he.items.errors.noPermission };
  refresh(itemId);
  return { success: he.common.saved };
}

/**
 * Plan limit (10c), checked on the server before an item of mine becomes active
 * (activate, resume, restore). Only while BILLING_ENABLED. Nothing already active is touched.
 */
async function activeLimitBlocks(
  itemId: string,
  patch: Partial<Pick<ItemRow, "parked" | "is_paused" | "archived_at">>,
): Promise<ActionResult> {
  const billing = await getMyBilling();
  if (!billing.billingOn) return undefined;
  const supabase = await createClient();
  const { data: item } = await supabase
    .from("items")
    .select("owner_id, parked, is_paused, archived_at")
    .eq("id", itemId)
    .maybeSingle();
  // Someone else's item counts toward its owner's plan, not mine.
  if (!item || item.owner_id !== billing.userId || !becomesActive(item, patch)) return undefined;
  if (canAddActiveItem(billing.limits, billing.activeCount, true)) return undefined;
  return {
    error: he.billing.limits.activeItems(billing.planName, billing.limits.maxActiveItems ?? 0),
    upgrade: true,
  };
}

/** Whether the plan allows one more active item (always, while payments are off). */
async function roomForActiveItem(): Promise<boolean> {
  const billing = await getMyBilling();
  return !billing.billingOn || canAddActiveItem(billing.limits, billing.activeCount, true);
}

export async function createItem(_prev: ActionResult, fd: FormData): Promise<ActionResult> {
  const name = text(fd, "name").slice(0, 120);
  const type = ITEM_TYPES.find((t) => t === text(fd, "type")) ?? "idea";
  if (!name) return { fieldErrors: { "new-name": he.forms.required(he.items.name) } };

  const profile = await requireProfile();
  // 17ז: "להתחיל לעבוד עליו עכשיו?" Yes = not parked, unless the plan has no room for another
  // active item (then it waits, as before). The default answer is "wait" (the old behavior).
  const startNow = text(fd, "start") === "now" && (await roomForActiveItem());
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("items")
    .insert({
      owner_id: profile.id,
      name,
      type,
      description: optional(text(fd, "description").slice(0, 500)),
      ...(startNow ? { parked: false } : {}),
    })
    .select("id")
    .single();
  if (error || !data) return { error: he.common.genericError };
  const template = text(fd, "template");
  // 12ה: tasks (and tags) from a template. A missing template still leaves the new item.
  if (template) await applyTemplate(supabase, data.id, template);
  refresh();
  redirect(`/items/${data.id}`);
}

export async function updateItemDetails(
  itemId: string,
  _prev: ActionResult,
  fd: FormData,
): Promise<ActionResult> {
  const name = text(fd, "name").slice(0, 120);
  if (!name) return { fieldErrors: { name: he.forms.required(he.items.name) } };
  const details = {
    name,
    description: optional(text(fd, "description").slice(0, 500)),
    notes: optional(String(fd.get("notes") ?? "").slice(0, 20000)),
  };
  if (!fd.has("tags")) return updateItem(itemId, details);
  const tags = parseTags(text(fd, "tags"));
  if ("error" in tags) return { fieldErrors: { tags: he.items.tags[tags.error] } };
  const saved = await updateItem(itemId, { ...details, tags: tags.tags });
  // Before migration 0027 there is no tags column: save the rest.
  return saved?.missingColumn ? updateItem(itemId, details) : saved;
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
  const patch = { is_paused: paused };
  return (!paused && (await activeLimitBlocks(itemId, patch))) || updateItem(itemId, patch);
}

export async function setItemArchived(itemId: string, archived: boolean): Promise<ActionResult> {
  const patch = { archived_at: archived ? new Date().toISOString() : null, not_relevant_at: null };
  return (!archived && (await activeLimitBlocks(itemId, patch))) || updateItem(itemId, patch);
}

/** Activates a parked item. The database refuses while the waiting period is not over. */
export async function activateItem(itemId: string): Promise<ActionResult> {
  const blocked = await activeLimitBlocks(itemId, { parked: false });
  if (blocked) return blocked;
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

/** Validates the goal numbers; errors name the field and say what to write. */
function goalNumbers(fd: FormData, ids: { target?: string; current: string }) {
  const g = he.goals;
  const f = he.forms;
  const errors: Record<string, string | null> = {};
  let target: number | null = null;
  if (ids.target) {
    const t = parseNumberInput(text(fd, "goal_target"));
    if (!t.ok) errors[ids.target] = f.numberOnly(g.targetName, "10");
    else if (t.value !== null && t.value <= 0) errors[ids.target] = f.positive(g.targetName);
    else target = t.value;
  }
  const c = parseNumberInput(text(fd, "goal_current"));
  let current: number | null = null;
  if (!c.ok)
    errors[ids.current] = f.numberOnly(
      g.current,
      c.suggestion !== null ? String(c.suggestion) : "25",
    );
  else if (c.value !== null && c.value < 0) errors[ids.current] = f.notNegative(g.current);
  else current = c.value;
  return { target, current, errors };
}

/** Sets the item's goal (text required; target, unit, current, note and due date optional). */
export async function updateGoal(
  itemId: string,
  _prev: ActionResult,
  fd: FormData,
): Promise<ActionResult> {
  const goalText = text(fd, "goal_text").slice(0, 300);
  const { target, current, errors } = goalNumbers(fd, {
    target: "goal_target",
    current: "goal_current",
  });
  const due = text(fd, "goal_due_on");
  const found = fieldErrors({
    goal_text: goalText ? null : he.forms.required(he.goals.text),
    ...errors,
    goal_due_on: due && !isLocalDate(due) ? he.forms.invalidDate(he.goals.dueOn) : null,
  });
  if (Object.keys(found).length) return { fieldErrors: found };
  const patch: Partial<ItemRow> = {
    goal_text: goalText,
    goal_target: target,
    goal_unit: optional(text(fd, "goal_unit").slice(0, 30)),
    goal_current: target === null ? null : (current ?? 0),
    goal_due_on: due || null,
  };
  const note = optional(text(fd, "goal_note").slice(0, 200));
  // Before migration 0015 (goal_note) runs, save without the note.
  const saved = await updateItem(itemId, { ...patch, goal_note: note });
  return saved?.missingColumn ? updateItem(itemId, patch) : saved;
}

/** Quick progress update ("where are we now"), with an optional note. */
export async function updateGoalProgress(
  itemId: string,
  _prev: ActionResult,
  fd: FormData,
): Promise<ActionResult> {
  const { current, errors } = goalNumbers(fd, { current: "goal_progress" });
  if (current === null && !errors.goal_progress) {
    errors.goal_progress = he.forms.required(he.goals.current);
  }
  const found = fieldErrors(errors);
  if (Object.keys(found).length) return { fieldErrors: found };
  const patch: Partial<ItemRow> = { goal_current: current };
  if (fd.has("goal_note")) {
    const saved = await updateItem(itemId, {
      ...patch,
      goal_note: optional(text(fd, "goal_note").slice(0, 200)),
    });
    return saved?.missingColumn ? updateItem(itemId, patch) : saved;
  }
  return updateItem(itemId, patch);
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
  const answers = {} as Record<ScoreKey, number | null>;
  for (const key of SCORE_KEYS) {
    const value = parseScore(text(fd, key));
    if (value === undefined) return { error: he.common.genericError };
    patch[scoreColumn(key)] = value;
    answers[key] = value;
  }
  // Stage 3: what each answer rests on. Before migration 0037 there is no column: save the answers.
  const withBasis = fd.has("basis_need")
    ? { ...patch, score_basis: readBasisForm(fd, answers) }
    : patch;
  const saved = await updateItem(itemId, withBasis);
  return saved?.missingColumn && withBasis !== patch ? updateItem(itemId, patch) : saved;
}
