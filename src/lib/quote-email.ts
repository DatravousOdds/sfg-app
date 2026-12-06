import { firstName } from "./application-email.ts";
import { amber, button, dark, emailPage, escape, ink, line, mailto, muted, paper, quoteBlock, rows, section, textRows, white, type Field } from "./email-layout.ts";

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

/** A "we got it" email to the visitor. Everything but `name` is our own text. */
type Confirmation = {
  subject: string;
  /** The visitor's first name, or "": the only thing they typed that we repeat, so nobody can use
   *  a form to mail a stranger a message of their own from shipsfg.com. */
  name: string;
  heading: string;
  lead: string;
  /** Label and value rows. The first value is bold. */
  facts: [string, string][];
  next: string[];
  /** Ends with "Need it sooner?" and the call button. */
  call?: boolean;
  why: string;
};

const phone = "(214) 452-3026";
const day = (date: Date) => date.toLocaleDateString("en-US", { timeZone: "America/Chicago", dateStyle: "long" });

function confirmation({ subject, name, heading, lead, facts, next, call, why }: Confirmation) {
  const thanks = name ? `Thanks, ${name}.` : "Thanks.";
  const text = [
    `${thanks} ${heading}`,
    "",
    lead,
    "",
    ...facts.map(([label, value]) => `${label}: ${value}`),
    "",
    "What happens next",
    ...next,
    "",
    ...(call ? [`Need it sooner? Call ${phone}.`, ""] : []),
    "Strategic Freight Group LLC · shipsfg.com · info@shipsfg.com",
    why,
  ].join("\n");

  const rows = facts
    .map(([label, value], i) => {
      const pad = `${i ? 5 : 16}px`;
      const padEnd = `${i < facts.length - 1 ? 5 : 16}px`;
      return (
        `<tr><td style="padding:${pad} 16px ${padEnd} 20px;width:96px;font-size:13px;color:${muted}">${label}</td>` +
        `<td style="padding:${pad} 20px ${padEnd} 0;font-size:16px${i ? "" : ";font-weight:600"}">${escape(value)}</td></tr>`
      );
    })
    .join("\n");
  const steps = next
    .map((line, i) => `<p style="margin:${i ? "8px 0 0" : "0"};font-size:15px;line-height:1.6">${line}</p>`)
    .join("\n");
  const callout = call
    ? `<div style="margin-top:28px;padding-top:24px;border-top:1px solid ${line}">
<span style="display:inline-block;margin:0 16px 8px 0;vertical-align:middle;font-size:15px;font-weight:600">Need it sooner?</span>
<a href="tel:+12144523026" style="display:inline-block;vertical-align:middle;padding:14px 22px;background:${amber};color:${ink};font-weight:700;font-size:15px;line-height:1.2;text-decoration:none">Call ${phone}</a>
</div>`
    : "";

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
<h1 style="margin:0;font-family:Georgia,'Times New Roman',serif;font-weight:400;font-size:30px;line-height:1.2;color:${white}">${escape(thanks)} ${heading}</h1>
<p style="margin:12px 0 0;font-size:16px;line-height:1.55;color:${line}">${lead}</p>
</td></tr>
<tr><td style="padding:28px 32px 32px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${paper}">
${rows}
</table>
<h2 style="margin:32px 0 10px;font-size:16px;font-weight:700">What happens next</h2>
${steps}
${callout}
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

export function quoteConfirmation({ name, service }: Pick<SavedQuote, "name" | "service">, sentAt = new Date()) {
  return confirmation({
    subject: "We received your quote request",
    name: firstName(name),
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
