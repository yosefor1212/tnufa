"use server";

import { revalidatePath } from "next/cache";
import { he } from "@/lib/i18n/he";
import { isLocalDate } from "@/lib/dates";
import { requireProfile } from "@/features/auth";
import { createClient } from "@/lib/supabase/server";
import type { ActionResult } from "./types";

function refresh(itemId?: string) {
  revalidatePath("/items");
  revalidatePath("/items/order");
  revalidatePath("/today");
  if (itemId) revalidatePath(`/items/${itemId}`);
}

/** Saves my manual importance order (1, 2, 3...) for items I own. Others' items are not touched. */
export async function reorderItems(ids: string[]): Promise<ActionResult> {
  const profile = await requireProfile();
  const unique = [...new Set(ids)].filter((id) => /^[0-9a-f-]{36}$/i.test(id)).slice(0, 500);
  const supabase = await createClient();
  const results = await Promise.all(
    unique.map((id, i) =>
      supabase
        .from("items")
        .update({ importance_rank: i + 1 })
        .eq("id", id)
        .eq("owner_id", profile.id),
    ),
  );
  if (results.some((r) => r.error)) return { error: he.common.genericError };
  refresh();
  return { success: he.stage1.order.saved };
}

/** "בפוקוס עכשיו" with an optional end date (the focus ends by itself after it). */
export async function setItemFocus(
  itemId: string,
  on: boolean,
  until: string | null,
): Promise<ActionResult> {
  if (until && !isLocalDate(until)) {
    return { fieldErrors: { focus_until: he.forms.invalidDate(he.stage1.focus.untilLabel) } };
  }
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("items")
    .update({ focus_now: on, focus_until: on ? until || null : null })
    .eq("id", itemId)
    .select("id");
  if (error || !data?.length) return { error: he.items.errors.noPermission };
  refresh(itemId);
  return { success: he.common.saved };
}

/**
 * "לא רלוונטי": an archive with a reason. archived_at keeps it out of the lists, the notifications and
 * the active limit; not_relevant_at tells it apart from an ordinary archive. Restoring clears both.
 */
export async function setItemNotRelevant(itemId: string, on: boolean): Promise<ActionResult> {
  const supabase = await createClient();
  const now = new Date().toISOString();
  const patch = on
    ? { archived_at: now, not_relevant_at: now, focus_now: false, focus_until: null }
    : { archived_at: null, not_relevant_at: null };
  const { data, error } = await supabase.from("items").update(patch).eq("id", itemId).select("id");
  if (error && error.code !== "42501") return { error: he.common.genericError };
  if (error || !data?.length) return { error: he.items.errors.noPermission };
  refresh(itemId);
  return { success: he.common.saved };
}
