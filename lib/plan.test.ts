import { describe, expect, it } from "vitest";
import { formatUsd } from "./format";
import { SOL_MINT, USDC_MINT } from "./mints";
import { buildPlan, narrate, spendableUsd } from "./plan";
import { SAMPLE_HOLDINGS } from "./sample";
import { snapshot } from "./snapshot";
import type { MarketCoin } from "./types";

const money = (usd: number) => `$${usd.toFixed(2)}`;

function coin(partial: Partial<MarketCoin> & Pick<MarketCoin, "mint" | "symbol">): MarketCoin {
  return {
    name: partial.symbol,
    decimals: 6,
    imageUrl: null,
    priceUsd: 1,
    totalReserveUsd: null,
    volume24hUsd: null,
    pool: null,
    ...partial,
  };
}

describe("spendableUsd", () => {
  it("treats a deep, busy pool as fully spendable when the bag is small", () => {
    const market = coin({
      mint: "mint-deep",
      symbol: "DEEP",
      priceUsd: 2,
      pool: {
        address: "pool",
        name: "DEEP / SOL",
        dex: "orca",
        reserveUsd: 1_000_000,
        volume24hUsd: 500_000,
        priceChange24hPct: 1,
      },
    });
    expect(spendableUsd(market, 20)).toBe(20);
  });

  it("caps a thin pool at a small slice of reserve and volume", () => {
    const market = coin({
      mint: "mint-thin",
      symbol: "THIN",
      priceUsd: 1,
      pool: {
        address: "pool",
        name: "THIN / SOL",
        dex: "pump-fun",
        reserveUsd: 1_000,
        volume24hUsd: 10_000,
        priceChange24hPct: -2,
      },
    });
    expect(spendableUsd(market, 100)).toBe(20);
  });

  it("does not treat a dead pool as spendable, even with a huge reserve", () => {
    const market = coin({
      mint: "mint-dead",
      symbol: "DEAD",
      priceUsd: 1,
      pool: {
        address: "pool",
        name: "DEAD / SOL",
        dex: "orca",
        reserveUsd: 5_000_000,
        volume24hUsd: 0,
        priceChange24hPct: 0,
      },
    });
    expect(spendableUsd(market, 100)).toBe(0);
  });

  it("quotes SOL from its own day volume, not a single odd pool", () => {
    const sol = coin({
      mint: SOL_MINT,
      symbol: "SOL",
      priceUsd: 100,
      volume24hUsd: 2_000_000_000,
      pool: {
        address: "pool",
        name: "ODD / SOL",
        dex: "orca",
        reserveUsd: 50_000,
        volume24hUsd: 3_000_000,
        priceChange24hPct: 0,
      },
    });
    const plan = buildPlan({
      targetUsd: 10,
      label: "snack",
      holdings: [{ mint: SOL_MINT, amount: 0.1 }],
      coins: [sol],
      formatMoney: money,
    });
    expect(plan.lines[0].reason).toContain("$2.0B");
    expect(plan.lines[0].poolNote).toBeNull();
    expect(plan.lines[0].reason).not.toContain("ODD");
  });

  it("lets SOL and USDC through when the day's volume is deep", () => {
    const sol = coin({
      mint: SOL_MINT,
      symbol: "SOL",
      priceUsd: 100,
      volume24hUsd: 2_000_000_000,
    });
    expect(spendableUsd(sol, 40)).toBe(40);
  });
});

describe("buildPlan", () => {
  it("spends stables before a larger alt, and skips a nibble of a thin coin", () => {
    const holdings = [
      { mint: USDC_MINT, amount: 10 },
      { mint: "mint-alt", amount: 100 },
      { mint: "mint-thin", amount: 100 },
    ];
    const coins = [
      coin({ mint: USDC_MINT, symbol: "USDC", priceUsd: 1, volume24hUsd: 50_000_000, totalReserveUsd: 20_000_000 }),
      coin({
        mint: "mint-alt",
        symbol: "ALT",
        priceUsd: 1,
        pool: { address: "a", name: "ALT / SOL", dex: "orca", reserveUsd: 2_000_000, volume24hUsd: 400_000, priceChange24hPct: 0 },
      }),
      coin({
        mint: "mint-thin",
        symbol: "THIN",
        priceUsd: 1,
        pool: { address: "b", name: "THIN / SOL", dex: "pump-fun", reserveUsd: 200, volume24hUsd: 40, priceChange24hPct: 30 },
      }),
    ];
    const plan = buildPlan({ targetUsd: 50, label: "rent share", holdings, coins, formatMoney: money });
    expect(plan.verdict).toBe("covered");
    expect(plan.lines.filter((line) => line.stance === "spend").map((line) => line.symbol)).toEqual(["USDC", "ALT"]);
    expect(plan.lines.find((line) => line.symbol === "THIN")?.stance).toBe("leave");
    expect(plan.lines.find((line) => line.symbol === "THIN")?.reason).toContain("Selling the bag would be the market");
    expect(plan.lines.find((line) => line.symbol === "THIN")?.priceNote).toContain("+30%");
  });

  it("rejects a zero target", () => {
    expect(() =>
      buildPlan({
        targetUsd: 0,
        label: "nothing",
        holdings: [],
        coins: [],
        formatMoney: money,
      }),
    ).toThrow(/greater than zero/);
  });
});

describe("sample purse stories", () => {
  const coins = snapshot.coins;

  function story(targetUsd: number, label: string) {
    return buildPlan({ targetUsd, label, holdings: SAMPLE_HOLDINGS, coins, formatMoney: money });
  }

  it("covers dinner without touching Bonk or the thin coin", () => {
    const plan = story(72, "Dinner for two");
    expect(plan.verdict).toBe("covered");
    expect(plan.coveredUsd).toBeCloseTo(72, 0);
    expect(plan.nominalUsd).toBeGreaterThan(plan.spendableUsd);
    expect(plan.lines.map((line) => [line.symbol, line.stance])).toEqual([
      ["USDC", "spend"],
      ["SOL", "spend"],
      ["JUP", "spend"],
      ["Bonk", "spare"],
      ["Sauce", "leave"],
    ]);
    const narration = narrate(plan);
    expect(narration.stamp).toBe("Covered");
    expect(narration.headline).toBe("Yes. Dinner for two is covered.");
    expect(narration.detail).toContain("Use USDC, SOL, and JUP.");
    expect(narration.detail).toContain("Keep Bonk for later.");
    expect(narration.detail).toContain("Leave Sauce alone.");
    expect(plan.lines.find((line) => line.symbol === "Sauce")?.poolNote).toContain("Pump.fun");
    expect(formatUsd(plan.lines.find((line) => line.symbol === "Sauce")?.valueUsd ?? 0)).toBeTruthy();
  });

  it("pays for coffee with USDC only", () => {
    const plan = story(6, "Coffee");
    expect(plan.verdict).toBe("covered");
    expect(plan.lines.filter((line) => line.stance === "spend").map((line) => line.symbol)).toEqual(["USDC"]);
    expect(narrate(plan).detail).toContain("Leave Sauce alone.");
  });

  it("comes up short for a phone and still will not sell the thin bag", () => {
    const plan = story(400, "A new phone");
    expect(plan.verdict).toBe("short");
    expect(plan.coveredUsd).toBeLessThan(150);
    expect(plan.coveredUsd).toBeGreaterThan(70);
    expect(plan.lines.find((line) => line.symbol === "Sauce")?.spendUsd).toBe(0);
    expect(narrate(plan).headline).toBe("Not quite. A new phone is short.");
  });
});
