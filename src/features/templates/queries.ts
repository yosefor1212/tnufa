import "server-only";
import { isMissingTable } from "@/lib/supabase/missing-column";
import { createClient } from "@/lib/supabase/server";
import { builtinOptions, parsePayload, type TemplateOption } from "./payload";

export type MyTemplate = { id: string; name: string; taskCount: number };

/** My templates, or null before migration 0028. */
export async function getMyTemplates(): Promise<MyTemplate[] | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("item_templates")
    .select("id, name, payload")
    .order("created_at");
  if (isMissingTable(error)) return null;
  return (data ?? []).map((t) => ({
    id: t.id,
    name: t.name,
    taskCount: parsePayload(t.payload).tasks.length,
  }));
}

/** Choices for the new-item form: built-in, then mine. */
export async function getTemplateOptions(): Promise<TemplateOption[]> {
  const mine = (await getMyTemplates()) ?? [];
  return [
    ...builtinOptions(),
    ...mine.map((t) => ({ value: `u:${t.id}`, name: t.name, taskCount: t.taskCount, mine: true })),
  ];
}
