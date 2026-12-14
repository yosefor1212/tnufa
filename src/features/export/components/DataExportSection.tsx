import { he } from "@/lib/i18n/he";
import { buttonClasses } from "@/components/ui";

const FILES = [
  { file: "json", label: he.export.jsonButton },
  { file: "items", label: he.export.itemsButton },
  { file: "tasks", label: he.export.tasksButton },
  { file: "history", label: he.export.historyButton },
] as const;

/** Settings: download all my data (spec §9). */
export function DataExportSection() {
  return (
    <div className="space-y-3">
      <p className="text-muted">{he.export.settingsBody}</p>
      <div className="flex flex-wrap gap-2">
        {FILES.map((f) => (
          <a
            key={f.file}
            href={`/export/data/${f.file}`}
            download
            className={buttonClasses("secondary")}
          >
            {f.label}
          </a>
        ))}
      </div>
    </div>
  );
}
