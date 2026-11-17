import type { Metadata } from "next";
import { RunbookChecklist } from "@/components/runbook-checklist";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Runbook",
  description: "The production checklist and the log marks for the simplified SDFD desk.",
};

const marks = [
  ["Start", "The desk came up and loaded fixed settings."],
  ["Spread", "A fresh pair of quotes was scored."],
  ["Done", "An open or a close completed."],
  ["Watch", "Something needs a person, not a new position."],
  ["Error", "A quote or a step failed."],
  ["Result", "The session marked profit or loss."],
  ["Stop", "The desk halted."],
];

const whenStuck = [
  "Read the latest log line before changing a threshold.",
  "Re-run the simplified test suite on the trading host.",
  "Confirm open, close, size, and the 0.03 ruble nudge in strategy settings.",
];

export default function RunbookPage() {
  return (
    <main className="mx-auto grid w-full max-w-6xl gap-8 px-4 py-12 sm:px-6 lg:grid-cols-[1.2fr_0.8fr]">
      <section>
        <p className="text-xs tracking-[0.18em] text-muted-foreground uppercase">Runbook</p>
        <h1 className="mt-2 text-4xl sm:text-5xl">Before a live session</h1>
        <p className="mt-4 max-w-xl text-lg leading-8 text-muted-foreground">
          Checks stay in this browser. They are a reminder, not a record in Supabase,
          and checking a box does not start trading.
        </p>
        <div className="mt-8">
          <RunbookChecklist />
        </div>
      </section>
      <div className="grid content-start gap-4">
        <Card>
          <CardHeader>
            <CardTitle>How to read the log</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-3 text-sm leading-6">
            {marks.map(([name, copy]) => (
              <p key={name}>
                <span className="font-medium">{name}. </span>
                <span className="text-muted-foreground">{copy}</span>
              </p>
            ))}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>When a number looks wrong</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-3 text-sm leading-6 text-muted-foreground">
            {whenStuck.map((line) => (
              <p key={line}>{line}</p>
            ))}
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
