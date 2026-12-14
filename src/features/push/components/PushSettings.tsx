"use client";

import { useEffect, useState, useTransition } from "react";
import { he } from "@/lib/i18n/he";
import { VAPID_PUBLIC_KEY } from "@/lib/push/public-key";
import { Button, FormMessage } from "@/components/ui";
import {
  removePushSubscription,
  savePushSubscription,
  sendTestPush,
  setPushPrefs,
} from "../actions";

type Status = "checking" | "unsupported" | "ios-install" | "off" | "on";
type Result = { error?: string; success?: string } | undefined;

function keyBytes(base64url: string): Uint8Array<ArrayBuffer> {
  const pad = "=".repeat((4 - (base64url.length % 4)) % 4);
  const raw = atob((base64url + pad).replace(/-/g, "+").replace(/_/g, "/"));
  const out = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

function isIosBrowserTab(): boolean {
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent);
  const standalone =
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;
  return ios && !standalone;
}

/** Turn phone notifications on/off for this device, choose what to get, send a test. */
export function PushSettings({ morning, overdue }: { morning: boolean; overdue: boolean }) {
  const p = he.push;
  const [status, setStatus] = useState<Status>("checking");
  const [prefs, setPrefs] = useState({ morning, overdue });
  const [result, setResult] = useState<Result>();
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    if (isIosBrowserTab()) {
      queueMicrotask(() => setStatus("ios-install"));
      return;
    }
    if (
      !("serviceWorker" in navigator) ||
      !("PushManager" in window) ||
      !("Notification" in window)
    ) {
      queueMicrotask(() => setStatus("unsupported"));
      return;
    }
    navigator.serviceWorker.ready
      .then((reg) => reg.pushManager.getSubscription())
      .then((sub) => setStatus(sub ? "on" : "off"))
      .catch(() => setStatus("off"));
  }, []);

  const enable = () =>
    startTransition(async () => {
      try {
        const permission = await Notification.requestPermission();
        if (permission !== "granted") return setResult({ error: p.denied });
        const reg = await navigator.serviceWorker.ready;
        const sub = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: keyBytes(VAPID_PUBLIC_KEY),
        });
        const json = sub.toJSON();
        const r = await savePushSubscription(
          {
            endpoint: sub.endpoint,
            keys: { p256dh: json.keys?.p256dh ?? "", auth: json.keys?.auth ?? "" },
          },
          navigator.userAgent,
        );
        setResult(r);
        if (!r?.error) setStatus("on");
      } catch {
        setResult({ error: p.failed });
      }
    });

  const disable = () =>
    startTransition(async () => {
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.getSubscription();
      if (sub) {
        await sub.unsubscribe().catch(() => undefined);
        setResult(await removePushSubscription(sub.endpoint));
      }
      setStatus("off");
    });

  const savePrefs = (next: typeof prefs) => {
    setPrefs(next);
    startTransition(async () => setResult(await setPushPrefs(next)));
  };

  return (
    <div className="space-y-3" aria-busy={pending}>
      <p className="text-muted text-sm">{p.intro}</p>
      {status === "unsupported" ? <p>{p.unsupported}</p> : null}
      {status === "ios-install" ? <p>{p.iosInstall}</p> : null}
      {status === "on" ? <p className="font-medium">{p.enabled}</p> : null}
      {status === "off" ? (
        <Button disabled={pending} onClick={enable}>
          {p.enable}
        </Button>
      ) : null}
      {status === "on" ? (
        <div className="flex flex-wrap gap-2">
          <Button
            variant="secondary"
            disabled={pending}
            onClick={() => startTransition(async () => setResult(await sendTestPush()))}
          >
            {p.test}
          </Button>
          <Button variant="ghost" disabled={pending} onClick={disable}>
            {p.disable}
          </Button>
        </div>
      ) : null}
      <fieldset className="space-y-1">
        <legend className="sr-only">{p.section}</legend>
        <label className="flex min-h-11 items-center gap-3">
          <input
            type="checkbox"
            className="accent-brand-600 size-5"
            checked={prefs.morning}
            disabled={pending}
            onChange={(e) => savePrefs({ ...prefs, morning: e.currentTarget.checked })}
          />
          {p.morning}
        </label>
        <label className="flex min-h-11 items-center gap-3">
          <input
            type="checkbox"
            className="accent-brand-600 size-5"
            checked={prefs.overdue}
            disabled={pending}
            onChange={(e) => savePrefs({ ...prefs, overdue: e.currentTarget.checked })}
          />
          {p.overdue}
        </label>
      </fieldset>
      <FormMessage message={result?.error} />
      <FormMessage tone="success" message={result?.success} />
    </div>
  );
}
