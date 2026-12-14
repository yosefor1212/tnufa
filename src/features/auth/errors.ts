import { he } from "@/lib/i18n/he";

/** Maps Supabase Auth error codes/messages to friendly Hebrew text. */
export function authErrorMessage(
  error: { code?: string; message?: string } | null | undefined,
): string {
  const code = error?.code ?? "";
  const msg = (error?.message ?? "").toLowerCase();
  const t = he.auth.errors;
  if (code === "invalid_credentials" || msg.includes("invalid login")) return t.invalidCredentials;
  if (code === "email_not_confirmed" || msg.includes("not confirmed")) return t.emailNotConfirmed;
  if (
    code === "user_already_exists" ||
    code === "email_exists" ||
    msg.includes("already registered")
  )
    return t.userExists;
  if (code === "weak_password" || msg.includes("password should be")) return t.weakPassword;
  if (
    code === "email_address_invalid" ||
    code === "validation_failed" ||
    msg.includes("invalid email")
  )
    return t.invalidEmail;
  if (
    code === "over_request_rate_limit" ||
    code === "over_email_send_rate_limit" ||
    msg.includes("rate limit")
  )
    return t.rateLimited;
  if (code === "otp_expired" || code === "flow_state_expired" || code === "bad_code_verifier")
    return t.linkInvalid;
  return t.generic;
}

/** Only allow redirects to paths inside the app (prevents open redirects). */
export function safeNextPath(next: string | null | undefined, fallback = "/today"): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\"))
    return fallback;
  return next;
}
