// Drivers and carriers don't apply through Join Our Team: they fill out this outside onboarding packet.
export const DRIVER_ONBOARDING_URL = "https://carrierpacket.link/a/p";

/** The packet's own four steps, in its order. Shown on the homepage and on /drivers; update both by editing this. */
export const DRIVER_STEPS = [
  { title: "Enter your MC or DOT number", detail: "The packet fills in your company details from FMCSA. You check them and fix anything that’s off." },
  { title: "Add dispatch and equipment", detail: "Who we call about loads, and what you haul: van, flatbed, reefer, power-only and more." },
  { title: "Upload your documents", detail: "PDFs up to 10 MB each. Everything in one PDF works too. See the list below." },
  { title: "Sign, then confirm by email", detail: "E-sign our broker–carrier agreement, then click the link we email you. That click finishes your sign-up." },
] as const;
