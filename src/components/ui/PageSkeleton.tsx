import { he } from "@/lib/i18n/he";

/** Placeholder shown while a page's personal data loads. */
export function PageSkeleton() {
  return (
    <div
      role="status"
      aria-label={he.common.loading}
      className="w-full max-w-3xl animate-pulse space-y-4"
    >
      <div className="bg-line h-8 w-40 rounded-lg" />
      <div className="bg-line/60 h-24 rounded-2xl" />
      <div className="bg-line/60 h-24 rounded-2xl" />
    </div>
  );
}
