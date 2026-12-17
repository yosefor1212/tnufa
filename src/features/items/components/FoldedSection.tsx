import type { ReactNode } from "react";
import { Card, Disclosure } from "@/components/ui";

/**
 * A secondary part of the item's details, closed until opened ("מסמכים · 3"), so the details tab
 * stays short on a phone however many abilities an item has. Same shape as the scorecard's fold.
 */
export function FoldedSection({
  title,
  count,
  children,
}: {
  title: string;
  count?: number | string;
  children: ReactNode;
}) {
  return (
    <Card>
      <Disclosure title={title} count={count}>
        {children}
      </Disclosure>
    </Card>
  );
}
