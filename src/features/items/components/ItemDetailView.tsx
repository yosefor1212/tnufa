import Link from "next/link";
import { todayIn } from "@/lib/dates";
import { he } from "@/lib/i18n/he";
import { canDo } from "@/lib/permissions";
import { Card, Disclosure, Explain, ScreenTourButton, Tabs } from "@/components/ui";
import { ChevronIcon } from "@/components/ui/icons";
import { LiveRefresh } from "@/components/layout/LiveRefresh";
import { MembersSection } from "@/features/members";
import { TaskSection, parseAssigneeFilter } from "@/features/tasks";
import { SaveAsTemplate } from "@/features/templates";
import type { ItemDetail } from "../types";
import { ItemBadges } from "./ItemBadges";
import { HEADER_LINK, ItemHeader, ItemReportLink } from "./ItemHeader";
import { scorecard } from "../scorecard";
import { FocusControl } from "./FocusControl";
import { GoalSection } from "./GoalSection";
import { ExtraGoals, Milestones } from "@/features/goals";
import { FinanceSection } from "@/features/finance";
import { DocumentsSection } from "@/features/documents";
import { FoldedSection } from "./FoldedSection";
import { milestoneViews } from "@/lib/planning";
import { ItemDetailsSection } from "./ItemDetailsSection";
import { ItemHistory } from "./ItemHistory";
import { ItemOwnerActions } from "./ItemOwnerActions";
import { ItemStatusControls } from "./ItemStatusControls";
import { ParkingNotice } from "./ParkingNotice";
import { FeasibilityButton, ScorecardSection } from "./ScorecardSection";

function Section({
  title,
  explain,
  children,
}: {
  title: string;
  /** 17ז: a "?" with a short explanation next to the title. */
  explain?: React.ComponentProps<typeof Explain>["term"];
  children: React.ReactNode;
}) {
  return (
    <Card>
      <div className="mb-4 flex items-center gap-1">
        <h2 className="text-lg font-semibold">{title}</h2>
        {explain ? <Explain term={explain} /> : null}
      </div>
      {children}
    </Card>
  );
}

/**
 * The item page (17ב): the header (name, type and stage, report and focus), then tabs:
 * tasks (first), details and goal (with managing the item), sharing, history.
 */
export function ItemDetailView({
  detail,
  checkNow = false,
  assignee = null,
}: {
  detail: ItemDetail;
  /** 17ז: ?check=1 (the ranking's "לבדוק עכשיו"): open "בדיקת כדאיות" right away. */
  checkNow?: boolean;
  /** ?assignee= filter of the task list. */
  assignee?: string | null;
}) {
  const { item, role, members } = detail;
  const canEdit = canDo(role, "editContent");
  const names = Object.fromEntries(members.map((m) => [m.userId, m.displayName]));
  const score = scorecard(item).score;
  const defaultProjectId = detail.projects.find((p) => p.is_default)?.id;
  const t = he.items.tabs;

  const tasks = (
    <Section title={he.items.tasksSection}>
      <TaskSection
        data={{
          itemId: item.id,
          nextTaskId: item.next_task_id,
          tasks: detail.tasks,
          dependencies: detail.dependencies,
          todayTaskIds: detail.todayTaskIds,
          names,
          currentUserId: detail.currentUserId,
          timeZone: detail.profile.timezone,
          today: todayIn(detail.profile.timezone),
          weekStart: detail.profile.week_start,
          canEdit,
          isOwner: role === "owner",
          assigneeFilter: parseAssigneeFilter(assignee ?? undefined),
          projects: detail.projects.map((p) => ({
            id: p.id,
            name: p.name,
            isDefault: p.is_default,
            archived: Boolean(p.archived_at),
            restricted: Boolean(p.restricted),
            memberIds: detail.projectMembers
              .filter((m) => m.project_id === p.id)
              .map((m) => m.user_id),
            openCount: detail.tasks.filter(
              (t) => t.status === "open" && (t.project_id ?? defaultProjectId) === p.id,
            ).length,
          })),
          members: members.map((m) => ({
            userId: m.userId,
            name:
              (m.userId === detail.currentUserId
                ? `${m.displayName} ${he.members.you}`
                : m.displayName) + (m.responsibility ? ` · ${m.responsibility}` : ""),
          })),
        }}
      />
    </Section>
  );

  const details = (
    <>
      {canEdit ? (
        <Section title={he.items.statusSection} explain="stage">
          <ItemStatusControls
            key={`${item.type}-${item.stage}-${item.is_paused}-${item.parked}`}
            item={item}
          />
        </Section>
      ) : null}
      {canEdit && !item.archived_at ? (
        <Section title={he.stage1.focus.section}>
          <FocusControl
            key={`${item.focus_now}-${item.focus_until}`}
            item={item}
            inFocus={Boolean(detail.inFocus)}
          />
        </Section>
      ) : null}
      <Section title={he.goals.section} explain="goal">
        <GoalSection
          key={item.updated_at}
          item={item}
          canEdit={canEdit}
          timeZone={detail.profile.timezone}
        />
      </Section>
      <FoldedSection title={he.stage2.goals.section} count={detail.extraGoals.length || undefined}>
        <ExtraGoals itemId={item.id} goals={detail.extraGoals} canEdit={canEdit} />
      </FoldedSection>
      <FoldedSection
        title={he.stage2.milestones.section}
        count={
          detail.milestones.some((m) => m.done_on)
            ? `${detail.milestones.filter((m) => m.done_on).length}/6`
            : undefined
        }
      >
        <Milestones
          itemId={item.id}
          views={milestoneViews(detail.milestones, todayIn(detail.profile.timezone))}
          canEdit={canEdit}
        />
      </FoldedSection>

      <FoldedSection
        title={he.stage3.documents.section}
        count={detail.documents.length || undefined}
      >
        <DocumentsSection
          itemId={item.id}
          documents={detail.documents}
          canEdit={canEdit}
          storage={detail.storage}
        />
      </FoldedSection>
      {canEdit ? (
        <FoldedSection title={he.stage3.finance.section} count={detail.finance.length || undefined}>
          <FinanceSection
            itemId={item.id}
            entries={detail.finance}
            today={todayIn(detail.profile.timezone)}
          />
        </FoldedSection>
      ) : null}

      <Section title={he.items.detailsSection}>
        <ItemDetailsSection key={item.updated_at} item={item} canEdit={canEdit} />
      </Section>
      <Card>
        <Disclosure
          title={he.scorecard.section}
          count={score === null ? undefined : `${score}/100`}
        >
          <ScorecardSection key={`${item.scored_at}`} item={item} canEdit={canEdit} />
        </Disclosure>
      </Card>
      {canEdit ? (
        <Section title={he.templates.saveTitle}>
          <SaveAsTemplate itemId={item.id} itemName={item.name} />
        </Section>
      ) : null}
      {canDo(role, "archive") ? (
        <Section title={he.items.ownerSection}>
          <ItemOwnerActions item={item} />
        </Section>
      ) : null}
    </>
  );

  const sharing = (
    <Section title={he.members.section}>
      <MembersSection
        itemId={item.id}
        members={members}
        myRole={role}
        currentUserId={detail.currentUserId}
        timeZone={detail.profile.timezone}
      />
    </Section>
  );

  const history = (
    <Section title={he.items.historySection}>
      <ItemHistory
        events={detail.events}
        timeZone={detail.profile.timezone}
        ctx={{ names, taskTitles: detail.taskTitles, currentUserId: detail.currentUserId }}
      />
    </Section>
  );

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
      <Link href="/items" className="text-ink inline-flex min-h-11 items-center gap-1">
        <ChevronIcon width={20} height={20} className="rotate-180" />
        {he.items.backToList}
      </Link>
      <ItemHeader item={item}>
        {canEdit && !item.archived_at && !item.is_general ? (
          <FeasibilityButton item={item} autoOpen={checkNow} />
        ) : null}
        <ItemReportLink itemId={item.id} />
        <ScreenTourButton onDark />
        {item.archived_at ? null : (
          <Link href={`/focus?item=${item.id}`} className={HEADER_LINK}>
            {he.focus.itemLink}
          </Link>
        )}
      </ItemHeader>
      <ItemBadges
        item={item}
        isShared={members.length > 1}
        stuckDays={detail.isStuck ? detail.profile.stuck_days : null}
        withTypeAndStage={false}
        inFocus={detail.inFocus}
      />

      {item.archived_at ? (
        <p className="bg-wash rounded-xl px-3 py-2">
          {item.not_relevant_at ? he.stage1.notRelevant.notice : he.items.archivedNotice}
        </p>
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
        <p className="bg-wash text-ink rounded-xl px-3 py-2">{he.items.readOnly}</p>
      ) : null}

      <div data-tour="item-tabs">
        <Tabs
          label={t.label}
          tabs={[
            { id: "tasks", label: t.tasks, content: tasks },
            { id: "details", label: t.details, content: details },
            {
              id: "sharing",
              label: t.sharing,
              badge: members.length > 1 ? members.length : undefined,
              content: sharing,
            },
            { id: "history", label: t.history, badge: detail.events.length, content: history },
          ]}
        />
      </div>
    </article>
  );
}
