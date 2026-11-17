"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "cn";

const links = [
  { href: "/", label: "Overview" },
  { href: "/guide", label: "Guide" },
  { href: "/method", label: "Method" },
  { href: "/desk", label: "Desk" },
  { href: "/runbook", label: "Runbook" },
];

export function SiteHeader() {
  const pathname = usePathname();

  return (
    <header className="border-b border-border/80 bg-background/90 backdrop-blur">
      <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6">
        <Link href="/" className="flex items-baseline gap-3">
          <span className="font-display text-2xl tracking-tight text-primary">SDFD</span>
          <span className="text-xs tracking-[0.18em] text-muted-foreground uppercase">
            Desk
          </span>
        </Link>
        <nav className="flex flex-wrap gap-1" aria-label="Primary">
          {links.map((link) => {
            const active = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "rounded-full px-3 py-1.5 text-sm transition-colors",
                  active
                    ? "bg-primary text-primary-foreground"
                    : "text-foreground/80 hover:bg-secondary",
                )}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-border/80">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-2 px-4 py-6 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <p>SDFD Desk follows the simplified crypto–MOEX rules. It does not send orders.</p>
        <p>Times on this site are Central Time.</p>
      </div>
    </footer>
  );
}
