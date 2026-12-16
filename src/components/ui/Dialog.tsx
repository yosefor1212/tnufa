"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "./cn";

/** The field a dialog opens with: one marked data-autofocus, else the first text field. */
const MAIN_FIELD =
  "[data-autofocus], input:not([type]), input[type=text], input[type=search], input[type=email], input[type=number], textarea";

/**
 * Modal built on the native <dialog> (focus trap, Esc, screen readers).
 * Mobile (17ו): a bottom sheet with a drag handle (drag down to close), a close button with a
 * word, the iPhone safe area, kept above the on-screen keyboard; its main field gets focus.
 * Desktop: a centered card.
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
  const bodyRef = useRef<HTMLDivElement>(null);
  const drag = useRef<number | null>(null);
  const [dragY, setDragY] = useState(0);
  const [keyboard, setKeyboard] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (open && !el.open) {
      el.showModal();
      const field = bodyRef.current?.querySelector<HTMLElement>(MAIN_FIELD);
      if (field) field.focus();
    }
    if (!open && el.open) el.close();
  }, [open]);

  // The on-screen keyboard shrinks the visual viewport (iOS doesn't resize the page): lift the sheet.
  useEffect(() => {
    const vv = typeof window !== "undefined" ? window.visualViewport : null;
    if (!open || !vv) return;
    const update = () =>
      setKeyboard(Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop)));
    update();
    vv.addEventListener("resize", update);
    vv.addEventListener("scroll", update);
    return () => {
      vv.removeEventListener("resize", update);
      vv.removeEventListener("scroll", update);
    };
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === ref.current) onClose(); // click on the backdrop
      }}
      aria-labelledby="dialog-title"
      style={{
        marginBottom: keyboard ? `${keyboard}px` : undefined,
        transform: dragY ? `translateY(${dragY}px)` : undefined,
      }}
      className={cn(
        "text-ink m-0 mt-auto max-h-[90dvh] w-full max-w-none rounded-t-3xl bg-white p-0 backdrop:bg-black/40",
        "sm:m-auto sm:max-w-lg sm:rounded-2xl",
      )}
    >
      {open ? (
        <div className="flex max-h-[90dvh] flex-col pb-[env(safe-area-inset-bottom)]">
          <div
            aria-hidden="true"
            className="flex cursor-grab touch-none justify-center pt-2 pb-1 sm:hidden"
            onPointerDown={(e) => {
              drag.current = e.clientY;
              e.currentTarget.setPointerCapture(e.pointerId);
            }}
            onPointerMove={(e) => {
              if (drag.current !== null) setDragY(Math.max(0, e.clientY - drag.current));
            }}
            onPointerUp={() => {
              drag.current = null;
              if (dragY > 80) onClose();
              setDragY(0);
            }}
            onPointerCancel={() => {
              drag.current = null;
              setDragY(0);
            }}
          >
            <span className="bg-line h-1.5 w-12 rounded-full" />
          </div>
          <div className="border-line flex items-center justify-between gap-2 border-b px-4 pb-2 sm:pt-2">
            <h2 id="dialog-title" className="text-lg font-semibold">
              {title}
            </h2>
            <button
              type="button"
              onClick={onClose}
              className="text-ink hover:bg-surface border-line inline-flex min-h-11 items-center gap-1 rounded-full border px-3 text-sm font-medium"
            >
              <span aria-hidden="true" className="text-lg leading-none">
                ×
              </span>
              {closeLabel}
            </button>
          </div>
          <div ref={bodyRef} className="min-h-0 flex-1 overflow-y-auto px-4 py-3">
            {children}
          </div>
          {footer ? <div className="border-line border-t px-4 py-3">{footer}</div> : null}
        </div>
      ) : null}
    </dialog>
  );
}
