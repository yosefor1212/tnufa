import type { ProjectInfo } from "./types";

/**
 * Open tasks grouped by project: "כללי" first, then the others in their order, archived last.
 * A task with no project (before the backfill) belongs to "כללי". Empty projects are kept, so a
 * new project shows up at once. One project only (just "כללי") = a single group.
 */
export function groupTasksByProject<T extends { project_id?: string | null }>(
  tasks: T[],
  projects: ProjectInfo[],
): { project: ProjectInfo; tasks: T[] }[] {
  const general = projects.find((p) => p.isDefault);
  const ordered = [
    ...projects.filter((p) => p.isDefault),
    ...projects.filter((p) => !p.isDefault && !p.archived),
    ...projects.filter((p) => !p.isDefault && p.archived),
  ];
  return ordered.map((project) => ({
    project,
    tasks: tasks.filter((t) => (t.project_id ?? general?.id) === project.id),
  }));
}
