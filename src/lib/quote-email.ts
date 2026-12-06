import { button, confirmation, day, emailPage, mailto, quoteBlock, rows, section, textRows, type Field } from "./email-layout.ts";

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
