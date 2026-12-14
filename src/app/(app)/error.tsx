"use client";

import { AppError } from "@/components/ui";

export default function Error({ reset }: { error: Error; reset: () => void }) {
  return <AppError onRetry={reset} />;
}
