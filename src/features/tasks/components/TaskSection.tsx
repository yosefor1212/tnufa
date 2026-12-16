import { he } from "@/lib/i18n/he";
import { compareTasks } from "@/lib/planning";
import type { ItemTasks } from "../types";
import { AddTaskForm } from "./AddTaskForm";
import { NextStepPanel } from "./NextStepPanel";
import { TaskItem } from "./TaskItem";

/** Tasks block of the item page. Data comes ready from the item query. */
export function TaskSection({ data }: { data: ItemTasks }) {
  const { tasks, canEdit, names, currentUserId, timeZone } = data;
  const open = tasks.filter((t) => t.status === "open").sort(compareTasks);
  const done = tasks
    .filter((t) => t.status === "done")
    .sort((a, b) => (b.completed_at ?? "").localeCompare(a.completed_at ?? ""));
  const next = tasks.find((t) => t.id === data.nextTaskId) ?? null;
  const today = new Set(data.todayTaskIds);
  const shared = data.members.length > 1;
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
          openTasks={open}
          inToday={next ? today.has(next.id) : false}
          canEdit={canEdit}
        />
      </div>

      {tasks.length ? (
        <p className="text-muted text-sm">{he.tasks.progress(done.length, tasks.length)}</p>
      ) : (
        <p className="text-muted">{he.tasks.empty}</p>
      )}

      {open.length ? (
        <ul aria-label={he.tasks.section}>
          {open.map((t) => (
            <TaskItem
              key={taskKey(t)}
              task={t}
              isNext={t.id === data.nextTaskId}
              canEdit={canEdit}
              timeZone={timeZone}
              today={data.today}
              weekStart={data.weekStart}
              assigneeName={assigneeName(t.assignee_id)}
              members={shared ? data.members : null}
            />
          ))}
        </ul>
      ) : null}

      {/* 17ו: under the open tasks; on a phone it stays at the bottom, above the bottom bar (not while "עוד אפשרויות" is open: then it would cover the list) */}
      {canEdit ? (
        <div className="bg-surface/95 sticky bottom-[calc(6rem+env(safe-area-inset-bottom))] z-10 -mx-4 px-4 py-2 backdrop-blur has-[details[open]]:static md:static md:mx-0 md:p-0 md:backdrop-blur-none">
          <AddTaskForm itemId={data.itemId} today={data.today} weekStart={data.weekStart} />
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
              />
            ))}
          </ul>
        </section>
      ) : null}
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
  ].join("|");
}
