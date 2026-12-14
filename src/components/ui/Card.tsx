import type { HTMLAttributes } from "react";
import { cn } from "./cn";

export function Card({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn("border-line rounded-2xl border bg-white p-4 sm:p-6", className)}
      {...props}
    />
  );
}
