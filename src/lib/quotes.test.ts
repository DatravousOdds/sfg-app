import assert from "node:assert/strict";
import { beforeEach, mock, test } from "node:test";

let insertResult: { error: { message: string } | null } = { error: null };
let spamCheckPasses = true;
let tokenHostname = "shipsfg.com";
let emailStatus = 200;
const inserted: unknown[] = [];
const scheduled: (() => Promise<void>)[] = [];
const emails: { to: string; reply_to: string; subject: string }[] = [];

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
  turnstileToken: "token",
};

beforeEach(() => {
  insertResult = { error: null };
  spamCheckPasses = true;
  tokenHostname = "shipsfg.com";
  emailStatus = 200;
  inserted.length = 0;
  scheduled.length = 0;
  emails.length = 0;
  process.env.SUPABASE_URL = "https://db.test";
  process.env.SUPABASE_SECRET_KEY = "sb_secret_test";
  process.env.SHIPSFG_RESEND_API_KEY = "re_test";
  process.env.OWNER_EMAIL = "owner@test.com";
  process.env.TURNSTILE_SECRET_KEY = "turnstile-secret";
  process.env.TURNSTILE_HOSTNAMES = "www.shipsfg.com, shipsfg.com";
  mock.method(console, "error", () => {});
  mock.method(globalThis, "fetch", async (url: string, init?: RequestInit) => {
    if (url.includes("turnstile")) return Response.json({ success: spamCheckPasses, hostname: tokenHostname });
    emails.push(JSON.parse(String(init?.body)));
    return new Response("{}", { status: emailStatus });
  });
});

test("saves a valid quote, trimmed, emails the owner, and sends the customer a confirmation", async () => {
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
  assert.equal(emails.length, 2);
  assert.equal(emails[0].to, "owner@test.com");
  assert.equal(emails[0].reply_to, "ada@example.com");
  assert.equal(emails[0].subject, "New quote request: Dry vans - Ada");
  assert.equal(emails[1].to, "ada@example.com");
  assert.equal(emails[1].reply_to, "info@shipsfg.com");
  assert.equal(emails[1].subject, "We received your quote request");
});

for (const [why, change] of [
  ["honeypot is filled", { companyWebsite: "spam.example" }],
  ["service is not on the list", { service: "Rocket" }],
  ["email has no domain dot", { email: "ada@example" }],
  ["details are blank", { details: "   " }],
  ["spam check token is missing", { turnstileToken: "" }],
] as const) {
  test(`rejects without saving when ${why}`, async () => {
    assert.deepEqual(await saveQuote({ ...valid, ...change }), { saved: false });
    assert.equal(inserted.length, 0);
  });
}

test("rejects without saving when Cloudflare fails the spam check", async () => {
  spamCheckPasses = false;
  assert.deepEqual(await saveQuote(valid), { saved: false });
  assert.equal(inserted.length, 0);
});

test("preserves both dates, time windows, and the full scheduling note", async () => {
  const dates = `Pickup: 2026-12-15 11 AM–12 PM | Delivery: 2026-12-18 11 PM–12 AM | ${"a".repeat(200)}`;

  assert.deepEqual(await saveQuote({ ...valid, dates }), { saved: true });
  const row = inserted[0];
  assert.ok(row && typeof row === "object" && "dates" in row);
  assert.equal(row.dates, dates);
});

test("rejects without saving when the spam check token was made on another site", async () => {
  tokenHostname = "localhost";
  assert.deepEqual(await saveQuote(valid), { saved: false });
  assert.equal(inserted.length, 0);
});

for (const name of ["TURNSTILE_SECRET_KEY", "TURNSTILE_HOSTNAMES"]) {
  test(`rejects without saving when ${name} is not set`, async () => {
    delete process.env[name];
    assert.deepEqual(await saveQuote(valid), { saved: false });
    assert.equal(inserted.length, 0);
  });
}

for (const name of ["SUPABASE_URL", "SUPABASE_SECRET_KEY"]) {
  test(`does not save when ${name} is not set`, async () => {
    delete process.env[name];
    assert.deepEqual(await saveQuote(valid), { saved: false });
    assert.equal(inserted.length, 0);
  });
}

test("reports not saved and sends no email when the insert fails", async () => {
  insertResult = { error: { message: "TimeoutError" } };
  assert.deepEqual(await saveQuote(valid), { saved: false });
  assert.equal(scheduled.length, 0);
});

test("still reports saved when the owner email fails", async () => {
  emailStatus = 500;
  assert.deepEqual(await saveQuote(valid), { saved: true });
  await assert.doesNotReject(scheduled[0]());
});
