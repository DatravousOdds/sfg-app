import type { Direction } from "@/lib/spread";

export type DataSource = "supabase" | "sample";

export type Strategy = {
  spreadOpenPct: number;
  spreadClosePct: number;
  volumeUsd: number;
  priceAdjustmentRub: number;
  moexLotUsd: number;
  cryptoSymbol: string;
  moexSymbol: string;
  orderTimeoutSec: number;
  positionTimeoutSec: number;
  maxPositions: number;
  maxDrawdownPct: number;
  minBalanceReserve: number;
  moexMain: string;
  moexClearing: string;
  moexEvening: string;
  cryptoHours: string;
  updateIntervalSec: number;
  highSpreadAlert: number;
  lowExecutionSec: number;
  positionStuckSec: number;
};

export type Quote = {
  id: string;
  recordedAt: string;
  cryptoBid: number;
  cryptoAsk: number;
  moexBid: number;
  moexAsk: number;
};

export type Snapshot = Quote & {
  spreadA: number;
  spreadB: number;
  chosen: number;
  direction: Direction;
};

export type Position = {
  open: boolean;
  direction: Direction | null;
  openedAt: string | null;
  volumeUsd: number | null;
  entrySpread: number | null;
};

export type LogLevel = "start" | "spread" | "ok" | "warn" | "error" | "pnl" | "stop";

export type Activity = {
  id: string;
  recordedAt: string;
  level: LogLevel;
  message: string;
};

export type DeskPayload = {
  source: DataSource;
  warning: string | null;
  strategy: Strategy;
  snapshots: Snapshot[];
  position: Position;
  activity: Activity[];
};
