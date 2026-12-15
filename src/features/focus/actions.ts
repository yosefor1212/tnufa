"use server";

import { revalidatePath } from "next/cache";
import { he } from "@/lib/i18n/he";
import { isMissingTable } from "@/lib/supabase/missing-column";
import { createClient } from "@/lib/supabase/server";
import { validSession } from "./logic";

export type SaveFocusResult = { ok: true } | { ok: false; error: string; notReady?: boolean };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Saves one finished focus block. RLS: my own row, on an item I'm a member of. */
export async function saveFocusSession(input: {
  startedAt: number;
  minutes: number;
  itemId: string | null;
}): Promise<SaveFocusResult> {
  const valid = validSession(input.startedAt, input.minutes, Date.now());
  const itemId = input.itemId && UUID.test(input.itemId) ? input.itemId : null;
  if (!valid) return { ok: false, error: he.common.genericError };
  const supabase = await createClient();
  const { error, status } = await supabase.from("focus_sessions").insert({
    started_at: valid.startedAt.toISOString(),
    minutes: valid.minutes,
    item_id: itemId,
  });
  // 404: no such table yet (some PostgREST versions answer with an empty body).
  if (isMissingTable(error) || (error && status === 404))
    return { ok: false, error: he.focus.notReady, notReady: true };
  if (error) return { ok: false, error: he.common.genericError };
  revalidatePath("/focus");
  revalidatePath("/reports");
  revalidatePath("/review");
  return { ok: true };
}
