"use client";

import { useEffect } from "react";

/**
 * Registers /sw.js in production. The worker only serves an offline page when
 * there is no connection; it never caches personal data (see public/sw.js).
 */
export function RegisterServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {
      // Not critical: the app works the same without it.
    });
  }, []);
  return null;
}
