import type { Metadata } from "next";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Guide",
  description:
    "The simplified SDFD developer guide: files, the two-spread formula, fixed settings, migration, and the production checklist.",
};

const files = [
  ["README for the developer", "Quick start, what changed, and how to use the simplified book."],
  ["Refactored engine", "The short spread math and the single-position rule."],
  ["Simplified config", "Open 1.0%, close 0.3%, size $50,000, nudge 0.03 RUB."],
  ["Simplified tests", "Run the calculation checks before anything else."],
  ["Migration guide", "How to leave the old engine, and how to roll back."],
  ["Final specification", "Formulas, examples, and the detailed description."],
];

const steps = [
  ["1. Back up", "Copy the current engine aside before replacing it."],
  ["2. Replace two files", "Put the refactored engine in place of the old engine, and the simplified config in place of the old config."],
  ["3. Prove it", "The test file should report that every test passed. Then run a dry session before any live size."],
];

export default function GuidePage() {
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-12 px-4 py-12 sm:px-6">
      <div className="max-w-2xl">
        <p className="text-xs tracking-[0.18em] text-muted-foreground uppercase">Developer guide</p>
        <h1 className="mt-2 text-4xl sm:text-5xl">Start with the six current files.</h1>
        <p className="mt-4 text-lg leading-8 text-muted-foreground">
          This page follows the simplified arbitrage guide. The pair is USDT/RUB
          on crypto and USDRUBF on MOEX. Older drafts are out of the path.
        </p>
      </div>

      <section className="grid gap-3">
        {files.map(([title, copy], index) => (
          <div key={title} className="grid gap-2 rounded-xl bg-card px-4 py-4 ring-1 ring-foreground/10 sm:grid-cols-[3rem_1fr]">
            <p className="font-mono text-sm text-primary">{String(index + 1).padStart(2, "0")}</p>
            <div>
              <h2 className="font-display text-xl">{title}</h2>
              <p className="mt-1 text-sm leading-6 text-muted-foreground">{copy}</p>
            </div>
          </div>
        ))}
      </section>

      <section>
        <h2 className="text-3xl">Three steps before you trust it</h2>
        <div className="mt-6 grid gap-4 md:grid-cols-3">
          {steps.map(([title, copy]) => (
            <Card key={title}>
              <CardHeader>
                <CardTitle>{title}</CardTitle>
              </CardHeader>
              <CardContent className="text-sm leading-6 text-muted-foreground">{copy}</CardContent>
            </Card>
          ))}
        </div>
        <p className="mt-4 text-sm text-muted-foreground">
          The test command in the guide is <code className="font-mono">python test_simplified_system.py</code>.
          A passing run prints that every test succeeded.
        </p>
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Retired</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm leading-6 text-muted-foreground">
            <p>Many positions at once, thresholds that moved during the session, and a state machine.</p>
            <p className="font-mono text-foreground">
              (max of the two bids / min of the two asks − 1) × 100
            </p>
            <p>That ratio is the one the guide tells you not to use.</p>
          </CardContent>
        </Card>
        <Card className="bg-primary text-primary-foreground ring-primary">
          <CardHeader>
            <CardTitle className="text-primary-foreground">In force</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 font-mono text-sm leading-7">
            <p>A = (USDT/RUB bid / USDRUBF ask − 1) × 100</p>
            <p>B = (USDRUBF bid / USDT/RUB ask − 1) × 100</p>
            <p>Use the larger positive value. Try it on the <Link className="underline" href="/method">method page</Link>.</p>
          </CardContent>
        </Card>
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>Fixed settings</CardTitle>
          </CardHeader>
          <CardContent className="text-sm leading-6 text-muted-foreground">
            Open at 1.0% or wider. Close at 0.3% or tighter. Always $50,000, which is 50 MOEX lots of $1,000. The price nudge is 0.03 RUB, not half the spread. One position. Drawdown cap 1%. Balance reserve 1.1×.
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>A quote must be clean</CardTitle>
          </CardHeader>
          <CardContent className="text-sm leading-6 text-muted-foreground">
            On each venue the bid stays below the ask. A crossed print is rejected. If only part of the size fills, that filled amount is hedged immediately and is not a second position.
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>When MOEX is open</CardTitle>
          </CardHeader>
          <CardContent className="text-sm leading-6 text-muted-foreground">
            Moscow time: main 10:00–18:45, clearing 18:45–19:05 with no trading, evening 19:05–23:50. Crypto stays open. The desk shows these hours with the other settings.
          </CardContent>
        </Card>
      </section>

      <section>
        <h2 className="text-3xl">When you change it</h2>
        <div className="mt-4 grid gap-3 text-sm leading-6">
          <p className="rounded-xl bg-secondary px-4 py-3">Edit the refactored engine, add a test, run the suite, and ship only if it passes.</p>
          <p className="rounded-xl bg-secondary px-4 py-3">A new venue is an enabled block in the config plus an adapter. The simplified book keeps crypto and MOEX.</p>
          <p className="rounded-xl bg-secondary px-4 py-3">Open, close, and size change in the config. The desk reads those fields from Supabase when a project is connected.</p>
        </div>
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>If a number looks wrong</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-2 text-sm leading-6 text-muted-foreground">
            <p>Read the log first. Marks are start, spread, done, watch, error, result, and stop.</p>
            <p>Re-run the simplified tests.</p>
            <p>Set logging to debug in the config while you look, and use a dry run so no live order is sent.</p>
            <p>The <Link className="text-foreground underline" href="/runbook">runbook</Link> is the production list from the guide.</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>What the shorter book buys</CardTitle>
          </CardHeader>
          <CardContent className="text-sm leading-6 text-muted-foreground">
            About 10 ms instead of 50 ms for the spread, about 50 MB instead of 200 MB, a linear pass instead of a quadratic one, about 500 lines instead of 2,000, and an afternoon to learn instead of two days. The guide calls that four times simpler and five times faster.
          </CardContent>
        </Card>
      </section>
    </main>
  );
}
