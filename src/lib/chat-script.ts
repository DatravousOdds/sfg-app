// The chat assistant's questions, from the SFG chatbot script (draft until Michael approves it).
// Scripted, no AI: it asks one question at a time and never quotes a price.
import { EMAIL } from "./application-rules.ts";

export type AnswerKey =
  | "start"
  | "freight"
  | "route"
  | "pickupDate"
  | "deliveryDate"
  | "size"
  | "loading"
  | "check"
  | "fix"
  | "nameCompany"
  | "contact"
  | "before"
  | "agreement";

export type Answers = Partial<Record<AnswerKey, string>>;

type Step = {
  key: AnswerKey;
  ask: string;
  /** Buttons instead of typing. */
  replies?: readonly string[];
  /** Show "Here's what I have" before this question. */
  readback?: boolean;
  /** Asked only when this returns true. */
  when?: (answers: Answers) => boolean;
};

export const QUOTE = "Get a quote";
export const PERSON = "Talk to a person";
export const FIX = "Fix something";

export const STEPS: readonly Step[] = [
  { key: "start", ask: "Hi, I'm SFG's virtual assistant. What can I help you move today?", replies: [QUOTE, "Check a load", "Carrier question", PERSON] },
  { key: "freight", ask: "What are you shipping?" },
  { key: "route", ask: "Where's it picking up and going? City or ZIP is fine." },
  { key: "pickupDate", ask: "When does it need to pick up?" },
  { key: "deliveryDate", ask: "When does it need to arrive?" },
  { key: "size", ask: "About how much does it weigh, and how long is the longest piece?" },
  { key: "loading", ask: "How will it be loaded and unloaded, and will the driver need to help or need a liftgate?" },
  { key: "check", ask: "Tell me if anything's off.", replies: ["Looks right", FIX], readback: true },
  { key: "fix", ask: "What should I change?", when: (a) => a.check === FIX },
  { key: "nameCompany", ask: "What's your name and company?" },
  { key: "contact", ask: "Best phone or email?" },
  { key: "before", ask: "Have we moved a load for you before?", replies: ["Yes", "No", "Not sure"] },
  // Only for shippers who are new or unsure.
  { key: "agreement", ask: "Is it okay if our team emails you a broker-shipper agreement?", replies: ["Yes, send it", "Not now"], when: (a) => a.before !== "Yes" },
];

/** The service saved with each chat request, so the team can tell them from quote-form requests. */
export const CHAT_SERVICE = "Chat assistant";

/** Index of the next question to ask, skipping ones that don't apply. STEPS.length when done. */
export function nextStep(step: number, answers: Answers): number {
  let next = step + 1;
  while (next < STEPS.length && STEPS[next].when?.(answers) === false) next++;
  return next;
}

export function contactKind(value: string): "email" | "phone" | null {
  const text = value.trim();
  if (EMAIL.test(text) && text.length <= 254) return "email";
  const digits = text.replace(/\D/g, "").length;
  return /^\+?[\d\s().-]+$/.test(text) && digits >= 10 && digits <= 15 ? "phone" : null;
}

/** "Alex Rivera, Rivera Mechanical" → name and company. No comma: it's all the name. */
export function splitNameCompany(value: string): { name: string; company: string | null } {
  const [name, ...rest] = value.split(",");
  return { name: name.trim(), company: rest.join(",").trim() || null };
}

/** The read-back rows, in the order the questions were asked. */
export function summary(a: Answers): [string, string][] {
  const rows: [string, string | undefined][] = [
    ["Freight", a.freight],
    ["Route", a.route],
    ["Pickup", a.pickupDate],
    ["Delivery", a.deliveryDate],
    ["Size", a.size],
    ["Loading", a.loading],
  ];
  return rows.filter((row): row is [string, string] => Boolean(row[1]));
}

/** Everything about the load, one line each, for the saved request and the email-draft fallback. */
export function chatDetails(a: Answers): string {
  return [
    ...summary(a).map(([label, value]) => `${label}: ${value}`),
    a.fix && `Change to the above: ${a.fix}`,
    a.before && `Shipped with SFG before: ${a.before}`,
    a.agreement && `OK to email a broker-shipper agreement: ${a.agreement}`,
  ]
    .filter(Boolean)
    .join("\n");
}
