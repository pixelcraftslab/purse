import raw from "../data/snapshot.json";
import type { MarketCoin } from "./types";

export interface SnapshotFile {
  fetchedAt: string;
  note: string;
  ratesBtc: Record<string, number>;
  coins: MarketCoin[];
}

export const snapshot = raw as SnapshotFile;

export function snapshotCoin(mint: string): MarketCoin | null {
  return snapshot.coins.find((coin) => coin.mint === mint) ?? null;
}
