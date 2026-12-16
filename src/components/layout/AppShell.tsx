import { Suspense, type ReactNode } from "react";
import { BottomNav, BottomNavView } from "./BottomNav";
import { MobileTopBar, MobileTopBarView } from "./MobileTopBar";
import { SideNav, SideNavView } from "./SideNav";
import { SiteFooter } from "./SiteFooter";
import { he } from "@/lib/i18n/he";
import { Toaster } from "@/components/ui/Toast";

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
  /** The round "+" in the middle of the mobile bottom bar (quick add). */
  floatingAction?: ReactNode;
}) {
  return (
    <div className="bg-surface flex min-h-dvh">
      <a
        href="#main"
        className="bg-brand-700 sr-only z-50 rounded-xl px-4 py-3 text-white focus:not-sr-only focus:fixed focus:start-4 focus:top-4"
      >
        {he.nav.skipToContent}
      </a>
      <Suspense fallback={<SideNavView userName={userName} action={sideAction} pathname={null} />}>
        <SideNav userName={userName} action={sideAction} />
      </Suspense>
      <div className="flex min-w-0 flex-1 flex-col">
        <Suspense fallback={<MobileTopBarView pathname={null} />}>
          <MobileTopBar />
        </Suspense>
        <main
          id="main"
          tabIndex={-1}
          className="mx-auto w-full max-w-3xl flex-1 px-4 pt-6 pb-[calc(8.5rem+env(safe-area-inset-bottom))] outline-none md:px-8 md:pb-10 print:max-w-none print:p-0"
        >
          {children}
          <SiteFooter className="mt-12" />
        </main>
      </div>
      <Suspense fallback={<BottomNavView pathname={null} center={floatingAction} />}>
        <BottomNav center={floatingAction} />
      </Suspense>
      <Toaster />
    </div>
  );
}
