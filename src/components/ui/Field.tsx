import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes } from "react";
import { cn } from "./cn";

const CONTROL =
  "block w-full min-h-11 rounded-xl border border-line bg-white px-3 text-base text-ink placeholder:text-muted " +
  "focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600/20 disabled:bg-surface";

function Label({
  id,
  label,
  hint,
  children,
}: {
  id: string;
  label: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <div className="space-y-1">
      <label htmlFor={id} className="text-ink block text-sm font-medium">
        {label}
      </label>
      {children}
      {hint ? (
        <p id={`${id}-hint`} className="text-muted text-sm">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export function TextField({
  id,
  label,
  hint,
  className,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { id: string; label: string; hint?: string }) {
  return (
    <Label id={id} label={label} hint={hint}>
      <input
        id={id}
        name={props.name ?? id}
        aria-describedby={hint ? `${id}-hint` : undefined}
        className={cn(CONTROL, className)}
        {...props}
      />
    </Label>
  );
}

export function SelectField({
  id,
  label,
  hint,
  className,
  children,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement> & { id: string; label: string; hint?: string }) {
  return (
    <Label id={id} label={label} hint={hint}>
      <select
        id={id}
        name={props.name ?? id}
        aria-describedby={hint ? `${id}-hint` : undefined}
        className={cn(CONTROL, className)}
        {...props}
      >
        {children}
      </select>
    </Label>
  );
}
