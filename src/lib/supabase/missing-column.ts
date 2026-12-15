/**
 * A column the code knows but the database doesn't have yet (its migration hasn't run):
 * PostgREST answers PGRST204, Postgres 42703. Used to keep the site working in the gap
 * between deploying code and running a new migration.
 */
export function isMissingColumn(error: { code?: string } | null | undefined): boolean {
  return error?.code === "PGRST204" || error?.code === "42703";
}

/** Runs the writes in order, moving to the next only while the error is a missing column. */
export async function withColumnFallback<T extends { error: { code?: string } | null }>(
  attempts: (() => PromiseLike<T>)[],
): Promise<T> {
  let result = await attempts[0]();
  for (const next of attempts.slice(1)) {
    if (!isMissingColumn(result.error)) break;
    result = await next();
  }
  return result;
}

/** A table the code knows but the database doesn't have yet (PostgREST PGRST205, Postgres 42P01). */
export function isMissingTable(error: { code?: string } | null | undefined): boolean {
  return error?.code === "PGRST205" || error?.code === "42P01";
}
