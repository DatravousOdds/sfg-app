"use client";

import { ArrowRight, Menu, X } from "lucide-react";
import { useRef, useState } from "react";

export function MobileNavigation({ links, quoteHref }: {
  links: { label: string; href: string }[];
  quoteHref: string;
}) {
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  const Icon = open ? X : Menu;

  function dismiss() {
    setOpen(false);
    toggle.current?.focus();
  }

  return (
    <div
      className="mobile-navigation"
      onBlur={(event) => {
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) {
          setOpen(false);
        }
      }}
      onKeyDown={(event) => {
        if (open && event.key === "Escape") {
          event.preventDefault();
          event.stopPropagation();
          dismiss();
        }
      }}
    >
      <button
        ref={toggle}
        className="mobile-navigation-toggle"
        type="button"
        aria-expanded={open}
        aria-controls="mobile-navigation-panel"
        onClick={() => setOpen(!open)}
      >
        {open ? "Close" : "Menu"}
        <Icon size={18} aria-hidden="true" />
      </button>
      {open && (
        <button
          className="mobile-navigation-backdrop"
          type="button"
          aria-label="Close navigation"
          tabIndex={-1}
          onClick={dismiss}
        />
      )}
      <nav id="mobile-navigation-panel" className="mobile-navigation-panel" aria-label="Main navigation" hidden={!open}>
        {links.map(({ label, href }) => (
          <a key={href} className="mobile-navigation-link" href={href} onClick={() => setOpen(false)}>
            {label}
            <ArrowRight size={18} aria-hidden="true" />
          </a>
        ))}
        <a className="button primary mobile-navigation-quote" href={quoteHref} onClick={() => setOpen(false)}>
          Request a Quote
          <ArrowRight size={18} aria-hidden="true" />
        </a>
      </nav>
    </div>
  );
}
