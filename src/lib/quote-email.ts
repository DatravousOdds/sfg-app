export type SavedQuote = {
  name: string;
  company: string | null;
  email: string;
  phone: string | null;
  service: string;
  pickup: string | null;
  delivery: string | null;
  dates: string | null;
  details: string;
};

const ink = "#142b38";
const muted = "#53616a";
const paper = "#f6f3eb";
const white = "#fffcf5";
const amber = "#f2b365";
const line = "#d9d9ce";
const dark = "#102632";

function escape(value: string) {
  return value.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

export function quoteEmail(quote: SavedQuote) {
  const route = [quote.pickup, quote.delivery].filter(Boolean).join(" → ");
  const customer = quote.company ? `${quote.name}, ${quote.company}` : quote.name;
  const subject = `New quote request: ${quote.service} - ${quote.name}`.replace(/\s+/g, " ");
  const preview = [customer, route].filter(Boolean).join(" · ");

  const contact: [string, string | null][] = [
    ["Name", quote.name],
    ["Company", quote.company],
    ["Email", quote.email],
    ["Phone", quote.phone],
  ];
  const shipment: [string, string | null][] = [
    ["Service", quote.service],
    ["Pickup", quote.pickup],
    ["Delivery", quote.delivery],
    ["Dates or term", quote.dates],
  ];

  const text = [
    `New quote request from ${customer}`,
    "",
    ...contact.filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`),
    "",
    ...shipment.filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`),
    "",
    "Details:",
    quote.details,
    "",
    "Reply to this email to answer the customer directly.",
  ].join("\n");

  const link = (href: string, label: string) =>
    `<a href="${escape(href)}" style="color:${ink};text-decoration:underline">${escape(label)}</a>`;
  const cell = (label: string, value: string) =>
    label === "Email"
      ? link(`mailto:${value}`, value)
      : label === "Phone"
        ? link(`tel:${value.replace(/[^+\d]/g, "")}`, value)
        : escape(value);
  const rows = (fields: [string, string | null][]) =>
    fields
      .filter((field): field is [string, string] => Boolean(field[1]))
      .map(
        ([label, value]) =>
          `<tr><td style="padding:6px 0;width:120px;color:${muted};font-size:13px;vertical-align:top">${label}</td>` +
          `<td style="padding:6px 0;font-size:15px">${cell(label, value)}</td></tr>`,
      )
      .join("");
  const section = (title: string, body: string) =>
    `<p style="margin:24px 0 8px;font-size:11px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:${muted}">${title}</p>${body}`;
  const table = (inner: string) =>
    `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse">${inner}</table>`;

  const html = `<!doctype html>
<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:${paper}">
<div style="display:none;max-height:0;overflow:hidden">${escape(preview)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${paper};padding:24px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:${white};border:1px solid ${line};font-family:system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;color:${ink};text-align:left">
<tr><td style="background:${dark};border-bottom:4px solid ${amber};padding:24px 28px">
<p style="margin:0;font-size:11px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:${amber}">New quote request</p>
<p style="margin:8px 0 0;font-family:Georgia,'Times New Roman',serif;font-size:26px;line-height:1.2;color:${white}">${escape(quote.service)}</p>
${route ? `<p style="margin:6px 0 0;font-size:15px;color:${line}">${escape(route)}</p>` : ""}
</td></tr>
<tr><td style="padding:4px 28px 28px">
${section("Customer", table(rows(contact)))}
${section("Shipment", table(rows(shipment)))}
${section("Details", `<p style="margin:0;padding:14px 16px;background:${paper};border-left:3px solid ${amber};font-size:15px;line-height:1.55;white-space:pre-wrap">${escape(quote.details)}</p>`)}
<p style="margin:28px 0 0"><a href="mailto:${escape(quote.email)}" style="display:inline-block;padding:12px 20px;background:${amber};color:${ink};font-weight:700;font-size:14px;text-decoration:none">Reply to ${escape(quote.name)} →</a></p>
</td></tr>
<tr><td style="padding:16px 28px;border-top:1px solid ${line};font-size:12px;color:${muted}">Sent from the quote form on shipsfg.com. Replying to this email goes straight to the customer.</td></tr>
</table>
</td></tr></table>
</body></html>`;

  return { subject, text, html };
}

/** A "we got it" email to the visitor. Everything but `name` is our own text. */
type Confirmation = {
  subject: string;
  /** The only thing the visitor typed that we repeat, so nobody can use a form to mail a stranger
   *  a message of their own from shipsfg.com. */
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
  const text = [
    `Thanks, ${name}. ${heading}`,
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
<h1 style="margin:0;font-family:Georgia,'Times New Roman',serif;font-weight:400;font-size:30px;line-height:1.2;color:${white}">Thanks, ${escape(name)}. ${heading}</h1>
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

export function applicationConfirmation({ name, hasResume }: { name: string; hasResume: boolean }, sentAt = new Date()) {
  return confirmation({
    subject: "We received your application",
    name,
    heading: "We have your application.",
    lead: "We’ll review it and reach out at this email address.",
    facts: [
      // The form is only for the office team: drivers sign up through the onboarding packet.
      ["Team", "Office team"],
      ["Résumé", hasResume ? "Included" : "Not included"],
      ["Sent", day(sentAt)],
    ],
    next: [
      "If your experience is a fit, we’ll contact you about next steps.",
      "To add anything, like an updated résumé, just reply to this email.",
    ],
    why: "You’re getting this because someone applied to join our team at shipsfg.com with this email address. If that wasn’t you, you can ignore it.",
  });
}
