import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

const shifts = [
  {
    title: "One formula",
    before: "A multi-leg spread with hedges folded into the number.",
    after: "Two directions. Keep the larger one.",
  },
  {
    title: "One position",
    before: "Several positions open at once.",
    after: "Flat, or a single open book.",
  },
  {
    title: "Fixed rules",
    before: "Thresholds that moved with the session.",
    after: "Open at 1.0%. Close at 0.3%. Size $50,000.",
  },
  {
    title: "A straight line",
    before: "A state machine.",
    after: "If flat and wide, open. If open and tight, close.",
  },
];

const metrics = [
  ["Spread math", "~50 ms", "~10 ms", "5× faster"],
  ["Memory", "~200 MB", "~50 MB", "4× lighter"],
  ["Code shape", "Quadratic", "Linear", "One pass"],
  ["Lines", "2,000+", "500", "75% less"],
  ["Time to learn", "2 days", "2 hours", "An afternoon"],
];

export default function HomePage() {
  return (
    <main>
      <section className="mx-auto grid w-full max-w-6xl gap-10 px-4 py-14 sm:px-6 lg:grid-cols-[1.3fr_0.9fr] lg:py-20">
        <div className="flex flex-col justify-center gap-6">
          <Badge variant="secondary" className="h-7 w-fit px-3 tracking-wide uppercase">
            Simplified arbitrage
          </Badge>
          <h1 className="max-w-xl text-5xl leading-[1.05] text-balance sm:text-6xl">
            One spread. One position. Fixed rules.
          </h1>
          <p className="max-w-xl text-lg leading-8 text-muted-foreground">
            SDFD Desk is the operator view of the rebuilt crypto–MOEX book. The
            old engine hid the spread inside a long calculation. This one shows
            both directions and acts on the larger positive number.
          </p>
          <div className="flex flex-wrap gap-3">
            <Button asChild size="lg">
              <Link href="/desk">
                Open the desk
                <ArrowRight />
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link href="/method">See the formula</Link>
            </Button>
          </div>
        </div>
        <Card className="self-center bg-primary text-primary-foreground ring-primary">
          <CardHeader>
            <CardTitle className="text-primary-foreground/80">The only comparison</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 font-mono text-sm leading-7">
            <p>A = (crypto bid / MOEX ask − 1) × 100</p>
            <p>B = (MOEX bid / crypto ask − 1) × 100</p>
            <p className="border-t border-primary-foreground/20 pt-4 text-base">
              Trade the max of A and B, and only when it is positive.
            </p>
          </CardContent>
        </Card>
      </section>

      <section className="border-y border-border bg-card">
        <div className="mx-auto grid w-full max-w-6xl gap-px bg-border sm:grid-cols-3">
          {[
            ["Open", "1.0%", "A new position starts at or above this spread."],
            ["Close", "0.3%", "The open position ends at or below this spread."],
            ["Size", "$50,000", "Every decision uses the same notional."],
          ].map(([label, value, copy]) => (
            <div key={label} className="bg-card px-6 py-8">
              <p className="text-xs tracking-[0.16em] text-muted-foreground uppercase">{label}</p>
              <p className="mt-2 font-mono text-3xl text-primary">{value}</p>
              <p className="mt-2 text-sm text-muted-foreground">{copy}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6">
        <h2 className="text-3xl">What the rewrite changed</h2>
        <div className="mt-8 grid gap-4 md:grid-cols-2">
          {shifts.map((item) => (
            <Card key={item.title}>
              <CardHeader>
                <CardTitle>{item.title}</CardTitle>
              </CardHeader>
              <CardContent className="grid gap-3 text-sm leading-6">
                <p>
                  <span className="font-medium text-destructive">Before. </span>
                  {item.before}
                </p>
                <p>
                  <span className="font-medium text-primary">Now. </span>
                  {item.after}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      <section className="mx-auto w-full max-w-6xl px-4 pb-16 sm:px-6">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-3xl">Why the shorter book is the point</h2>
            <p className="mt-2 max-w-2xl text-muted-foreground">
              Fewer branches means a new person can read the rules before lunch
              and a bad quote is easier to spot.
            </p>
          </div>
          <Button asChild variant="secondary">
            <Link href="/runbook">Production checklist</Link>
          </Button>
        </div>
        <Card>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Measure</TableHead>
                <TableHead>Old engine</TableHead>
                <TableHead>Simplified desk</TableHead>
                <TableHead>Change</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {metrics.map((row) => (
                <TableRow key={row[0]}>
                  {row.map((cell) => (
                    <TableCell key={cell} className="font-medium">
                      {cell}
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      </section>
    </main>
  );
}
