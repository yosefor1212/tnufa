import type { ReactNode } from "react";
import { he } from "@/lib/i18n/he";
import { LogoMark } from "@/components/ui/icons";

export function AuthCard({
  title,
  children,
  footer,
}: {
  title: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <div className="mx-auto w-full max-w-sm">
      <div className="mb-8 text-center">
        <div className="text-brand-700 inline-flex items-center gap-2 text-3xl font-bold">
          <LogoMark width={30} height={30} />
          {he.app.name}
        </div>
        <p className="text-muted mt-1">{he.app.tagline}</p>
      </div>
      <div className="border-line rounded-2xl border bg-white p-6 shadow-sm">
        <h1 className="mb-5 text-xl font-bold">{title}</h1>
        {children}
      </div>
      {footer ? <div className="text-muted mt-5 text-center text-sm">{footer}</div> : null}
    </div>
  );
}
