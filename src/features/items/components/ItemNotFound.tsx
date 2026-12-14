import Link from "next/link";
import { he } from "@/lib/i18n/he";
import { buttonClasses, EmptyState } from "@/components/ui";

export function ItemNotFound() {
  return (
    <EmptyState
      title={he.items.notFoundTitle}
      body={he.items.notFoundBody}
      action={
        <Link href="/items" className={buttonClasses("primary")}>
          {he.items.backToList}
        </Link>
      }
    />
  );
}
