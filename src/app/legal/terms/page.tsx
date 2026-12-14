import { he } from "@/lib/i18n/he";
import { LegalPage } from "@/features/legal";

export const metadata = { title: he.legal.termsTitle };

export default function TermsPage() {
  return <LegalPage kind="terms" />;
}
