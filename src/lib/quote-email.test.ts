import assert from "node:assert/strict";
import { test } from "node:test";
import { quoteEmail } from "./quote-email.ts";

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
