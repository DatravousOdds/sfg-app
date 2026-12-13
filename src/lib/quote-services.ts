export const quoteServices = [
  "Dedicated box trucks",
  "Dry vans",
  "Flatbeds",
  "Trailer rentals",
  "Trailer leasing",
  "Power-only moves",
  "Other / help choosing",
] as const;

export type QuoteService = (typeof quoteServices)[number];
