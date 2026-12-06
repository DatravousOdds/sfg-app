import assert from "node:assert/strict";
import { beforeEach, mock, test } from "node:test";

let insertResult: { error: { message: string } | null } = { error: null };
let spamCheckPasses = true;
const inserted: Record<string, unknown>[] = [];
const scheduled: (() => Promise<void>)[] = [];
const emails: { reply_to?: string; subject: string; text: string }[] = [];

mock.module("@supabase/supabase-js", {
  namedExports: {
    createClient: () => ({
      from: () => ({
        insert: (row: Record<string, unknown>) => {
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

const { saveChatQuote } = await import("./chat-quote.ts");

const answers = {
  start: "Get a quote",
  freight: " Galvanized ductwork ",
  route: "Garland, TX to Tulsa, OK",
  pickupDate: "Thursday morning",
  deliveryDate: "Friday by 10 AM",
  size: "3,000 lb, 12 ft",
  loading: "Forklift, liftgate at delivery",
  check: "Looks right",
  nameCompany: "Alex Rivera, Rivera Mechanical",
  contact: "alex@example.com",
  before: "No",
  agreement: "Yes, send it",
};

beforeEach(() => {
  insertResult = { error: null };
  spamCheckPasses = true;
  inserted.length = 0;
  scheduled.length = 0;
  emails.length = 0;
  process.env.SUPABASE_URL = "https://db.test";
  process.env.SUPABASE_SECRET_KEY = "sb_secret_test";
  process.env.SHIPSFG_RESEND_API_KEY = "re_test";
  process.env.OWNER_EMAIL = "owner@test.com";
  process.env.TURNSTILE_SECRET_KEY = "turnstile-secret";
  process.env.TURNSTILE_HOSTNAMES = "shipsfg.com";
  mock.method(console, "error", () => {});
  mock.method(globalThis, "fetch", async (url: string, init?: RequestInit) => {
    if (url.includes("turnstile")) return Response.json({ success: spamCheckPasses, hostname: "shipsfg.com" });
    emails.push(JSON.parse(String(init?.body)));
    return new Response("{}");
  });
});

test("saves the answers as a chat quote request and emails the team, replying to the visitor", async () => {
  assert.deepEqual(await saveChatQuote({ answers, turnstileToken: "token" }), { saved: true });
  assert.equal(inserted.length, 1);
  const row = inserted[0];
  assert.equal(row.name, "Alex Rivera");
  assert.equal(row.company, "Rivera Mechanical");
  assert.equal(row.email, "alex@example.com");
  assert.equal(row.phone, null);
  assert.equal(row.service, "Chat assistant");
  assert.match(String(row.details), /^Freight: Galvanized ductwork\nRoute: Garland, TX to Tulsa, OK\n/);
  assert.match(String(row.details), /OK to email a broker-shipper agreement: Yes, send it$/);

  await scheduled[0]();
  assert.equal(emails[0].reply_to, "alex@example.com");
  assert.equal(emails[0].subject, "New quote request: Chat assistant - Alex Rivera");
});

test("a phone number alone is enough; the email to the team says to call and replies stay with the owner", async () => {
  assert.deepEqual(await saveChatQuote({ answers: { ...answers, contact: "(214) 555-0100" }, turnstileToken: "token" }), { saved: true });
  assert.equal(inserted[0].email, null);
  assert.equal(inserted[0].phone, "(214) 555-0100");
  await scheduled[0]();
  // No customer address, so sendAlert falls back to OWNER_EMAIL.
  assert.equal(emails[0].reply_to, "owner@test.com");
  assert.match(emails[0].text, /Call the customer back/);
});

test("ignores anything that isn't one of the script's answers", async () => {
  await saveChatQuote({ answers: { ...answers, service: "Dry vans", id: "x" } as typeof answers, turnstileToken: "token" });
  assert.equal(inserted[0].service, "Chat assistant");
  assert.deepEqual(Object.keys(inserted[0]), ["name", "company", "email", "phone", "service", "pickup", "delivery", "dates", "details"]);
});

for (const [why, change] of [
  ["the name is blank", { nameCompany: "  " }],
  ["the contact is neither a phone nor an email", { contact: "call me" }],
  ["the freight is missing", { freight: "" }],
] as const) {
  test(`does not save when ${why}`, async () => {
    assert.deepEqual(await saveChatQuote({ answers: { ...answers, ...change }, turnstileToken: "token" }), { saved: false });
    assert.equal(inserted.length, 0);
  });
}

test("does not save when the spam check fails", async () => {
  spamCheckPasses = false;
  assert.deepEqual(await saveChatQuote({ answers, turnstileToken: "token" }), { saved: false });
  assert.equal(inserted.length, 0);
});

test("reports not saved, and sends no email, when the insert fails", async () => {
  insertResult = { error: { message: "violates check constraint" } };
  assert.deepEqual(await saveChatQuote({ answers, turnstileToken: "token" }), { saved: false });
  assert.equal(scheduled.length, 0);
});
