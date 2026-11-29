import assert from "node:assert/strict";
import { beforeEach, mock, test } from "node:test";

let insertResult: { error: { message: string } | null } = { error: null };
const inserted: unknown[] = [];
const scheduled: (() => Promise<void>)[] = [];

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
mock.module("next/server", {
  namedExports: { after: (callback: () => Promise<void>) => scheduled.push(callback) },
});

const { saveQuote } = await import("./quotes.ts");

const valid = {
  name: " Ada ",
  company: "",
  email: "ada@example.com",
  phone: "",
  service: "Dry vans",
  pickup: "Dallas, TX",
  delivery: "",
  dates: "",
  details: "20 pallets",
  companyWebsite: "",
};

beforeEach(() => {
  insertResult = { error: null };
  inserted.length = 0;
  scheduled.length = 0;
  process.env.SUPABASE_URL = "https://db.test";
  process.env.SUPABASE_ANON_KEY = "anon";
  process.env.SHIPSFG_RESEND_API_KEY = "re_test";
  process.env.OWNER_EMAIL = "owner@test.com";
  mock.method(console, "error", () => {});
});

test("saves a valid quote, trimmed, and emails the owner with reply-to set to the customer", async () => {
  const fetchMock = mock.method(globalThis, "fetch", async () => new Response("{}", { status: 200 }));

  assert.deepEqual(await saveQuote(valid), { saved: true });
  assert.deepEqual(inserted, [
    {
      name: "Ada",
      company: null,
      email: "ada@example.com",
      phone: null,
      service: "Dry vans",
      pickup: "Dallas, TX",
      delivery: null,
      dates: null,
      details: "20 pallets",
    },
  ]);

  assert.equal(scheduled.length, 1);
  await scheduled[0]();
  const body = JSON.parse(String(fetchMock.mock.calls[0].arguments[1]?.body));
  assert.equal(body.to, "owner@test.com");
  assert.equal(body.reply_to, "ada@example.com");
  assert.equal(body.subject, "New quote request: Dry vans - Ada");
});

for (const [why, change] of [
  ["honeypot is filled", { companyWebsite: "spam.example" }],
  ["service is not on the list", { service: "Rocket" }],
  ["email has no domain dot", { email: "ada@example" }],
  ["details are blank", { details: "   " }],
] as const) {
  test(`rejects without saving when ${why}`, async () => {
    assert.deepEqual(await saveQuote({ ...valid, ...change }), { saved: false });
    assert.equal(inserted.length, 0);
  });
}

test("does not save when Supabase is not configured", async () => {
  delete process.env.SUPABASE_URL;
  assert.deepEqual(await saveQuote(valid), { saved: false });
  assert.equal(inserted.length, 0);
});

test("reports not saved and sends no email when the insert fails", async () => {
  insertResult = { error: { message: "TimeoutError" } };
  assert.deepEqual(await saveQuote(valid), { saved: false });
  assert.equal(scheduled.length, 0);
});

test("still reports saved when the owner email fails", async () => {
  mock.method(globalThis, "fetch", async () => new Response("down", { status: 500 }));
  assert.deepEqual(await saveQuote(valid), { saved: true });
  await assert.doesNotReject(scheduled[0]());
});
