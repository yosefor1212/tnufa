"use client";

import { he } from "@/lib/i18n/he";
import { Button } from "@/components/ui";
import { PlusIcon } from "@/components/ui/icons";

/**
 * The quick-add button: the round "+" with the word "הוספה" in the middle of the mobile bottom
 * bar (`fab`), or a full-width button in the desktop side menu (`sidebar`).
 */
export function QuickAddTrigger({
  variant,
  onOpen,
}: {
  variant: "fab" | "sidebar";
  onOpen: () => void;
}) {
  const q = he.quickAdd;
  if (variant === "sidebar") {
    return (
      <Button className="w-full" onClick={onOpen}>
        <PlusIcon width={20} height={20} />
        {q.open}
      </Button>
    );
  }
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={q.open}
      data-tour="quick-add"
      className="group text-brand-800 -mt-5 flex flex-col items-center gap-0.5 text-xs font-semibold print:hidden"
    >
      <span className="bg-brand-900 group-hover:bg-brand-800 flex size-13 items-center justify-center rounded-full text-white shadow-lg ring-4 ring-white">
        <PlusIcon width={28} height={28} />
      </span>
      <span>{q.fabLabel}</span>
    </button>
  );
}
