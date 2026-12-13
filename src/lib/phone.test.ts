import assert from "node:assert/strict";
import { test } from "node:test";
import { formatPhone, formatPhoneInput } from "./phone.ts";

test("formats a US number as it's typed", () => {
  assert.equal(formatPhone(""), "");
  assert.equal(formatPhone("214"), "214");
  assert.equal(formatPhone("2144"), "(214) 4");
  assert.equal(formatPhone("214452"), "(214) 452");
  assert.equal(formatPhone("2144523"), "(214) 452-3");
  assert.equal(formatPhone("2144523026"), "(214) 452-3026");
});

test("reformats pasted numbers and drops a leading 1 or +1", () => {
  assert.equal(formatPhone("214.452.3026"), "(214) 452-3026");
  assert.equal(formatPhone("1-214-452-3026"), "(214) 452-3026");
  assert.equal(formatPhone("+1 214 452 3026"), "(214) 452-3026");
});

test("backspacing over a separator never leaves a dangling one", () => {
  assert.equal(formatPhone("(214) "), "214");
  assert.equal(formatPhone("(214) 452-"), "(214) 452");
});

test("leaves extensions, foreign numbers and extra digits as typed", () => {
  assert.equal(formatPhone("(214) 452-3026 ext 12"), "(214) 452-3026 ext 12");
  assert.equal(formatPhone("+52 55 1234 5678"), "+52 55 1234 5678");
  assert.equal(formatPhone("(214) 452-30261"), "(214) 452-30261");
});

test("the caret stays after the digit just typed, even mid-number", () => {
  const input = { value: "(214) 4552-302", selectionStart: 9, setSelectionRange(start: number) { this.selectionStart = start; } };
  formatPhoneInput({ currentTarget: input as unknown as HTMLInputElement });
  assert.equal(input.value, "(214) 455-2302");
  assert.equal(input.selectionStart, 9); // still right after the "5" typed into "452"
});
