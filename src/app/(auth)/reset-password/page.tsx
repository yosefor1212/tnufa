import { he } from "@/lib/i18n/he";
import { AuthCard, ResetPasswordForm } from "@/features/auth";

export const metadata = { title: he.auth.resetTitle };

export default function ResetPasswordPage() {
  return (
    <AuthCard title={he.auth.resetTitle}>
      <ResetPasswordForm />
    </AuthCard>
  );
}
