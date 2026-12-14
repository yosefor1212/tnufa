import { expect, test } from "@playwright/test";

/* Stage 8d: the daily scheduled job is closed without the secret. */
test("cron endpoint refuses requests without the secret", async ({ request }) => {
  const res = await request.get("/api/cron/daily");
  expect(res.status()).toBe(401);
  const wrong = await request.get("/api/cron/daily", {
    headers: { authorization: "Bearer wrong" },
  });
  expect(wrong.status()).toBe(401);
});

test("with the secret, the daily job runs (weekly email + phone notifications)", async ({
  request,
}, info) => {
  const secret = process.env.CRON_SECRET;
  test.skip(!secret || info.project.name !== "desktop", "needs CRON_SECRET; one project only");
  const res = await request.get("/api/cron/daily?force=weekly", {
    headers: { authorization: `Bearer ${secret}` },
  });
  expect(res.status()).toBe(200);
  const body = (await res.json()) as {
    ok: boolean;
    weekly: { due: boolean };
    push: { users: number; sent: number };
  };
  expect(body.ok).toBe(true);
  expect(body.weekly.due).toBe(true);
  expect(body.push).toMatchObject({ users: expect.any(Number), sent: expect.any(Number) });
});
