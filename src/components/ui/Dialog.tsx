"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { cn } from "./cn";

/**
 * Modal built on the native <dialog> (focus trap, Esc, screen readers).
 * Bottom sheet on mobile, centered card on desktop.
 */
export function Dialog({
  open,
  onClose,
  title,
  closeLabel,
  children,
  footer,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  closeLabel: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (open && !el.open) el.showModal();
    if (!open && el.open) el.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === ref.current) onClose(); // click on the backdrop
      }}
      aria-labelledby="dialog-title"
      className={cn(
        "text-ink m-0 mt-auto max-h-[85dvh] w-full max-w-none rounded-t-2xl bg-white p-0 backdrop:bg-black/40",
        "sm:m-auto sm:max-w-lg sm:rounded-2xl",
      )}
    >
      {open ? (
        <div className="flex max-h-[85dvh] flex-col pb-[env(safe-area-inset-bottom)]">
          <div className="border-line flex items-center justify-between border-b px-4 py-2">
            <h2 id="dialog-title" className="text-lg font-semibold">
              {title}
            </h2>
            <button
              type="button"
              onClick={onClose}
              aria-label={closeLabel}
              className="text-muted hover:bg-surface flex size-11 items-center justify-center rounded-full text-2xl leading-none"
            >
              ×
            </button>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3">{children}</div>
          {footer ? <div className="border-line border-t px-4 py-3">{footer}</div> : null}
        </div>
      ) : null}
    </dialog>
  );
}
