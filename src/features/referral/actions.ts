"use server";

import { getSiteUrl } from "@/lib/env";
import { refCodeFor } from "@/lib/referral";
import { requireProfile } from "@/features/auth";

/** 17ז: my "שיתוף תנופה" link: signup, with my short code. */
export async function getShareLink(): Promise<string> {
  const profile = await requireProfile();
  return `${getSiteUrl()}/signup?ref=${refCodeFor(profile.id)}`;
}
