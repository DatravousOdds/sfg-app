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

export function link(href: string, label: string) {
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

export function paragraph(html: string) {
  return `<p style="margin:16px 0 0;font-size:15px;line-height:1.6">${html}</p>`;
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
