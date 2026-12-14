import { he } from "@/lib/i18n/he";
import { LegalPage } from "@/features/legal";

export const metadata = { title: he.legal.privacyTitle };

export default function PrivacyPage() {
  return <LegalPage kind="privacy" />;
}
