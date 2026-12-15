import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { isMissingColumn } from "@/lib/supabase/missing-column";
import type { Database, Json } from "@/types/database";
import { BUILTIN, parsePayload, parseTemplateRef, type TemplatePayload } from "./payload";

type Client = SupabaseClient<Database>;

async function loadPayload(supabase: Client, ref: string): Promise<TemplatePayload | null> {
  const parsed = parseTemplateRef(ref);
  if (!parsed) return null;
  if ("builtin" in parsed) return parsePayload(BUILTIN[parsed.builtin]);
  const { data } = await supabase
    .from("item_templates")
    .select("payload")
    .eq("id", parsed.id)
    .maybeSingle();
  return data ? parsePayload(data.payload) : null;
}

const entryId = () => crypto.randomUUID().replaceAll("-", "").slice(0, 12);

/**
 * Adds a template's tasks (in order) and tags to a new item. Returns false when the template
 * wasn't found. A database without the newer columns gets the parts it has (fallback per level).
 */
export async function applyTemplate(
  supabase: Client,
  itemId: string,
  ref: string,
): Promise<boolean> {
  const payload = await loadPayload(supabase, ref);
  if (!payload) return false;
  if (payload.tags?.length) {
    // Before migration 0027 there is no tags column: skip them.
    await supabase.from("items").update({ tags: payload.tags }).eq("id", itemId);
  }
  // 0: everything; 1: without checklist (0026) and kind (0023); 2: without planning (0013); 3: title.
  let level = 0;
  for (const t of payload.tasks) {
    const rows: Database["public"]["Tables"]["tasks"]["Insert"][] = [
      {
        item_id: itemId,
        title: t.title,
        urgency: t.urgency ?? null,
        duration_min: t.duration_min ?? null,
        kind: t.kind ?? "task",
        checklist: (t.checklist ?? []).map((title) => ({
          id: entryId(),
          title,
          done: false,
        })) as Json,
      },
      {
        item_id: itemId,
        title: t.title,
        urgency: t.urgency ?? null,
        duration_min: t.duration_min ?? null,
      },
      { item_id: itemId, title: t.title },
    ];
    while (level < rows.length) {
      const { error } = await supabase.from("tasks").insert(rows[level]);
      if (!error) break;
      if (!isMissingColumn(error)) return true;
      level += 1;
    }
  }
  return true;
}
