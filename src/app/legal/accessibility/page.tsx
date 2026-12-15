import { he } from "@/lib/i18n/he";
import { LegalPage } from "@/features/legal";

export const metadata = { title: he.legal.accessibilityTitle };

export default function AccessibilityPage() {
  return <LegalPage kind="accessibility" />;
}
