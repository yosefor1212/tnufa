import { Suspense, type ReactNode } from "react";
import { BottomNav, BottomNavView } from "./BottomNav";
import { MobileTopBar } from "./MobileTopBar";
import { SideNav, SideNavView } from "./SideNav";

/** Logged-in frame: side menu on desktop, top bar + bottom navigation on mobile. */
export function AppShell({
  userName,
  children,
  sideAction,
  floatingAction,
}: {
  userName: ReactNode;
  children: ReactNode;
  /** Shown at the top of the desktop side menu (quick add). */
  sideAction?: ReactNode;
  /** Floating button on mobile (quick add). */
  floatingAction?: ReactNode;
}) {
  return (
    <div className="bg-surface flex min-h-dvh">
      <Suspense fallback={<SideNavView userName={userName} action={sideAction} pathname={null} />}>
        <SideNav userName={userName} action={sideAction} />
      </Suspense>
      <div className="flex min-w-0 flex-1 flex-col">
        <MobileTopBar />
        <main className="mx-auto w-full max-w-3xl flex-1 px-4 pt-6 pb-[calc(9rem+env(safe-area-inset-bottom))] md:px-8 md:pb-10 print:max-w-none print:p-0">
          {children}
        </main>
      </div>
      {floatingAction}
      <Suspense fallback={<BottomNavView pathname={null} />}>
        <BottomNav />
      </Suspense>
    </div>
  );
}
