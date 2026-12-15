/**
 * A readable JSON answer for a failed scheduled job, instead of Next's empty HTTP 500.
 * Only the database error's code and message (e.g. "permission denied for table tasks"):
 * no keys, no request data. Also written to the server log.
 */
export function cronFailure(job: string, error: unknown): Response {
  const e = (error ?? {}) as { code?: unknown; message?: unknown };
  const code = typeof e.code === "string" ? e.code : undefined;
  const message = typeof e.message === "string" ? e.message.slice(0, 300) : "unknown error";
  console.error(`[cron:${job}]`, code ?? "", message);
  return Response.json({ ok: false, error: message, code }, { status: 500 });
}
