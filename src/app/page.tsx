import type { Metadata } from "next";
import Image from "next/image";
import { ChatAssistant } from "@/components/chat-assistant";
import { FreightMap } from "@/components/freight-map";
import { MobileNavigation } from "@/components/mobile-navigation";
import { Container, Globe, Phone, Truck } from "lucide-react";
import { DRIVER_ONBOARDING_URL, DRIVER_STEPS } from "@/lib/drivers";
import type { QuoteService } from "@/lib/quote-services";
import { ServiceQuoteLink } from "@/components/service-quote-link";
import { QuoteForm } from "@/components/quote-form";
import { ReviewForm } from "@/components/review-form";
import { Waterfall } from "@/components/waterfall";
import { SITE_URL } from "@/lib/site";

export const metadata: Metadata = { alternates: { canonical: "/" } };

// Business details for search engines. Add a street address or MC/DOT numbers here once the business confirms them.
const organization = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: "Strategic Freight Group LLC",
  url: SITE_URL,
  logo: `${SITE_URL}/logo.png`,
  email: "info@shipsfg.com",
  telephone: "+1-214-452-3026",
  address: { "@type": "PostalAddress", addressRegion: "TX", addressCountry: "US" },
  areaServed: { "@type": "Country", name: "United States" },
};

const services = [
  { title: "Box Trucks", service: "Dedicated box trucks", icon: Truck, copy: "Dedicated trucks for palletized freight, local deliveries, and recurring routes." },
  { title: "Dry Vans", service: "Dry vans", icon: Container, copy: "Enclosed trailers for general freight on local, regional, and long-distance routes." },
  { title: "Flatbeds", service: "Flatbeds", icon: Truck, copy: "Open-deck capacity for equipment, building materials, and freight that needs flexible loading." },
] satisfies { title: string; service: QuoteService; icon: typeof Truck; copy: string }[];

const mobileNavigationLinks = [
  { label: "Services", href: "#services" },
  { label: "How it works", href: "#process" },
  { label: "Reviews", href: "#reviews" },
  { label: "Drivers", href: "/drivers" },
  { label: "Careers", href: "/careers" },
  { label: "Contact Us", href: "#contact" },
];

function Arrow() {
  return (
    <svg className="arrow" width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
      <path d="M4 12l8-8M5 4h7v7" />
    </svg>
  );
}

export default function HomePage() {
  const tawkSrc = process.env.NEXT_PUBLIC_TAWK_EMBED_URL;
  const googleReviewHref = process.env.NEXT_PUBLIC_GOOGLE_REVIEW_URL;

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(organization).replace(/</g, "\\u003c") }} />
      <a className="skip" href="#main">Skip to content</a>
      <header className="home-header">
        <div className="shell header">
          <a className="brand" href="#main">
            <Image src="/logo.png" alt="" width={62} height={50} priority />
            <span>
              <strong>Strategic Freight Group</strong>
              <small>Texas Freight Brokerage</small>
            </span>
          </a>
          <nav className="desktop-navigation" aria-label="Main navigation">
            <a href="#services">Services</a>
            <a href="#process">How it works</a>
            <a href="#reviews">Reviews</a>
            <a href="/drivers"><span className="status-dot" aria-hidden="true" /> Drivers</a>
            <a href="/careers">Careers</a>
            <a className="nav-contact" href="#contact">Contact Us <Arrow /></a>
          </nav>
          <MobileNavigation links={mobileNavigationLinks} quoteHref="#contact" />
        </div>
      </header>
      {/* Hides the .wf pieces before first paint, so they can cascade in. If Waterfall hasn't started within 4s, show everything. */}
      <script
        dangerouslySetInnerHTML={{
          __html: `var d=document.documentElement;d.classList.add("wf-on");setTimeout(function(){if(!("wfReady" in d.dataset))d.classList.remove("wf-on")},4000)`,
        }}
      />
      <main id="main">
        <section className="hero">
          <div className="shell hero-grid">
            <div className="hero-copy">
              <p className="eyebrow"><span /> Freight brokerage · Texas</p>
              <h1>Freight that fits<br /> <em>your schedule.</em></h1>
              <p>Our team specializes in freight transportation across all 50 states. From our Texas base, we help shippers plan pickups, coordinate deliveries, and stay informed along the way.</p>
              <div className="actions">
                <a className="button primary" href="#contact">Request a Quote <Arrow /></a>
                <a className="button secondary" href="#services">Explore services <span aria-hidden="true">↓</span></a>
              </div>
            </div>
            <FreightMap />
          </div>
        </section>

        <section className="shell services section" id="services">
          <div className="section-intro">
            <p className="eyebrow wf">01 / Services</p>
            <h2 className="wf">Find the right fit<br />for your load.</h2>
            <p className="wf">From freight transportation across all 50 states to trailer rentals and leasing, our team helps you find the right fit. Tell us what you need and when you need it.</p>
          </div>
          <div className="service-cards wf">
            {services.map(({ title, service, icon: Icon, copy }) => (
              <article className="service-card" key={service}>
                <span className="service-door" aria-hidden="true" />
                <span className="service-icon"><Icon size={24} aria-hidden="true" /></span>
                <h3>{title}</h3>
                <p>{copy}</p>
                <ServiceQuoteLink service={service} className="service-card-link">
                  Request a quote <Arrow />
                </ServiceQuoteLink>
              </article>
            ))}
            <article className="service-card">
              <span className="service-door" aria-hidden="true" />
              <span className="service-icon"><Container size={24} aria-hidden="true" /></span>
              <h3>Trailers</h3>
              <p>Short-term rentals and longer-term leasing to suit your project and schedule.</p>
              <div className="trailer-quote-links">
                <ServiceQuoteLink service="Trailer rentals" className="service-card-link">
                  Rental quote <Arrow />
                </ServiceQuoteLink>
                <ServiceQuoteLink service="Trailer leasing">Leasing quote <Arrow /></ServiceQuoteLink>
              </div>
            </article>
            <ServiceQuoteLink service="Power-only moves" className="power-only-quote">
              Request a power-only quote <Arrow />
            </ServiceQuoteLink>
          </div>
        </section>

        <section className="process" id="process">
          <div className="shell section">
            <p className="eyebrow wf">02 / How it works</p>
            <h2 className="wf">From load details<br />to delivery.</h2>
            <ol className="steps">
              <li className="wf">
                <span>01</span>
                <h3>Share the details</h3>
                <p>Send the pickup and delivery cities, dates, freight details, and any equipment or appointment requirements.</p>
              </li>
              <li className="wf">
                <span>02</span>
                <h3>Confirm the plan</h3>
                <p>Review the equipment, schedule, stops, and rate with our team before the load moves.</p>
              </li>
              <li className="wf">
                <span>03</span>
                <h3>Close out delivery</h3>
                <p>Stay in touch through delivery and confirm the paperwork needed to close out the load.</p>
              </li>
            </ol>
          </div>
        </section>

        <section className="reviews" id="reviews" aria-labelledby="reviews-title">
          <div className="shell section reviews-grid">
            <div className="reviews-copy">
              <p className="eyebrow wf">03 / Customer Feedback</p>
              <h2 className="wf" id="reviews-title">Customer Reviews</h2>
              <p className="wf">Have we helped with a shipment or trailer arrangement? We’d love to hear about your experience. Your feedback helps us keep improving the service we provide.</p>
            </div>
            <div className="review-invitation wf">
              {googleReviewHref ? (
                <>
                  <h3>Tell us how we did.</h3>
                  <p>Share a rating, the service we helped with, and what stood out to you.</p>
                  <a className="button primary" href={googleReviewHref} target="_blank" rel="noopener noreferrer">Leave a Review <span aria-hidden="true">→</span></a>
                  <p className="review-note">Opens our Google Business Profile in a new tab.</p>
                </>
              ) : (
                <ReviewForm />
              )}
            </div>
          </div>
        </section>

        <section className="shell section contact" id="contact">
          <div className="contact-intro">
            <p className="eyebrow wf">04 / Contact</p>
            <h2 className="wf">Request a Quote</h2>
            <p className="wf">Tell us about your freight or trailer needs, and one of our agents will follow up promptly.</p>
            <div className="contact-card wf">
              <p className="eyebrow">Freight Brokerage Team</p>
              <h3>Strategic Freight Group LLC</h3>
              <p><a className="contact-email" href="mailto:info@shipsfg.com">info@shipsfg.com</a></p>
              <a className="button primary" href="tel:+12144523026">Call (214) 452-3026 <Arrow /></a>
            </div>
          </div>
          <QuoteForm />
        </section>

        <section className="careers drivers" id="drivers" aria-labelledby="drivers-title">
          <svg className="careers-backdrop" viewBox="0 0 1440 640" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
            <path d="M-20 120C300 90 520 200 800 160S1250 60 1460 110" />
            <path d="M-20 520C400 550 900 470 1460 520" />
            <path d="M760 -20C720 160 820 330 760 660" />
          </svg>
          <div className="shell section drivers-grid">
            <div className="careers-copy">
              <p className="eyebrow wf">05 / Drivers &amp; carriers</p>
              <h2 className="wf" id="drivers-title">Got a truck?<br /> <em>Haul with us.</em></h2>
              <p className="wf">Run your own truck under your own authority? Sign up with our team once, online, and we’ll reach out when we have freight that fits your equipment and lanes.</p>
              <ul className="driver-perks wf">
                <li>
                  <span aria-hidden="true"><Globe size={18} /></span>
                  <span><strong>Freight in all 50 states</strong> Loads booked from our Texas base, going anywhere in the country.</span>
                </li>
                <li>
                  <span aria-hidden="true"><Truck size={18} /></span>
                  <span><strong>Dry van, flatbed, box truck and power-only</strong> Tell us what you run and we’ll match loads to it.</span>
                </li>
                <li>
                  <span aria-hidden="true"><Phone size={18} /></span>
                  <span><strong>A person who picks up</strong> Call (214) 452-3026, Mon–Fri, 8 AM–5 PM Central.</span>
                </li>
              </ul>
              <div className="actions wf">
                <a className="button primary" href="/drivers">See how to sign up <span aria-hidden="true">→</span></a>
                <a className="button secondary" href={DRIVER_ONBOARDING_URL} target="_blank" rel="noopener">
                  Start Driver Onboarding <Arrow /><span className="vh"> (opens in a new tab)</span>
                </a>
              </div>
            </div>
            <div className="driver-path wf">
              <div className="driver-path-head">
                <p className="eyebrow">Your path to a first load</p>
                <span>4 steps, all online</span>
              </div>
              <svg viewBox="0 0 500 250" aria-hidden="true">
                <path d="M0 200C60 205 110 150 170 160S240 220 300 190 380 90 440 80 480 70 500 60" fill="none" stroke="#1f3d4c" strokeWidth="5" strokeLinecap="round" />
                <path d="M30 210C110 210 120 150 180 150S280 210 330 160 410 70 470 60" fill="none" stroke="#24434f" strokeWidth="14" strokeLinecap="round" />
                <path d="M30 210C110 210 120 150 180 150S280 210 330 160 410 70 470 60" fill="none" stroke="#5b7480" strokeWidth="1.2" strokeDasharray="6 8" />
                <path d="M30 210C110 210 120 150 180 150S280 210 330 160" fill="none" stroke="#f2b365" strokeWidth="3.5" strokeLinecap="round" />
                <circle cx="30" cy="210" r="8" fill="#f2b365" stroke="#102632" strokeWidth="2.5" />
                <circle cx="180" cy="150" r="8" fill="#f2b365" stroke="#102632" strokeWidth="2.5" />
                <circle cx="330" cy="160" r="8" fill="#36566a" stroke="#102632" strokeWidth="2.5" />
                <g transform="translate(470 60)">
                  <path d="M0 0C-3 -7 -11 -12 -11 -21A11 11 0 1 1 11 -21C11 -12 3 -7 0 0Z" fill="#36566a" stroke="#102632" strokeWidth="2" />
                  <circle cy="-21" r="4" fill="#102632" />
                </g>
                <g transform="translate(250 176) rotate(14)">
                  <rect x="-19" y="-14" width="25" height="13" rx="1.5" fill="#fffcf5" />
                  <rect x="-16.5" y="-8" width="20" height="1.6" fill="#f2b365" />
                  <path d="M7 -10h6.5l4.5 4.5V-1H7z" fill="#f2b365" />
                  {[-13, -6, 13].map((cx) => (
                    <circle key={cx} cx={cx} cy="1" r="2.7" fill="#0b1c25" stroke="#d1dce1" />
                  ))}
                </g>
              </svg>
              <ol>
                {DRIVER_STEPS.map((step, i) => (
                  <li key={step.title}>
                    <span>{`0${i + 1}`}</span>{" "}
                    <strong>{step.title}</strong>
                  </li>
                ))}
              </ol>
              {/* Stretched over the whole card, like the service cards' links. */}
              <a className="driver-path-link" href="/drivers">See what you’ll need <span aria-hidden="true">→</span></a>
            </div>
          </div>
        </section>

        <section className="careers" id="careers" aria-labelledby="careers-title">
          <svg className="careers-backdrop" viewBox="0 0 1440 400" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
            <path d="M-20 90C300 60 520 170 800 130S1250 40 1460 80" />
            <path d="M-20 300C400 330 900 250 1460 300" />
            <path d="M700 -20C660 120 760 240 700 420" />
          </svg>
          <div className="shell section careers-band">
            <div className="careers-copy">
              <p className="eyebrow wf">06 / Careers</p>
              <h2 className="wf" id="careers-title">Join Our Team</h2>
              <p className="wf">Help us move freight and build lasting relationships. We’d love to hear from motivated people who bring clear communication, dependable service, and a passion for logistics.</p>
            </div>
            <a className="button primary wf" href="/careers">Apply now <span aria-hidden="true">→</span></a>
          </div>
        </section>
      </main>
      <footer className="has-chat">
        <div className="shell footer">
          <strong>Strategic Freight Group LLC</strong>
          <span className="footer-links">
            {/* A full page load, so tawk.to doesn't follow the visitor to /privacy. */}
            <a href="/privacy">Privacy</a>
            <a href="#main">Back to top ↑</a>
          </span>
        </div>
      </footer>
      <ChatAssistant tawkSrc={tawkSrc} />
      <Waterfall />
    </>
  );
}
