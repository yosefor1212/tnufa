"use client";

import Link from "next/link";
import { useState } from "react";
import { he } from "@/lib/i18n/he";
import { cn } from "@/components/ui/cn";
import { Dialog } from "@/components/ui/Dialog";
import { AccessibilityIcon, MoreIcon, ShareIcon } from "@/components/ui/icons";
import { OPEN_A11Y_EVENT, OPEN_SHARE_APP_EVENT } from "@/lib/events";
import { MORE_ITEMS, isActive } from "./nav-items";

const TILE =
  "border-line text-ink hover:bg-surface focus-visible:outline-brand-700 flex min-h-20 w-full flex-col items-center justify-center gap-1.5 rounded-2xl border bg-white px-2 text-center font-medium focus-visible:outline-2";

/**
 * "עוד" in the mobile bottom bar (17ו): a bottom sheet with every other screen, each an icon
 * and a word, and the accessibility menu.
 */
export function MoreSheet({ pathname, className }: { pathname: string | null; className: string }) {
  const [open, setOpen] = useState(false);
  const active = MORE_ITEMS.some((i) => isActive(pathname ?? "", i.href));
  const close = () => setOpen(false);
  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen(true)}
        className={cn(className, active ? "text-brand-800 font-semibold" : "text-muted")}
      >
        <span
          className={cn(
            "flex h-7 w-12 items-center justify-center rounded-full",
            active && "bg-brand-100",
          )}
        >
          <MoreIcon width={22} height={22} />
        </span>
        {he.nav.more}
      </button>
      <Dialog open={open} onClose={close} title={he.nav.moreTitle} closeLabel={he.common.close}>
        <ul className="grid grid-cols-3 gap-2 pb-2">
          {MORE_ITEMS.map(({ href, label, Icon }) => (
            <li key={href}>
              <Link
                href={href}
                onClick={close}
                aria-current={isActive(pathname ?? "", href) ? "page" : undefined}
                className={cn(
                  TILE,
                  isActive(pathname ?? "", href) && "border-brand-700 bg-brand-50",
                )}
              >
                <Icon width={24} height={24} />
                <span className="text-sm leading-tight">{label}</span>
              </Link>
            </li>
          ))}
          <li>
            <button
              type="button"
              className={TILE}
              onClick={() => {
                close();
                window.dispatchEvent(new CustomEvent(OPEN_A11Y_EVENT));
              }}
            >
              <AccessibilityIcon width={24} height={24} />
              <span className="text-sm leading-tight">{he.nav.accessibility}</span>
            </button>
          </li>
          <li>
            <button
              type="button"
              className={TILE}
              onClick={() => {
                close();
                window.dispatchEvent(new CustomEvent(OPEN_SHARE_APP_EVENT));
              }}
            >
              <ShareIcon width={24} height={24} />
              <span className="text-sm leading-tight">{he.shareApp.open}</span>
            </button>
          </li>
        </ul>
      </Dialog>
    </>
  );
}
