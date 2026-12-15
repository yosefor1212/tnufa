import { he } from "@/lib/i18n/he";
import { cn } from "@/components/ui";

/** An item's tags as small chips (12ג). Text, not color, carries the meaning. */
export function TagList({ tags, className }: { tags: string[]; className?: string }) {
  return (
    <ul aria-label={he.items.tags.listLabel} className={cn("flex flex-wrap gap-1.5", className)}>
      {tags.map((t) => (
        <li key={t} className="bg-surface text-ink rounded-full px-2.5 py-0.5 text-sm">
          <span aria-hidden="true">#</span>
          {t}
        </li>
      ))}
    </ul>
  );
}
