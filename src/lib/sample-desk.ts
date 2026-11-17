import { calculateSpread, MOEX_LOT_USD } from "@/lib/spread";
import type { Activity, DeskPayload, Position, Quote, Strategy } from "@/lib/types";

export const sampleStrategy: Strategy = {
  spreadOpenPct: 1,
  spreadClosePct: 0.3,
  volumeUsd: 50_000,
  priceAdjustmentRub: 0.03,
  moexLotUsd: MOEX_LOT_USD,
  cryptoSymbol: "USDT/RUB",
  moexSymbol: "USDRUBF",
  orderTimeoutSec: 30,
  positionTimeoutSec: 3600,
  maxPositions: 1,
  maxDrawdownPct: 1,
  minBalanceReserve: 1.1,
  moexMain: "10:00–18:45",
  moexClearing: "18:45–19:05",
  moexEvening: "19:05–23:50",
  cryptoHours: "24 hours",
  updateIntervalSec: 1,
  highSpreadAlert: 2,
  lowExecutionSec: 5,
  positionStuckSec: 1800,
};

const quotes: Quote[] = [
  {
    id: "q-0916",
    recordedAt: "2026-11-17T15:16:00.000Z",
    cryptoBid: 96.15,
    cryptoAsk: 96.45,
    moexBid: 95.85,
    moexAsk: 96.05,
  },
  {
    id: "q-0848",
    recordedAt: "2026-11-17T14:48:00.000Z",
    cryptoBid: 97.05,
    cryptoAsk: 97.3,
    moexBid: 95.9,
    moexAsk: 96.4,
  },
  {
    id: "q-0822",
    recordedAt: "2026-11-17T14:22:00.000Z",
    cryptoBid: 97.4,
    cryptoAsk: 97.6,
    moexBid: 95.7,
    moexAsk: 96.2,
  },
  {
    id: "q-0805",
    recordedAt: "2026-11-17T14:05:00.000Z",
    cryptoBid: 96.8,
    cryptoAsk: 97,
    moexBid: 95.4,
    moexAsk: 95.9,
  },
  {
    id: "q-0740",
    recordedAt: "2026-11-17T13:40:00.000Z",
    cryptoBid: 96.2,
    cryptoAsk: 96.4,
    moexBid: 95.1,
    moexAsk: 95.55,
  },
];

export const samplePosition: Position = {
  open: true,
  direction: "CRYPTO→MOEX",
  openedAt: "2026-11-17T14:22:00.000Z",
  volumeUsd: 50_000,
  entrySpread: 1.2474,
};

export const sampleActivity: Activity[] = [
  {
    id: "log-1",
    recordedAt: "2026-11-17T13:31:00.000Z",
    level: "start",
    message: "Desk started in dry-run. Fixed rules loaded from strategy settings.",
  },
  {
    id: "log-2",
    recordedAt: "2026-11-17T13:40:00.000Z",
    level: "spread",
    message: "Crypto toward MOEX at +0.68%. Under the 1.00% open level. Flat.",
  },
  {
    id: "log-3",
    recordedAt: "2026-11-17T14:05:00.000Z",
    level: "spread",
    message: "Spread reached +0.94%. Still watching a single candidate.",
  },
  {
    id: "log-4",
    recordedAt: "2026-11-17T14:22:00.000Z",
    level: "ok",
    message: "Opened one CRYPTO→MOEX position at +1.25% for $50,000.",
  },
  {
    id: "log-5",
    recordedAt: "2026-11-17T14:48:00.000Z",
    level: "warn",
    message: "Spread compressed to +0.67%. Position stays open until 0.30%.",
  },
  {
    id: "log-6",
    recordedAt: "2026-11-17T15:16:00.000Z",
    level: "pnl",
    message: "Spread is +0.10%. Close rule is met. Dry-run would flatten the book.",
  },
];

export function quotesToSnapshots(rows: Quote[]) {
  return rows.flatMap((quote) => {
    const spread = calculateSpread(
      quote.cryptoBid,
      quote.cryptoAsk,
      quote.moexBid,
      quote.moexAsk,
    );
    if (!spread.valid) return [];
    return [{ ...quote, ...spread }];
  });
}

export function sampleDesk(): DeskPayload {
  return {
    source: "sample",
    warning: null,
    strategy: sampleStrategy,
    snapshots: quotesToSnapshots(quotes),
    position: samplePosition,
    activity: sampleActivity,
  };
}
