import type { FormResult } from "@/lib/forms";
import type { MemberRole } from "@/types/database";

export type MembersActionResult =
  | (FormResult & {
      /** Shown when the invitation email could not be sent: the owner copies it instead. */
      inviteLink?: string;
      /** The plan's people limit stopped this (10c): show a link to the pricing page. */
      upgrade?: boolean;
    })
  | undefined;

export type PendingInvite = {
  id: string;
  email: string;
  role: MemberRole;
  link: string;
  expiresAt: string;
  expired: boolean;
};

export type InvitePreview = {
  token: string;
  status: "valid" | "expired" | "accepted" | "not_found";
  itemName: string;
  inviterName: string;
  role: MemberRole;
  email: string;
  /** The signed-in user's email, or null when logged out. */
  currentEmail: string | null;
};
