import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Privacy notice",
  description: "What Strategic Freight Group LLC collects through shipsfg.com, why, who handles it, and how to ask for it to be deleted.",
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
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
      <main id="main" className="shell privacy">
        <p className="eyebrow">Privacy</p>
        <h1>Privacy notice</h1>
        <p className="lede">
          Last updated November 29, 2026. This notice explains what Strategic Freight Group LLC collects through shipsfg.com, why we collect it, and what you can ask us to do with it.
        </p>

        <h2>What we collect</h2>
        <ul>
          <li><strong>Quote requests</strong> from the quote form or the chat assistant: your name, company, email, phone, the service you need, pickup and delivery locations, dates, and load details. The chat assistant saves your answers only when you finish and it sends them.</li>
          <li><strong>Job applications:</strong> your name, email, phone, location, the role you’re interested in, your availability, what you tell us about your experience, and your résumé if you attach one.</li>
          <li><strong>Reviews</strong> you leave on our website while our Google page is being set up: your name, email, rating, the service we helped with, and your review. We use your email once, to send you a link to post your review on Google.</li>
          <li><strong>Live chat:</strong> your email, your name if you give it, and the messages you send, including messages you leave after hours. tawk.to also records technical details, such as your IP address and approximate location.</li>
          <li><strong>Emails you send us,</strong> such as reviews or job inquiries.</li>
        </ul>

        <h2>Why we use it</h2>
        <p>To answer your questions, prepare quotes, arrange shipments, and follow up with you. We don’t sell your information or use it for advertising.</p>

        <h2>Who handles it for us</h2>
        <ul>
          <li><strong>Supabase</strong> stores quote requests, job applications and résumés, reviews waiting to go on Google, and a backup copy of chat conversations.</li>
          <li><strong>Resend</strong> sends us an email with the details of each quote request and job application, with the résumé attached, and sends you the link to post your review on Google.</li>
          <li><strong>tawk.to</strong> runs the live chat and keeps chat conversations.</li>
          <li><strong>Cloudflare Turnstile</strong> checks that quote requests, job applications and reviews come from a person, not a bot.</li>
          <li><strong>Geoapify</strong> suggests addresses as you type a location. It receives only the text you type in that field, sent from our server.</li>
          <li><strong>Netlify</strong> hosts this website.</li>
        </ul>
        <p>These companies handle the information only to provide their service to us. We don’t share it with anyone else unless the law requires it.</p>

        <h2>Cookies and tracking</h2>
        <p>Our home page and careers page load Cloudflare Turnstile, the spam check on our forms and chat assistant, as soon as the page opens. Turnstile sends Cloudflare technical details about your browser and device, such as your IP address, so Cloudflare can tell people from bots.</p>
        <p>“Chat with us” opens our chat assistant, which runs on this website and doesn’t use tawk.to. Live chat with our team doesn’t load until you choose “Chat with a person.” Once you do, tawk.to stores cookies and similar data in your browser so your conversation continues as you move around the site.</p>
        <p>We don’t use advertising or analytics tools. This website doesn’t respond to “Do Not Track” signals from your browser.</p>

        <h2>How long we keep it</h2>
        <p>We keep quote requests, job applications, résumés, reviews and chat conversations until you ask us to delete them.</p>

        <h2>Your choices</h2>
        <p>Email <a href="mailto:info@shipsfg.com">info@shipsfg.com</a> to ask what information we have about you, or to correct or delete it.</p>

        <h2>Changes to this notice</h2>
        <p>If we change this notice, we’ll update the date at the top of this page.</p>

        <h2>Contact</h2>
        <p>
          Strategic Freight Group LLC · <a href="mailto:info@shipsfg.com">info@shipsfg.com</a> · <a href="tel:+12144523026">(214) 452-3026</a>
        </p>
      </main>
      <footer>
        <div className="shell footer">
          <strong>Strategic Freight Group LLC</strong>
          <span className="footer-links">
            <a href="/privacy" aria-current="page">Privacy</a>
            <Link href="/">Home</Link>
          </span>
        </div>
      </footer>
    </>
  );
}
