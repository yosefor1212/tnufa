import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import type { ProfileRow } from "@/types/database";

/**
 * The logged-in user's profile (fetched once per request).
 * No session → /login. Session but no readable profile → error page
 * (redirecting would loop, because /login sends logged-in users back).
 */
export const requireProfile = cache(async (): Promise<ProfileRow> => {
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims?.sub;
  if (!userId) redirect("/login");

  const { data: profile, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", userId)
    .maybeSingle();
  if (error || !profile) {
    throw new Error(`profile unavailable: ${error?.code ?? "missing"}`);
  }
  return profile;
});
