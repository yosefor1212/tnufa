"use client";

import { useEffect, useState } from "react";

/**
 * 17ד: a reading bar that follows the pointer (or the element in keyboard focus), to keep the
 * eye on one line. Decorative, never catches clicks.
 */
export function ReadingBar() {
  const [y, setY] = useState<number | null>(null);
  useEffect(() => {
    const onMove = (e: PointerEvent) => setY(e.clientY);
    const onFocus = (e: FocusEvent) => {
      const el = e.target;
      if (!(el instanceof Element)) return;
      const r = el.getBoundingClientRect();
      setY(r.top + r.height / 2);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("focusin", onFocus);
    return () => {
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("focusin", onFocus);
    };
  }, []);
  return (
    <div
      aria-hidden="true"
      data-reading-bar
      className="pointer-events-none fixed inset-x-0 z-[45] h-12 -translate-y-1/2 border-y-4 border-amber-600 bg-amber-200/25 print:hidden"
      style={{ top: y ?? "40vh" }}
    />
  );
}
