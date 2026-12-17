import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Database } from "@/types/database";
import { BUCKET } from "./logic";

/**
 * A short-lived download address for an uploaded file, or null. The row is read with the CALLER's
 * client, so RLS decides whether they may see this document at all; the secret key is used only
 * afterwards, to sign the address. The file is always sent as a download, never opened in the page.
 */
export async function getDocumentDownloadUrl(
  supabase: SupabaseClient<Database>,
  documentId: string,
): Promise<string | null> {
  const { data: doc, error } = await supabase
    .from("item_documents")
    .select("storage_path, file_name")
    .eq("id", documentId)
    .maybeSingle();
  if (error || !doc?.storage_path) return null;
  const admin = createAdminClient();
  if (!admin) return null;
  const signed = await admin.storage
    .from(BUCKET)
    .createSignedUrl(doc.storage_path, 60, { download: doc.file_name ?? true });
  return signed.data?.signedUrl ?? null;
}
