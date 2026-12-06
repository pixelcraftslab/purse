import { describe, expect, it } from "vitest";
import { parseExchangeRates, parseTokenPayload } from "./parse";

const sauce = {
  data: {
    id: "solana_sauce",
    type: "token",
    attributes: {
      address: "SauceMint",
      name: "Solantra",
      symbol: "Sauce",
      decimals: 6,
      image_url: "https://example.com/sauce.png",
      price_usd: "0.000000264",
      total_reserve_in_usd: "400",
      volume_usd: { h24: null },
    },
    relationships: {
      top_pools: { data: [{ id: "solana_pool", type: "pool" }] },
    },
  },
  included: [
    {
      id: "solana_pool",
      type: "pool",
      attributes: {
        address: "PoolAddr",
        name: "Sauce / SOL",
        reserve_in_usd: "211.08",
        volume_usd: { h24: "25.65" },
        price_change_percentage: { h24: "-18.5" },
      },
      relationships: {
        base_token: { data: { id: "solana_SauceMint", type: "token" } },
        quote_token: { data: { id: "solana_So11111111111111111111111111111111111111112", type: "token" } },
        dex: { data: { id: "pump-fun", type: "dex" } },
      },
    },
  ],
};

describe("parseTokenPayload", () => {
  it("reads a single onchain token and its top pool", () => {
    const [coin] = parseTokenPayload(sauce);
    expect(coin.symbol).toBe("Sauce");
    expect(coin.priceUsd).toBeCloseTo(0.000000264, 10);
    expect(coin.pool?.reserveUsd).toBeCloseTo(211.08, 2);
    expect(coin.pool?.volume24hUsd).toBeCloseTo(25.65, 2);
    expect(coin.pool?.dex).toBe("pump-fun");
    expect(coin.pool?.priceChange24hPct).toBeCloseTo(-18.5, 2);
    expect(coin.volume24hUsd).toBeNull();
  });

  it("reads a multi payload and ignores a pool that is not included", () => {
    const coins = parseTokenPayload({
      data: [
        {
          type: "token",
          attributes: { address: "MintA", symbol: "A", name: "A", decimals: 6, price_usd: "2" },
          relationships: { top_pools: { data: [{ id: "missing", type: "pool" }] } },
        },
      ],
      included: [],
    });
    expect(coins).toHaveLength(1);
    expect(coins[0].priceUsd).toBe(2);
    expect(coins[0].pool).toBeNull();
  });

  it("drops a zero price", () => {
    const [coin] = parseTokenPayload({
      data: { attributes: { address: "MintB", symbol: "B", name: "B", price_usd: "0" } },
    });
    expect(coin.priceUsd).toBeNull();
  });
});

describe("parseExchangeRates", () => {
  it("keeps positive BTC-quoted rates and ignores the display name", () => {
    const rates = parseExchangeRates({
      rates: {
        usd: { name: "ignored", value: 100, type: "fiat" },
        eur: { value: "80" },
        bad: { value: "nope" },
      },
    });
    expect(rates).toEqual({ usd: 100, eur: 80 });
  });
});
