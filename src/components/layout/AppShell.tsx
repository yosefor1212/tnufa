import { Suspense, type ReactNode } from "react";
import { BottomNav, BottomNavView } from "./BottomNav";
import { MobileTopBar } from "./MobileTopBar";
import { SideNav, SideNavView } from "./SideNav";

/** Logged-in frame: side menu on desktop, top bar + bottom navigation on mobile. */
export function AppShell({ userName, children }: { userName: ReactNode; children: ReactNode }) {
  return (
    <div className="bg-surface flex min-h-dvh">
      <Suspense fallback={<SideNavView userName={userName} pathname={null} />}>
        <SideNav userName={userName} />
      </Suspense>
      <div className="flex min-w-0 flex-1 flex-col">
        <MobileTopBar />
        <main className="mx-auto w-full max-w-3xl flex-1 px-4 pt-6 pb-[calc(5rem+env(safe-area-inset-bottom))] md:px-8 md:pb-10">
          {children}
        </main>
      </div>
      <Suspense fallback={<BottomNavView pathname={null} />}>
        <BottomNav />
      </Suspense>
    </div>
  );
}
