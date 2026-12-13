"use client";

import type { ReactNode } from "react";
import type { QuoteService } from "@/lib/quote-services";

export function ServiceQuoteLink({
  service,
  className,
  children,
}: {
  service: QuoteService;
  className?: string;
  children: ReactNode;
}) {
  return (
    <a
      href="#quote-form"
      className={className}
      aria-label={`Request a quote for ${service}`}
      onClick={(event) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

        const select = document.getElementById("quote-service");
        if (select instanceof HTMLSelectElement) {
          select.value = service;
          requestAnimationFrame(() => {
            document.getElementById("quote-form-title")?.focus({ preventScroll: true });
          });
        }
      }}
    >
      {children}
    </a>
  );
}
