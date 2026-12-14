import { he } from "@/lib/i18n/he";
import type { ItemTasks } from "../types";
import { AddTaskForm } from "./AddTaskForm";
import { NextStepPanel } from "./NextStepPanel";
import { TaskItem } from "./TaskItem";

/** Tasks block of the item page. Data comes ready from the item query. */
export function TaskSection({ data }: { data: ItemTasks }) {
  const { tasks, canEdit, names, currentUserId, timeZone } = data;
  const open = tasks.filter((t) => t.status === "open");
  const done = tasks
    .filter((t) => t.status === "done")
    .sort((a, b) => (b.completed_at ?? "").localeCompare(a.completed_at ?? ""));
  const next = tasks.find((t) => t.id === data.nextTaskId) ?? null;
  const today = new Set(data.todayTaskIds);
  const whoDid = (userId: string | null) =>
    !userId ? undefined : userId === currentUserId ? he.items.you : names[userId];

  return (
    <div className="space-y-4">
      <NextStepPanel
        key={`${data.nextTaskId}-${next?.status}`}
        itemId={data.itemId}
        next={next}
        openTasks={open}
        inToday={next ? today.has(next.id) : false}
        canEdit={canEdit}
      />

      {tasks.length ? (
        <p className="text-muted text-sm">{he.tasks.progress(done.length, tasks.length)}</p>
      ) : (
        <p className="text-muted">{he.tasks.empty}</p>
      )}

      {canEdit ? <AddTaskForm itemId={data.itemId} /> : null}

      {open.length ? (
        <ul aria-label={he.tasks.section}>
          {open.map((t) => (
            <TaskItem
              key={`${t.id}-${t.status}-${t.title}`}
              task={t}
              isNext={t.id === data.nextTaskId}
              canEdit={canEdit}
              timeZone={timeZone}
            />
          ))}
        </ul>
      ) : null}

      {done.length ? (
        <section>
          <h3 className="text-muted mb-1 text-sm font-semibold">{he.tasks.done}</h3>
          <ul aria-label={he.tasks.done}>
            {done.map((t) => (
              <TaskItem
                key={`${t.id}-${t.status}-${t.title}`}
                task={t}
                isNext={false}
                canEdit={canEdit}
                doneBy={whoDid(t.completed_by)}
                timeZone={timeZone}
              />
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
