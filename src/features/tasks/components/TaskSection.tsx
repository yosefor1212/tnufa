import { he } from "@/lib/i18n/he";
import { Disclosure } from "@/components/ui";
import {
  compareTasks,
  openBlockers,
  parseRecurrence,
  seriesStats,
  type SeriesStats,
} from "@/lib/planning";
import { ProjectsPanel, groupTasksByProject } from "@/features/projects";
import type { ItemTasks } from "../types";
import { filterByAssignee } from "../assignee-filter";
import { AssigneeFilterSelect } from "./AssigneeFilterSelect";
import { AddTaskForm } from "./AddTaskForm";
import { NextStepPanel } from "./NextStepPanel";
import { TaskItem } from "./TaskItem";

/** Tasks block of the item page. Data comes ready from the item query. */
export function TaskSection({ data }: { data: ItemTasks }) {
  const { tasks, canEdit, names, currentUserId, timeZone } = data;
  const allOpen = tasks.filter((t) => t.status === "open").sort(compareTasks);
  // Shared items only: show one person's tasks (siblings and the next step still see all of them).
  const open = filterByAssignee(
    allOpen,
    data.members.length > 1 ? (data.assigneeFilter ?? null) : null,
    currentUserId,
    data.members.map((m) => m.userId),
  );
  const done = tasks
    .filter((t) => t.status === "done")
    .sort((a, b) => (b.completed_at ?? "").localeCompare(a.completed_at ?? ""));
  const cancelled = tasks.filter((t) => t.status === "cancelled");
  const links = data.dependencies ?? [];
  const next = tasks.find((t) => t.id === data.nextTaskId) ?? null;
  const today = new Set(data.todayTaskIds);
  const shared = data.members.length > 1;
  const grouped = data.projects.length > 1;
  const projectLabel = (p: { isDefault: boolean; name: string; archived: boolean }) =>
    p.isDefault
      ? he.stage1.projects.general
      : p.archived
        ? `${p.name} (${he.items.archived})`
        : p.name;
  // Stage 1 part 2: per series, how many occurrences were done, not done, postponed.
  const statsBySeries = new Map<string, SeriesStats>();
  for (const id of new Set(
    tasks.flatMap((t) => (t.series_id && t.recurrence ? [t.series_id] : [])),
  )) {
    statsBySeries.set(
      id,
      seriesStats(
        tasks.filter((t) => t.series_id === id),
        data.today,
      ),
    );
  }
  const statsOf = (t: ItemTasks["tasks"][number]) =>
    t.series_id && parseRecurrence(t.recurrence) ? (statsBySeries.get(t.series_id) ?? null) : null;
  const renderRow = (t: ItemTasks["tasks"][number]) => (
    <TaskItem
      key={taskKey(t)}
      blockedBy={openBlockers(t.id, links, tasks).map((b) => b.title)}
      dependsOn={links.filter((l) => l.task_id === t.id).map((l) => l.depends_on_id)}
      siblings={allOpen.filter((o) => o.id !== t.id).map((o) => ({ id: o.id, title: o.title }))}
      task={t}
      isNext={t.id === data.nextTaskId}
      canEdit={canEdit}
      timeZone={timeZone}
      today={data.today}
      weekStart={data.weekStart}
      assigneeName={assigneeName(t.assignee_id)}
      members={shared ? data.members : null}
      projects={grouped ? data.projects.filter((p) => !p.archived) : null}
      stats={statsOf(t)}
    />
  );
  const assigneeName = (userId: string | null) =>
    !shared || !userId ? undefined : (whoDid(userId) ?? he.items.formerMember);
  function whoDid(userId: string | null) {
    return !userId ? undefined : userId === currentUserId ? he.items.you : names[userId];
  }

  return (
    <div className="space-y-4">
      <div data-tour="item-next">
        <NextStepPanel
          key={`${data.nextTaskId}-${next?.status}`}
          next={next}
          openTasks={allOpen}
          inToday={next ? today.has(next.id) : false}
          canEdit={canEdit}
        />
      </div>

      <div data-tour="item-tasks" className="space-y-2">
        {tasks.length > cancelled.length ? (
          <p className="text-muted text-sm">
            {he.tasks.progress(done.length, tasks.length - cancelled.length)}
          </p>
        ) : (
          <p className="text-muted">{he.tasks.empty}</p>
        )}

        {shared ? (
          <AssigneeFilterSelect members={data.members} value={data.assigneeFilter ?? ""} />
        ) : null}
      </div>
      {shared && data.assigneeFilter && !open.length ? (
        <p className="text-muted">{he.stage4.assigneeFilter.empty}</p>
      ) : null}

      {grouped ? (
        groupTasksByProject(open, data.projects).map(({ project, tasks: list }) => (
          <section key={project.id} aria-label={projectLabel(project)}>
            <h3 className="text-ink mb-1 text-base font-semibold">
              {projectLabel(project)}
              <span className="text-muted ms-2 text-sm font-normal">
                {he.stage1.projects.openTasks(list.length)}
              </span>
            </h3>
            {list.length ? <ul aria-label={projectLabel(project)}>{list.map(renderRow)}</ul> : null}
          </section>
        ))
      ) : open.length ? (
        <ul aria-label={he.tasks.section}>{open.map(renderRow)}</ul>
      ) : null}

      {/* 17ו: under the open tasks; on a phone it stays at the bottom, above the bottom bar (not while "עוד אפשרויות" is open: then it would cover the list) */}
      {canEdit ? (
        <div className="bg-surface/95 sticky bottom-[calc(6rem+env(safe-area-inset-bottom))] z-10 -mx-4 px-4 py-2 backdrop-blur has-[details[open]]:static md:static md:mx-0 md:p-0 md:backdrop-blur-none">
          <AddTaskForm
            itemId={data.itemId}
            today={data.today}
            weekStart={data.weekStart}
            projects={grouped ? data.projects.filter((p) => !p.archived) : null}
          />
        </div>
      ) : null}

      {done.length ? (
        <section>
          <h3 className="text-muted mb-1 text-sm font-semibold">{he.tasks.done}</h3>
          <ul aria-label={he.tasks.done}>
            {done.map((t) => (
              <TaskItem
                key={taskKey(t)}
                task={t}
                isNext={false}
                canEdit={canEdit}
                doneBy={whoDid(t.completed_by)}
                timeZone={timeZone}
                today={data.today}
                weekStart={data.weekStart}
                assigneeName={assigneeName(t.assignee_id)}
                members={shared ? data.members : null}
                stats={statsOf(t)}
              />
            ))}
          </ul>
        </section>
      ) : null}

      {cancelled.length ? (
        <section>
          <h3 className="text-muted mb-1 text-sm font-semibold">
            {he.stage2.states.cancelledSection}
          </h3>
          <ul aria-label={he.stage2.states.cancelledSection}>
            {cancelled.map((t) => (
              <TaskItem
                key={taskKey(t)}
                task={t}
                isNext={false}
                canEdit={canEdit}
                timeZone={timeZone}
                today={data.today}
                weekStart={data.weekStart}
                members={null}
              />
            ))}
          </ul>
        </section>
      ) : null}

      <Disclosure title={he.stage1.projects.section} count={data.projects.length}>
        <ProjectsPanel
          itemId={data.itemId}
          projects={data.projects}
          canEdit={canEdit}
          isOwner={Boolean(data.isOwner)}
          currentUserId={data.currentUserId}
          members={data.members}
        />
      </Disclosure>
    </div>
  );
}

/** Remount a row when the server data changes, so its edit form starts from the saved values. */
function taskKey(t: ItemTasks["tasks"][number]) {
  return [
    t.id,
    t.status,
    t.title,
    t.assignee_id,
    t.due_on,
    t.urgency,
    t.scheduled_on,
    t.scheduled_at,
    t.duration_min,
    t.work_state,
    t.waiting_reason,
    t.waiting_note,
  ].join("|");
}
