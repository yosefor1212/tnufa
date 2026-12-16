"use client";

import { useEffect, useState, useTransition } from "react";
import { OPEN_SHARE_APP_EVENT } from "@/lib/events";
import { he } from "@/lib/i18n/he";
import { Button, Dialog, TextAreaField, buttonClasses } from "@/components/ui";
import { getShareLink } from "../actions";

/**
 * 17ז: "שיתוף תנופה". One dialog for the whole app, opened by an event (the "עוד" sheet, the
 * settings). A ready message with my signup link that I can change; then the phone's own share
 * sheet (where there is one), copy the link, WhatsApp or email.
 */
export function ShareAppHost() {
  const t = he.shareApp;
  const [open, setOpen] = useState(false);
  const [link, setLink] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [copy, setCopy] = useState<"idle" | "copied" | "failed">("idle");
  const [, startTransition] = useTransition();
  const [canShare, setCanShare] = useState(false);

  useEffect(() => {
    const show = () => {
      setOpen(true);
      setCopy("idle");
      setCanShare(typeof navigator.share === "function");
      startTransition(async () => {
        const url = await getShareLink();
        setLink(url);
        setMessage((m) => m || t.message(url));
      });
    };
    window.addEventListener(OPEN_SHARE_APP_EVENT, show);
    return () => window.removeEventListener(OPEN_SHARE_APP_EVENT, show);
  }, [t]);

  const text = message.trim() || (link ? t.message(link) : "");
  const withLink = link && !text.includes(link) ? `${text}\n${link}` : text;

  return (
    <Dialog open={open} onClose={() => setOpen(false)} title={t.title} closeLabel={he.common.close}>
      <div className="space-y-4 pb-2" aria-busy={!link}>
        <p className="text-muted">{t.intro}</p>
        <TextAreaField
          id="share-app-message"
          label={t.messageLabel}
          rows={4}
          value={message}
          onChange={(e) => setMessage(e.currentTarget.value)}
        />
        <div className="flex flex-wrap gap-2">
          {canShare ? (
            <Button
              disabled={!link}
              onClick={() => {
                void navigator.share({ title: he.app.name, text: withLink }).catch(() => {});
              }}
            >
              {t.systemShare}
            </Button>
          ) : null}
          <Button
            variant={canShare ? "secondary" : "primary"}
            disabled={!link}
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(link ?? "");
                setCopy("copied");
              } catch {
                setCopy("failed");
              }
            }}
          >
            {t.copyLink}
          </Button>
          <a
            href={`https://wa.me/?text=${encodeURIComponent(withLink)}`}
            target="_blank"
            rel="noreferrer"
            aria-label={`${t.whatsapp} ${t.newTab}`}
            className={buttonClasses("secondary")}
          >
            {t.whatsapp}
          </a>
          <a
            href={`mailto:?subject=${encodeURIComponent(t.emailSubject)}&body=${encodeURIComponent(withLink)}`}
            className={buttonClasses("secondary")}
          >
            {t.email}
          </a>
        </div>
        <p role="status" className="text-sm">
          {copy === "copied" ? t.copied : null}
          {copy === "failed" && link ? (
            <>
              {t.copyFailed}{" "}
              <bdi dir="ltr" className="break-all select-all">
                {link}
              </bdi>
            </>
          ) : null}
        </p>
      </div>
    </Dialog>
  );
}

/** Opens "שיתוף תנופה" (in the settings). */
export function ShareAppButton() {
  return (
    <Button
      variant="secondary"
      onClick={() => window.dispatchEvent(new CustomEvent(OPEN_SHARE_APP_EVENT))}
    >
      {he.shareApp.open}
    </Button>
  );
}
