import Link from "next/link";
import { todayIn } from "@/lib/dates";
import { he } from "@/lib/i18n/he";
import { canDo } from "@/lib/permissions";
import { Card, Disclosure } from "@/components/ui";
import { ChevronIcon } from "@/components/ui/icons";
import { LiveRefresh } from "@/components/layout/LiveRefresh";
import { MembersSection } from "@/features/members";
import { TaskSection } from "@/features/tasks";
import { SaveAsTemplate } from "@/features/templates";
import type { ItemDetail } from "../types";
import { ItemBadges } from "./ItemBadges";
import { ItemHeader, ItemReportLink } from "./ItemHeader";
import { MAX_TOTAL, scorecard } from "../scorecard";
import { GoalSection } from "./GoalSection";
import { ItemDetailsSection } from "./ItemDetailsSection";
import { ItemHistory } from "./ItemHistory";
import { ItemOwnerActions } from "./ItemOwnerActions";
import { ItemStatusControls } from "./ItemStatusControls";
import { ParkingNotice } from "./ParkingNotice";
import { ScorecardSection } from "./ScorecardSection";

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Card>
      <h2 className="mb-4 text-lg font-semibold">{title}</h2>
      {children}
    </Card>
  );
}

export function ItemDetailView({ detail }: { detail: ItemDetail }) {
  const { item, role, members } = detail;
  const canEdit = canDo(role, "editContent");
  const names = Object.fromEntries(members.map((m) => [m.userId, m.displayName]));
  const score = scorecard(item).total;

  return (
    <article className="space-y-5">
      {members.length > 1 ? (
        <LiveRefresh
          channel={`item-${item.id}`}
          watch={[
            { table: "tasks", filter: `item_id=eq.${item.id}` },
            { table: "items", filter: `id=eq.${item.id}` },
            { table: "item_members", filter: `item_id=eq.${item.id}` },
          ]}
        />
      ) : null}
      <Link href="/items" className="text-brand-700 inline-flex min-h-11 items-center gap-1">
        <ChevronIcon width={20} height={20} className="rotate-180" />
        {he.items.backToList}
      </Link>
      <ItemHeader item={item}>
        <ItemReportLink itemId={item.id} />
        {item.archived_at ? null : (
          <Link
            href={`/focus?item=${item.id}`}
            className="inline-flex min-h-11 items-center font-medium text-white underline underline-offset-2 print:hidden"
          >
            {he.focus.itemLink}
          </Link>
        )}
      </ItemHeader>
      <ItemBadges
        item={item}
        isShared={members.length > 1}
        stuckDays={detail.isStuck ? detail.profile.stuck_days : null}
      />

      {item.archived_at ? (
        <p className="rounded-xl bg-slate-100 px-3 py-2">{he.items.archivedNotice}</p>
      ) : null}
      {detail.parking ? (
        <ParkingNotice
          itemId={item.id}
          info={detail.parking}
          canEdit={canEdit}
          timeZone={detail.profile.timezone}
        />
      ) : null}
      {!canEdit ? (
        <p className="rounded-xl bg-sky-50 px-3 py-2 text-sky-900">{he.items.readOnly}</p>
      ) : null}

      <Section title={he.items.statusSection}>
        {canEdit ? (
          <ItemStatusControls
            key={`${item.type}-${item.stage}-${item.is_paused}-${item.parked}`}
            item={item}
          />
        ) : (
          <p>
            {he.items.types[item.type]} ·{" "}
            {item.is_paused ? he.items.paused : he.items.stages[item.stage]}
          </p>
        )}
      </Section>

      <Section title={he.goals.section}>
        <GoalSection
          key={item.updated_at}
          item={item}
          canEdit={canEdit}
          timeZone={detail.profile.timezone}
        />
      </Section>

      <Section title={he.items.tasksSection}>
        <TaskSection
          data={{
            itemId: item.id,
            nextTaskId: item.next_task_id,
            tasks: detail.tasks,
            todayTaskIds: detail.todayTaskIds,
            names,
            currentUserId: detail.currentUserId,
            timeZone: detail.profile.timezone,
            today: todayIn(detail.profile.timezone),
            weekStart: detail.profile.week_start,
            canEdit,
            members: members.map((m) => ({
              userId: m.userId,
              name:
                m.userId === detail.currentUserId
                  ? `${m.displayName} ${he.members.you}`
                  : m.displayName,
            })),
          }}
        />
      </Section>

      <Card>
        <Disclosure
          title={he.scorecard.section}
          count={score === null ? undefined : `${score}/${MAX_TOTAL}`}
        >
          <ScorecardSection key={`${item.scored_at}`} item={item} canEdit={canEdit} />
        </Disclosure>
      </Card>

      <Section title={he.items.detailsSection}>
        <ItemDetailsSection key={item.updated_at} item={item} canEdit={canEdit} />
      </Section>

      {canEdit ? (
        <Section title={he.templates.saveTitle}>
          <SaveAsTemplate itemId={item.id} itemName={item.name} />
        </Section>
      ) : null}

      <Section title={he.members.section}>
        <MembersSection
          itemId={item.id}
          members={members}
          myRole={role}
          currentUserId={detail.currentUserId}
          timeZone={detail.profile.timezone}
        />
      </Section>

      <Card>
        <Disclosure title={he.items.historySection} count={detail.events.length}>
          <ItemHistory
            events={detail.events}
            timeZone={detail.profile.timezone}
            ctx={{ names, taskTitles: detail.taskTitles, currentUserId: detail.currentUserId }}
          />
        </Disclosure>
      </Card>

      {canDo(role, "archive") ? (
        <Section title={he.items.ownerSection}>
          <ItemOwnerActions item={item} />
        </Section>
      ) : null}
    </article>
  );
}
