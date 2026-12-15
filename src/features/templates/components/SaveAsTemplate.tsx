"use client";

import { useState } from "react";
import { he } from "@/lib/i18n/he";
import {
  Button,
  FormErrors,
  FormMessage,
  SubmitButton,
  TextField,
  useFormAction,
} from "@/components/ui";
import { saveItemAsTemplate } from "../actions";

/** "Save as template" on an item page (12ה). */
export function SaveAsTemplate({ itemId, itemName }: { itemId: string; itemName: string }) {
  const t = he.templates;
  const { state, pending, onSubmit, ref } = useFormAction(saveItemAsTemplate.bind(null, itemId));
  // Closes after a successful save (stays open while the result is the one it opened with).
  const [opened, setOpened] = useState<{ at: typeof state } | null>(null);
  const open = opened !== null && (state === opened.at || !state?.success);

  if (!open) {
    return (
      <div className="space-y-2">
        <Button variant="secondary" onClick={() => setOpened({ at: state })}>
          {t.save}
        </Button>
        <FormMessage message={state?.success} tone="success" />
      </div>
    );
  }
  return (
    <form ref={ref} onSubmit={onSubmit} noValidate className="space-y-3">
      <p className="text-muted text-sm">{t.saveIntro}</p>
      <FormErrors result={state} />
      <TextField
        id="template-name"
        label={t.nameLabel}
        defaultValue={itemName.slice(0, 60)}
        maxLength={60}
        required
        autoFocus
        error={state?.fieldErrors?.["template-name"]}
      />
      <div className="flex gap-2">
        <SubmitButton pending={pending}>{t.save}</SubmitButton>
        <Button variant="secondary" onClick={() => setOpened(null)}>
          {he.common.cancel}
        </Button>
      </div>
    </form>
  );
}
