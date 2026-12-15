"use client";

import { startTransition, useActionState, useEffect, useRef, type FormEvent } from "react";
import { hasFieldErrors, type FormResult } from "@/lib/forms";

/**
 * Runs a server action from a form *without* React's automatic form reset, so a validation
 * error never clears what was typed. After an error, focus moves to the first invalid field
 * (or to the form's error message). Pass `onSubmit` and `ref` to the <form>.
 */
export function useFormAction<R extends FormResult>(
  action: (prev: R | undefined, fd: FormData) => Promise<R | undefined>,
  initial?: R,
) {
  const [state, dispatch, pending] = useActionState<R | undefined, FormData>(
    action,
    initial as Awaited<R> | undefined,
  );
  const ref = useRef<HTMLFormElement>(null);

  useEffect(() => {
    const form = ref.current;
    if (!form || !state) return;
    if (hasFieldErrors(state)) {
      form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
    } else if (state.error) {
      form.querySelector<HTMLElement>("[data-form-error]")?.focus();
    }
  }, [state]);

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    startTransition(() => dispatch(fd));
  };

  return { state, pending, onSubmit, ref, dispatch };
}
