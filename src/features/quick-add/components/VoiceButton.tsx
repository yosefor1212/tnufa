"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { he } from "@/lib/i18n/he";
import { cn } from "@/components/ui";
import { MicIcon } from "@/components/ui/icons";

/** The parts of the Web Speech API used here (not in every TypeScript DOM library). */
type Recognition = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
};
type RecognitionCtor = new () => Recognition;

function recognitionClass(): RecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as {
    SpeechRecognition?: RecognitionCtor;
    webkitSpeechRecognition?: RecognitionCtor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

const noSubscribe = () => () => {};

/**
 * Voice input (15א): speak, and the words go into the field (and through the free-text reading of
 * 12א, like typed text). Hidden where the browser has no speech recognition.
 */
export function VoiceButton({
  base,
  onText,
  describedBy,
  maxLength = 200,
  separator = " ",
  onStatus,
}: {
  /** What was in the field when recording started: the speech is added after it. */
  base: string;
  onText: (text: string) => void;
  describedBy?: string;
  /** Longest text the field takes (default 200: a task title). */
  maxLength?: number;
  /** Put between what was there and the speech (default a space; a new line for lists). */
  separator?: string;
  /** The message under the buttons (listening, done, error): shown by the parent, in a status line. */
  onStatus: (status: string) => void;
}) {
  const v = he.quickAdd.voice;
  const supported = useSyncExternalStore(
    noSubscribe,
    () => recognitionClass() !== null,
    () => false,
  );
  const [listening, setListening] = useState(false);
  const [status, setStatus] = useState("");
  const rec = useRef<Recognition | null>(null);

  useEffect(() => () => rec.current?.abort(), []);
  useEffect(() => onStatus(status), [status, onStatus]);

  if (!supported) return null;

  const start = () => {
    const Ctor = recognitionClass();
    if (!Ctor) return;
    const r = new Ctor();
    r.lang = "he-IL";
    r.interimResults = true;
    r.continuous = false;
    const prefix = base.trim() ? `${base.trimEnd()}${separator}` : "";
    r.onresult = (e) => {
      const words = Array.from(e.results, (res) => res[0]?.transcript ?? "").join("");
      onText(`${prefix}${words}`.slice(0, maxLength));
    };
    r.onerror = (e) =>
      setStatus(
        e.error === "not-allowed" || e.error === "service-not-allowed" ? v.denied : v.failed,
      );
    r.onend = () => {
      setListening(false);
      setStatus((s) => (s === v.listening ? v.done : s));
      rec.current = null;
    };
    rec.current = r;
    setStatus(v.listening);
    setListening(true);
    try {
      r.start();
    } catch {
      setListening(false);
      setStatus(v.failed);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => (listening ? rec.current?.stop() : start())}
        aria-pressed={listening}
        aria-describedby={describedBy}
        className={cn(
          "focus-visible:outline-brand-700 inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 rounded-full border-2 px-4 font-semibold focus-visible:outline-2",
          listening
            ? "border-late bg-late-soft text-late"
            : "border-brand-700 bg-wash text-ink hover:bg-wash",
        )}
      >
        <MicIcon />
        {v.start}
      </button>
    </>
  );
}
