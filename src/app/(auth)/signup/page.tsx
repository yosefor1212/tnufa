import Link from "next/link";
import { he } from "@/lib/i18n/he";
import { AuthCard, GoogleButton, OrDivider, SignupForm } from "@/features/auth";

export const metadata = { title: he.auth.signupTitle };

export default async function SignupPage({ searchParams }: PageProps<"/signup">) {
  const { next } = await searchParams;
  const nextPath = typeof next === "string" ? next : undefined;
  return (
    <AuthCard
      title={he.auth.signupTitle}
      footer={
        <>
          {he.auth.haveAccount}{" "}
          <Link className="text-brand-700 font-medium underline" href="/login">
            {he.auth.toLogin}
          </Link>
        </>
      }
    >
      <GoogleButton next={nextPath} />
      <OrDivider />
      <SignupForm next={nextPath} />
    </AuthCard>
  );
}
