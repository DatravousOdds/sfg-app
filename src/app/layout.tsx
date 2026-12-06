import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Strategic Freight Group LLC | Texas Freight Brokerage",
  description:
    "Strategic Freight Group LLC is a Texas-based freight brokerage serving all 50 states. Contact our team for a freight quote.",
  icons: { icon: "/logo.png" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // The home page's inline script adds a class to <html> before React hydrates.
    <html lang="en" suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
