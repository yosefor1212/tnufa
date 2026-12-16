import { he } from "@/lib/i18n/he";
import { SelectField } from "@/components/ui";
import type { ProjectInfo } from "../types";

/** The project a task belongs to (18). Only offered when the item has more than "כללי". */
export function ProjectSelect({
  id,
  projects,
  value,
}: {
  id: string;
  projects: ProjectInfo[];
  /** The current project id; empty = "כללי". */
  value?: string | null;
}) {
  const general = projects.find((p) => p.isDefault);
  return (
    <SelectField
      id={id}
      name="project_id"
      label={he.stage1.projects.field}
      defaultValue={value ?? general?.id ?? ""}
    >
      {projects.map((p) => (
        <option key={p.id} value={p.id}>
          {p.isDefault ? he.stage1.projects.general : p.name}
        </option>
      ))}
    </SelectField>
  );
}
