import { createClient } from "@/lib/supabase/server";
import { getDocumentDownloadUrl } from "@/features/documents";

/**
 * Download of an uploaded file. The row is read with the person's own permissions (RLS decides who
 * sees a document, including "editors only"); only then a short-lived address is issued.
 */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return new Response("not found", { status: 404 });
  const supabase = await createClient();
  const url = await getDocumentDownloadUrl(supabase, id);
  if (!url) return new Response("not found", { status: 404 });
  return new Response(null, {
    status: 302,
    headers: { location: url, "cache-control": "private, no-store" },
  });
}
