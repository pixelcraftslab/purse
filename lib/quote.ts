import { parseExchangeRates, parseTokenPayload } from "./parse";
import { snapshot, snapshotCoin } from "./snapshot";
import type { DataSource, MarketCoin } from "./types";

interface ApiConfig {
  base: string;
  header: string;
  key: string;
}

const COIN_TTL_MS = 60_000;
const coinCache = new Map<string, { at: number; coin: MarketCoin }>();
let rateCache: { at: number; rates: Record<string, number> } | null = null;

export function readApiConfig(env: NodeJS.ProcessEnv = process.env): ApiConfig | null {
  const key = env.COINGECKO_API_KEY?.trim();
  if (!key) return null;
  const plan = (env.COINGECKO_API_PLAN ?? "demo").trim().toLowerCase();
  if (plan === "pro" || plan === "analyst") {
    return {
      base: "https://pro-api.coingecko.com/api/v3",
      header: "x-cg-pro-api-key",
      key,
    };
  }
  return {
    base: "https://api.coingecko.com/api/v3",
    header: "x-cg-demo-api-key",
    key,
  };
}

async function fetchJson(url: string, headers: Record<string, string>): Promise<unknown | null> {
  try {
    const response = await fetch(url, {
      headers: { accept: "application/json", ...headers },
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) return null;
    return await response.json();
  } catch {
    return null;
  }
}

async function fetchCoin(mint: string, config: ApiConfig | null): Promise<MarketCoin | null> {
  const hit = coinCache.get(mint);
  if (hit && Date.now() - hit.at < COIN_TTL_MS) return hit.coin;
  const url = config
    ? `${config.base}/onchain/networks/solana/tokens/${encodeURIComponent(mint)}?include=top_pools`
    : `https://api.geckoterminal.com/api/v2/networks/solana/tokens/${encodeURIComponent(mint)}?include=top_pools`;
  const headers: Record<string, string> = {};
  if (config) headers[config.header] = config.key;
  const payload = await fetchJson(url, headers);
  const coin = payload ? parseTokenPayload(payload)[0] ?? null : null;
  if (!coin || coin.mint !== mint) return null;
  coinCache.set(mint, { at: Date.now(), coin });
  return coin;
}

async function fetchRates(config: ApiConfig): Promise<Record<string, number> | null> {
  if (rateCache && Date.now() - rateCache.at < COIN_TTL_MS) return rateCache.rates;
  const payload = await fetchJson(`${config.base}/exchange_rates`, { [config.header]: config.key });
  const rates = payload ? parseExchangeRates(payload) : null;
  if (!rates?.usd) return null;
  rateCache = { at: Date.now(), rates };
  return rates;
}

export interface Quote {
  coins: MarketCoin[];
  rates: Record<string, number>;
  source: DataSource;
  asOf: string;
}

const KEYLESS_LIMIT = 4;

export async function quoteMarkets(mints: string[]): Promise<Quote> {
  const unique = [...new Set(mints.filter(Boolean))];
  const config = readApiConfig();
  if (!config && unique.every((mint) => snapshotCoin(mint))) {
    return {
      coins: unique.map((mint) => snapshotCoin(mint)!),
      rates: { ...snapshot.ratesBtc },
      source: "snapshot",
      asOf: snapshot.fetchedAt,
    };
  }

  const toFetch = config ? unique : unique.filter((mint) => !snapshotCoin(mint)).slice(0, KEYLESS_LIMIT);
  const live = new Map<string, MarketCoin>();
  await Promise.all(
    toFetch.map(async (mint) => {
      const coin = await fetchCoin(mint, config);
      if (coin) live.set(mint, coin);
    }),
  );

  let snapCount = 0;
  const coins: MarketCoin[] = [];
  for (const mint of unique) {
    const fresh = live.get(mint);
    if (fresh) {
      coins.push(fresh);
      continue;
    }
    const saved = snapshotCoin(mint);
    if (saved) {
      coins.push(saved);
      snapCount += 1;
    }
  }

  let ratesLive = false;
  let rates = { ...snapshot.ratesBtc };
  if (config) {
    const freshRates = await fetchRates(config);
    if (freshRates) {
      rates = freshRates;
      ratesLive = true;
    }
  }

  const liveCount = live.size;
  const missing = unique.length - coins.length;
  let source: DataSource;
  if (liveCount > 0 && (snapCount > 0 || missing > 0 || !ratesLive)) source = "mixed";
  else if (liveCount > 0) source = "live";
  else source = "snapshot";

  return {
    coins,
    rates,
    source,
    asOf: source === "snapshot" ? snapshot.fetchedAt : new Date().toISOString(),
  };
}
