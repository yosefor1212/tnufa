"use client";

import { useSyncExternalStore } from "react";
import { hashErrorMessage } from "../errors";

const subscribe = (onChange: () => void) => {
  window.addEventListener("hashchange", onChange);
  return () => window.removeEventListener("hashchange", onChange);
};

/** Hebrew message for an auth error Supabase put in the URL hash (#error_code=...), or null. */
export function useHashError(): string | null {
  const hash = useSyncExternalStore(
    subscribe,
    () => window.location.hash,
    () => "",
  );
  return hashErrorMessage(hash);
}

/** Whether the current URL has ?error=... (for static pages that can't read searchParams). */
export function useQueryHasError(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => new URLSearchParams(window.location.search).has("error"),
    () => false,
  );
}
