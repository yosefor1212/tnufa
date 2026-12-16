"use server";

import { revalidatePath } from "next/cache";
import { isLocalDate } from "@/lib/dates";
import { he } from "@/lib/i18n/he";
import { createClient } from "@/lib/supabase/server";
import { MAX_ROWS, MAX_TITLE, titleKey, type Urgency } from "./parse";

export type ImportRow = { title: string; due: string; urgency: Urgency | null };
export type ImportResult = { error: string } | { created: number; skipped: number };

const UUID = /^[0-9a-f-]{36}$/i;
const URGENCIES: readonly string[] = ["urgent", "medium", "general"];

/**
 * Adds the approved rows to one item as open tasks. The preview already skipped duplicates and
 * history; this checks again against what is in the item now, so a second import of the same
 * file (or a second tab) adds nothing twice. Imported work is never marked done.
 */
export async function importTasks(itemId: string, rows: ImportRow[]): Promise<ImportResult> {
  const t = he.import.errors;
  if (!UUID.test(itemId)) return { error: t.noItem };
  if (!Array.isArray(rows) || rows.length > MAX_ROWS) return { error: t.save };
  const supabase = await createClient();

  const { data: existing, error: readError } = await supabase
    .from("tasks")
    .select("title")
    .eq("item_id", itemId);
  if (readError) return { error: t.save };
  const seen = new Set((existing ?? []).map((r) => titleKey(r.title)));

  const fresh: {
    item_id: string;
    title: string;
    due_on: string | null;
    urgency: Urgency | null;
  }[] = [];
  let skipped = 0;
  for (const row of rows) {
    const title = String(row?.title ?? "")
      .trim()
      .slice(0, MAX_TITLE);
    if (!title) continue;
    const key = titleKey(title);
    if (seen.has(key)) {
      skipped++;
      continue;
    }
    seen.add(key);
    const due = String(row.due ?? "");
    fresh.push({
      item_id: itemId,
      title,
      due_on: due && isLocalDate(due) ? due : null,
      urgency: URGENCIES.includes(String(row.urgency)) ? (row.urgency as Urgency) : null,
    });
  }
  if (!fresh.length) return { created: 0, skipped };

  const { data, error } = await supabase.from("tasks").insert(fresh).select("id");
  if (error) return { error: error.code === "42501" ? t.noPermission : t.save };
  revalidatePath("/today");
  revalidatePath("/items");
  revalidatePath(`/items/${itemId}`);
  return { created: data?.length ?? fresh.length, skipped };
}

/** The titles already in the item (open and done), to show duplicates in the preview. */
export async function getTaskTitles(itemId: string): Promise<string[]> {
  if (!UUID.test(itemId)) return [];
  const supabase = await createClient();
  const { data } = await supabase.from("tasks").select("title").eq("item_id", itemId);
  return (data ?? []).map((r) => r.title);
}
