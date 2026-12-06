export function formatTokenAmount(amount: number): string {
  if (!Number.isFinite(amount) || amount === 0) return "0";
  const abs = Math.abs(amount);
  if (abs >= 1000) {
    return amount.toLocaleString("en", { maximumFractionDigits: 0 });
  }
  if (abs >= 1) {
    return amount.toLocaleString("en", { maximumFractionDigits: 2 });
  }
  return amount.toLocaleString("en", { maximumSignificantDigits: 3 });
}

export function formatUsd(amount: number): string {
  if (!Number.isFinite(amount)) return "—";
  const sign = amount < 0 ? "-" : "";
  const abs = Math.abs(amount);
  if (abs >= 1_000_000_000) return `${sign}$${(abs / 1_000_000_000).toFixed(1)}B`;
  if (abs >= 1_000_000) return `${sign}$${(abs / 1_000_000).toFixed(1)}M`;
  if (abs >= 10_000) return `${sign}$${Math.round(abs / 1000)}k`;
  if (abs >= 1_000) return `${sign}$${(abs / 1000).toFixed(1)}k`;
  if (abs >= 1) return `${sign}$${abs.toFixed(0)}`;
  return `${sign}$${abs.toFixed(2)}`;
}

export function formatTinyPrice(amount: number): string {
  if (!Number.isFinite(amount)) return "—";
  const abs = Math.abs(amount);
  if (abs >= 1) return `$${amount.toLocaleString("en", { maximumFractionDigits: 2 })}`;
  if (abs >= 0.01) return `$${amount.toLocaleString("en", { maximumFractionDigits: 4 })}`;
  const fixed = amount.toFixed(12).replace(/0+$/, "").replace(/\.$/, "");
  return `$${fixed}`;
}

export function formatPercent(amount: number): string {
  if (!Number.isFinite(amount)) return "—";
  const rounded = Math.round(amount * 10) / 10;
  const body = Number.isInteger(rounded) ? rounded.toFixed(0) : rounded.toFixed(1);
  return `${rounded > 0 ? "+" : ""}${body}%`;
}

export function joinNames(names: string[]): string {
  const list = names.filter(Boolean);
  if (list.length === 0) return "";
  if (list.length === 1) return list[0];
  if (list.length === 2) return `${list[0]} and ${list[1]}`;
  return `${list.slice(0, -1).join(", ")}, and ${list[list.length - 1]}`;
}

const DEX_LABELS: Record<string, string> = {
  "pump-fun": "Pump.fun",
  pumpswap: "PumpSwap",
  raydium: "Raydium",
  "raydium-clmm": "Raydium",
  orca: "Orca",
  meteora: "Meteora",
  "meteora-damm": "Meteora",
};

export function dexLabel(dex: string | null): string | null {
  if (!dex) return null;
  return DEX_LABELS[dex] ?? dex.replace(/-/g, " ");
}
