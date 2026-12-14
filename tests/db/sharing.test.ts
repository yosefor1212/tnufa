import type { Client } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { asUser, createTestDatabase, createUser } from "./db-helpers";

let db: Client;
let owner: string;
let guest: string;
let other: string;
let itemId: string;

const q = async <R extends Record<string, unknown>>(sql: string, params: unknown[] = []) =>
  (await db.query<R>(sql, params)).rows;

type Ev = {
  kind: string;
  from_value: string | null;
  to_value: string | null;
  user_id: string | null;
  target_name: string | null;
};
const events = (kind: string) =>
  q<Ev>(
    "select kind, from_value, to_value, user_id, target_name from item_events where item_id = $1 and kind = $2 order by created_at",
    [itemId, kind],
  );

async function invite(email: string, role = "editor") {
  const [row] = await asUser(db, owner, () =>
    q<{ token: string }>(
      "insert into invitations (item_id, email, role, invited_by) values ($1, $2, $3, $4) returning token",
      [itemId, email, role, owner],
    ),
  );
  return row.token;
}

beforeAll(async () => {
  db = await createTestDatabase("tnufa_test_sharing");
  owner = await createUser(db, "owner@example.com");
  guest = await createUser(db, "Guest@Example.com");
  other = await createUser(db, "other@example.com");
  const [item] = await asUser(db, owner, () =>
    q<{ id: string }>(
      "insert into items (owner_id, name, type) values ($1, 'בול בקטע', 'business') returning id",
      [owner],
    ),
  );
  itemId = item.id;
});

afterAll(async () => {
  await db.end();
});

describe("invitations", () => {
  it("only the owner can invite, and the invite is logged", async () => {
    await invite("guest@example.com");
    expect(await events("invite")).toEqual([
      {
        kind: "invite",
        from_value: "editor",
        to_value: "guest@example.com",
        user_id: owner,
        target_name: null,
      },
    ]);
    await expect(
      asUser(db, other, () =>
        q(
          "insert into invitations (item_id, email, role, invited_by) values ($1, 'x@example.com', 'viewer', $2)",
          [itemId, other],
        ),
      ),
    ).rejects.toThrow(/row-level security/);
  });

  it("anyone with the link sees a preview; a bad token says not_found", async () => {
    const token = await invite("guest@example.com");
    const [preview] = await asUser(db, null, () =>
      q("select * from invitation_preview($1)", [token]),
    );
    expect(preview).toMatchObject({
      item_name: "בול בקטע",
      inviter_name: "owner",
      role: "editor",
      status: "valid",
    });
    const [missing] = await asUser(db, null, () =>
      q("select status from invitation_preview('nope')"),
    );
    expect(missing).toEqual({ status: "not_found" });
  });

  it("anonymous users cannot accept", async () => {
    const token = await invite("guest@example.com");
    await expect(
      asUser(db, null, () => q("select accept_invitation($1)", [token])),
    ).rejects.toThrow(/permission denied/);
  });

  it("another account cannot use someone else's invitation", async () => {
    const token = await invite("guest@example.com");
    await expect(
      asUser(db, other, () => q("select accept_invitation($1)", [token])),
    ).rejects.toThrow(/invite_wrong_email/);
  });

  it("the invited user joins with the invited role (email case doesn't matter)", async () => {
    const token = await invite("guest@example.com", "viewer");
    const [res] = await asUser(db, guest, () =>
      q<{ accept_invitation: string }>("select accept_invitation($1)", [token]),
    );
    expect(res.accept_invitation).toBe(itemId);
    const [member] = await q<{ role: string }>(
      "select role from item_members where item_id = $1 and user_id = $2",
      [itemId, guest],
    );
    expect(member.role).toBe("viewer");
    expect(await events("member_join")).toMatchObject([
      { to_value: "viewer", user_id: guest, target_name: "Guest" },
    ]);
    // the guest now sees the item, and clicking the link again is harmless
    expect(await asUser(db, guest, () => q("select id from items"))).toHaveLength(1);
    await asUser(db, guest, () => q("select accept_invitation($1)", [token]));
  });

  it("an expired invitation is refused", async () => {
    const token = await invite("other@example.com");
    await q("update invitations set expires_at = now() - interval '1 minute' where token = $1", [
      token,
    ]);
    await expect(
      asUser(db, other, () => q("select accept_invitation($1)", [token])),
    ).rejects.toThrow(/invite_expired/);
    const [p] = await asUser(db, null, () =>
      q("select status from invitation_preview($1)", [token]),
    );
    expect(p).toEqual({ status: "expired" });
  });
});

describe("managing members", () => {
  it("owner changes a role; it is logged with the person's name", async () => {
    await asUser(db, owner, () =>
      q("update item_members set role = 'editor' where item_id = $1 and user_id = $2", [
        itemId,
        guest,
      ]),
    );
    expect(await events("member_role")).toMatchObject([
      { from_value: "viewer", to_value: "editor", user_id: owner, target_name: "Guest" },
    ]);
  });

  it("a participant can leave, and it is logged", async () => {
    await asUser(db, guest, () =>
      q("delete from item_members where item_id = $1 and user_id = $2", [itemId, guest]),
    );
    expect(await events("member_leave")).toMatchObject([{ user_id: guest, target_name: "Guest" }]);
    expect(await asUser(db, guest, () => q("select id from items"))).toHaveLength(0);
  });

  it("owner removes a participant, and it is logged", async () => {
    const token = await invite("other@example.com");
    await asUser(db, other, () => q("select accept_invitation($1)", [token]));
    await asUser(db, owner, () =>
      q("delete from item_members where item_id = $1 and user_id = $2", [itemId, other]),
    );
    expect(await events("member_remove")).toMatchObject([
      { from_value: "editor", user_id: owner, target_name: "other" },
    ]);
  });

  it("deleting a member's account or the whole item still works", async () => {
    const token = await invite("other@example.com");
    await asUser(db, other, () => q("select accept_invitation($1)", [token]));
    await asUser(db, other, () => q("select delete_my_account()"));
    await asUser(db, owner, () => q("delete from items where id = $1", [itemId]));
    expect(await q("select id from items where id = $1", [itemId])).toHaveLength(0);
  });
});
