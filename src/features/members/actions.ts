"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { he } from "@/lib/i18n/he";
import { createClient } from "@/lib/supabase/server";
import { requireProfile } from "@/features/auth";
import { getMyBilling } from "@/features/billing";
import { canAddMember } from "@/lib/permissions";
import { isMissingColumn } from "@/lib/supabase/missing-column";
import { sendInviteEmail } from "./email";
import { inviteLink } from "./links";
import type { MembersActionResult } from "./types";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ROLES = ["editor", "viewer"] as const;
type InviteRole = (typeof ROLES)[number];

function refresh(itemId: string) {
  revalidatePath(`/items/${itemId}`);
  revalidatePath("/items");
  revalidatePath("/today");
}

const toRole = (value: unknown): InviteRole | null => ROLES.find((r) => r === value) ?? null;

/** Owner invites someone by email. RLS lets only the owner insert invitations. */
export async function inviteMember(
  itemId: string,
  _prev: MembersActionResult,
  fd: FormData,
): Promise<MembersActionResult> {
  const email = String(fd.get("email") ?? "")
    .trim()
    .toLowerCase();
  const role = toRole(fd.get("role")) ?? "editor";
  const m = he.members.errors;
  if (!EMAIL.test(email) || email.length > 254)
    return { fieldErrors: { "invite-email": m.invalidEmail } };

  const profile = await requireProfile();
  if (email === profile.email.toLowerCase()) return { fieldErrors: { "invite-email": m.self } };
  const supabase = await createClient();

  const [{ data: item }, { data: members }] = await Promise.all([
    supabase.from("items").select("name").eq("id", itemId).maybeSingle(),
    supabase.from("item_members").select("user_id").eq("item_id", itemId),
  ]);
  if (!item) return { error: m.noPermission };
  const ids = (members ?? []).map((x) => x.user_id);
  const { data: memberProfiles } = ids.length
    ? await supabase.from("profiles").select("email").in("id", ids)
    : { data: [] };
  if ((memberProfiles ?? []).some((p) => p.email.toLowerCase() === email)) {
    return { fieldErrors: { "invite-email": m.alreadyMember } };
  }

  // Plan limit (10c, only while BILLING_ENABLED): members + other pending invitations, owner included.
  const billing = await getMyBilling();
  if (billing.billingOn) {
    const { data: pending } = await supabase
      .from("invitations")
      .select("email")
      .eq("item_id", itemId)
      .is("accepted_at", null);
    const others = (pending ?? []).filter((i) => i.email.toLowerCase() !== email).length;
    if (!canAddMember(billing.limits, ids.length + others, true)) {
      return {
        error: he.billing.limits.members(billing.planName, billing.limits.maxMembers),
        upgrade: true,
      };
    }
  }

  // A new invitation replaces any earlier pending one for the same address.
  await supabase
    .from("invitations")
    .delete()
    .eq("item_id", itemId)
    .ilike("email", email)
    .is("accepted_at", null);
  const { data: invite, error } = await supabase
    .from("invitations")
    .insert({ item_id: itemId, email, role, invited_by: profile.id })
    .select("token")
    .single();
  if (error || !invite) {
    return { error: error?.code === "42501" ? m.noPermission : he.common.genericError };
  }

  const link = inviteLink(invite.token);
  const sent = await sendInviteEmail({
    to: email,
    inviter: profile.display_name || profile.email,
    itemName: item.name,
    role,
    link,
  });
  refresh(itemId);
  return sent === "sent"
    ? { success: he.members.inviteSent(email) }
    : { success: he.members.inviteNotSent(email), inviteLink: link };
}

export async function cancelInvite(itemId: string, inviteId: string): Promise<MembersActionResult> {
  const supabase = await createClient();
  const { error } = await supabase.from("invitations").delete().eq("id", inviteId);
  if (error) return { error: he.common.genericError };
  refresh(itemId);
  return undefined;
}

/** Owner changes a participant's role (editor/viewer). RLS: owner only, never the owner row. */
export async function changeRole(
  itemId: string,
  userId: string,
  role: string,
): Promise<MembersActionResult> {
  const valid = toRole(role);
  if (!valid) return { error: he.common.genericError };
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("item_members")
    .update({ role: valid })
    .eq("item_id", itemId)
    .eq("user_id", userId)
    .neq("role", "owner")
    .select("user_id");
  if (error || !data?.length) return { error: he.members.errors.noPermission };
  refresh(itemId);
  return undefined;
}

/** Owner sets a participant's area of responsibility (up to 60 characters; empty clears it). */
export async function setResponsibility(
  itemId: string,
  userId: string,
  text: string,
): Promise<MembersActionResult> {
  const value = text.replace(/\s+/g, " ").trim();
  if (value.length > 60) return { error: he.members.responsibilityTooLong };
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("item_members")
    .update({ responsibility: value || null })
    .eq("item_id", itemId)
    .eq("user_id", userId)
    .neq("role", "owner")
    .select("user_id");
  if (error || !data?.length) {
    return {
      error: isMissingColumn(error)
        ? he.members.responsibilityNotReady
        : he.members.errors.noPermission,
    };
  }
  refresh(itemId);
  return { success: he.members.responsibilitySaved };
}

export async function removeMember(itemId: string, userId: string): Promise<MembersActionResult> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("item_members")
    .delete()
    .eq("item_id", itemId)
    .eq("user_id", userId)
    .neq("role", "owner")
    .select("user_id");
  if (error || !data?.length) return { error: he.members.errors.noPermission };
  refresh(itemId);
  return undefined;
}

/** A participant (not the owner) leaves a shared item. */
export async function leaveItem(itemId: string): Promise<MembersActionResult> {
  const profile = await requireProfile();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("item_members")
    .delete()
    .eq("item_id", itemId)
    .eq("user_id", profile.id)
    .neq("role", "owner")
    .select("user_id");
  if (error || !data?.length) return { error: he.common.genericError };
  revalidatePath("/items");
  revalidatePath("/today");
  redirect("/items");
}

/** Joins the item from an invitation link, then opens it. */
export async function acceptInvite(token: string): Promise<MembersActionResult> {
  const supabase = await createClient();
  const { data: itemId, error } = await supabase.rpc("accept_invitation", { p_token: token });
  if (error || !itemId) {
    const t = he.invite.errors;
    const msg = error?.message ?? "";
    if (msg.includes("invite_expired")) return { error: t.expired };
    if (msg.includes("invite_used")) return { error: t.accepted };
    if (msg.includes("invite_not_found")) return { error: t.not_found };
    return { error: t.generic };
  }
  revalidatePath("/items");
  redirect(`/items/${itemId}`);
}
