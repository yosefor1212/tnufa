"use client";

import Link from "next/link";
import { useEffect, useSyncExternalStore } from "react";

const ACTION =
  "inline-flex min-h-11 shrink-0 items-center px-2 font-semibold underline underline-offset-2";

/**
 * 17ו: one short message at the bottom of the screen ("בוצע", "נדחתה למחר") with an optional
 * "בטל". Above the mobile bottom bar; read out by screen readers (role="status").
 */
type Toast = {
  id: number;
  text: string;
  /** A button ("בטל") or, with href, a link ("לפתיחה"). */
  action?: { label: string; run?: () => void; href?: string };
};

let current: Toast | null = null;
let nextId = 1;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

export function showToast(text: string, action?: Toast["action"]) {
  current = { id: nextId++, text, action };
  emit();
}

export function hideToast() {
  current = null;
  emit();
}

function subscribe(fn: () => void) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function Toaster() {
  const toast = useSyncExternalStore(
    subscribe,
    () => current,
    () => null,
  );
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => {
      if (current?.id === toast.id) hideToast();
    }, 6000);
    return () => clearTimeout(timer);
  }, [toast]);
  return (
    <div
      role="status"
      className="pointer-events-none fixed inset-x-4 bottom-[calc(6rem+env(safe-area-inset-bottom))] z-40 mx-auto flex max-w-sm justify-center md:bottom-6 print:hidden"
    >
      {toast ? (
        <div className="bg-ink pointer-events-auto flex w-full items-center justify-between gap-3 rounded-xl px-4 py-2 text-white shadow-lg">
          <span>{toast.text}</span>
          {toast.action?.href ? (
            <Link
              href={toast.action.href}
              className={ACTION}
              onClick={() => {
                toast.action?.run?.();
                hideToast();
              }}
            >
              {toast.action.label}
            </Link>
          ) : toast.action ? (
            <button
              type="button"
              className={ACTION}
              onClick={() => {
                toast.action?.run?.();
                hideToast();
              }}
            >
              {toast.action.label}
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
