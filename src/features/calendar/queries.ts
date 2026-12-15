import "server-only";
import { isMissingTable } from "@/lib/supabase/missing-column";
import { createClient } from "@/lib/supabase/server";

export type MyFeed = {
  /** false before migration 0024 runs */
  ready: boolean;
  token: string | null;
  items: { id: string; name: string }[];
};

/** My calendar link (if any) and my items, for the filters. */
export async function getMyFeed(): Promise<MyFeed> {
  const supabase = await createClient();
  const [{ data, error }, { data: items }] = await Promise.all([
    supabase.from("calendar_feeds").select("token").is("revoked_at", null).maybeSingle(),
    supabase.from("items").select("id, name").is("archived_at", null).order("name"),
  ]);
  if (isMissingTable(error)) return { ready: false, token: null, items: [] };
  return { ready: true, token: data?.token ?? null, items: items ?? [] };
}
