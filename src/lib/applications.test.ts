import assert from "node:assert/strict";
import { beforeEach, mock, test } from "node:test";
import { RESUME_PATH } from "./application-rules.ts";

let stored: Uint8Array | null = null;
let insertResult: { error: { message: string } | null } = { error: null };
let spamCheckPasses = true;
let resendFailsFor: string | null = null;
const inserted: Record<string, unknown>[] = [];
const savedPaths: string[] = [];
let downloads = 0;
const removed: string[] = [];
const signed: string[] = [];
const scheduled: (() => Promise<void>)[] = [];
const emails: { from: string; to: string; reply_to: string; subject: string; text: string; html: string; attachments?: { filename: string; content: string }[] }[] = [];

mock.module("@supabase/supabase-js", {
  namedExports: {
    createClient: () => ({
      storage: {
        from: () => ({
          createSignedUploadUrl: async (path: string) => {
            signed.push(path);
            return { data: { signedUrl: `https://db.test/upload/${path}?token=t` }, error: null };
          },
          download: async () =>
            ++downloads && stored ? { data: new Blob([stored as BlobPart]), error: null } : { data: null, error: { message: "Object not found" } },
          remove: async (paths: string[]) => {
            removed.push(...paths);
            return { data: [], error: null };
          },
        }),
      },
      from: () => ({
        select: () => ({
          eq: (_column: string, value: string) => ({
            abortSignal: async () => ({ count: savedPaths.includes(value) ? 1 : 0, error: null }),
          }),
        }),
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

const { prepareResumeUpload, saveApplication } = await import("./applications.ts");

const path = "3f2b8c1e-9d4a-4b6e-8f1a-2c3d4e5f6a7b.pdf";
const pdf = new TextEncoder().encode("%PDF-1.7\nresume");
const valid = {
  name: "Ada Lovelace",
  email: "ada@example.com",
  phone: "",
  location: "Dallas, TX",
  role: "Dispatch",
  availability: "",
  experience: "Five years of dispatch.",
  website: "",
  resumePath: null as string | null,
  turnstileToken: "token",
};

beforeEach(() => {
  stored = null;
  insertResult = { error: null };
  spamCheckPasses = true;
  resendFailsFor = null;
  for (const list of [inserted, removed, signed, scheduled, emails, savedPaths]) list.length = 0;
  downloads = 0;
  process.env.SUPABASE_URL = "https://db.test";
  process.env.SUPABASE_SECRET_KEY = "sb_secret_test";
  process.env.SHIPSFG_RESEND_API_KEY = "re_test";
  process.env.OWNER_EMAIL = "owner@test.com";
  process.env.TURNSTILE_SECRET_KEY = "turnstile-secret";
  process.env.TURNSTILE_HOSTNAMES = "shipsfg.com";
  mock.method(console, "error", () => {});
  mock.method(globalThis, "fetch", async (url: string, init?: RequestInit) => {
    if (url.includes("turnstile")) return Response.json({ success: spamCheckPasses, hostname: "shipsfg.com" });
    const email = JSON.parse(String(init?.body));
    emails.push(email);
    return new Response("{}", { status: email.to === resendFailsFor ? 500 : 200 });
  });
});

test("prepareResumeUpload mints a fresh server-named path for an allowed file", async () => {
  const ticket = await prepareResumeUpload({ name: "My CV.PDF", size: 1000 }, "", "token");
  assert.ok(ticket);
  assert.match(ticket.path, RESUME_PATH);
  assert.deepEqual(signed, [ticket.path]);
});

test("prepareResumeUpload refuses a disallowed or oversized file without touching storage", async () => {
  assert.equal(await prepareResumeUpload({ name: "setup.exe", size: 1000 }, "", "token"), null);
  assert.equal(await prepareResumeUpload({ name: "cv.pdf", size: 6 * 1024 * 1024 }, "", "token"), null);
  assert.equal(signed.length, 0);
});

test("saves an application without a résumé and alerts the owner with no attachment", async () => {
  assert.deepEqual(await saveApplication(valid), { saved: true });
  assert.equal(inserted.length, 1);
  assert.equal(inserted[0].resume_path, null);
  await scheduled[0]();
  assert.equal(emails[0].to, "owner@test.com");
  assert.equal(emails[0].reply_to, "ada@example.com");
  assert.match(emails[0].from, /careers@shipsfg\.com/);
  assert.equal(emails[0].attachments, undefined);
  assert.match(emails[0].html, /None sent/);
});

test("emails the applicant a confirmation that replies to the owner and repeats nothing they wrote", async () => {
  assert.deepEqual(await saveApplication({ ...valid, experience: "Visit http://spam.example now" }), { saved: true });
  await scheduled[0]();
  assert.equal(emails.length, 2);
  const thanks = emails.find((email) => email.to === "ada@example.com");
  assert.ok(thanks);
  assert.equal(thanks.reply_to, "info@shipsfg.com");
  assert.equal(thanks.attachments, undefined);
  assert.match(thanks.html, /Thanks for applying, Ada\./);
  assert.match(thanks.text, /didn’t attach a résumé/);
  assert.ok(!thanks.html.includes("spam.example") && !thanks.text.includes("spam.example"));
  assert.ok(!thanks.text.includes("Dispatch"));
});

test("saves an application with a real PDF and attaches it to the alert", async () => {
  stored = pdf;
  assert.deepEqual(await saveApplication({ ...valid, resumePath: path }), { saved: true });
  assert.equal(inserted[0].resume_path, path);
  await scheduled[0]();
  assert.deepEqual(emails[0].attachments, [{ filename: "Resume - Ada Lovelace.pdf", content: Buffer.from(pdf).toString("base64") }]);
  assert.match(emails[0].html, /Attached: <strong>Resume - Ada Lovelace\.pdf<\/strong>/);
  assert.match(emails[1].text, /Your résumé came through too\./);
  assert.equal(emails[1].attachments, undefined);
});

test("refuses and deletes a 'résumé' whose bytes aren't the claimed type", async () => {
  stored = new TextEncoder().encode("MZ fake executable");
  assert.deepEqual(await saveApplication({ ...valid, resumePath: path }), { saved: false });
  assert.equal(inserted.length, 0);
  assert.deepEqual(removed, [path]);
  assert.equal(scheduled.length, 0);
});

test("refuses when the uploaded résumé isn't there", async () => {
  assert.deepEqual(await saveApplication({ ...valid, resumePath: path }), { saved: false });
  assert.equal(inserted.length, 0);
});

test("refuses a résumé path the server could not have minted", async () => {
  stored = pdf;
  assert.deepEqual(await saveApplication({ ...valid, resumePath: "../quotes/secret.pdf" }), { saved: false });
  assert.equal(inserted.length, 0);
});

test("refuses a filled honeypot before touching storage", async () => {
  stored = pdf;
  assert.deepEqual(await saveApplication({ ...valid, website: "spam.example", resumePath: path }), { saved: false });
  assert.equal(inserted.length + removed.length, 0);
});

test("reports not saved and sends no alert when the insert fails", async () => {
  insertResult = { error: { message: "duplicate key value violates unique constraint" } };
  assert.deepEqual(await saveApplication(valid), { saved: false });
  assert.equal(scheduled.length, 0);
});

test("does nothing when the Supabase secret key is missing", async () => {
  delete process.env.SUPABASE_SECRET_KEY;
  assert.deepEqual(await saveApplication(valid), { saved: false });
  assert.equal(await prepareResumeUpload({ name: "cv.pdf", size: 1000 }, "", "token"), null);
  assert.equal(inserted.length + signed.length, 0);
});

test("prepareResumeUpload refuses a filled honeypot or a failed spam check without touching storage", async () => {
  assert.equal(await prepareResumeUpload({ name: "cv.pdf", size: 1000 }, "spam.example", "token"), null);
  spamCheckPasses = false;
  assert.equal(await prepareResumeUpload({ name: "cv.pdf", size: 1000 }, "", "token"), null);
  assert.equal(await prepareResumeUpload({ name: "cv.pdf", size: 1000 }, "", ""), null);
  assert.equal(signed.length, 0);
});

test("refuses an application without a résumé that fails the spam check", async () => {
  spamCheckPasses = false;
  assert.deepEqual(await saveApplication(valid), { saved: false });
  assert.equal(inserted.length, 0);
});

test("with a résumé, the upload step's spam check stands in: no second check on save", async () => {
  spamCheckPasses = false;
  stored = pdf;
  assert.deepEqual(await saveApplication({ ...valid, resumePath: path, turnstileToken: "" }), { saved: true });
  assert.equal(inserted[0].resume_path, path);
});

test("a replayed save of an already-saved résumé is refused without downloading it again", async () => {
  stored = pdf;
  savedPaths.push(path);
  assert.deepEqual(await saveApplication({ ...valid, resumePath: path }), { saved: false });
  assert.equal(downloads, 0);
  assert.equal(inserted.length, 0);
});

test("refuses an application with no spam-check token", async () => {
  assert.deepEqual(await saveApplication({ ...valid, turnstileToken: "" }), { saved: false });
  assert.equal(inserted.length, 0);
});

test("one email failing doesn't stop the other", async () => {
  resendFailsFor = "owner@test.com";
  assert.deepEqual(await saveApplication(valid), { saved: true });
  await scheduled[0]();
  assert.deepEqual(emails.map((email) => email.to).sort(), ["ada@example.com", "owner@test.com"]);
});

test("the applicant still gets a confirmation when OWNER_EMAIL is unset", async () => {
  delete process.env.OWNER_EMAIL;
  assert.deepEqual(await saveApplication(valid), { saved: true });
  await scheduled[0]();
  assert.deepEqual(emails.map((email) => email.to), ["ada@example.com"]);
});
