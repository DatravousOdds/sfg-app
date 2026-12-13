/**
 * Formats a US phone number as it's typed: "2144523026" → "(214) 452-3026". A leading 1 or +1 is
 * dropped. Anything that isn't a plain US number (an extension, a foreign +code, more than 10
 * digits) is returned as typed, so nothing the visitor entered is lost.
 */
export function formatPhone(value: string): string {
  const digits = value.replace(/\D/g, "").replace(/^1/, ""); // US area codes never start with 1
  if (digits.length > 10 || !/^\s*(\+1)?[\d\s().-]*$/.test(value)) return value;
  if (digits.length <= 3) return digits;
  if (digits.length <= 6) return `(${digits.slice(0, 3)}) ${digits.slice(3)}`;
  return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`;
}

/** onChange for a phone input: formats the value and keeps the caret after the same digit. */
export function formatPhoneInput(event: { currentTarget: HTMLInputElement }) {
  const input = event.currentTarget;
  const next = formatPhone(input.value);
  if (next === input.value) return;
  const caret = input.selectionStart ?? input.value.length;
  const digitsBefore = formatPhone(input.value.slice(0, caret)).replace(/\D/g, "").length;
  input.value = next;
  let position = 0;
  for (let seen = 0; position < next.length && seen < digitsBefore; position++) {
    if (/\d/.test(next[position])) seen++;
  }
  input.setSelectionRange(position, position);
}
