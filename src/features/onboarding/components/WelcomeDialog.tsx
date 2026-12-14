"use client";

import { useEffect, useRef, useState } from "react";
import { he } from "@/lib/i18n/he";
import { Button, cn } from "@/components/ui";
import { ILLUSTRATIONS } from "./Illustrations";

const w = he.welcome;

/**
 * First-run welcome: a centered modal with a few short screens. Native <dialog>:
 * focus stays inside, Esc closes. `onStart` is the last button (goes on to the tour).
 */
export function WelcomeDialog({ onClose, onStart }: { onClose: () => void; onStart: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [index, setIndex] = useState(0);
  const total = w.slides.length;
  const slide = w.slides[index];
  const Illustration = ILLUSTRATIONS[index];
  const last = index === total - 1;

  useEffect(() => {
    const el = ref.current;
    if (el && !el.open) el.showModal();
  }, []);

  // keep keyboard focus on the main button as the screens change
  useEffect(() => {
    ref.current?.querySelector<HTMLButtonElement>("[data-primary]")?.focus();
  }, [index]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      aria-labelledby="welcome-title"
      aria-describedby="welcome-body"
      className="text-ink m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl bg-white p-0 backdrop:bg-black/50"
    >
      <div className="p-6">
        <p className="sr-only" aria-live="polite">
          {w.label}. {w.progress(index + 1, total)}
        </p>
        <Illustration />
        <h2 id="welcome-title" className="mt-4 text-xl font-bold">
          {slide.title}
        </h2>
        <p id="welcome-body" className="text-muted mt-2 leading-relaxed">
          {slide.body}
        </p>
        <div className="mt-5 flex justify-center gap-2" aria-hidden="true">
          {w.slides.map((s, i) => (
            <span
              key={s.title}
              className={cn(
                "size-2.5 rounded-full transition-colors motion-reduce:transition-none",
                i === index ? "bg-brand-600" : "bg-brand-100",
              )}
            />
          ))}
        </div>
        <div className="mt-6 flex items-center justify-between gap-2">
          <Button variant="ghost" onClick={() => ref.current?.close()}>
            {w.skip}
          </Button>
          <div className="flex gap-2">
            {index > 0 ? (
              <Button variant="secondary" onClick={() => setIndex(index - 1)}>
                {w.back}
              </Button>
            ) : null}
            {last ? (
              <Button
                data-primary
                onClick={() => {
                  onStart();
                  ref.current?.close();
                }}
              >
                {w.start}
              </Button>
            ) : (
              <Button data-primary onClick={() => setIndex(index + 1)}>
                {w.next}
              </Button>
            )}
          </div>
        </div>
      </div>
    </dialog>
  );
}
