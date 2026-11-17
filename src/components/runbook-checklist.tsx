"use client";

import { useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";

const items = [
  { id: "tests", label: "The simplified test suite passes." },
  { id: "config", label: "Strategy settings match the open, close, size, and price nudge you intend to run." },
  { id: "keys", label: "Exchange credentials on the trading host are current." },
  { id: "telegram", label: "The Telegram notice path is configured." },
  { id: "backup", label: "A backup of the previous engine is stored." },
  { id: "dry-run", label: "A dry run has covered at least 24 hours." },
  { id: "risk", label: "Size limits and the single-position rule are confirmed." },
  { id: "monitor", label: "Someone is watching the log marks for start, spread, done, watch, error, result, and stop." },
  { id: "rollback", label: "A written rollback to the backup exists." },
];

const storageKey = "sdfd-runbook";
const listeners = new Set<() => void>();
let snapshot = "{}";

function emit() {
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getSnapshot() {
  return snapshot;
}

function getServerSnapshot() {
  return "{}";
}

if (typeof window !== "undefined") {
  snapshot = window.localStorage.getItem(storageKey) ?? "{}";
}

function parseChecks(raw: string): Record<string, boolean> {
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== "object") return {};
    return parsed as Record<string, boolean>;
  } catch {
    return {};
  }
}

function writeChecks(next: Record<string, boolean>) {
  snapshot = JSON.stringify(next);
  window.localStorage.setItem(storageKey, snapshot);
  emit();
}

export function RunbookChecklist() {
  const raw = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const done = parseChecks(raw);
  const finished = items.filter((item) => done[item.id]).length;

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          {finished} of {items.length} checked on this browser.
        </p>
        <Button type="button" variant="outline" onClick={() => writeChecks({})}>
          Clear checks
        </Button>
      </div>
      <ul className="grid gap-2">
        {items.map((item) => (
          <li key={item.id}>
            <label className="flex items-start gap-3 rounded-xl bg-card px-4 py-3 text-sm leading-6 ring-1 ring-foreground/10">
              <Checkbox
                className="mt-1"
                checked={done[item.id] === true}
                onCheckedChange={(checked) =>
                  writeChecks({ ...done, [item.id]: checked === true })
                }
              />
              <span>{item.label}</span>
            </label>
          </li>
        ))}
      </ul>
    </div>
  );
}
