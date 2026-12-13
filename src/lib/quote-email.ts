import { amber, button, confirmation, dark, day, emailPage, escape, ink, line, mailto, muted, paper, quoteBlock, rows, section, textRows, white, type Field } from "./email-layout.ts";

export type SavedQuote = {
  name: string;
  company: string | null;
  /** Null only for chat requests that gave a phone number instead. */
  email: string | null;
  phone: string | null;
  service: string;
  pickup: string | null;
  delivery: string | null;
  dates: string | null;
  details: string;
};

export function quoteEmail(quote: SavedQuote) {
  const route = [quote.pickup, quote.delivery].filter(Boolean).join(" → ");
  const customer = quote.company ? `${quote.name}, ${quote.company}` : quote.name;
  const subject = `New quote request: ${quote.service} - ${quote.name}`.replace(/\s+/g, " ");

  const contact: Field[] = [
    ["Name", quote.name],
    ["Company", quote.company],
    ["Email", quote.email],
    ["Phone", quote.phone],
  ];
  const shipment: Field[] = [
    ["Service", quote.service],
    ["Pickup", quote.pickup],
    ["Delivery", quote.delivery],
    ["Dates or term", quote.dates],
  ];

  const text = [
    `New quote request from ${customer}`,
    "",
    ...textRows(contact),
    "",
    ...textRows(shipment),
    "",
    "Details:",
    quote.details,
    "",
    quote.email ? "Reply to this email to answer the customer directly." : "No email given. Call the customer back.",
  ].join("\n");

  const html = emailPage({
    preview: [customer, route].filter(Boolean).join(" · "),
    title: quote.service,
    subtitle: ["Quote request", route].filter(Boolean).join(" · "),
    body: [
      section("Customer", rows(contact)),
      section("Shipment", rows(shipment)),
      section("Details", quoteBlock(quote.details)),
      quote.email
        ? button(mailto(quote.email), `Reply to ${quote.name}`)
        : button(`tel:${(quote.phone ?? "").replace(/[^+\d]/g, "")}`, `Call ${quote.name}`),
    ].join("\n"),
    footer: `Sent from shipsfg.com.${quote.email ? " Replying to this email goes straight to the customer." : ""}`,
  });

  return { subject, text, html };
}

export function quoteConfirmation({ name, service }: Pick<SavedQuote, "name" | "service">, sentAt = new Date()) {
  return confirmation({
    subject: "We received your quote request",
    name,
    heading: "We have your quote request.",
    lead: "An agent will reply to this email with your quote or any questions.",
    facts: [
      ["Service", service],
      ["Sent", day(sentAt)],
    ],
    next: [
      "We reply during business hours, Monday to Friday, 8 AM to 5 PM Central.",
      "To add details or change anything, just reply to this email.",
    ],
    call: true,
    why: "You’re getting this because someone asked for a quote at shipsfg.com with this email address. If that wasn’t you, you can ignore it.",
  });
}

export type QueuedReview = { name: string; service: string; rating: number; review: string; created_at: string };

/**
 * The one email a queued reviewer gets once the Google profile is verified: their own words back,
 * ready to paste, and the Google link. It repeats visitor text to the address they typed, so
 * `npm run review-invites` lists every row for a person to check before anything is sent.
 */
export function reviewInvite({ name, service, rating, review, created_at }: QueuedReview, googleUrl: string) {
  const subject = "Your review is ready to post on Google";
  const lead = "Posting your review there helps other shippers find us. It takes about a minute.";
  const stars = "★".repeat(rating) + "☆".repeat(5 - rating);
  const left = day(new Date(created_at));
  const how =
    "Google will ask you to sign in and pick your stars. Copy your review from this email and paste it into the box, or write a new one.";
  const why =
    "You’re getting this one email because someone left a review at shipsfg.com with this email address. We won’t email you about it again. If that wasn’t you, you can ignore it.";

  const text = [
    `Thanks, ${name}. Our Google page is live.`,
    "",
    lead,
    "",
    `Your review from ${left} (${rating} of 5 stars, ${service}):`,
    "",
    review,
    "",
    `Post it on Google: ${googleUrl}`,
    "",
    how,
    "",
    "Strategic Freight Group LLC · shipsfg.com · info@shipsfg.com",
    why,
  ].join("\n");

  const html = `<!doctype html>
<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:${paper}">
<div style="display:none;max-height:0;overflow:hidden">${lead}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${paper};padding:24px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:${white};border:1px solid ${line};font-family:system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;color:${ink};text-align:left">
<tr><td style="padding:20px 32px;border-bottom:1px solid ${line}">
<table role="presentation" cellpadding="0" cellspacing="0"><tr>
<td style="padding-right:12px;vertical-align:middle"><img src="https://shipsfg.com/logo.png" alt="" width="46" height="37" style="display:block;border:0"></td>
<td style="vertical-align:middle;line-height:1.16"><strong style="display:block;font-size:15px">Strategic Freight Group</strong><span style="display:block;margin-top:4px;font-size:10px;letter-spacing:.125em;text-transform:uppercase;color:${muted}">Texas Freight Brokerage</span></td>
</tr></table>
</td></tr>
<tr><td style="background:${dark};border-bottom:4px solid ${amber};padding:32px">
<h1 style="margin:0;font-family:Georgia,'Times New Roman',serif;font-weight:400;font-size:30px;line-height:1.2;color:${white}">Thanks, ${escape(name)}. Our Google page is live.</h1>
<p style="margin:12px 0 0;font-size:16px;line-height:1.55;color:${line}">${lead}</p>
</td></tr>
<tr><td style="padding:28px 32px 32px">
<div style="padding:18px 20px;background:${paper};border:1px solid ${line}">
<p style="margin:0;font-size:11px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:${muted}">Your review from ${left}</p>
<p style="margin:8px 0 0;font-size:18px;letter-spacing:2px;color:#ab661e" aria-label="${rating} of 5 stars">${stars}</p>
<p style="margin:10px 0 0;font-family:Georgia,'Times New Roman',serif;font-size:16px;line-height:1.55;white-space:pre-wrap">${escape(review)}</p>
<p style="margin:8px 0 0;font-size:13px;color:${muted}">${escape(name)} · ${escape(service)}</p>
</div>
<p style="margin:24px 0 0"><a href="${escape(googleUrl)}" style="display:inline-block;padding:14px 22px;background:${amber};color:${ink};font-weight:700;font-size:15px;line-height:1.2;text-decoration:none">Post my review on Google →</a></p>
<p style="margin:16px 0 0;font-size:14px;line-height:1.6;color:${muted}">${how}</p>
</td></tr>
<tr><td style="padding:16px 32px 20px;border-top:1px solid ${line};font-size:12px;line-height:1.55;color:${muted}">
<p style="margin:0">Strategic Freight Group LLC · <a href="https://shipsfg.com" style="color:${ink}">shipsfg.com</a> · <a href="mailto:info@shipsfg.com" style="color:${ink}">info@shipsfg.com</a></p>
<p style="margin:6px 0 0">${why}</p>
</td></tr>
</table>
</td></tr></table>
</body></html>`;

  return { subject, text, html };
}
