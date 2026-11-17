import type { Metadata } from "next";
import { SpreadCalculator } from "@/components/spread-calculator";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Method",
  description: "How the simplified spread chooses a direction and when a single position opens or closes.",
};

const rules = [
  {
    title: "Reject a crossed book",
    copy: "If either venue prints a bid at or above its ask, the quote is invalid and the spread is zero. The desk does not invent a direction from a bad print.",
  },
  {
    title: "MOEX size is in lots",
    copy: "One MOEX lot is $1,000. The fixed $50,000 decision is 50 lots. The price nudge on that venue stays at 0.03 rubles.",
  },
  {
    title: "A partial fill does not sit naked",
    copy: "When only part of the size trades, that filled amount is hedged at once. The unfilled remainder is not treated as a second position.",
  },
];

export default function MethodPage() {
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-10 px-4 py-12 sm:px-6">
      <div className="max-w-2xl">
        <p className="text-xs tracking-[0.18em] text-muted-foreground uppercase">Method</p>
        <h1 className="mt-2 text-4xl sm:text-5xl">Two quotes, then the larger one.</h1>
        <p className="mt-4 text-lg leading-8 text-muted-foreground">
          Direction A prices the USDT/RUB bid against the USDRUBF ask. Direction B
          prices the USDRUBF bid against the USDT/RUB ask. The book keeps the
          larger positive one.
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="border-destructive/30">
          <CardHeader>
            <CardTitle>Retired ratio</CardTitle>
          </CardHeader>
          <CardContent className="font-mono text-sm leading-7 text-muted-foreground">
            (max of the two bids / min of the two asks − 1) × 100
          </CardContent>
        </Card>
        <Card className="bg-primary text-primary-foreground ring-primary">
          <CardHeader>
            <CardTitle className="text-primary-foreground">Working pair</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 font-mono text-sm leading-7">
            <p>A = (crypto bid / MOEX ask − 1) × 100</p>
            <p>B = (MOEX bid / crypto ask − 1) × 100</p>
          </CardContent>
        </Card>
      </div>

      <SpreadCalculator />

      <section className="grid gap-4 md:grid-cols-3">
        {rules.map((rule) => (
          <Card key={rule.title}>
            <CardHeader>
              <CardTitle>{rule.title}</CardTitle>
            </CardHeader>
            <CardContent className="text-sm leading-6 text-muted-foreground">{rule.copy}</CardContent>
          </Card>
        ))}
      </section>

      <Card>
        <CardHeader>
          <CardTitle>The position is a single if</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3 text-sm leading-6 sm:grid-cols-2">
          <p className="rounded-lg bg-secondary px-4 py-3">
            No position, and the chosen spread is at least the open level: open one.
          </p>
          <p className="rounded-lg bg-secondary px-4 py-3">
            A position is open, and the chosen spread is at or under the close level: close it.
          </p>
        </CardContent>
      </Card>
    </main>
  );
}
