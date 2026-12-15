import { he } from "@/lib/i18n/he";
import type { FormResult } from "@/lib/forms";

/**
 * Top of a form: a short list of the fields to fix (links to them) when there are two or more,
 * or the form's general error. Each field shows its own message under it too.
 */
export function FormErrors({ result }: { result: FormResult | undefined | null }) {
  const errors = Object.entries(result?.fieldErrors ?? {});
  if (errors.length >= 2) {
    return (
      <div
        role="alert"
        data-form-error
        tabIndex={-1}
        className="rounded-xl border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-800"
      >
        <p className="font-semibold">{he.forms.summary(errors.length)}</p>
        <ul className="mt-1 list-disc ps-5">
          {errors.map(([id, message]) => (
            <li key={id}>
              <a href={`#${id}`} className="underline underline-offset-2">
                {message}
              </a>
            </li>
          ))}
        </ul>
      </div>
    );
  }
  if (errors.length === 1) {
    // Announced; the message itself sits under the field.
    return (
      <p role="alert" className="sr-only">
        {errors[0][1]}
      </p>
    );
  }
  if (!result?.error) return null;
  return (
    <p
      role="alert"
      data-form-error
      tabIndex={-1}
      className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-800"
    >
      {result.error}
    </p>
  );
}
