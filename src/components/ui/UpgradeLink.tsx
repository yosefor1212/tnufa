import Link from "next/link";
import { he } from "@/lib/i18n/he";

/** Under a plan-limit message (10c): a gentle way to the pricing page. */
export function UpgradeLink({ show }: { show?: boolean }) {
  if (!show) return null;
  return (
    <Link
      href="/pricing"
      className="text-brand-700 inline-flex min-h-11 items-center font-medium underline"
    >
      {he.billing.limits.upgradeLink}
    </Link>
  );
}
