import type { HTMLAttributes } from "react";
import { cn } from "./cn";

export function Card({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn("border-line rounded-3xl border bg-white p-4 shadow-sm sm:p-6", className)}
      {...props}
    />
  );
}
