import { cn } from "./cn";

/** Success / error line under a form. Announced to screen readers. */
export function FormMessage({
  message,
  tone = "error",
}: {
  message?: string | null;
  tone?: "error" | "success";
}) {
  if (!message) return null;
  return (
    <p
      role={tone === "error" ? "alert" : "status"}
      className={cn(
        "rounded-xl px-3 py-2 text-sm",
        tone === "error" ? "bg-late-soft text-late" : "bg-wash text-ink",
      )}
    >
      {message}
    </p>
  );
}
