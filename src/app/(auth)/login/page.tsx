import Link from "next/link";
import { he } from "@/lib/i18n/he";
import { AuthCard, GoogleButton, LoginForm, OrDivider } from "@/features/auth";

export const metadata = { title: he.auth.loginTitle };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { next, error, notice } = await searchParams;
  const nextPath = typeof next === "string" ? next : undefined;
  const initialError =
    error === "expired"
      ? he.auth.errors.linkExpired
      : error === "link"
        ? he.auth.errors.linkInvalid
        : error
          ? he.auth.errors.generic
          : undefined;
  const initialNotice = notice === "confirmed" ? he.auth.emailConfirmed : undefined;
  return (
    <AuthCard
      title={he.auth.loginTitle}
      footer={
        <>
          {he.auth.noAccount}{" "}
          <Link
            className="text-brand-700 font-medium underline"
            href={nextPath ? `/signup?next=${encodeURIComponent(nextPath)}` : "/signup"}
          >
            {he.auth.toSignup}
          </Link>
        </>
      }
    >
      <GoogleButton next={nextPath} />
      <OrDivider />
      <LoginForm
        next={nextPath}
        initialError={initialError}
        initialNotice={initialNotice}
        offerResend={error === "expired" || error === "link"}
      />
    </AuthCard>
  );
}
