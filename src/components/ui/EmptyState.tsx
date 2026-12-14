import type { ReactNode } from "react";

/** Friendly "nothing here yet" block with a short explanation and next step. */
export function EmptyState({
  title,
  body,
  action,
}: {
  title: string;
  body: string;
  action?: ReactNode;
}) {
  return (
    <div className="border-line rounded-2xl border border-dashed bg-white px-6 py-10 text-center">
      <h2 className="text-ink text-lg font-semibold">{title}</h2>
      <p className="text-muted mx-auto mt-2 max-w-md">{body}</p>
      {action ? <div className="mt-6">{action}</div> : null}
    </div>
  );
}
