import "server-only";
import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { safeNextPath } from "./errors";

/** Finishes email confirmation, password reset and Google sign-in links. */
export async function handleAuthCallback(request: NextRequest): Promise<NextResponse> {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const next = safeNextPath(searchParams.get("next"));

  const isReset = next === "/reset-password";
  const failed = (reason: "link" | "expired") =>
    NextResponse.redirect(
      isReset ? `${origin}/forgot-password?error=link` : `${origin}/login?error=${reason}`,
    );

  // Supabase may report a failed link in the query (the hash variant is handled on /login).
  const errorCode = searchParams.get("error_code") ?? searchParams.get("error");
  if (errorCode) return failed(errorCode === "otp_expired" ? "expired" : "link");

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(`${origin}${next}`);
    // A confirmation link opened in another browser/app than the sign-up: Supabase has
    // already confirmed the email, only the automatic sign-in can't finish here.
    if (!isReset && error.code === "pkce_code_verifier_not_found") {
      return NextResponse.redirect(`${origin}/login?notice=confirmed`);
    }
  }
  return failed("link");
}

/** Signs the user out (POST only) and sends them to /login. */
export async function handleSignOut(request: NextRequest): Promise<NextResponse> {
  const supabase = await createClient();
  await supabase.auth.signOut();
  return NextResponse.redirect(`${request.nextUrl.origin}/login`, { status: 303 });
}
