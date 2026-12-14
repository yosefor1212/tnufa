import Link from "next/link";
import { he } from "@/lib/i18n/he";
import { EmptyState, PageHeader, buttonClasses } from "@/components/ui";
import type { ReportData } from "../types";
import { ReportBody } from "./ReportBody";
import { ReportControls } from "./ReportControls";

export function ReportsView({ data }: { data: ReportData }) {
  const r = he.reports;
  return (
    <>
      <PageHeader title={r.title} />
      {!data.items.length ? (
        <EmptyState
          title={r.emptyTitle}
          body={r.noItemsBody}
          action={
            <Link href="/items" className={buttonClasses("primary")}>
              {he.today.toItems}
            </Link>
          }
        />
      ) : (
        <>
          <ReportControls data={data} />
          {data.needsItem ? (
            <EmptyState title={r.chooseItemTitle} body={r.chooseItemBody} />
          ) : (
            <ReportBody data={data} />
          )}
        </>
      )}
    </>
  );
}
