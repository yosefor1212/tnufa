"use client";

import { useEffect, useState } from "react";
import { he } from "@/lib/i18n/he";

const KEY = "tnufa-swipe-hint";

/** 17ו: a one-time hint about swiping and long press (phones only), closed for good with "הבנתי". */
export function SwipeHint() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    try {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- read once from the device
      setShow(localStorage.getItem(KEY) !== "1");
    } catch {
      // private mode: no hint
    }
  }, []);
  if (!show) return null;
  const s = he.today.swipe;
  return (
    <div className="bg-brand-50 text-ink mb-3 flex items-center gap-3 rounded-2xl px-4 py-2 text-sm md:hidden">
      <p className="flex-1">{s.hint}</p>
      <button
        type="button"
        className="text-brand-800 min-h-11 shrink-0 px-2 font-semibold underline underline-offset-2"
        onClick={() => {
          setShow(false);
          try {
            localStorage.setItem(KEY, "1");
          } catch {
            // nothing to remember
          }
        }}
      >
        {s.hintClose}
      </button>
    </div>
  );
}
