export const SOL_MINT = "So11111111111111111111111111111111111111112";
export const USDC_MINT = "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v";
export const USDT_MINT = "Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB";

export const STABLE_MINTS = new Set([USDC_MINT, USDT_MINT]);

export const CURRENCIES = ["USD", "EUR", "GBP", "JPY", "CAD", "AUD", "SGD", "PHP"] as const;

export type CurrencyCode = (typeof CURRENCIES)[number];

export function isStableMint(mint: string): boolean {
  return STABLE_MINTS.has(mint);
}

export function isSolMint(mint: string): boolean {
  return mint === SOL_MINT;
}

export function isCoreMint(mint: string): boolean {
  return isSolMint(mint) || isStableMint(mint);
}
