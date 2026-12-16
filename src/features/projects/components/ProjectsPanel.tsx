"use client";

import { useState, useTransition } from "react";
import { he } from "@/lib/i18n/he";
import { Button, FormErrors, FormMessage, TextField, useFormAction } from "@/components/ui";
import { createProject, renameProject, setProjectArchived } from "../actions";
import type { ProjectInfo } from "../types";

function ProjectRowEditor({ project, canEdit }: { project: ProjectInfo; canEdit: boolean }) {
  const p = he.stage1.projects;
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(project.name);
  const [message, setMessage] = useState<string>();
  const [pending, startTransition] = useTransition();
  const run = (fn: () => Promise<{ error?: string } | undefined>, after?: () => void) =>
    startTransition(async () => {
      const r = await fn();
      setMessage(r?.error);
      if (!r?.error) after?.();
    });

  return (
    <li className="border-line space-y-2 border-b py-2 last:border-b-0">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="min-w-0 font-medium break-words">
          {project.isDefault ? p.general : project.name}
          <span className="text-muted ms-2 text-sm font-normal">
            {p.openTasks(project.openCount)}
          </span>
        </p>
        {canEdit && !project.isDefault ? (
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" onClick={() => setEditing((v) => !v)}>
              {p.rename}
            </Button>
            <Button
              variant="secondary"
              disabled={pending}
              onClick={() => run(() => setProjectArchived(project.id, !project.archived))}
            >
              {project.archived ? p.restore : p.archive}
            </Button>
          </div>
        ) : null}
      </div>
      {editing ? (
        <form
          className="flex flex-wrap items-end gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            run(
              () => renameProject(project.id, name),
              () => setEditing(false),
            );
          }}
        >
          <div className="min-w-0 flex-1">
            <TextField
              id={`project-name-${project.id}`}
              label={p.nameLabel}
              value={name}
              maxLength={120}
              onChange={(e) => setName(e.currentTarget.value)}
            />
          </div>
          <Button type="submit" disabled={pending}>
            {p.save}
          </Button>
        </form>
      ) : null}
      <FormMessage message={message} />
    </li>
  );
}

/** Projects of an item (18): list, rename, archive, and a new one. "כללי" is always there. */
export function ProjectsPanel({
  itemId,
  projects,
  canEdit,
}: {
  itemId: string;
  projects: ProjectInfo[];
  canEdit: boolean;
}) {
  const p = he.stage1.projects;
  const { state, pending, onSubmit, ref } = useFormAction(createProject.bind(null, itemId));
  return (
    <div className="space-y-3">
      <ul aria-label={p.section}>
        {projects.map((project) => (
          <ProjectRowEditor
            key={`${project.id}-${project.name}`}
            project={project}
            canEdit={canEdit}
          />
        ))}
      </ul>
      {canEdit ? (
        <form ref={ref} onSubmit={onSubmit} noValidate className="space-y-2">
          <FormErrors result={state} />
          <TextField
            id="project_name"
            name="name"
            label={p.newButton}
            placeholder={p.nameLabel}
            maxLength={120}
            error={state?.fieldErrors?.project_name}
          />
          <Button type="submit" variant="secondary" disabled={pending}>
            {p.add}
          </Button>
          <FormMessage tone="success" message={state?.success} />
        </form>
      ) : null}
    </div>
  );
}
