"use server";

import { redirect } from "next/navigation";
import { getSiteUrl } from "@/lib/env";
import { he } from "@/lib/i18n/he";
import { createClient } from "@/lib/supabase/server";
import { authErrorMessage, isEmailNotConfirmed, safeNextPath } from "./errors";
import type { AuthFormState } from "./types";

const MIN_PASSWORD = 8;

function field(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value.trim() : "";
}

function callbackUrl(next: string): string {
  return `${getSiteUrl()}/auth/callback?next=${encodeURIComponent(next)}`;
}

export async function signIn(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: field(formData, "email"),
    password: String(formData.get("password") ?? ""),
  });
  if (error)
    return { error: authErrorMessage(error), needsConfirmation: isEmailNotConfirmed(error) };
  redirect(safeNextPath(field(formData, "next")));
}

/** Sends a new confirmation email. Same answer whether or not the account exists. */
export async function resendConfirmation(
  _prev: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const email = field(formData, "email");
  if (!email) return { error: he.auth.resendNeedsEmail };
  const supabase = await createClient();
  const { error } = await supabase.auth.resend({
    type: "signup",
    email,
    options: { emailRedirectTo: callbackUrl(safeNextPath(field(formData, "next"))) },
  });
  if (error && (error.code?.startsWith("over_") || error.code === "email_address_invalid"))
    return { error: authErrorMessage(error) };
  return { success: he.auth.resendSent };
}

export async function signUp(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const password = String(formData.get("password") ?? "");
  if (password.length < MIN_PASSWORD) return { error: he.auth.errors.weakPassword };
  const next = safeNextPath(field(formData, "next"));

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: field(formData, "email"),
    password,
    options: {
      data: { display_name: field(formData, "displayName") },
      emailRedirectTo: callbackUrl(next),
    },
  });
  if (error) return { error: authErrorMessage(error) };
  // With email confirmation on, there is no session yet.
  if (!data.session) return { success: he.auth.checkEmail };
  redirect(next);
}

export async function signInWithGoogle(formData: FormData): Promise<void> {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: callbackUrl(safeNextPath(field(formData, "next"))) },
  });
  if (error || !data.url) redirect("/login?error=oauth");
  redirect(data.url);
}

export async function requestPasswordReset(
  _prev: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(field(formData, "email"), {
    redirectTo: callbackUrl("/reset-password"),
  });
  // Same answer whether or not the address exists, so accounts can't be probed.
  if (error && error.code?.startsWith("over_")) return { error: authErrorMessage(error) };
  return { success: he.auth.resetSent };
}

export async function updatePassword(
  _prev: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const password = String(formData.get("password") ?? "");
  if (password.length < MIN_PASSWORD) return { error: he.auth.errors.weakPassword };
  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password });
  if (error) return { error: authErrorMessage(error) };
  redirect("/today");
}

export async function signOut(formData?: FormData): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut();
  // Optional: come back to a page after signing in again (e.g. an invitation).
  const next = formData ? field(formData, "next") : "";
  redirect(next ? `/login?next=${encodeURIComponent(safeNextPath(next))}` : "/login");
}
