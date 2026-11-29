import assert from "node:assert/strict";
import { beforeEach, mock, test } from "node:test";
import { shortenForDraft } from "./draft.ts";

let ticket: { path: string; url: string } | null = null;
let saveResult: { saved: boolean } | Error = { saved: true };
let putStatus = 200;
const prepared: unknown[][] = [];
const saved: Record<string, unknown>[] = [];
const puts: { url: string; type: string | null }[] = [];

mock.module("./applications.ts", {
  namedExports: {
    prepareResumeUpload: async (...args: unknown[]) => {
      prepared.push(args);
      return ticket;
    },
    saveApplication: async (input: Record<string, unknown>) => {
      saved.push(input);
      if (saveResult instanceof Error) throw saveResult;
      return saveResult;
    },
  },
});

const { sendApplication } = await import("./send-application.ts");

const values = {
  name: "Ada",
  email: "ada@example.com",
  phone: "",
  location: "",
  role: "",
  availability: "",
  experience: "Dispatch",
};
const pdf = new File([new TextEncoder().encode("%PDF-1.7")], "cv.pdf");
let tokens = 0;
const takeToken = async () => `token-${++tokens}`;

beforeEach(() => {
  ticket = { path: "3f2b8c1e-9d4a-4b6e-8f1a-2c3d4e5f6a7b.pdf", url: "https://db.test/upload?token=t" };
  saveResult = { saved: true };
  putStatus = 200;
  tokens = 0;
  for (const list of [prepared, saved, puts]) list.length = 0;
  mock.method(globalThis, "fetch", async (url: string, init?: RequestInit) => {
    puts.push({ url, type: new Headers(init?.headers).get("content-type") });
    return new Response(null, { status: putStatus });
  });
});

test("without a résumé, only saves, with one token", async () => {
  assert.equal(await sendApplication(values, "", null, takeToken), true);
  assert.equal(prepared.length + puts.length, 0);
  assert.equal(saved[0].resumePath, null);
  assert.equal(saved[0].turnstileToken, "token-1");
});

test("with a résumé, uploads then saves, giving each server call its own token", async () => {
  assert.equal(await sendApplication(values, "", pdf, takeToken), true);
  assert.deepEqual(prepared[0], [{ name: "cv.pdf", size: pdf.size }, "", "token-1"]);
  assert.deepEqual(puts, [{ url: "https://db.test/upload?token=t", type: "application/pdf" }]);
  assert.equal(saved[0].resumePath, ticket?.path);
  assert.equal(saved[0].turnstileToken, "token-2");
});

test("a refused upload URL saves nothing", async () => {
  ticket = null;
  assert.equal(await sendApplication(values, "", pdf, takeToken), false);
  assert.equal(puts.length + saved.length, 0);
});

test("a failed upload saves nothing", async () => {
  putStatus = 400;
  assert.equal(await sendApplication(values, "", pdf, takeToken), false);
  assert.equal(saved.length, 0);
});

test("a résumé the rules refuse is never sent", async () => {
  assert.equal(await sendApplication(values, "", new File(["x"], "cv.exe"), takeToken), false);
  assert.equal(prepared.length + puts.length + saved.length, 0);
});

test("a save that fails or throws reports false", async () => {
  saveResult = { saved: false };
  assert.equal(await sendApplication(values, "", null, takeToken), false);
  saveResult = new Error("network");
  assert.equal(await sendApplication(values, "", null, takeToken), false);
});

test("shortenForDraft leaves short text alone and marks long text as shortened", () => {
  assert.equal(shortenForDraft("short"), "short");
  const long = shortenForDraft("x".repeat(5000));
  assert.ok(long.startsWith("x".repeat(1200) + "…"));
  assert.ok(long.length < 1300);
  assert.match(long, /paste the rest/);
});
