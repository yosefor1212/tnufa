"use client";

import { useId, useState, type ReactNode } from "react";
import { ChevronIcon } from "./icons";

/**
 * A heading with a button that opens/closes what's under it (closed by default), e.g.
 * "היסטוריה · 12". aria-expanded + aria-controls; the content still prints.
 */
export function Disclosure({
  title,
  count,
  level = 2,
  defaultOpen = false,
  children,
}: {
  title: string;
  /** Shown after the title: a count ("· 12") or a short value ("· 24/35"). */
  count?: number | string;
  level?: 2 | 3;
  defaultOpen?: boolean;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const id = useId();
  const Heading = level === 2 ? "h2" : "h3";
  return (
    <>
      <Heading className="text-lg font-semibold">
        <button
          type="button"
          aria-expanded={open}
          aria-controls={id}
          onClick={() => setOpen((o) => !o)}
          className="hover:bg-surface focus-visible:outline-brand-600 -mx-2 flex min-h-11 w-[calc(100%+1rem)] items-center justify-between gap-3 rounded-xl px-2 text-start focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          <span>
            {title}
            {count !== undefined ? (
              <span className="text-muted font-normal"> · {count}</span>
            ) : null}
          </span>
          <ChevronIcon
            className={`size-5 shrink-0 transition-transform motion-reduce:transition-none ${open ? "rotate-90" : "-rotate-90"}`}
          />
        </button>
      </Heading>
      <div id={id} hidden={!open} className="mt-3 print:block">
        {children}
      </div>
    </>
  );
}
