import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Check, Globe, Mail, Phone, Truck } from "lucide-react";
import { DRIVER_ONBOARDING_URL, DRIVER_STEPS } from "@/lib/drivers";

export const metadata: Metadata = {
  title: "Drivers & Carriers",
  description:
    "Owner-operators and carriers: sign up online to haul freight with Strategic Freight Group, a Texas freight brokerage. See the four onboarding steps and what to have ready.",
  alternates: { canonical: "/drivers" },
};

const perks = [
  { icon: Globe, title: "All 50 states", copy: "We book loads from our Texas base to anywhere in the country: local, regional and long haul." },
  { icon: Truck, title: "Your equipment", copy: "Dry vans, flatbeds, box trucks and power-only. You tell us what you run; we match loads to it." },
];

const documents = [
  ["MC or US DOT number", "Used to pull your company details from FMCSA."],
  ["W-9", "Your tax form."],
  ["Certificate of insurance", "Your current COI."],
  ["Operating authority", "Your MC authority letter."],
  ["Direct deposit (ACH) details", "Where we send payment for your loads."],
  ["Notice of assignment", "Only if you use a factoring company."],
  ["Your federal tax ID (EIN)", "Asked for when you sign the agreement."],
];

function StartButton() {
  return (
    <a className="button primary" href={DRIVER_ONBOARDING_URL} target="_blank" rel="noopener">
      Start Driver Onboarding
      <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
        <path d="M4 12l8-8M5 4h7v7" />
      </svg>
      <span className="vh"> (opens in a new tab)</span>
    </a>
  );
}

export default function DriversPage() {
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
        <section className="hero" aria-labelledby="drivers-title">
          <div className="shell hero-grid">
            <div className="hero-copy">
              <p className="eyebrow"><span /> Drivers &amp; carriers</p>
              <h1 id="drivers-title">Haul freight<br /> <em>with our team.</em></h1>
              <p>Owner-operators and carriers with their own authority sign up once, online, through our onboarding packet. When we have freight that fits your truck and lanes, our team reaches out.</p>
              <div className="actions">
                <StartButton />
                <a className="drivers-skip" href="#path">See the 4 steps first <span aria-hidden="true">↓</span></a>
              </div>
              <p className="packet-note">Opens our onboarding packet on carrierpacket.link in a new tab.</p>
            </div>
            <div className="hero-visual drivers-photo">
              <Image
                src="/careers-team.jpg"
                alt="Box trucks being loaded with freight at a warehouse dock"
                width={576}
                height={1024}
                sizes="(max-width: 690px) 100vw, 50vw"
                priority
              />
            </div>
          </div>
        </section>

        <section className="shell section" aria-labelledby="why-title">
          <p className="eyebrow">Why haul with us</p>
          <h2 id="why-title">Freight that fits your truck.</h2>
          <div className="service-cards driver-cards">
            {perks.map(({ icon: Icon, title, copy }) => (
              <article className="service-card" key={title}>
                <span className="service-icon"><Icon size={24} aria-hidden="true" /></span>
                <h3>{title}</h3>
                <p>{copy}</p>
              </article>
            ))}
            <article className="service-card">
              <span className="service-icon"><Phone size={24} aria-hidden="true" /></span>
              <h3>A person who picks up</h3>
              <p>Talk to our team at <a className="contact-email" href="tel:+12144523026">(214) 452-3026</a>, Mon–Fri, 8 AM–5 PM Central.</p>
            </article>
          </div>
        </section>

        <section className="process" id="path" aria-labelledby="path-title">
          <div className="shell section">
            <p className="eyebrow">How sign-up works</p>
            <h2 id="path-title">Four steps, all online.</h2>
            <p className="drivers-lede">The packet saves as you go. Here’s what each step asks for, so nothing surprises you.</p>
            <ol className="steps driver-steps">
              {DRIVER_STEPS.map((step, i) => (
                <li key={step.title}>
                  <span>{`0${i + 1}`}</span>
                  <h3>{step.title}</h3>
                  <p>{step.detail}</p>
                </li>
              ))}
            </ol>
            <p className="driver-tip">
              <Mail size={20} aria-hidden="true" />
              <span>No email after 5 minutes? Check your junk folder. Once you click the link, our team gets your packet and reaches out.</span>
            </p>
          </div>
        </section>

        <section className="shell section driver-docs" aria-labelledby="ready-title">
          <div>
            <p className="eyebrow">Before you start</p>
            <h2 id="ready-title">Have these ready.</h2>
            <p className="drivers-lede">Gather them first and the packet goes quickly.</p>
          </div>
          <ul>
            {documents.map(([name, note]) => (
              <li key={name}>
                <Check size={20} strokeWidth={2.2} aria-hidden="true" />
                <span><strong>{name}</strong> {note}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="careers" aria-labelledby="go-title">
          <div className="shell section careers-band">
            <div className="careers-copy">
              <h2 id="go-title">Ready to roll?</h2>
              <p>
                Questions before you start? Call <a className="drivers-contact" href="tel:+12144523026">(214) 452-3026</a> or email{" "}
                <a className="drivers-contact" href="mailto:info@shipsfg.com">info@shipsfg.com</a>.
              </p>
            </div>
            <StartButton />
          </div>
        </section>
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
