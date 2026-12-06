"use server";

import { after } from "next/server";
import { CHAT_SERVICE, STEPS, chatDetails, contactKind, splitNameCompany, type Answers } from "./chat-script.ts";
import { quoteEmail } from "./quote-email.ts";
import { adminClient, passedSpamCheck, sendAlert } from "./server.ts";

/** Saves the chat assistant's answers as a quote request and emails the team. */
export async function saveChatQuote(input: { answers: Answers; turnstileToken: string }): Promise<{ saved: boolean }> {
  // The browser can send anything: keep only the script's own answers, as trimmed, clipped text.
  const raw: Record<string, unknown> = input?.answers ?? {};
  const answers: Answers = {};
  for (const { key } of STEPS) {
    const value = raw[key];
    if (typeof value === "string" && value.trim()) answers[key] = value.trim().slice(0, 300);
  }

  const { name, company } = splitNameCompany(answers.nameCompany ?? "");
  const contact = answers.contact ?? "";
  const kind = contactKind(contact);
  if (!name || !kind || !answers.freight) {
    console.error("Chat quote not saved: name, contact or freight is missing or invalid.");
    return { saved: false };
  }
  if (!(await passedSpamCheck(input.turnstileToken))) return { saved: false };

  try {
    const supabase = adminClient();
    if (!supabase) return { saved: false };
    const quote = {
      name: name.slice(0, 100),
      company: company?.slice(0, 140) || null,
      email: kind === "email" ? contact : null,
      phone: kind === "phone" ? contact : null,
      service: CHAT_SERVICE,
      pickup: null,
      delivery: null,
      dates: null,
      details: chatDetails(answers).slice(0, 2000),
    };
    // A hung insert would leave the visitor on "Sending…" with no email-draft fallback.
    const { error } = await supabase
      .from("quote_requests")
      .insert(quote)
      .abortSignal(AbortSignal.timeout(8000));
    if (error) {
      console.error("Chat quote not saved:", error.message);
      return { saved: false };
    }
    after(() =>
      sendAlert({ from: "Strategic Freight Group <quotes@shipsfg.com>", replyTo: quote.email ?? undefined, ...quoteEmail(quote) }),
    );
    return { saved: true };
  } catch (error) {
    console.error("Chat quote not saved:", error);
    return { saved: false };
  }
}
