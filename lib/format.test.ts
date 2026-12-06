import { describe, expect, it } from "vitest";
import { dexLabel, formatTinyPrice, formatTokenAmount, formatUsd, joinNames } from "./format";

describe("formatters", () => {
  it("formats token amounts, USD depth, and tiny prices", () => {
    expect(formatTokenAmount(0.55)).toBe("0.55");
    expect(formatTokenAmount(12_000_000)).toBe("12,000,000");
    expect(formatUsd(211)).toBe("$211");
    expect(formatUsd(1_351_984)).toBe("$1.4M");
    expect(formatUsd(2_110_000_000)).toBe("$2.1B");
    expect(formatTinyPrice(0.000000264)).toBe("$0.000000264");
    expect(dexLabel("pump-fun")).toBe("Pump.fun");
    expect(joinNames(["USDC", "SOL", "JUP"])).toBe("USDC, SOL, and JUP");
  });
});
