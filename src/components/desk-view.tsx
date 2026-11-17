import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  directionLabel,
  formatChicago,
  formatPct,
  formatQuote,
  formatUsd,
  positionAction,
} from "@/lib/spread";
import type { DeskPayload, LogLevel, Strategy } from "@/lib/types";

const levelCopy: Record<LogLevel, string> = {
  start: "Start",
  spread: "Spread",
  ok: "Done",
  warn: "Watch",
  error: "Error",
  pnl: "Result",
  stop: "Stop",
};

function Settings({ strategy }: { strategy: Strategy }) {
  const groups = [
    {
      title: "Strategy",
      rows: [
        ["Pair", `${strategy.cryptoSymbol} against ${strategy.moexSymbol}`],
        ["Open", `${strategy.spreadOpenPct.toFixed(1)}%`],
        ["Close", `${strategy.spreadClosePct.toFixed(1)}%`],
        ["Size", formatUsd(strategy.volumeUsd)],
        ["Price nudge", `${strategy.priceAdjustmentRub.toFixed(2)} RUB`],
        ["Order timeout", `${strategy.orderTimeoutSec}s`],
        ["Position timeout", `${Math.round(strategy.positionTimeoutSec / 60)} min`],
      ],
    },
    {
      title: "Risk",
      rows: [
        ["Positions", String(strategy.maxPositions)],
        ["Max drawdown", `${strategy.maxDrawdownPct.toFixed(1)}%`],
        ["Balance reserve", `${strategy.minBalanceReserve.toFixed(1)}×`],
        ["MOEX lot", formatUsd(strategy.moexLotUsd)],
        ["Lots at full size", String(strategy.volumeUsd / strategy.moexLotUsd)],
      ],
    },
    {
      title: "MOEX session, Moscow",
      rows: [
        ["Main", strategy.moexMain],
        ["Clearing, no trading", strategy.moexClearing],
        ["Evening", strategy.moexEvening],
        ["Crypto", strategy.cryptoHours],
      ],
    },
    {
      title: "Watch",
      rows: [
        ["Refresh", `${strategy.updateIntervalSec}s`],
        ["High spread", `${strategy.highSpreadAlert.toFixed(1)}%`],
        ["Slow fill", `${strategy.lowExecutionSec}s`],
        ["Stuck position", `${Math.round(strategy.positionStuckSec / 60)} min`],
      ],
    },
  ];

  return (
    <div className="grid gap-4 md:grid-cols-2">
      {groups.map((group) => (
        <Card key={group.title}>
          <CardHeader>
            <CardTitle>{group.title}</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-2 text-sm">
            {group.rows.map(([label, value]) => (
              <p key={label} className="flex items-baseline justify-between gap-4">
                <span className="text-muted-foreground">{label}</span>
                <span className="text-right font-medium">{value}</span>
              </p>
            ))}
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

function Spark({ values }: { values: number[] }) {
  if (values.length < 2) return null;
  const chronological = [...values].reverse();
  const min = Math.min(...chronological, 0);
  const max = Math.max(...chronological, 1);
  const span = max - min || 1;
  const width = 280;
  const height = 72;
  const points = chronological
    .map((value, index) => {
      const x = (index / (chronological.length - 1)) * width;
      const y = height - ((value - min) / span) * (height - 8) - 4;
      return `${x},${y}`;
    })
    .join(" ");

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="h-20 w-full" role="img" aria-label="Chosen spread over the session">
      <polyline fill="none" stroke="currentColor" strokeWidth="2.5" points={points} className="text-primary" />
    </svg>
  );
}

export function DeskView({ data }: { data: DeskPayload }) {
  const latest = data.snapshots[0];
  const action = latest
    ? positionAction(
        latest.chosen,
        data.position.open,
        data.strategy.spreadOpenPct,
        data.strategy.spreadClosePct,
      )
    : "Waiting for the first valid quote.";

  return (
    <div className="grid gap-6">
      <Settings strategy={data.strategy} />

      {data.warning ? (
        <p className="rounded-xl border border-border bg-accent px-4 py-3 text-sm text-accent-foreground" role="status">
          {data.warning}
        </p>
      ) : (
        <p className="rounded-xl border border-border bg-secondary px-4 py-3 text-sm" role="status">
          Reading live rows from Supabase. This page only displays them.
        </p>
      )}

      {!latest ? (
        <Card>
          <CardHeader>
            <CardTitle>No quotes yet</CardTitle>
          </CardHeader>
          <CardContent className="text-sm leading-6 text-muted-foreground">
            When spread snapshots land in Supabase, the two directions, the open
            book, and the log will show up here. Until then the desk stays flat.
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="grid gap-4 lg:grid-cols-[1.4fr_0.8fr]">
            <Card>
              <CardHeader>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <CardTitle>Chosen spread</CardTitle>
                    <p className="text-sm text-muted-foreground">{formatChicago(latest.recordedAt)}</p>
                  </div>
                  <Badge>{directionLabel(latest.direction)}</Badge>
                </div>
              </CardHeader>
              <CardContent className="grid gap-4">
                <div className="flex flex-wrap items-end justify-between gap-4">
                  <p className="font-mono text-5xl tracking-tight">{formatPct(latest.chosen)}</p>
                  <p className="max-w-sm text-sm leading-6">{action}</p>
                </div>
                <Spark values={data.snapshots.map((row) => row.chosen)} />
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="rounded-lg bg-secondary px-4 py-3">
                    <p className="text-xs tracking-wide text-muted-foreground uppercase">A · crypto → MOEX</p>
                    <p className="mt-1 font-mono text-2xl">{formatPct(latest.spreadA)}</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {formatQuote(latest.cryptoBid)} / {formatQuote(latest.moexAsk)}
                    </p>
                  </div>
                  <div className="rounded-lg bg-secondary px-4 py-3">
                    <p className="text-xs tracking-wide text-muted-foreground uppercase">B · MOEX → crypto</p>
                    <p className="mt-1 font-mono text-2xl">{formatPct(latest.spreadB)}</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {formatQuote(latest.moexBid)} / {formatQuote(latest.cryptoAsk)}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>{data.position.open ? "One position open" : "Flat"}</CardTitle>
              </CardHeader>
              <CardContent className="grid gap-3 text-sm">
                <p>
                  <span className="text-muted-foreground">Direction. </span>
                  {data.position.direction ? directionLabel(data.position.direction) : "None"}
                </p>
                <p>
                  <span className="text-muted-foreground">Opened. </span>
                  {data.position.openedAt ? formatChicago(data.position.openedAt) : "—"}
                </p>
                <p>
                  <span className="text-muted-foreground">Size. </span>
                  {data.position.volumeUsd != null ? formatUsd(data.position.volumeUsd) : "—"}
                </p>
                <p>
                  <span className="text-muted-foreground">Entry spread. </span>
                  {data.position.entrySpread != null ? formatPct(data.position.entrySpread) : "—"}
                </p>
                <p className="border-t border-border pt-3 text-muted-foreground">
                  {data.strategy.cryptoSymbol} / {data.strategy.moexSymbol} · open {data.strategy.spreadOpenPct.toFixed(1)}% · close{" "}
                  {data.strategy.spreadClosePct.toFixed(1)}% · {formatUsd(data.strategy.volumeUsd)}
                </p>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Session tape</CardTitle>
            </CardHeader>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Time</TableHead>
                  <TableHead>A</TableHead>
                  <TableHead>B</TableHead>
                  <TableHead>Chosen</TableHead>
                  <TableHead>Direction</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.snapshots.map((row) => (
                  <TableRow key={row.id}>
                    <TableCell>{formatChicago(row.recordedAt)}</TableCell>
                    <TableCell className="font-mono">{formatPct(row.spreadA)}</TableCell>
                    <TableCell className="font-mono">{formatPct(row.spreadB)}</TableCell>
                    <TableCell className="font-mono">{formatPct(row.chosen)}</TableCell>
                    <TableCell>{directionLabel(row.direction)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
        </>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Activity</CardTitle>
        </CardHeader>
        <CardContent>
          {data.activity.length === 0 ? (
            <p className="text-sm text-muted-foreground">No log lines in this read.</p>
          ) : (
            <ol className="grid gap-3">
              {data.activity.map((entry) => (
                <li key={entry.id} className="grid gap-1 border-b border-border pb-3 last:border-0 sm:grid-cols-[8rem_1fr]">
                  <div className="text-xs text-muted-foreground">
                    <p>{levelCopy[entry.level]}</p>
                    <p>{formatChicago(entry.recordedAt)}</p>
                  </div>
                  <p className="text-sm leading-6">{entry.message}</p>
                </li>
              ))}
            </ol>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export function DeskSkeleton() {
  return (
    <div className="grid gap-4" aria-hidden>
      <div className="h-12 animate-pulse rounded-xl bg-secondary" />
      <div className="grid gap-4 lg:grid-cols-[1.4fr_0.8fr]">
        <div className="h-72 animate-pulse rounded-xl bg-secondary" />
        <div className="h-72 animate-pulse rounded-xl bg-secondary" />
      </div>
      <p className="text-sm text-muted-foreground">Loading the desk…</p>
    </div>
  );
}
