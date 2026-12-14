import Link from "next/link";
import { he } from "@/lib/i18n/he";
import { AuthCard, ForgotPasswordForm } from "@/features/auth";

export const metadata = { title: he.auth.forgotTitle };

export default function ForgotPasswordPage() {
  return (
    <AuthCard
      title={he.auth.forgotTitle}
      footer={
        <Link className="text-brand-700 underline" href="/login">
          {he.auth.toLogin}
        </Link>
      }
    >
      <ForgotPasswordForm />
    </AuthCard>
  );
}
