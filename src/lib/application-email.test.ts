import assert from "node:assert/strict";
import { test } from "node:test";
import { applicationAlertEmail, applicationConfirmation } from "./application-email.ts";
import { firstName } from "./email-layout.ts";

const app = {
  name: "Ada <b>Lovelace</b>",
  email: "ada@example.com",
  phone: "(214) 555-0100",
  location: "",
  role: "Dispatch",
  availability: "",
  experience: "Five years\n<script>x</script>",
  resumePath: null,
};

test("escapes applicant text in the owner's alert and leaves out blank fields", () => {
  const { html, subject } = applicationAlertEmail(app, null);
  assert.ok(!html.includes("<script>") && !html.includes("<b>Lovelace"));
  assert.ok(html.includes("&#60;script&#62;"));
  assert.ok(html.includes('href="tel:2145550100"'));
  assert.ok(!html.includes(">Location<") && !html.includes(">Availability<"));
  assert.equal(subject, "New job application: Ada <b>Lovelace</b>");
});

test("greets by first name only when it looks like a name", () => {
  assert.equal(firstName("  María-José O'Neil "), "María-José");
  assert.equal(firstName("http://spam.example"), "");
  assert.equal(firstName("Click here to win"), "Click");
  assert.equal(firstName("Supercalifragilisticexpialidocious"), "");
  assert.equal(firstName("प्रिया Sharma"), "प्रिया");
  assert.equal(firstName("Jose\u0301 Diaz"), "José");
  assert.equal(applicationConfirmation({ name: "www.spam.example", hasResume: true }).html.includes("spam"), false);
});

test("the confirmation's subject holds no applicant text, so logs stay clean", () => {
  assert.equal(applicationConfirmation({ name: app.name, hasResume: false }).subject.includes("Ada"), false);
});

test("reply links encode the address, so a crafted one can't add cc or a body to the draft", () => {
  const { html } = applicationAlertEmail({ ...app, email: "a?cc=boss@rival.example" }, null);
  assert.ok(html.includes('href="mailto:a%3Fcc%3Dboss@rival.example"'));
  assert.ok(!html.includes("mailto:a?cc="));
});
