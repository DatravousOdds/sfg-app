"use client";

import { useEffect } from "react";

/**
 * Cascades each section's `.wf` pieces in, one after another, the first time the section scrolls into view.
 * The home page's inline script hides them before first paint (`wf-on`); the hero runs on CSS alone.
 */
export function Waterfall() {
  useEffect(() => {
    const root = document.documentElement;
    // The inline script never ran (client navigation) or its 4s fallback already showed everything.
    if (!root.classList.contains("wf-on")) return;
    root.dataset.wfReady = "";

    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          io.unobserve(entry.target);
          // A data attribute, not a class: React re-renders className (careers pause button) but leaves this alone.
          (entry.target as HTMLElement).dataset.shown = "";
        }
      },
      // Starts once a section's top passes 80% down the screen, so the cascade plays in view.
      { rootMargin: "0px 0px -20% 0px" },
    );
    for (const section of document.querySelectorAll<HTMLElement>("main > section")) {
      const pieces = section.querySelectorAll<HTMLElement>(".wf");
      if (!pieces.length) continue;
      pieces.forEach((piece, i) => piece.style.setProperty("--i", String(i)));
      io.observe(section);
    }
    return () => io.disconnect();
  }, []);

  return null;
}
