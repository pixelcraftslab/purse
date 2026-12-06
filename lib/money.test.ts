import { describe, expect, it } from "vitest";
import { readApiConfig } from "./quote";
import { fiatToUsd, isCurrency, makeMoneyFormatter } from "./money";
import { snapshot } from "./snapshot";

describe("fiatToUsd", () => {
  const rates = { usd: 100, eur: 80, jpy: 15000 };

  it("leaves USD alone and converts other codes with BTC-quoted rates", () => {
    expect(fiatToUsd(72, "USD", rates)).toBe(72);
    expect(fiatToUsd(80, "EUR", rates)).toBe(100);
    expect(fiatToUsd(15000, "jpy", rates)).toBe(100);
  });

  it("returns null when the rate is missing", () => {
    expect(fiatToUsd(10, "GBP", rates)).toBeNull();
    expect(fiatToUsd(Number.NaN, "USD", rates)).toBeNull();
  });

  it("formats a snapshot EUR rate as money without inventing a unit", () => {
    expect(isCurrency("EUR")).toBe(true);
    expect(isCurrency("XYZ")).toBe(false);
    const format = makeMoneyFormatter("EUR", snapshot.ratesBtc);
    expect(format).not.toBeNull();
    const usd = fiatToUsd(10, "EUR", snapshot.ratesBtc)!;
    expect(usd).toBeGreaterThan(10);
    expect(format!(usd)).toContain("10");
  });
});

describe("readApiConfig", () => {
  it("defaults to the demo host and can target the pro host for an analyst key", () => {
    expect(readApiConfig({} as NodeJS.ProcessEnv)).toBeNull();
    expect(readApiConfig({ COINGECKO_API_KEY: " demo-key " } as NodeJS.ProcessEnv)).toEqual({
      base: "https://api.coingecko.com/api/v3",
      header: "x-cg-demo-api-key",
      key: "demo-key",
    });
    expect(readApiConfig({ COINGECKO_API_KEY: "pro-key", COINGECKO_API_PLAN: "analyst" } as NodeJS.ProcessEnv)?.header).toBe(
      "x-cg-pro-api-key",
    );
  });
});
