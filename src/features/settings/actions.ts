"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { he } from "@/lib/i18n/he";
import { createClient } from "@/lib/supabase/server";
import { parseProfileForm } from "./validation";

export type SettingsFormState = { error?: string; success?: string } | undefined;

export async function updateProfile(
  _prev: SettingsFormState,
  formData: FormData,
): Promise<SettingsFormState> {
  const input = parseProfileForm(formData);
  if (!input) return { error: he.settings.invalidValues };

  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims?.sub;
  if (!userId) redirect("/login");

  const { error } = await supabase.from("profiles").update(input).eq("id", userId);
  if (error) return { error: he.common.genericError };
  revalidatePath("/", "layout");
  return { success: he.settings.savedOk };
}

export async function deleteAccount(
  _prev: SettingsFormState,
  formData: FormData,
): Promise<SettingsFormState> {
  if (String(formData.get("confirm") ?? "").trim() !== he.settings.deleteConfirmWord) {
    return { error: he.settings.deleteConfirmMismatch };
  }
  const supabase = await createClient();
  const { error } = await supabase.rpc("delete_my_account");
  if (error) return { error: he.common.genericError };
  await supabase.auth.signOut();
  redirect("/login");
}
