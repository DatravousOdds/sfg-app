// The site's email look: navy header, amber accents, paper background. Inline styles and
// tables only, since email apps drop <style> blocks and modern layout.

export const ink = "#142b38";
export const muted = "#53616a";
export const paper = "#f6f3eb";
export const white = "#fffcf5";
export const amber = "#f2b365";
export const line = "#d9d9ce";
export const dark = "#102632";

export type Field = [label: string, value: string | null];

export function escape(value: string) {
  return value.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

/** RFC 6068: an unencoded "?" or "&" in the address would add headers (cc, body) to the reply draft. */
export function mailto(address: string) {
  return `mailto:${encodeURIComponent(address).replace(/%40/g, "@")}`;
}

function link(href: string, label: string) {
  return `<a href="${escape(href)}" style="color:${ink};text-decoration:underline">${escape(label)}</a>`;
}

function cell(label: string, value: string) {
  if (label === "Email") return link(mailto(value), value);
  if (label === "Phone") return link(`tel:${value.replace(/[^+\d]/g, "")}`, value);
  return escape(value);
}

/** Label/value rows, blanks left out. */
export function rows(fields: Field[]) {
  const body = fields
    .filter((field): field is [string, string] => Boolean(field[1]))
    .map(
      ([label, value]) =>
        `<tr><td style="padding:5px 12px 5px 0;width:96px;color:${muted};font-size:13px;line-height:1.5;vertical-align:top">${escape(label)}</td>` +
        `<td style="padding:5px 0;font-size:15px;line-height:1.45;overflow-wrap:anywhere">${cell(label, value)}</td></tr>`,
    )
    .join("");
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse">${body}</table>`;
}

/** "Label: value" lines, blanks left out. */
export function textRows(fields: Field[]) {
  return fields.filter(([, value]) => value).map(([label, value]) => `${label}: ${value}`);
}

export function section(title: string, body: string) {
  return `<h2 style="margin:28px 0 6px;font-size:15px;line-height:1.3;font-weight:700;color:${ink}">${escape(title)}</h2>${body}`;
}

/** Long visitor text, line breaks kept. */
export function quoteBlock(text: string) {
  return `<p style="margin:0;padding:14px 16px;background:${paper};border:1px solid ${line};font-size:15px;line-height:1.55;white-space:pre-wrap">${escape(text)}</p>`;
}

export function button(href: string, label: string) {
  return `<p style="margin:28px 0 0"><a href="${escape(href)}" style="display:inline-block;padding:12px 20px;background:${amber};color:${ink};font-weight:700;font-size:14px;text-decoration:none">${escape(label)}</a></p>`;
}

/** A whole email: the company name on a navy strip, then the heading and body. `body` and `footer` are HTML the caller has already escaped. */
export function emailPage(page: { preview: string; title: string; subtitle?: string; body: string; footer: string }) {
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:${paper}">
<div style="display:none;max-height:0;overflow:hidden">${escape(page.preview)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${paper};padding:24px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:${white};border:1px solid ${line};font-family:system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;color:${ink};text-align:left">
<tr><td style="background:${dark};border-bottom:4px solid ${amber};padding:16px 24px">
<p style="margin:0;font-family:Georgia,'Times New Roman',serif;font-size:18px;line-height:1.2;color:${white}">Strategic Freight Group</p>
</td></tr>
<tr><td style="padding:28px 24px">
<h1 style="margin:0;font-family:Georgia,'Times New Roman',serif;font-size:28px;line-height:1.2;font-weight:400;color:${ink}">${escape(page.title)}</h1>
${page.subtitle ? `<p style="margin:6px 0 0;font-size:15px;line-height:1.4;color:${muted}">${escape(page.subtitle)}</p>` : ""}
${page.body}
</td></tr>
<tr><td style="padding:16px 24px;border-top:1px solid ${line};font-size:12px;line-height:1.5;color:${muted}">${page.footer}</td></tr>
</table>
</td></tr></table>
</body></html>`;
}

/** First name for a greeting, or "" when the name doesn't look like one (a URL or a sentence typed in to spam). */
export function firstName(name: string) {
  const first = name.normalize("NFC").trim().split(/\s+/)[0] ?? "";
  // \p{M}: combining marks, as in Devanagari names or a decomposed "é".
  return /^\p{L}[\p{L}\p{M}'’-]{0,29}$/u.test(first) ? first : "";
}

/** A "we got it" email to the visitor. Everything but `name` is our own text. */
type Confirmation = {
  subject: string;
  /** The name the visitor typed. Only its first name is repeated (see firstName), so nobody can use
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
export const day = (date: Date) => date.toLocaleDateString("en-US", { timeZone: "America/Chicago", dateStyle: "long" });

export function confirmation({ subject, name, heading, lead, facts, next, call, why }: Confirmation) {
  const first = firstName(name);
  const thanks = first ? `Thanks, ${first}.` : "Thanks.";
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

  const factRows = facts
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
    .map((step, i) => `<p style="margin:${i ? "8px 0 0" : "0"};font-size:15px;line-height:1.6">${step}</p>`)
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
${factRows}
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
