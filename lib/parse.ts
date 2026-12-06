import type { MarketCoin, PoolQuote } from "./types";

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}

function num(value: unknown): number | null {
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  if (typeof value !== "string" || value.trim() === "") return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function str(value: unknown): string | null {
  return typeof value === "string" && value.trim() !== "" ? value : null;
}

interface RawPool {
  id: string;
  quote: PoolQuote;
  baseId: string | null;
  quoteId: string | null;
}

function parsePool(entry: unknown): RawPool | null {
  const record = asRecord(entry);
  if (!record || record.type !== "pool") return null;
  const id = str(record.id);
  const attributes = asRecord(record.attributes);
  if (!id || !attributes) return null;
  const relationships = asRecord(record.relationships);
  const dex = str(asRecord(asRecord(relationships?.dex)?.data)?.id);
  const baseId = str(asRecord(asRecord(relationships?.base_token)?.data)?.id);
  const quoteId = str(asRecord(asRecord(relationships?.quote_token)?.data)?.id);
  const volume = asRecord(attributes.volume_usd);
  const change = asRecord(attributes.price_change_percentage);
  const address = str(attributes.address) ?? id.split("_").slice(1).join("_");
  return {
    id,
    baseId,
    quoteId,
    quote: {
      address,
      name: str(attributes.name) ?? "Pool",
      dex,
      reserveUsd: num(attributes.reserve_in_usd),
      volume24hUsd: num(volume?.h24),
      priceChange24hPct: num(change?.h24),
    },
  };
}

function tokenMatches(mint: string, pool: RawPool): boolean {
  const id = `solana_${mint}`;
  return pool.baseId === id || pool.quoteId === id || pool.baseId?.endsWith(`_${mint}`) === true || pool.quoteId?.endsWith(`_${mint}`) === true;
}

function parseToken(entry: unknown, pools: Map<string, RawPool>): MarketCoin | null {
  const record = asRecord(entry);
  if (!record) return null;
  const attributes = asRecord(record.attributes);
  if (!attributes) return null;
  const mint = str(attributes.address);
  if (!mint) return null;
  const relationships = asRecord(record.relationships);
  const top = asRecord(relationships?.top_pools);
  const refs = Array.isArray(top?.data) ? top.data : [];
  let pool: PoolQuote | null = null;
  for (const ref of refs) {
    const id = str(asRecord(ref)?.id);
    if (!id) continue;
    const match = pools.get(id);
    if (match && tokenMatches(mint, match)) {
      pool = match.quote;
      break;
    }
  }
  const volume = asRecord(attributes.volume_usd);
  const price = num(attributes.price_usd);
  return {
    mint,
    symbol: str(attributes.symbol) ?? "TOKEN",
    name: str(attributes.name) ?? "Token",
    decimals: num(attributes.decimals) ?? 0,
    imageUrl: str(attributes.image_url),
    priceUsd: price != null && price > 0 ? price : null,
    totalReserveUsd: num(attributes.total_reserve_in_usd),
    volume24hUsd: num(volume?.h24),
    pool,
  };
}

/** Accepts a CoinGecko onchain token payload, single or multi, with include=top_pools. */
export function parseTokenPayload(payload: unknown): MarketCoin[] {
  const root = asRecord(payload);
  if (!root) return [];
  const included = new Map<string, RawPool>();
  if (Array.isArray(root.included)) {
    for (const entry of root.included) {
      const pool = parsePool(entry);
      if (pool) included.set(pool.id, pool);
    }
  }
  const data = root.data;
  const entries = Array.isArray(data) ? data : data ? [data] : [];
  const coins: MarketCoin[] = [];
  for (const entry of entries) {
    const coin = parseToken(entry, included);
    if (coin) coins.push(coin);
  }
  return coins;
}

export function parseExchangeRates(payload: unknown): Record<string, number> {
  const root = asRecord(payload);
  const rates = asRecord(root?.rates);
  if (!rates) return {};
  const out: Record<string, number> = {};
  for (const [code, entry] of Object.entries(rates)) {
    const value = num(asRecord(entry)?.value ?? entry);
    if (value != null && value > 0) out[code.toLowerCase()] = value;
  }
  return out;
}
