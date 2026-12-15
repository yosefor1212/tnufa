"use server";

import { revalidatePath } from "next/cache";
import type { FormResult } from "@/lib/forms";
import { he } from "@/lib/i18n/he";
import { isMissingTable } from "@/lib/supabase/missing-column";
import { createClient } from "@/lib/supabase/server";
import { requireProfile } from "@/features/auth";
import { filtersToQuery, parseItemFilters } from "./filters";

/** Saves the current list filters under a name (the same name again replaces it). */
export async function saveFilter(
  query: string,
  _prev: FormResult | undefined,
  fd: FormData,
): Promise<FormResult | undefined> {
  const s = he.items.saved;
  const name = String(fd.get("filter-name") ?? "")
    .replace(/\s+/g, " ")
    .trim();
  if (!name) return { fieldErrors: { "filter-name": he.forms.required(s.nameLabel) } };
  if (name.length > 40)
    return { fieldErrors: { "filter-name": he.forms.tooLong(s.nameLabel, 40) } };
  // Only filters the list understands, in a fixed form.
  const clean = filtersToQuery(parseItemFilters(Object.fromEntries(new URLSearchParams(query))));
  const profile = await requireProfile();
  const supabase = await createClient();
  const { error } = await supabase
    .from("saved_filters")
    .upsert(
      { user_id: profile.id, name, path: "/items", query: clean },
      { onConflict: "user_id,name" },
    );
  if (isMissingTable(error)) return { error: s.notReady };
  if (error?.code === "23514") return { error: s.tooMany };
  if (error) return { error: he.common.genericError };
  revalidatePath("/items");
  return { success: s.saved };
}

export async function deleteFilter(id: string): Promise<FormResult> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return { error: he.common.genericError };
  const supabase = await createClient();
  const { error } = await supabase.from("saved_filters").delete().eq("id", id);
  if (error) return { error: he.common.genericError };
  revalidatePath("/items");
  return {};
}
