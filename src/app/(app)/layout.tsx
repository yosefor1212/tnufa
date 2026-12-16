import { he } from "@/lib/i18n/he";
import { Suspense } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { CurrentUserName } from "@/features/auth";
import { QuickAdd } from "@/features/quick-add";
import { Onboarding } from "@/features/onboarding";
import { A11yProfileSync } from "@/features/accessibility";
import { ShareAppHost } from "@/features/referral";

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <AppShell
      userName={
        <Suspense fallback={he.nav.profile}>
          <CurrentUserName />
        </Suspense>
      }
      sideAction={<QuickAdd variant="sidebar" />}
      floatingAction={<QuickAdd variant="fab" />}
    >
      {children}
      <Suspense fallback={null}>
        <Onboarding />
      </Suspense>
      <Suspense fallback={null}>
        <A11yProfileSync />
      </Suspense>
      <ShareAppHost />
    </AppShell>
  );
}
