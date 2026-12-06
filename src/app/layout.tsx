import type { Metadata } from "next";
import { SITE_URL } from "@/lib/site";
import "./globals.css";

// Each page sets its own canonical. Share titles and descriptions fall back to the page's own.
export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Strategic Freight Group LLC | Texas Freight Brokerage",
    template: "%s | Strategic Freight Group LLC",
  },
  description:
    "Texas-based freight brokerage serving all 50 states: dedicated box trucks, dry vans, flatbeds, power-only moves, and trailer rentals and leasing.",
  icons: { icon: "/logo.png" },
  openGraph: { type: "website", siteName: "Strategic Freight Group LLC", locale: "en_US" },
  twitter: { card: "summary_large_image" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // The home page's inline script adds a class to <html> before React hydrates.
    <html lang="en" suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
