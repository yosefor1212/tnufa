import Link from "next/link";
import { isMarketingChannel } from "@/lib/billing/consent";
import { he } from "@/lib/i18n/he";
import { AuthCard } from "@/features/auth";
import { UnsubscribeForm } from "@/features/billing";

export const metadata = { title: he.billing.unsubscribe.title };

export default async function UnsubscribePage({ searchParams }: PageProps<"/unsubscribe">) {
  const { t, c } = await searchParams;
  const u = he.billing.unsubscribe;
  const token = typeof t === "string" ? t : "";
  const channel = typeof c === "string" && isMarketingChannel(c) ? c : "email";
  return (
    <AuthCard title={u.title}>
      {token ? (
        <UnsubscribeForm token={token} channel={channel} />
      ) : (
        <p>
          {u.invalid}{" "}
          <Link href="/settings" className="text-brand-700 underline">
            {u.settingsLink}
          </Link>
        </p>
      )}
    </AuthCard>
  );
}
