import { he } from "@/lib/i18n/he";
import Link from "next/link";
import { Card, EmptyState, PageHeader, buttonClasses } from "@/components/ui";
import { listEditableItems } from "../actions";
import { parseShared } from "../share";
import { ShareForm } from "./ShareForm";

type Params = Record<string, string | string[] | undefined>;

export async function ShareView({ params }: { params: Params }) {
  const s = he.share;
  const shared = parseShared(params);
  if (!shared) {
    return (
      <div className="space-y-5">
        <PageHeader title={s.title} />
        <EmptyState
          title={s.empty}
          body={s.emptyBody}
          action={
            <Link href="/today" className={buttonClasses("secondary")}>
              {he.items.emptyGoToToday}
            </Link>
          }
        />
      </div>
    );
  }
  const { items } = await listEditableItems();
  return (
    <div className="space-y-5">
      <PageHeader title={s.title} subtitle={s.subtitle} />
      <Card>
        <ShareForm shared={shared} items={items.map((i) => ({ id: i.id, name: i.name }))} />
      </Card>
    </div>
  );
}
