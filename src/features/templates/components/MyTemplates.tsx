"use client";

import { useState, useTransition } from "react";
import { he } from "@/lib/i18n/he";
import { Button, FormMessage } from "@/components/ui";
import { deleteTemplate } from "../actions";
import type { MyTemplate } from "../queries";

/** My templates in the settings (12ה): name, number of tasks, delete. */
export function MyTemplates({ templates }: { templates: MyTemplate[] }) {
  const t = he.templates;
  const [pending, start] = useTransition();
  const [error, setError] = useState<string>();
  if (!templates.length) return <p className="text-muted">{t.mineEmpty}</p>;
  return (
    <div className="space-y-2">
      <ul className="divide-line divide-y">
        {templates.map((tpl) => (
          <li key={tpl.id} className="flex items-center justify-between gap-3 py-2">
            <span className="min-w-0 break-words">
              <span className="font-medium">{tpl.name}</span>
              <span className="text-muted text-sm"> · {t.taskCount(tpl.taskCount)}</span>
            </span>
            <Button
              variant="ghost"
              className="text-red-700"
              aria-label={t.removeLabel(tpl.name)}
              disabled={pending}
              onClick={() => start(async () => setError((await deleteTemplate(tpl.id)).error))}
            >
              {t.remove}
            </Button>
          </li>
        ))}
      </ul>
      <FormMessage message={error} />
    </div>
  );
}
