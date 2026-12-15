import Link from "next/link";
import { he } from "@/lib/i18n/he";

const link = "text-muted inline-flex min-h-11 items-center underline-offset-2 hover:underline";

/** Links that every page carries: accessibility statement, privacy, terms. */
export function SiteFooter({ className = "" }: { className?: string }) {
  return (
    <footer className={`text-sm print:hidden ${className}`}>
      <nav aria-label={he.nav.footerLabel}>
        <ul className="flex flex-wrap justify-center gap-x-4">
          <li>
            <Link href="/legal/accessibility" className={link}>
              {he.legal.accessibilityTitle}
            </Link>
          </li>
          <li>
            <Link href="/legal/privacy" className={link}>
              {he.legal.privacyTitle}
            </Link>
          </li>
          <li>
            <Link href="/legal/terms" className={link}>
              {he.legal.termsTitle}
            </Link>
          </li>
        </ul>
      </nav>
    </footer>
  );
}
