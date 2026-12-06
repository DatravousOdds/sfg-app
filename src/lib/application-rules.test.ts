import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  EMAIL,
  LABELS,
  RESUME_MAX_BYTES,
  RESUME_TYPES,
  applicationLines,
  checkResume,
  looksLike,
  parseApplication,
} from "./application-rules.ts";

const valid = {
  name: "  Jane Doe ",
  email: "jane@example.com",
  phone: "",
  location: "Dallas, TX",
  role: "",
  availability: "",
  experience: "Ten years dispatching.",
  website: "",
  resumePath: null,
};
const uuid = "3f2b8c1e-9d4a-4b6e-8f10-2a7c5d9e0b13";

test("parseApplication trims, keeps blanks as empty strings, and accepts a minted resume path", () => {
  assert.deepEqual(parseApplication({ ...valid, resumePath: `${uuid}.docx` }), {
    name: "Jane Doe",
    email: "jane@example.com",
    phone: "",
    location: "Dallas, TX",
    role: "",
    availability: "",
    experience: "Ten years dispatching.",
    resumePath: `${uuid}.docx`,
  });
  assert.equal(parseApplication({ ...valid, resumePath: undefined })?.resumePath, null);
});

test("parseApplication clips every field to its limit", () => {
  assert.equal(parseApplication({ ...valid, experience: "x".repeat(5000) })?.experience.length, 4000);
});

test("parseApplication rejects bots, missing required fields, bad emails and foreign paths", () => {
  for (const bad of [
    { ...valid, website: "spam.example" },
    { ...valid, name: "   " },
    { ...valid, experience: "" },
    { ...valid, email: "jane@localhost" },
    { ...valid, email: "You_won_$500<victim@gmail.example>" },
    { ...valid, email: "jane@example.com,boss@rival.example" },
    { ...valid, email: '"jane"@example.com' },
    { ...valid, email: "jane@[127.0.0.1]" },
    { ...valid, resumePath: `../${uuid}.pdf` },
    { ...valid, resumePath: `${uuid}.exe` },
    { ...valid, resumePath: 42 },
    { ...valid, name: 42 },
    null,
    "jane",
  ]) {
    assert.equal(parseApplication(bad), null, JSON.stringify(bad));
  }
});

test("checkResume accepts the allowed types by extension and derives the upload Content-Type", () => {
  assert.deepEqual(checkResume({ name: "CV.PDF", size: 1000 }), { ext: "pdf", contentType: "application/pdf" });
  assert.ok("ext" in checkResume({ name: "cv.final.docx", size: RESUME_MAX_BYTES }));
});

test("checkResume explains wrong type, empty and too big", () => {
  for (const file of [
    { name: "cv.png", size: 1000 },
    { name: "pdf", size: 1000 },
    { name: "cv.toString", size: 1000 },
    { name: "cv.pdf", size: 0 },
    { name: "cv.pdf", size: Number.NaN },
    { name: "cv.pdf", size: RESUME_MAX_BYTES + 1 },
  ]) {
    assert.ok("problem" in checkResume(file), file.name);
  }
  assert.deepEqual(checkResume({ name: "cv.pdf", size: RESUME_MAX_BYTES + 1 }), {
    problem: "That file is 5.1 MB. Please choose one up to 5 MB.",
  });
});

test("looksLike matches each format's magic bytes and rejects renamed files", () => {
  const pdf = new TextEncoder().encode("%PDF-1.7\n");
  const zip = new Uint8Array([0x50, 0x4b, 0x03, 0x04, 0x14, 0x00]);
  const ole = new Uint8Array([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1, 0x00]);
  const exe = new TextEncoder().encode("MZ\x90\x00");
  assert.ok(looksLike("pdf", pdf));
  assert.ok(looksLike("docx", zip));
  assert.ok(looksLike("doc", ole));
  assert.ok(!looksLike("pdf", exe), "exe renamed .pdf");
  assert.ok(!looksLike("docx", pdf), "pdf renamed .docx");
  assert.ok(!looksLike("doc", zip), "docx renamed .doc");
  assert.ok(!looksLike("pdf", new Uint8Array()), "empty file");
});

test("applicationLines lists every labelled field, blanks included", () => {
  const text = applicationLines(parseApplication(valid)!).join("\n");
  for (const label of Object.values(LABELS)) assert.ok(text.includes(label), label);
});

test("the resumes bucket limits in schema.sql match the form's rules", () => {
  const sql = readFileSync(new URL("../../supabase/schema.sql", import.meta.url), "utf8");
  const bucket = sql.match(/values \(\s*'resumes',\s*'resumes',\s*false,\s*(\d+),\s*array\[([^\]]+)\]/);
  assert.ok(bucket, "resumes bucket insert not found in schema.sql");
  assert.equal(Number(bucket[1]), RESUME_MAX_BYTES);
  assert.deepEqual([...bucket[2].matchAll(/'([^']+)'/g)].map((m) => m[1]), Object.values(RESUME_TYPES));
});

test("EMAIL keeps ordinary addresses and works as the form's pattern, which browsers compile with the v flag", () => {
  const pattern = new RegExp(`^(?:${EMAIL.source})$`, "v");
  for (const ok of ["jane@example.com", "first.last+tag@mail.example.co.uk", "o'neil@example.com", "a?b@example.com"]) {
    assert.ok(EMAIL.test(ok) && pattern.test(ok), ok);
  }
  assert.equal(pattern.test("Prize<victim@gmail.example>"), false);
});
