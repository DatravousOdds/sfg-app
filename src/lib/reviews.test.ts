import assert from "node:assert/strict";
import { beforeEach, mock, test } from "node:test";

let insertResult: { error: { message: string } | null } = { error: null };
let spamCheckPasses = true;
const inserted: unknown[] = [];

mock.module("@supabase/supabase-js", {
  namedExports: {
    createClient: () => ({
      from: () => ({
        insert: (row: unknown) => {
          inserted.push(row);
          return { abortSignal: async () => insertResult };
        },
      }),
    }),
  },
});

const { saveReview } = await import("./reviews.ts");

const valid = {
  rating: 5,
  name: " Dana Reyes ",
  email: "dana@example.com",
  service: "Dry vans",
  review: " On time, every time. ",
  companyWebsite: "",
  turnstileToken: "token",
};

beforeEach(() => {
  insertResult = { error: null };
  spamCheckPasses = true;
  inserted.length = 0;
  process.env.SUPABASE_URL = "https://db.test";
  process.env.SUPABASE_SECRET_KEY = "sb_secret_test";
  process.env.TURNSTILE_SECRET_KEY = "turnstile-secret";
  process.env.TURNSTILE_HOSTNAMES = "shipsfg.com";
  mock.method(console, "error", () => {});
  mock.method(globalThis, "fetch", async () => Response.json({ success: spamCheckPasses, hostname: "shipsfg.com" }));
});

test("queues a valid review, trimmed", async () => {
  assert.deepEqual(await saveReview(valid), { saved: true });
  assert.deepEqual(inserted, [
    { name: "Dana Reyes", email: "dana@example.com", service: "Dry vans", rating: 5, review: "On time, every time." },
  ]);
});

for (const [why, change] of [
  ["honeypot is filled", { companyWebsite: "spam.example" }],
  ["rating is 0", { rating: 0 }],
  ["rating is 6", { rating: 6 }],
  ["rating is not a whole number", { rating: 4.5 }],
  ["rating is missing", { rating: NaN }],
  ["service is not on the list", { service: "Rocket" }],
  ["email has no domain dot", { email: "dana@example" }],
  ["name is blank", { name: "  " }],
  ["review is blank", { review: "   " }],
] as const) {
  test(`rejects without saving when ${why}`, async () => {
    assert.deepEqual(await saveReview({ ...valid, ...change }), { saved: false });
    assert.equal(inserted.length, 0);
  });
}

test("rejects without saving when Cloudflare fails the spam check", async () => {
  spamCheckPasses = false;
  assert.deepEqual(await saveReview(valid), { saved: false });
  assert.equal(inserted.length, 0);
});

test("reports not saved when the insert fails", async () => {
  insertResult = { error: { message: "TimeoutError" } };
  assert.deepEqual(await saveReview(valid), { saved: false });
});
