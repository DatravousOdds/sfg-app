"use client";

import { useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";

const items = [
  { id: "tests", label: "All tests pass." },
  { id: "config", label: "The config is checked and valid." },
  { id: "keys", label: "API keys are current." },
  { id: "telegram", label: "The Telegram bot is set up." },
  { id: "backup", label: "The old system has a backup." },
  { id: "dry-run", label: "Dry-run has run for at least 24 hours." },
  { id: "risk", label: "Limits and risk parameters are checked." },
  { id: "monitor", label: "Monitoring is set up." },
  { id: "rollback", label: "A rollback plan exists." },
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
