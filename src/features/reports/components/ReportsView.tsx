import Link from "next/link";
import { he } from "@/lib/i18n/he";
import { EmptyState, PageHeader, buttonClasses } from "@/components/ui";
import type { ReportData } from "../types";
import { ReportBody } from "./ReportBody";
import { ReportControls } from "./ReportControls";
import { PrintExportBar } from "@/features/export";
import { formatDate } from "@/lib/dates";
import { reportHref } from "../params";

export function ReportsView({ data }: { data: ReportData }) {
  const r = he.reports;
  return (
    <>
      <PageHeader title={r.title} accent="report" />
      {!data.items.length ? (
        // no items yet: the empty state stands in for both steps of the tour
        <div data-tour="reports-period">
          <div data-tour="reports-body">
            <EmptyState
              title={r.emptyTitle}
              body={r.noItemsBody}
              action={
                <Link href="/items" className={buttonClasses("primary")}>
                  {he.today.toItems}
                </Link>
              }
            />
          </div>
        </div>
      ) : (
        <>
          <div data-tour="reports-period">
            <ReportControls data={data} />
          </div>
          <div data-tour="reports-body">
            {data.needsItem ? (
              <EmptyState title={r.chooseItemTitle} body={r.chooseItemBody} />
            ) : (
              <>
                {data.tasks.length ? (
                  <div className="mb-5">
                    <PrintExportBar
                      csvHref={reportHref(data.params).replace("/reports?", "/export/report?")}
                      printedOn={formatDate(data.today)}
                    />
                  </div>
                ) : null}
                <ReportBody data={data} />
              </>
            )}
          </div>
        </>
      )}
    </>
  );
}
