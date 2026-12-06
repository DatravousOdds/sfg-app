import assert from "node:assert/strict";
import { test } from "node:test";
import { FIX, STEPS, chatDetails, contactKind, nextStep, splitNameCompany, type Answers } from "./chat-script.ts";

/** The questions asked, in order, when the visitor gives these button answers. */
function walk(buttons: Answers): string[] {
  const answers: Answers = {};
  const asked: string[] = [];
  for (let step = 0; step < STEPS.length; step = nextStep(step, answers)) {
    const { key, replies } = STEPS[step];
    asked.push(key);
    answers[key] = buttons[key] ?? replies?.[0] ?? "typed";
  }
  return asked;
}

test("a returning shipper whose summary looks right skips the fix and agreement questions", () => {
  assert.deepEqual(walk({ check: "Looks right", before: "Yes" }), [
    "start", "freight", "route", "pickupDate", "deliveryDate", "size", "loading", "check", "nameCompany", "contact", "before",
  ]);
});

test("Fix something asks what to change, then the name; a new shipper is asked about the agreement", () => {
  const asked = walk({ check: FIX, before: "Not sure" });
  assert.equal(asked[asked.indexOf("check") + 1], "fix");
  assert.equal(asked[asked.indexOf("fix") + 1], "nameCompany");
  assert.equal(asked.at(-1), "agreement");
});

test("contact must be an email or a phone number on its own", () => {
  assert.equal(contactKind("alex@example.com"), "email");
  assert.equal(contactKind("(214) 452-3026"), "phone");
  assert.equal(contactKind("+1 214 452 3026"), "phone");
  assert.equal(contactKind("452-3026"), null);
  assert.equal(contactKind("call me at 214-452-3026"), null);
  assert.equal(contactKind("alex@example"), null);
});

test("splits name and company at the first comma", () => {
  assert.deepEqual(splitNameCompany(" Alex Rivera, Rivera Mechanical, LLC "), { name: "Alex Rivera", company: "Rivera Mechanical, LLC" });
  assert.deepEqual(splitNameCompany("Alex"), { name: "Alex", company: null });
});

test("details list the load, the fix and the agreement answer, skipping blanks", () => {
  assert.equal(
    chatDetails({ freight: "Ductwork", route: "Garland to Tulsa", fix: "Pickup is Friday", before: "No", agreement: "Not now" }),
    "Freight: Ductwork\nRoute: Garland to Tulsa\nChange to the above: Pickup is Friday\nShipped with SFG before: No\nOK to email a broker-shipper agreement: Not now",
  );
});
