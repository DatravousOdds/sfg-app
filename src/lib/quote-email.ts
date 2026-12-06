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
    quote.email ? "Reply to this email to answer the customer directly." : "No email given. Call the customer back.",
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
<p style="margin:28px 0 0"><a href="${escape(quote.email ? `mailto:${quote.email}` : `tel:${(quote.phone ?? "").replace(/[^+\d]/g, "")}`)}" style="display:inline-block;padding:12px 20px;background:${amber};color:${ink};font-weight:700;font-size:14px;text-decoration:none">${quote.email ? "Reply to" : "Call"} ${escape(quote.name)} →</a></p>
</td></tr>
<tr><td style="padding:16px 28px;border-top:1px solid ${line};font-size:12px;color:${muted}">Sent from shipsfg.com.${quote.email ? " Replying to this email goes straight to the customer." : ""}</td></tr>
</table>
</td></tr></table>
</body></html>`;

  return { subject, text, html };
}
