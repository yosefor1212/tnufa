import { Suspense } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { CurrentUserName } from "@/features/auth";

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <AppShell
      userName={
        <Suspense fallback={null}>
          <CurrentUserName />
        </Suspense>
      }
    >
      {children}
    </AppShell>
  );
}
