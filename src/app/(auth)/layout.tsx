import { SiteFooter } from "@/components/layout/SiteFooter";

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex min-h-dvh flex-col">
      <main
        id="main"
        className="flex flex-1 items-center justify-center px-4 py-10 pt-[max(2.5rem,env(safe-area-inset-top))]"
      >
        {children}
      </main>
      <SiteFooter className="pb-6" />
    </div>
  );
}
