"use client";

import { useState } from "react";
import { he } from "@/lib/i18n/he";
import { Button } from "@/components/ui";
import { VoiceButton } from "@/features/quick-add";

const t = he.import.text;
const MAX_TEXT = 20000;

/** Stage 3: a text box (typed, pasted from ChatGPT, or dictated) that becomes the preview rows. */
export function ImportText({
  disabled,
  onRead,
}: {
  disabled: boolean;
  onRead: (text: string) => void;
}) {
  const [text, setText] = useState("");
  const [status, setStatus] = useState("");
  return (
    <div className="space-y-2" data-tour="import-text">
      <label htmlFor="import-text" className="block text-sm font-medium">
        {t.label}
      </label>
      <textarea
        id="import-text"
        rows={5}
        dir="auto"
        value={text}
        maxLength={MAX_TEXT}
        disabled={disabled}
        placeholder={t.placeholder}
        aria-describedby="import-text-hint"
        onChange={(e) => setText(e.currentTarget.value)}
        className="border-line block w-full rounded-xl border bg-white p-3 text-base"
      />
      <p id="import-text-hint" className="text-muted text-sm">
        {t.hint}
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <Button
          variant="secondary"
          disabled={disabled || !text.trim()}
          onClick={() => onRead(text)}
        >
          {t.read}
        </Button>
        {disabled ? null : (
          <VoiceButton
            base={text}
            onText={setText}
            maxLength={MAX_TEXT}
            separator={"\n"}
            onStatus={setStatus}
          />
        )}
      </div>
      <p role="status" className="text-muted text-sm">
        {status}
      </p>
    </div>
  );
}
