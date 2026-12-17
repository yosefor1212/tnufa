"use server";

import { revalidatePath } from "next/cache";
import { he } from "@/lib/i18n/he";
import { requireProfile } from "@/features/auth";
import { isMissingColumn, isMissingTable } from "@/lib/supabase/missing-column";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { canDo } from "@/lib/permissions";
import {
  BUCKET,
  MAX_FILE_BYTES,
  checkFile,
  isOwnPath,
  parseDocumentUrl,
  parseVisibility,
  storagePathFor,
} from "./logic";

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
  // The file path is read first (before migration 0043 the column does not exist: links only).
  const found = await supabase
    .from("item_documents")
    .select("item_id, storage_path")
    .eq("id", documentId)
    .maybeSingle();
  const path = found.error ? null : (found.data?.storage_path ?? null);
  const { data, error } = await supabase
    .from("item_documents")
    .delete()
    .eq("id", documentId)
    .select("item_id");
  if (error || !data?.length) return { error: he.items.errors.noPermission };
  // The file goes with its row (best effort: a leftover object is private and unreachable).
  if (path) await createAdminClient()?.storage.from(BUCKET).remove([path]);
  revalidatePath(`/items/${data[0].item_id}`);
  return { success: he.common.saved };
}

export type PrepareResult =
  { error: string } | { documentId: string; path: string; token: string; mime: string };

/**
 * Step 1 of an upload: checks the file and that the person can edit the item, then issues a
 * one-time upload address for a fresh path. The file itself goes straight from the browser to
 * private storage (it is too big for a server action). Nothing is saved in the item yet.
 */
export async function prepareUpload(
  itemId: string,
  file: { name: string; size: number },
): Promise<PrepareResult> {
  const d = he.stage3.documents;
  const profile = await requireProfile();
  if (!UUID.test(itemId)) return { error: he.common.genericError };
  const check = checkFile(file);
  if (!check.ok) return { error: d.errors[check.reason] };
  const supabase = await createClient();
  const { data: member } = await supabase
    .from("item_members")
    .select("role")
    .eq("item_id", itemId)
    .eq("user_id", profile.id)
    .maybeSingle();
  if (!canDo(member?.role, "editContent")) return { error: he.items.errors.noPermission };
  const admin = createAdminClient();
  if (!admin) return { error: d.errors.storageOff };
  const bucket = await admin.storage.getBucket(BUCKET);
  if (bucket.error) {
    const made = await admin.storage.createBucket(BUCKET, {
      public: false,
      fileSizeLimit: MAX_FILE_BYTES,
    });
    if (made.error) return { error: d.errors.storageOff };
  }
  const space = await supabase.rpc("item_storage", { p_item: itemId });
  const left = space.data?.[0];
  if (left && Number(left.used) + file.size > Number(left.limit)) return { error: d.errors.quota };
  const documentId = crypto.randomUUID();
  const path = storagePathFor(itemId, documentId, check.extension);
  const signed = await admin.storage.from(BUCKET).createSignedUploadUrl(path);
  if (signed.error || !signed.data) return { error: d.errors.storageOff };
  return { documentId, path, token: signed.data.token, mime: check.mime };
}

/**
 * Step 2: after the browser uploaded, record the file in the item. The row is written with the
 * person's own permissions (RLS), the real size is read from storage, and a file that cannot be
 * recorded is removed again, so nothing is left behind.
 */
export async function registerUpload(
  itemId: string,
  input: {
    documentId: string;
    path: string;
    name: string;
    title: string;
    note: string;
    visibility: string;
  },
): Promise<Result> {
  const d = he.stage3.documents;
  const profile = await requireProfile();
  if (!UUID.test(itemId) || !UUID.test(input.documentId)) return { error: he.common.genericError };
  if (!isOwnPath(input.path, itemId) || !input.path.includes(input.documentId)) {
    return { error: he.common.genericError };
  }
  const admin = createAdminClient();
  if (!admin) return { error: d.errors.storageOff };
  const drop = () => admin.storage.from(BUCKET).remove([input.path]);

  const listed = await admin.storage.from(BUCKET).list(itemId, { search: input.documentId });
  const stored = listed.data?.find((o) => input.path.endsWith(`/${o.name}`));
  const size = Number(stored?.metadata?.size ?? 0);
  const check = checkFile({ name: input.name, size });
  if (!stored || !check.ok || !input.path.endsWith(`.${check.extension}`)) {
    await drop();
    return { error: d.errors[check.ok ? "empty" : check.reason] };
  }
  const supabase = await createClient();
  const { error } = await supabase.from("item_documents").insert({
    id: input.documentId,
    item_id: itemId,
    title: input.title.trim().slice(0, 120) || check.fileName,
    url: null,
    storage_path: input.path,
    file_name: check.fileName,
    size_bytes: size,
    mime_type: check.mime,
    note: input.note.trim().slice(0, 300) || null,
    visibility: parseVisibility(input.visibility),
    created_by: profile.id,
  });
  if (error) {
    await drop();
    if (error.message.includes("storage_quota")) return { error: d.errors.quota };
    return {
      error:
        isMissingTable(error) || isMissingColumn(error) ? d.errors.unavailable : d.errors.saveFile,
    };
  }
  revalidatePath(`/items/${itemId}`);
  return { success: he.common.saved };
}
