export type Stance = "spend" | "spare" | "leave";

export type Verdict = "covered" | "short" | "none";

export type DataSource = "live" | "snapshot" | "mixed";

export interface PoolQuote {
  address: string;
  name: string;
  dex: string | null;
  reserveUsd: number | null;
  volume24hUsd: number | null;
  priceChange24hPct: number | null;
}

export interface MarketCoin {
  mint: string;
  symbol: string;
  name: string;
  decimals: number;
  imageUrl: string | null;
  priceUsd: number | null;
  totalReserveUsd: number | null;
  volume24hUsd: number | null;
  pool: PoolQuote | null;
}

export interface Holding {
  mint: string;
  amount: number;
}

export interface PlanLine {
  mint: string;
  symbol: string;
  name: string;
  imageUrl: string | null;
  amount: number;
  priceUsd: number | null;
  valueUsd: number;
  spendableUsd: number;
  spendUsd: number;
  spendAmount: number;
  stance: Stance;
  partial: boolean;
  reason: string;
  poolNote: string | null;
  priceNote: string | null;
}

export interface Plan {
  targetUsd: number;
  label: string;
  nominalUsd: number;
  spendableUsd: number;
  coveredUsd: number;
  verdict: Verdict;
  lines: PlanLine[];
}

export interface Narration {
  headline: string;
  detail: string;
  stamp: "Covered" | "Short" | "Not yet";
}

export interface PlanFigures {
  target: string;
  nominal: string;
  spendable: string;
  covered: string;
}

export interface PlanResponse {
  source: DataSource;
  asOf: string;
  currency: string;
  headline: string;
  detail: string;
  stamp: Narration["stamp"];
  figures: PlanFigures;
  spendableShare: number;
  lines: PresentedLine[];
  disclaimer: string;
}

export interface PresentedLine {
  mint: string;
  symbol: string;
  name: string;
  imageUrl: string | null;
  stance: Stance;
  partial: boolean;
  amountLabel: string;
  spendLabel: string | null;
  reason: string;
  poolNote: string | null;
  priceNote: string | null;
}

export const DISCLAIMER =
  "Purse only reads balances and checks pool depth. It never asks you to sign, and it does not move coins. Depth is a guide, not a guaranteed sale price.";
