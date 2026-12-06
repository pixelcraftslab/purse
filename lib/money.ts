import { CURRENCIES, type CurrencyCode } from "./mints";

export function isCurrency(value: string): value is CurrencyCode {
  return (CURRENCIES as readonly string[]).includes(value);
}

/**
 * CoinGecko /exchange_rates values are quoted against BTC.
 * USD amount = fiat amount * (usd rate / fiat rate).
 */
export function fiatToUsd(
  amount: number,
  currency: string,
  ratesBtc: Record<string, number>,
): number | null {
  if (!Number.isFinite(amount)) return null;
  const code = currency.toLowerCase();
  if (code === "usd") return amount;
  const usd = ratesBtc.usd;
  const fiat = ratesBtc[code];
  if (!Number.isFinite(usd) || !Number.isFinite(fiat) || fiat === 0 || usd === 0) return null;
  return amount * (usd / fiat);
}

export function usdPerFiat(currency: string, ratesBtc: Record<string, number>): number | null {
  const one = fiatToUsd(1, currency, ratesBtc);
  return one;
}

export function makeMoneyFormatter(currency: string, ratesBtc: Record<string, number>): ((usd: number) => string) | null {
  const perFiat = usdPerFiat(currency, ratesBtc);
  if (perFiat == null || perFiat === 0) return null;
  const digits = currency.toUpperCase() === "JPY" ? 0 : 2;
  const nf = new Intl.NumberFormat("en", {
    style: "currency",
    currency: currency.toUpperCase(),
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
  return (usd: number) => nf.format(usd / perFiat);
}
