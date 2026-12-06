import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { CareersSection } from "@/components/careers-section";

export const metadata: Metadata = {
  title: "Join Our Team",
  description: "Apply to join Strategic Freight Group, a Texas freight brokerage. Tell us about your experience and send your résumé online.",
  alternates: { canonical: "/careers" },
};

export default function CareersPage() {
  return (
    <>
      <a className="skip" href="#main">Skip to content</a>
      <header>
        <div className="shell header">
          <Link className="brand" href="/">
            <Image src="/logo.png" alt="" width={62} height={50} priority />
            <span>
              <strong>Strategic Freight Group</strong>
              <small>Texas Freight Brokerage</small>
            </span>
          </Link>
          <nav aria-label="Main navigation">
            <Link className="nav-contact" href="/"><span aria-hidden="true">←</span> Back to home</Link>
          </nav>
        </div>
      </header>
      <main id="main">
        <CareersSection>
          <p className="eyebrow">Careers</p>
          <h1 id="careers-title">Join Our Team</h1>
          <p>Help us move freight and build lasting relationships. We’d love to hear from motivated people who bring clear communication, dependable service, and a passion for logistics.</p>
        </CareersSection>
      </main>
      <footer>
        <div className="shell footer">
          <strong>Strategic Freight Group LLC</strong>
          <span className="footer-links">
            <a href="/privacy">Privacy</a>
            <Link href="/">Home</Link>
          </span>
        </div>
      </footer>
    </>
  );
}
