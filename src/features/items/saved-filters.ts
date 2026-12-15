import "server-only";
import { isMissingTable } from "@/lib/supabase/missing-column";
import { createClient } from "@/lib/supabase/server";

export type SavedFilter = { id: string; name: string; query: string };

/** My saved filters for the items list, or null before migration 0027 (the feature stays hidden). */
export async function getMySavedFilters(): Promise<SavedFilter[] | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("saved_filters")
    .select("id, name, query")
    .eq("path", "/items")
    .order("created_at");
  if (isMissingTable(error)) return null;
  return data ?? [];
}
