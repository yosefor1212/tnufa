import Link from "next/link";
import { he } from "@/lib/i18n/he";
import { AuthCard, GoogleButton, OrDivider, SignupForm } from "@/features/auth";

export const metadata = { title: he.auth.signupTitle };

export default async function SignupPage({ searchParams }: PageProps<"/signup">) {
  const { next, email, ref } = await searchParams;
  const nextPath = typeof next === "string" ? next : undefined;
  return (
    <AuthCard
      title={he.auth.signupTitle}
      footer={
        <>
          {he.auth.haveAccount}{" "}
          <Link
            className="text-ink font-medium underline"
            href={nextPath ? `/login?next=${encodeURIComponent(nextPath)}` : "/login"}
          >
            {he.auth.toLogin}
          </Link>
        </>
      }
    >
      <p className="bg-wash rounded-2xl p-3 text-center text-sm">{he.auth.signupBenefit}</p>
      <GoogleButton next={nextPath} />
      <OrDivider />
      <SignupForm
        next={nextPath}
        email={typeof email === "string" ? email : undefined}
        referral={typeof ref === "string" && /^[a-z0-9]{8}$/.test(ref) ? ref : undefined}
      />
    </AuthCard>
  );
}
