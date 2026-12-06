import { SOL_MINT, USDC_MINT } from "./mints";
import type { Holding } from "./types";

export const JUP_MINT = "JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN";
export const BONK_MINT = "DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263";
export const SAUCE_MINT = "yqgQDPAS4R9bHZ99zjHiAyihEGy673eooZgApLppump";

export interface SampleCoin {
  mint: string;
  symbol: string;
  name: string;
  amount: number;
}

/**
 * Example balances for the demo purse. These are not a real wallet.
 * Prices and pools come from CoinGecko, live or from the saved snapshot.
 */
export const SAMPLE_COINS: SampleCoin[] = [
  { mint: SOL_MINT, symbol: "SOL", name: "Wrapped SOL", amount: 0.55 },
  { mint: USDC_MINT, symbol: "USDC", name: "USD Coin", amount: 25 },
  { mint: JUP_MINT, symbol: "JUP", name: "Jupiter", amount: 90 },
  { mint: BONK_MINT, symbol: "Bonk", name: "Bonk", amount: 12_000_000 },
  { mint: SAUCE_MINT, symbol: "Sauce", name: "Solantra", amount: 400_000_000 },
];

export const SAMPLE_HOLDINGS: Holding[] = SAMPLE_COINS.map((coin) => ({
  mint: coin.mint,
  amount: coin.amount,
}));

export interface Story {
  id: string;
  label: string;
  amount: number;
  currency: "USD";
  hint: string;
}

export const STORIES: Story[] = [
  { id: "dinner", label: "Dinner for two", amount: 72, currency: "USD", hint: "A normal night out" },
  { id: "coffee", label: "Coffee", amount: 6, currency: "USD", hint: "Small enough for pocket money" },
  { id: "phone", label: "A new phone", amount: 400, currency: "USD", hint: "More than the liquid coins" },
];
