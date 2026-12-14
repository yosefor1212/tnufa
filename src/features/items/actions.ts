"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { he } from "@/lib/i18n/he";
import { createClient } from "@/lib/supabase/server";
import { requireProfile } from "@/features/auth";
import type { ItemRow } from "@/types/database";
import { ITEM_STAGES, ITEM_TYPES } from "./filters";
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

export async function deleteItem(itemId: string): Promise<ActionResult> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("items").delete().eq("id", itemId).select("id");
  if (error || !data?.length) return { error: he.items.errors.noPermission };
  refresh();
  redirect("/items");
}
