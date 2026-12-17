import type { Client } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createTestDatabase } from "./db-helpers";

/*
 * Stage 4 security audit over EVERY table in the public schema (so a table added later is checked
 * too): row level security is on, at least one policy exists, the signed-out role (anon) can read
 * and write nothing, and signed-in users have no privilege that RLS cannot restrict (truncate,
 * trigger, references).
 */
let db: Client;
let tables: string[];
/** Tables only the service key (server jobs, webhooks) touches: no policy, no grant to users. */
const SERVICE_ONLY = [
  "billing_events",
  "calendar_connections",
  "inbound_emails",
  "task_calendar_links",
];
/** Readable by the signed-out role on purpose: the public price list. */
const PUBLIC_READ = ["plans"];

beforeAll(async () => {
  db = await createTestDatabase("tnufa_test_security_audit");
  tables = (
    await db.query("select tablename from pg_tables where schemaname = 'public' order by 1")
  ).rows.map((r) => r.tablename);
});
afterAll(async () => db?.end());

describe("security audit of the public schema", () => {
  it("finds the tables", () => {
    expect(tables.length).toBeGreaterThan(30);
    for (const t of ["item_finance_entries", "item_documents", "ai_usage", "feedback"]) {
      expect(tables).toContain(t);
    }
  });

  it("has row level security on every table", async () => {
    const off = (
      await db.query(
        "select relname from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity",
      )
    ).rows.map((r) => r.relname);
    expect(off).toEqual([]);
  });

  it("has at least one policy on every table (RLS without policies hides everything by accident)", async () => {
    const withPolicy = new Set(
      (
        await db.query("select distinct tablename from pg_policies where schemaname = 'public'")
      ).rows.map((r) => r.tablename),
    );
    expect(tables.filter((t) => !withPolicy.has(t) && !SERVICE_ONLY.includes(t))).toEqual([]);
    // ...and those service-only tables are not open to signed-in users at all.
    const open = (
      await db.query(
        "select table_name from information_schema.role_table_grants where table_schema = 'public' and grantee = 'authenticated' and table_name = any($1)",
        [SERVICE_ONLY],
      )
    ).rows;
    expect(open).toEqual([]);
  });

  it("gives the signed-out role no privilege on any table", async () => {
    const rows = (
      await db.query(
        "select table_name, privilege_type from information_schema.role_table_grants where table_schema = 'public' and grantee = 'anon'",
      )
    ).rows;
    expect(rows.filter((r) => !PUBLIC_READ.includes(r.table_name))).toEqual([]);
    expect(rows.filter((r) => r.privilege_type !== "SELECT")).toEqual([]);
  });

  it("gives signed-in users only select, insert, update and delete", async () => {
    const rows = (
      await db.query(
        "select table_name, privilege_type from information_schema.role_table_grants where table_schema = 'public' and grantee = 'authenticated' and privilege_type not in ('SELECT','INSERT','UPDATE','DELETE')",
      )
    ).rows;
    expect(rows).toEqual([]);
  });

  it("keeps security definer functions on a fixed search_path", async () => {
    const loose = (
      await db.query(
        `select p.proname from pg_proc p join pg_namespace n on n.oid = p.pronamespace
         where n.nspname = 'public' and p.prosecdef
           and not exists (select 1 from unnest(coalesce(p.proconfig, '{}')) c where c like 'search_path=%')`,
      )
    ).rows.map((r) => r.proname);
    expect(loose).toEqual([]);
  });
});
