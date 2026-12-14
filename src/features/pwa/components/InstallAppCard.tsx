"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { he } from "@/lib/i18n/he";
import { Button } from "@/components/ui";

/** Chrome / Edge / Android: the install prompt the browser offers for PWAs. */
type InstallPromptEvent = Event & { prompt: () => Promise<void> };

const standaloneQuery = "(display-mode: standalone)";

function subscribeStandalone(onChange: () => void) {
  const mq = window.matchMedia(standaloneQuery);
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
}

function isStandalone() {
  const nav = navigator as Navigator & { standalone?: boolean };
  return window.matchMedia(standaloneQuery).matches || nav.standalone === true;
}

/** Settings card: how to add Tnufa to the home screen (spec §2, acceptance 13). */
export function InstallAppCard() {
  const p = he.pwa;
  const installed = useSyncExternalStore(subscribeStandalone, isStandalone, () => false);
  const [prompt, setPrompt] = useState<InstallPromptEvent | null>(null);

  useEffect(() => {
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setPrompt(e as InstallPromptEvent);
    };
    const onInstalled = () => setPrompt(null);
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (installed) return <p className="text-muted">{p.installed}</p>;

  return (
    <div className="space-y-4">
      <p className="text-muted">{p.intro}</p>
      {prompt ? (
        <Button
          onClick={async () => {
            await prompt.prompt();
            setPrompt(null);
          }}
        >
          {p.install}
        </Button>
      ) : null}
      <div>
        <p className="font-medium">{p.iosTitle}</p>
        <ol className="text-muted list-decimal space-y-1 ps-6">
          {p.iosSteps.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ol>
      </div>
      <div>
        <p className="font-medium">{p.androidTitle}</p>
        <ol className="text-muted list-decimal space-y-1 ps-6">
          {p.androidSteps.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ol>
      </div>
    </div>
  );
}
