"use client";

import { useMemo, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  calculateSpread,
  DEFAULT_CLOSE_PCT,
  DEFAULT_OPEN_PCT,
  directionLabel,
  formatPct,
  positionAction,
} from "@/lib/spread";

function Field({
  id,
  label,
  value,
  onChange,
  step = "0.01",
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  step?: string;
}) {
  return (
    <div className="grid gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        inputMode="decimal"
        step={step}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </div>
  );
}

export function SpreadCalculator() {
  const [cryptoBid, setCryptoBid] = useState("97.40");
  const [cryptoAsk, setCryptoAsk] = useState("97.60");
  const [moexBid, setMoexBid] = useState("95.70");
  const [moexAsk, setMoexAsk] = useState("96.20");
  const [openPct, setOpenPct] = useState(String(DEFAULT_OPEN_PCT));
  const [closePct, setClosePct] = useState(String(DEFAULT_CLOSE_PCT));
  const [positionOpen, setPositionOpen] = useState(false);

  const result = useMemo(() => {
    const spread = calculateSpread(
      Number(cryptoBid),
      Number(cryptoAsk),
      Number(moexBid),
      Number(moexAsk),
    );
    const open = Number(openPct);
    const close = Number(closePct);
    return { spread, open, close };
  }, [closePct, cryptoAsk, cryptoBid, moexAsk, moexBid, openPct]);

  const thresholdsOk =
    Number.isFinite(result.open) &&
    Number.isFinite(result.close) &&
    result.open > result.close &&
    result.close >= 0;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Try the two spreads</CardTitle>
      </CardHeader>
      <CardContent className="grid gap-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="crypto-bid" label="Crypto bid" value={cryptoBid} onChange={setCryptoBid} />
          <Field id="crypto-ask" label="Crypto ask" value={cryptoAsk} onChange={setCryptoAsk} />
          <Field id="moex-bid" label="MOEX bid" value={moexBid} onChange={setMoexBid} />
          <Field id="moex-ask" label="MOEX ask" value={moexAsk} onChange={setMoexAsk} />
          <Field id="open-pct" label="Open at %" value={openPct} onChange={setOpenPct} />
          <Field id="close-pct" label="Close at %" value={closePct} onChange={setClosePct} />
        </div>
        <label className="flex items-center gap-3 text-sm">
          <Checkbox
            checked={positionOpen}
            onCheckedChange={(checked) => setPositionOpen(checked === true)}
          />
          A position is already open
        </label>

        {!result.spread.valid ? (
          <p className="rounded-lg bg-destructive/10 px-4 py-3 text-sm text-destructive" role="alert">
            {result.spread.reason}
          </p>
        ) : (
          <div className="grid gap-4 rounded-xl bg-secondary/70 p-4 sm:grid-cols-3">
            <div>
              <p className="text-xs tracking-wide text-muted-foreground uppercase">A · crypto → MOEX</p>
              <p className="mt-1 font-mono text-2xl">{formatPct(result.spread.spreadA)}</p>
            </div>
            <div>
              <p className="text-xs tracking-wide text-muted-foreground uppercase">B · MOEX → crypto</p>
              <p className="mt-1 font-mono text-2xl">{formatPct(result.spread.spreadB)}</p>
            </div>
            <div>
              <p className="text-xs tracking-wide text-muted-foreground uppercase">Chosen</p>
              <p className="mt-1 font-mono text-2xl">{formatPct(result.spread.chosen)}</p>
              <Badge variant="outline" className="mt-2">
                {directionLabel(result.spread.direction)}
              </Badge>
            </div>
            <p className="sm:col-span-3 text-sm leading-6">
              {thresholdsOk
                ? positionAction(result.spread.chosen, positionOpen, result.open, result.close)
                : "Set the close level below the open level."}
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
