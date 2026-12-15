import type { Client } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { asUser, createTestDatabase, createUser } from "./db-helpers";

let db: Client;
let owner: string;
let viewer: string;
let itemId: string;
let token: string;

beforeAll(async () => {
  db = await createTestDatabase("tnufa_test_email_inbox");
  owner = await createUser(db, "mail-owner@example.com");
  viewer = await createUser(db, "mail-viewer@example.com");
  const { rows } = await asUser(db, owner, () =>
    db.query<{ id: string }>(
      "insert into items (owner_id, name, type) values ($1, 'תיבת דואר', 'idea') returning id",
      [owner],
    ),
  );
  itemId = rows[0].id;
  await db.query("insert into item_members (item_id, user_id, role) values ($1, $2, 'viewer')", [
    itemId,
    viewer,
  ]);
});
afterAll(async () => db?.end());

/** As the webhook does it: the secret key (service_role). */
async function fromEmail(messageId: string, title: string, tok = token) {
  await db.query("begin");
  try {
    await db.query("set local role service_role");
    const { rows } = await db.query<{ r: string }>(
      "select create_task_from_email($1, $2, $3, '2026-12-20', '17:00', 'urgent') as r",
      [tok, messageId, title],
    );
    await db.query("commit");
    return rows[0].r;
  } catch (error) {
    await db.query("rollback");
    throw error;
  }
}

describe("email inbox (0030)", () => {
  it("a personal address; renewing replaces it", async () => {
    const first = await asUser(db, owner, () => db.query("select renew_email_inbox() as t"));
    token = first.rows[0].t;
    expect(token).toMatch(/^[0-9a-f]{20}$/);
    const again = await asUser(db, owner, () => db.query("select renew_email_inbox() as t"));
    expect(again.rows[0].t).not.toBe(token);
    token = again.rows[0].t;
    const mine = await asUser(db, owner, () => db.query("select token from email_inboxes"));
    expect(mine.rows).toEqual([{ token }]);
    const theirs = await asUser(db, viewer, () => db.query("select * from email_inboxes"));
    expect(theirs.rows).toHaveLength(0);
  });

  it("only an item I can edit, and only the server creates tasks", async () => {
    expect(await fromEmail("m0", "בלי פריט")).toBe("no_item");
    await asUser(db, viewer, () => db.query("select renew_email_inbox()"));
    await expect(
      asUser(db, viewer, () => db.query("select set_email_inbox_item($1)", [itemId])),
    ).rejects.toThrow(/not an editor/);
    await asUser(db, owner, () => db.query("select set_email_inbox_item($1)", [itemId]));
    await expect(
      asUser(db, owner, () => db.query("select create_task_from_email($1, 'x', 'y')", [token])),
    ).rejects.toThrow(/permission denied/);
  });

  it("creates the task once, as the owner, with its plan", async () => {
    expect(await fromEmail("m1", "  להתקשר לספק  ")).toBe("created");
    expect(await fromEmail("m1", "להתקשר לספק")).toBe("duplicate");
    expect(await fromEmail("m2", "x", "0".repeat(20))).toBe("unknown");
    const { rows } = await db.query(
      "select title, created_by, scheduled_on::text, scheduled_at::text, urgency from tasks where item_id = $1",
      [itemId],
    );
    expect(rows).toEqual([
      {
        title: "להתקשר לספק",
        created_by: owner,
        scheduled_on: "2026-12-20",
        scheduled_at: "17:00:00",
        urgency: "urgent",
      },
    ]);
    const events = await db.query(
      "select user_id from item_events where item_id = $1 and kind = 'task_create'",
      [itemId],
    );
    expect(events.rows).toEqual([{ user_id: owner }]);
  });
});
