"use client";

import { useState, useTransition } from "react";
import { usePathname } from "next/navigation";
import { he } from "@/lib/i18n/he";
import { Button, FormMessage } from "@/components/ui";
import { sendFeedback } from "../actions";
import { FEEDBACK_KINDS } from "../kinds";

const f = he.feedback;

/** "Feedback and bug report" (stage 4): the kind, the message, and the screen it was sent from. */
export function FeedbackForm() {
  const pathname = usePathname();
  const [kind, setKind] = useState<string>("bug");
  const [message, setMessage] = useState("");
  const [result, setResult] = useState<{ error?: string; success?: string }>();
  const [pending, startTransition] = useTransition();

  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        startTransition(async () => {
          const r = await sendFeedback({ kind, message, page: pathname });
          setResult(r);
          if (r?.success) setMessage("");
        });
      }}
    >
      <p className="text-muted text-sm">{f.intro}</p>
      <label className="block space-y-1">
        <span className="text-sm font-medium">{f.kindLabel}</span>
        <select
          value={kind}
          onChange={(e) => setKind(e.currentTarget.value)}
          className="border-line block min-h-11 w-full rounded-xl border bg-white px-3 text-base"
        >
          {FEEDBACK_KINDS.map((k) => (
            <option key={k} value={k}>
              {f.kinds[k]}
            </option>
          ))}
        </select>
      </label>
      <label className="block space-y-1">
        <span className="text-sm font-medium">{f.messageLabel}</span>
        <textarea
          rows={5}
          dir="auto"
          maxLength={2000}
          value={message}
          onChange={(e) => setMessage(e.currentTarget.value)}
          placeholder={f.placeholder}
          className="border-line block w-full rounded-xl border bg-white p-3 text-base"
        />
      </label>
      <Button type="submit" disabled={pending || !message.trim()}>
        {pending ? f.sending : f.send}
      </Button>
      <FormMessage message={result?.error} />
      {result?.success ? (
        <p role="status" className="text-ink font-medium">
          {result.success}
        </p>
      ) : null}
    </form>
  );
}
