"use client";

import { useState, useTransition } from "react";
import { he } from "@/lib/i18n/he";
import { Button, FormMessage } from "@/components/ui";
import { setWeeklyEmail } from "../actions";

export function WeeklyEmailToggle({ on }: { on: boolean }) {
  const [pending, startTransition] = useTransition();
  const [result, setResult] = useState<{ error?: string; success?: string }>();
  const r = he.review;
  return (
    <div className="space-y-2">
      {on ? <p>{r.emailIsOn}</p> : null}
      <Button
        variant={on ? "secondary" : "primary"}
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            setResult(await setWeeklyEmail(!on));
          })
        }
      >
        {on ? r.emailDisable : r.emailEnable}
      </Button>
      <FormMessage message={result?.error} />
      <FormMessage tone="success" message={result?.success} />
    </div>
  );
}
