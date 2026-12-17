"use server";

import { revalidatePath } from "next/cache";
import { he } from "@/lib/i18n/he";
import { requireProfile } from "@/features/auth";
import { isMissingTable } from "@/lib/supabase/missing-column";
import { createClient } from "@/lib/supabase/server";
import { parseDocumentUrl, parseVisibility } from "./logic";

type Result = { error?: string; success?: string } | undefined;
const UUID = /^[0-9a-f-]{36}$/i;

export async function addDocument(
  itemId: string,
  input: { title: string; url: string; note: string; visibility: string },
): Promise<Result> {
  const d = he.stage3.documents;
  const profile = await requireProfile();
  if (!UUID.test(itemId)) return { error: he.common.genericError };
  const title = input.title.trim().slice(0, 120);
  if (!title) return { error: d.errors.title };
  const url = parseDocumentUrl(input.url);
  if (!url) return { error: d.errors.url };
  const supabase = await createClient();
  const { error } = await supabase.from("item_documents").insert({
    item_id: itemId,
    title,
    url,
    note: input.note.trim().slice(0, 300) || null,
    visibility: parseVisibility(input.visibility),
    created_by: profile.id,
  });
  if (isMissingTable(error)) return { error: d.errors.unavailable };
  if (error) return { error: he.items.errors.noPermission };
  revalidatePath(`/items/${itemId}`);
  return { success: he.common.saved };
}

export async function deleteDocument(documentId: string): Promise<Result> {
  if (!UUID.test(documentId)) return { error: he.common.genericError };
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("item_documents")
    .delete()
    .eq("id", documentId)
    .select("item_id");
  if (error || !data?.length) return { error: he.items.errors.noPermission };
  revalidatePath(`/items/${data[0].item_id}`);
  return { success: he.common.saved };
}
