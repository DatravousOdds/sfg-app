import assert from "node:assert/strict";
import { test } from "node:test";
import { applicationConfirmation, quoteConfirmation, quoteEmail } from "./quote-email.ts";

const quote = {
  name: "Ada <script>",
  company: null,
  email: "ada@example.com",
  phone: "(214) 555-0100",
  service: "Dry vans",
  pickup: "Dallas, TX",
  delivery: "Houston, TX",
  dates: null,
  details: "20 pallets\n<b>fragile</b>",
};

test("escapes customer text in the HTML email", () => {
  const { html } = quoteEmail(quote);
  assert.ok(!html.includes("<script>"));
  assert.ok(!html.includes("<b>fragile"));
  assert.ok(html.includes("Ada &#60;script&#62;"));
});

test("shows the route, links email and phone, and leaves out blank fields", () => {
  const { html, text } = quoteEmail(quote);
  assert.ok(html.includes("Dallas, TX → Houston, TX"));
  assert.ok(html.includes('href="mailto:ada@example.com"'));
  assert.ok(html.includes('href="tel:2145550100"'));
  assert.ok(!html.includes(">Company<"));
  assert.ok(!text.includes("Company:"));
  assert.ok(!text.includes("Dates or term:"));
});

test("the customer's copy escapes the name and repeats nothing else they typed", () => {
  // 03:00 UTC on Dec 7 is still Dec 6 in Central time.
  const { subject, html, text } = quoteConfirmation(quote, new Date("2026-12-07T03:00:00Z"));
  assert.equal(subject, "We received your quote request");
  assert.ok(html.includes("Thanks, Ada &#60;script&#62;. We have your quote request."));
  assert.ok(!html.includes("<script>"));
  assert.ok(html.includes("Dry vans") && text.includes("Sent: December 6, 2026"));
  for (const typed of ["20 pallets", "Dallas, TX", "Houston, TX", "555-0100"]) {
    assert.ok(!html.includes(typed) && !text.includes(typed), typed);
  }
});

test("the applicant's copy escapes the name and says whether a résumé came with it", () => {
  const { subject, html, text } = applicationConfirmation({ name: "Ada <script>", hasResume: false });
  assert.equal(subject, "We received your application");
  assert.ok(html.includes("Thanks, Ada &#60;script&#62;. We have your application."));
  assert.ok(!html.includes("<script>"));
  assert.ok(text.includes("Résumé: Not included") && !text.includes("Need it sooner"));
  assert.ok(applicationConfirmation({ name: "Ada", hasResume: true }).text.includes("Résumé: Included"));
});
