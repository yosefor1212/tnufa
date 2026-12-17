"use client";

import { useState, useTransition } from "react";
import { he } from "@/lib/i18n/he";
import { Button, FormErrors, FormMessage, TextField, useFormAction } from "@/components/ui";
import { createProject, renameProject, saveProjectAccess, setProjectArchived } from "../actions";
import type { ProjectInfo } from "../types";

type Person = { userId: string; name: string };

/** Owner only: limit a project to chosen participants (migration 0042). */
function AccessEditor({ project, people }: { project: ProjectInfo; people: Person[] }) {
  const a = he.stage1.projects.access;
  const [restricted, setRestricted] = useState(project.restricted);
  const [chosen, setChosen] = useState<string[]>(project.memberIds);
  const [message, setMessage] = useState<string>();
  const [ok, setOk] = useState(false);
  const [pending, startTransition] = useTransition();
  const toggle = (id: string) =>
    setChosen((c) => (c.includes(id) ? c.filter((x) => x !== id) : [...c, id]));
  return (
    <div className="bg-surface space-y-2 rounded-2xl p-3">
      <label className="flex min-h-11 items-center gap-2">
        <input
          type="checkbox"
          className="size-5"
          checked={restricted}
          onChange={(e) => setRestricted(e.currentTarget.checked)}
        />
        <span>{a.toggle}</span>
      </label>
      <p className="text-muted text-sm">{a.hint}</p>
      {restricted ? (
        <fieldset className="space-y-1">
          <legend className="font-medium">{a.who}</legend>
          {people.length === 0 ? <p className="text-muted text-sm">{a.noOthers}</p> : null}
          {people.map((p) => (
            <label key={p.userId} className="flex min-h-11 items-center gap-2">
              <input
                type="checkbox"
                className="size-5"
                checked={chosen.includes(p.userId)}
                onChange={() => toggle(p.userId)}
              />
              <span>{p.name}</span>
            </label>
          ))}
        </fieldset>
      ) : null}
      <Button
        variant="secondary"
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            const r = await saveProjectAccess(project.id, restricted, chosen);
            setMessage(r?.error);
            setOk(!r?.error);
          })
        }
      >
        {a.save}
      </Button>
      <FormMessage message={message} />
      <FormMessage tone="success" message={ok ? he.common.saved : undefined} />
    </div>
  );
}

function ProjectRowEditor({
  project,
  canEdit,
  people,
}: {
  project: ProjectInfo;
  canEdit: boolean;
  people: Person[] | null;
}) {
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
          {project.restricted ? (
            <span className="bg-surface border-line ms-2 rounded-full border px-2 py-0.5 text-xs">
              {p.access.restrictedBadge}
            </span>
          ) : null}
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
      {people && !project.isDefault ? <AccessEditor project={project} people={people} /> : null}
      <FormMessage message={message} />
    </li>
  );
}

/** Projects of an item (18): list, rename, archive, and a new one. "כללי" is always there. */
export function ProjectsPanel({
  itemId,
  projects,
  canEdit,
  isOwner,
  members,
  currentUserId,
}: {
  itemId: string;
  projects: ProjectInfo[];
  canEdit: boolean;
  isOwner: boolean;
  members: Person[];
  currentUserId: string;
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
            people={isOwner ? members.filter((m) => m.userId !== currentUserId) : null}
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
