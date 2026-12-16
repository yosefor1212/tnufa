"use client";

import { useEffect, useState } from "react";
import { he } from "@/lib/i18n/he";
import { Button } from "@/components/ui";

type InstallPromptEvent = Event & { prompt: () => Promise<void> };
const KEY = "tnufa-install-banner";

function isStandalone() {
  const nav = navigator as Navigator & { standalone?: boolean };
  return window.matchMedia("(display-mode: standalone)").matches || nav.standalone === true;
}

function isIos() {
  const ua = navigator.userAgent;
  return /iPhone|iPad|iPod/.test(ua) || (ua.includes("Mac") && navigator.maxTouchPoints > 1);
}

/**
 * 17ו: a gentle "add to home screen" banner on phones, once: not when installed already, and
 * gone for good after "לא עכשיו". On iPhone it says how (and that notifications need it);
 * elsewhere the browser's own install prompt, when it offers one.
 */
export function InstallBanner() {
  const b = he.pwa.banner;
  const [show, setShow] = useState<"ios" | "prompt" | null>(null);
  const [prompt, setPrompt] = useState<InstallPromptEvent | null>(null);

  useEffect(() => {
    let dismissed = true;
    try {
      dismissed = localStorage.getItem(KEY) === "1";
    } catch {
      // private mode: never show it
    }
    if (dismissed || isStandalone() || window.innerWidth >= 768) return;
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setPrompt(e as InstallPromptEvent);
      setShow("prompt");
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    const timer = isIos() ? setTimeout(() => setShow("ios"), 0) : null;
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      if (timer) clearTimeout(timer);
    };
  }, []);

  if (!show) return null;
  const close = () => {
    setShow(null);
    try {
      localStorage.setItem(KEY, "1");
    } catch {
      // nothing to remember
    }
  };
  return (
    <aside
      aria-labelledby="install-banner-title"
      className="border-brand-100 bg-brand-50 mb-4 rounded-2xl border px-4 py-3 md:hidden print:hidden"
    >
      <p id="install-banner-title" className="font-semibold">
        {b.title}
      </p>
      <p className="text-ink mt-1 text-sm">{show === "ios" ? b.ios : b.body}</p>
      <div className="mt-2 flex flex-wrap gap-2">
        {show === "prompt" && prompt ? (
          <Button
            onClick={async () => {
              await prompt.prompt();
              close();
            }}
          >
            {he.pwa.install}
          </Button>
        ) : null}
        <Button variant="ghost" onClick={close}>
          {b.later}
        </Button>
      </div>
    </aside>
  );
}
