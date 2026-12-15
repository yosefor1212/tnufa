import { he } from "@/lib/i18n/he";
import { Card, EmptyState, PageHeader } from "@/components/ui";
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
        <EmptyState title={s.empty} body={s.emptyBody} />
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
