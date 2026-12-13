import assert from "node:assert/strict";
import { beforeEach, mock, test } from "node:test";

type Row = { id: string; name: string; email: string; service: string; rating: number; review: string; created_at: string };

let queue: Row[] = [];
let failFor = "";
let failMark = false;
const marked: string[] = [];
const idempotencyKeys: (string | null)[] = [];
const emails: { to: string; subject: string; html: string; text: string }[] = [];

mock.module("@supabase/supabase-js", {
  namedExports: {
    createClient: () => ({
      from: () => ({
        select: () => ({
          is: () => ({
            order: () => ({
              limit: (size: number) => Object.assign(
                Promise.resolve({ data: queue.slice(0, size), error: null }),
                {
                  gt: async (_column: string, id: string) => ({
                    data: queue.filter((row) => row.id > id).slice(0, size),
                    error: null,
                  }),
                },
              ),
            }),
          }),
        }),
        update: () => ({
          eq: async (_column: string, id: string) => {
            if (failMark) return { error: { message: "update failed" } };
            marked.push(id);
            return { error: null };
          },
        }),
      }),
    }),
  },
});

const { sendReviewInvites } = await import("./review-invites.ts");

const googleUrl = "https://g.page/r/test/review";
const run = (send: boolean) => sendReviewInvites({ googleUrl, send, log: () => {}, pauseMs: 0 });

beforeEach(() => {
  queue = [
    { id: "a", name: "Dana", email: "dana@example.com", service: "Dry vans", rating: 5, review: "Great <b>team</b>", created_at: "2026-11-18T15:00:00Z" },
    { id: "b", name: "Lee", email: "lee@example.com", service: "Flatbeds", rating: 4, review: "Good", created_at: "2026-11-20T15:00:00Z" },
  ];
  failFor = "";
  failMark = false;
  marked.length = 0;
  emails.length = 0;
  idempotencyKeys.length = 0;
  process.env.SUPABASE_URL = "https://db.test";
  process.env.SUPABASE_SECRET_KEY = "sb_secret_test";
  process.env.SHIPSFG_RESEND_API_KEY = "re_test";
  process.env.OWNER_EMAIL = "owner@test.com";
  mock.method(console, "error", () => {});
  mock.method(globalThis, "fetch", async (_url: string, init?: RequestInit) => {
    const email = JSON.parse(String(init?.body));
    emails.push(email);
    idempotencyKeys.push(new Headers(init?.headers).get("Idempotency-Key"));
    return new Response("{}", { status: email.to === failFor ? 500 : 200 });
  });
});

test("without --send it only lists the queue", async () => {
  assert.deepEqual(await run(false), { listed: 2, sent: 0 });
  assert.equal(emails.length, 0);
  assert.equal(marked.length, 0);
});

test("emails each reviewer their own escaped review and the Google link, then marks them sent", async () => {
  assert.deepEqual(await run(true), { listed: 2, sent: 2 });
  assert.deepEqual(emails.map((e) => e.to), ["dana@example.com", "lee@example.com"]);
  assert.deepEqual(marked, ["a", "b"]);
  assert.equal(emails[0].subject, "Your review is ready to post on Google");
  assert.ok(emails[0].html.includes("Great &#60;b&#62;team&#60;/b&#62;"));
  assert.ok(!emails[0].html.includes("<b>team"));
  assert.ok(emails[0].html.includes(`href="${googleUrl}"`));
  assert.ok(emails[0].text.includes("Great <b>team</b>"));
  assert.ok(emails[0].text.includes("November 18, 2026"));
});

test("a failed email stays unmarked so a rerun retries it", async () => {
  failFor = "dana@example.com";
  assert.deepEqual(await run(true), { listed: 2, sent: 1 });
  assert.deepEqual(marked, ["b"]);
});

test("uses the same provider key for each row across retries", async () => {
  await run(true);
  await run(true);
  assert.deepEqual(idempotencyKeys, ["review-invite/a", "review-invite/b", "review-invite/a", "review-invite/b"]);
});

test("reports an accepted invitation that could not be marked sent", async () => {
  failMark = true;
  await assert.rejects(run(true), /Invite a was accepted but could not be marked sent/);
  assert.equal(emails.length, 1);
  assert.deepEqual(marked, []);
});

test("lists reviews beyond the first database page", async () => {
  queue = Array.from({ length: 101 }, (_, i) => ({ ...queue[0], id: String(i).padStart(3, "0") }));
  assert.deepEqual(await run(false), { listed: 101, sent: 0 });
});

test("refuses to run without a Google link", async () => {
  await assert.rejects(sendReviewInvites({ googleUrl: "", send: true, log: () => {} }), /NEXT_PUBLIC_GOOGLE_REVIEW_URL/);
  assert.equal(emails.length, 0);
});
