export type Direction = "CRYPTO→MOEX" | "MOEX→CRYPTO" | "NO_ARB";

export type SpreadResult =
  | {
      valid: true;
      spreadA: number;
      spreadB: number;
      chosen: number;
      direction: Direction;
    }
  | { valid: false; reason: string };

export const DEFAULT_OPEN_PCT = 1;
export const DEFAULT_CLOSE_PCT = 0.3;
export const DEFAULT_VOLUME_USD = 50_000;
export const DEFAULT_ADJUSTMENT_RUB = 0.03;
export const MOEX_LOT_USD = 1_000;

export function calculateSpread(
  cryptoBid: number,
  cryptoAsk: number,
  moexBid: number,
  moexAsk: number,
): SpreadResult {
  if (
    ![cryptoBid, cryptoAsk, moexBid, moexAsk].every(
      (price) => Number.isFinite(price) && price > 0,
    )
  ) {
    return { valid: false, reason: "Enter four prices above zero." };
  }

  if (cryptoBid >= cryptoAsk || moexBid >= moexAsk) {
    return {
      valid: false,
      reason: "Each bid has to sit below its own ask. Crossed quotes are rejected.",
    };
  }

  const spreadA = (cryptoBid / moexAsk - 1) * 100;
  const spreadB = (moexBid / cryptoAsk - 1) * 100;

  if (spreadA > 0 && spreadA >= spreadB) {
    return {
      valid: true,
      spreadA,
      spreadB,
      chosen: spreadA,
      direction: "CRYPTO→MOEX",
    };
  }

  if (spreadB > 0) {
    return {
      valid: true,
      spreadA,
      spreadB,
      chosen: spreadB,
      direction: "MOEX→CRYPTO",
    };
  }

  return {
    valid: true,
    spreadA,
    spreadB,
    chosen: 0,
    direction: "NO_ARB",
  };
}

export function positionAction(
  chosen: number,
  positionOpen: boolean,
  openPct: number,
  closePct: number,
): string {
  if (!positionOpen && chosen >= openPct) {
    return "Open one position in the winning direction.";
  }
  if (positionOpen && chosen <= closePct) {
    return "Close the open position.";
  }
  if (!positionOpen) {
    return "Stay flat. The spread is still under the open level.";
  }
  return "Hold. The spread has not fallen to the close level.";
}

export function directionLabel(direction: Direction): string {
  if (direction === "CRYPTO→MOEX") return "Crypto toward MOEX";
  if (direction === "MOEX→CRYPTO") return "MOEX toward crypto";
  return "No arbitrage";
}

export function formatPct(value: number, digits = 2): string {
  const sign = value > 0 ? "+" : "";
  return `${sign}${value.toFixed(digits)}%`;
}

export function formatUsd(value: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(value);
}

export function formatQuote(value: number): string {
  return value.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

const chicagoTime = new Intl.DateTimeFormat("en-US", {
  timeZone: "America/Chicago",
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
});

const chicagoDay = new Intl.DateTimeFormat("en-US", {
  timeZone: "America/Chicago",
  month: "short",
  day: "numeric",
});

export function formatChicago(iso: string): string {
  const date = new Date(iso);
  return `${chicagoDay.format(date)}, ${chicagoTime.format(date)} CST`;
}
