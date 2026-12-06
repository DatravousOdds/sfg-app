import { button, emailPage, mailto, quoteBlock, rows, section, textRows, type Field } from "./email-layout.ts";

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
    "Reply to this email to answer the customer directly.",
  ].join("\n");

  const html = emailPage({
    preview: [customer, route].filter(Boolean).join(" · "),
    title: quote.service,
    subtitle: ["Quote request", route].filter(Boolean).join(" · "),
    body: [
      section("Customer", rows(contact)),
      section("Shipment", rows(shipment)),
      section("Details", quoteBlock(quote.details)),
      button(mailto(quote.email), `Reply to ${quote.name}`),
    ].join("\n"),
    footer: "Sent from the quote form on shipsfg.com. Replying to this email goes straight to the customer.",
  });

  return { subject, text, html };
}
