import { createClient } from "@supabase/supabase-js";
import { connection } from "next/server";
import { calculateSpread } from "@/lib/spread";
import { sampleDesk, sampleStrategy } from "@/lib/sample-desk";
import type { Direction as SpreadDirection } from "@/lib/spread";
import type {
  Activity,
  DeskPayload,
  LogLevel,
  Position,
  Snapshot,
  Strategy,
} from "@/lib/types";

const SAMPLE_WARNING =
  "Supabase is not connected. Settings are the simplified config, and the tape is an illustration of those rules from the morning of November 17, 2026.";

const READ_WARNING =
  "Supabase could not be read, so the desk is showing the sample session instead.";

function emptyPosition(): Position {
  return {
    open: false,
    direction: null,
    openedAt: null,
    volumeUsd: null,
    entrySpread: null,
  };
}

function isDirection(value: unknown): value is SpreadDirection {
  return value === "CRYPTO→MOEX" || value === "MOEX→CRYPTO" || value === "NO_ARB";
}

function isLevel(value: unknown): value is LogLevel {
  return (
    value === "start" ||
    value === "spread" ||
    value === "ok" ||
    value === "warn" ||
    value === "error" ||
    value === "pnl" ||
    value === "stop"
  );
}

function num(value: unknown, fallback = 0): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

function text(value: unknown, fallback: string): string {
  return typeof value === "string" && value.length > 0 ? value : fallback;
}

function mapStrategy(row: Record<string, unknown> | null): Strategy {
  if (!row) return sampleStrategy;
  return {
    spreadOpenPct: num(row.spread_open_pct, sampleStrategy.spreadOpenPct),
    spreadClosePct: num(row.spread_close_pct, sampleStrategy.spreadClosePct),
    volumeUsd: num(row.volume_usd, sampleStrategy.volumeUsd),
    priceAdjustmentRub: num(row.price_adjustment_rub, sampleStrategy.priceAdjustmentRub),
    moexLotUsd: num(row.moex_lot_usd, sampleStrategy.moexLotUsd),
    cryptoSymbol: text(row.crypto_symbol, sampleStrategy.cryptoSymbol),
    moexSymbol: text(row.moex_symbol, sampleStrategy.moexSymbol),
    orderTimeoutSec: num(row.order_timeout_sec, sampleStrategy.orderTimeoutSec),
    positionTimeoutSec: num(row.position_timeout_sec, sampleStrategy.positionTimeoutSec),
    maxPositions: num(row.max_positions, sampleStrategy.maxPositions),
    maxDrawdownPct: num(row.max_drawdown_pct, sampleStrategy.maxDrawdownPct),
    minBalanceReserve: num(row.min_balance_reserve, sampleStrategy.minBalanceReserve),
    moexMain: text(row.moex_main, sampleStrategy.moexMain),
    moexClearing: text(row.moex_clearing, sampleStrategy.moexClearing),
    moexEvening: text(row.moex_evening, sampleStrategy.moexEvening),
    cryptoHours: text(row.crypto_hours, sampleStrategy.cryptoHours),
    updateIntervalSec: num(row.update_interval_sec, sampleStrategy.updateIntervalSec),
    highSpreadAlert: num(row.high_spread_alert, sampleStrategy.highSpreadAlert),
    lowExecutionSec: num(row.low_execution_sec, sampleStrategy.lowExecutionSec),
    positionStuckSec: num(row.position_stuck_sec, sampleStrategy.positionStuckSec),
  };
}

function mapSnapshots(rows: Record<string, unknown>[]): Snapshot[] {
  return rows.flatMap((row) => {
    const cryptoBid = num(row.crypto_bid, NaN);
    const cryptoAsk = num(row.crypto_ask, NaN);
    const moexBid = num(row.moex_bid, NaN);
    const moexAsk = num(row.moex_ask, NaN);
    const spread = calculateSpread(cryptoBid, cryptoAsk, moexBid, moexAsk);
    if (!spread.valid) return [];
    const recordedAt = typeof row.recorded_at === "string" ? row.recorded_at : "";
    if (!recordedAt) return [];
    return [
      {
        id: String(row.id ?? recordedAt),
        recordedAt,
        cryptoBid,
        cryptoAsk,
        moexBid,
        moexAsk,
        spreadA: spread.spreadA,
        spreadB: spread.spreadB,
        chosen: spread.chosen,
        direction: spread.direction,
      },
    ];
  });
}

function mapPosition(row: Record<string, unknown> | null): Position {
  if (!row) return emptyPosition();
  const direction = isDirection(row.direction) ? row.direction : null;
  return {
    open: row.is_open === true,
    direction,
    openedAt: typeof row.opened_at === "string" ? row.opened_at : null,
    volumeUsd: typeof row.volume_usd === "number" ? row.volume_usd : null,
    entrySpread: typeof row.entry_spread === "number" ? row.entry_spread : null,
  };
}

function mapActivity(rows: Record<string, unknown>[]): Activity[] {
  return rows.flatMap((row) => {
    if (typeof row.message !== "string" || typeof row.recorded_at !== "string") return [];
    if (!isLevel(row.level)) return [];
    return [
      {
        id: String(row.id ?? row.recorded_at),
        recordedAt: row.recorded_at,
        level: row.level,
        message: row.message,
      },
    ];
  });
}

export async function loadDesk(): Promise<DeskPayload> {
  await connection();

  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_ANON_KEY;
  if (!url || !key) {
    return { ...sampleDesk(), warning: SAMPLE_WARNING };
  }

  try {
    const supabase = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const [settings, snaps, positions, logs] = await Promise.all([
      supabase.from("strategy_settings").select("*").limit(1).maybeSingle(),
      supabase
        .from("spread_snapshots")
        .select("*")
        .order("recorded_at", { ascending: false })
        .limit(24),
      supabase
        .from("positions")
        .select("*")
        .order("opened_at", { ascending: false })
        .limit(1)
        .maybeSingle(),
      supabase
        .from("activity_log")
        .select("*")
        .order("recorded_at", { ascending: false })
        .limit(20),
    ]);

    if (settings.error || snaps.error || positions.error || logs.error) {
      return { ...sampleDesk(), warning: READ_WARNING };
    }

    const snapshots = mapSnapshots((snaps.data ?? []) as Record<string, unknown>[]);
    const activity = mapActivity((logs.data ?? []) as Record<string, unknown>[]);
    const strategy = mapStrategy((settings.data ?? null) as Record<string, unknown> | null);
    const position = mapPosition((positions.data ?? null) as Record<string, unknown> | null);
    const hasRows = Boolean(settings.data) || snapshots.length > 0 || Boolean(positions.data) || activity.length > 0;

    if (!hasRows) {
      return {
        source: "supabase",
        warning: "Supabase is connected and the desk tables are empty.",
        strategy,
        snapshots: [],
        position: emptyPosition(),
        activity: [],
      };
    }

    return {
      source: "supabase",
      warning: null,
      strategy,
      snapshots,
      position,
      activity,
    };
  } catch {
    return { ...sampleDesk(), warning: READ_WARNING };
  }
}
