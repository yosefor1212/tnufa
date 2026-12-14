import { he } from "@/lib/i18n/he";

export function OrDivider() {
  return (
    <div className="text-muted my-5 flex items-center gap-3 text-sm">
      <span className="bg-line h-px flex-1" />
      {he.common.or}
      <span className="bg-line h-px flex-1" />
    </div>
  );
}
