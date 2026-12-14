"use client";

import { he } from "@/lib/i18n/he";
import { Button } from "./Button";

/** Friendly error screen with a retry button and a way out (log in again). */
export function AppError({ onRetry }: { onRetry: () => void }) {
  return (
    <div role="alert" className="border-line rounded-2xl border bg-white px-6 py-10 text-center">
      <h1 className="text-lg font-semibold">{he.errors.title}</h1>
      <p className="text-muted mx-auto mt-2 max-w-md">{he.errors.body}</p>
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        <Button onClick={onRetry}>{he.errors.retry}</Button>
        <form method="post" action="/auth/signout">
          <Button type="submit" variant="secondary">
            {he.errors.relogin}
          </Button>
        </form>
      </div>
    </div>
  );
}
