import "server-only";
import { createClient } from "@/lib/supabase/server";
import { inviteLink } from "./links";
import type { InvitePreview, PendingInvite } from "./types";

/** Invitations not yet accepted (the owner is the only one RLS lets read them). */
export async function getPendingInvites(itemId: string): Promise<PendingInvite[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("invitations")
    .select("id, email, role, token, expires_at")
    .eq("item_id", itemId)
    .is("accepted_at", null)
    .order("created_at", { ascending: false });
  const now = new Date().toISOString();
  return (data ?? []).map((i) => ({
    id: i.id,
    email: i.email,
    role: i.role,
    link: inviteLink(i.token),
    expiresAt: i.expires_at,
    expired: i.expires_at < now,
  }));
}

/** What the invitation page shows. Works logged out (the token is the key). */
export async function getInvitePreview(token: string): Promise<InvitePreview> {
  const supabase = await createClient();
  const [{ data }, { data: claims }] = await Promise.all([
    /^[0-9a-f]{20,100}$/i.test(token)
      ? supabase.rpc("invitation_preview", { p_token: token })
      : Promise.resolve({ data: null }),
    supabase.auth.getClaims(),
  ]);
  const row = data?.[0];
  const email = claims?.claims?.email;
  return {
    token,
    status: row?.status ?? "not_found",
    itemName: row?.item_name ?? "",
    inviterName: row?.inviter_name ?? "",
    role: row?.role ?? "viewer",
    email: row?.email ?? "",
    currentEmail: typeof email === "string" ? email : null,
  };
}
