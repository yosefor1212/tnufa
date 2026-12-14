import { Suspense } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { CurrentUserName } from "@/features/auth";
import { QuickAdd } from "@/features/quick-add";

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <AppShell
      userName={
        <Suspense fallback={null}>
          <CurrentUserName />
        </Suspense>
      }
      sideAction={<QuickAdd variant="sidebar" />}
      floatingAction={<QuickAdd variant="fab" />}
    >
      {children}
    </AppShell>
  );
}
