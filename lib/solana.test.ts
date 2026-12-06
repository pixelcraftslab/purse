import { describe, expect, it } from "vitest";
import { SOL_MINT, USDC_MINT, USDT_MINT } from "./mints";
import { holdingsFromRpc, isSolanaAddress, selectHoldings } from "./solana";

describe("isSolanaAddress", () => {
  it("accepts real mints and rejects junk", () => {
    expect(isSolanaAddress(SOL_MINT)).toBe(true);
    expect(isSolanaAddress(USDC_MINT)).toBe(true);
    expect(isSolanaAddress("not-an-address")).toBe(false);
    expect(isSolanaAddress(`${SOL_MINT}x`)).toBe(false);
    expect(isSolanaAddress("")).toBe(false);
  });
});

describe("holdingsFromRpc", () => {
  it("adds native SOL, skips NFTs and empty accounts, and falls back when uiAmount is null", () => {
    const holdings = holdingsFromRpc({
      lamports: 550_000_000,
      tokenAccounts: [
        {
          result: {
            value: [
              {
                account: {
                  data: {
                    parsed: {
                      info: {
                        mint: USDC_MINT,
                        tokenAmount: { amount: "25000000", decimals: 6, uiAmount: 25 },
                      },
                    },
                  },
                },
              },
              {
                account: {
                  data: {
                    parsed: {
                      info: {
                        mint: "NftMint11111111111111111111111111111111111",
                        tokenAmount: { amount: "1", decimals: 0, uiAmount: 1 },
                      },
                    },
                  },
                },
              },
              {
                account: {
                  data: {
                    parsed: {
                      info: {
                        mint: USDT_MINT,
                        tokenAmount: { amount: "0", decimals: 6, uiAmount: 0 },
                      },
                    },
                  },
                },
              },
              {
                account: {
                  data: {
                    parsed: {
                      info: {
                        mint: "RawMint11111111111111111111111111111111111",
                        tokenAmount: { amount: "1500000", decimals: 6, uiAmount: null },
                      },
                    },
                  },
                },
              },
            ],
          },
        },
      ],
    });
    expect(holdings.map((holding) => [holding.mint, holding.amount])).toEqual([
      [SOL_MINT, 0.55],
      [USDC_MINT, 25],
      ["RawMint11111111111111111111111111111111111", 1.5],
    ]);
  });
});

describe("selectHoldings", () => {
  it("keeps SOL and dollar tokens, then the largest other balances, up to the cap", () => {
    const others = Array.from({ length: 14 }, (_, index) => ({
      mint: `Mint${index}111111111111111111111111111111111`,
      amount: index + 1,
      decimals: 6,
    }));
    const selected = selectHoldings(
      [
        { mint: SOL_MINT, amount: 0.2, decimals: 9 },
        { mint: USDC_MINT, amount: 4, decimals: 6 },
        ...others,
      ],
      12,
    );
    expect(selected).toHaveLength(12);
    expect(selected[0].mint).toBe(SOL_MINT);
    expect(selected[1].mint).toBe(USDC_MINT);
    expect(selected[2].amount).toBe(14);
    expect(selected.at(-1)?.amount).toBe(5);
  });
});
