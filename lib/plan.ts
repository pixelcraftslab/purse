import { dexLabel, formatPercent, formatTokenAmount, formatUsd, joinNames } from "./format";
import { isCoreMint, isSolMint, isStableMint } from "./mints";
import type { Holding, MarketCoin, Narration, Plan, PlanFigures, PlanLine, Stance } from "./types";

/** Share of pool reserve we treat as sellable without becoming the market. */
export const IMPACT_FRACTION = 0.02;
/** Share of one day's volume we treat as sellable. */
export const VOLUME_FRACTION = 0.5;
const DUST_USD = 1;
const NIBBLE_USD = 10;
const NIBBLE_SHARE = 0.15;

export interface BuildPlanInput {
  targetUsd: number;
  label: string;
  holdings: Holding[];
  coins: MarketCoin[];
  formatMoney: (usd: number) => string;
}

function finite(value: number | null | undefined): number | null {
  if (value == null || !Number.isFinite(value)) return null;
  return value;
}

function reserveOf(coin: MarketCoin): number | null {
  return finite(coin.pool?.reserveUsd) ?? finite(coin.totalReserveUsd);
}

function volumeOf(coin: MarketCoin): number | null {
  // SOL and dollar tokens trade across many pools. One pool's volume understates them.
  if (isCoreMint(coin.mint)) return finite(coin.volume24hUsd) ?? finite(coin.pool?.volume24hUsd);
  return finite(coin.pool?.volume24hUsd) ?? finite(coin.volume24hUsd);
}

export function spendableUsd(coin: MarketCoin, valueUsd: number): number {
  if (valueUsd < DUST_USD || coin.priceUsd == null || coin.priceUsd <= 0) return 0;
  if (isCoreMint(coin.mint)) {
    const volume = volumeOf(coin) ?? 0;
    const reserve = reserveOf(coin) ?? 0;
    if (volume >= 1_000_000 || reserve >= 10_000_000) return valueUsd;
  }
  const reserve = reserveOf(coin);
  const volume = volumeOf(coin);
  if (reserve == null || reserve <= 0) return 0;
  if (volume == null || volume <= 0) return 0;
  const cap = Math.min(reserve * IMPACT_FRACTION, volume * VOLUME_FRACTION);
  return Math.max(0, Math.min(valueUsd, cap));
}

function priority(mint: string): number {
  if (isStableMint(mint)) return 0;
  if (isSolMint(mint)) return 1;
  return 2;
}

function poolNote(coin: MarketCoin): string | null {
  if (isCoreMint(coin.mint) || !coin.pool) return null;
  const dex = dexLabel(coin.pool.dex);
  const reserve = finite(coin.pool.reserveUsd);
  const volume = finite(coin.pool.volume24hUsd);
  const where = dex ? `${coin.pool.name} on ${dex}` : coin.pool.name;
  const depth = reserve != null ? `${formatUsd(reserve)} USD in the pool` : "an unknown pool size";
  const traded = volume != null ? `${formatUsd(volume)} USD traded in a day` : "little reported volume";
  return `${where}. About ${depth}, and about ${traded}.`;
}

function priceNote(coin: MarketCoin): string | null {
  const change = finite(coin.pool?.priceChange24hPct);
  if (change == null || Math.abs(change) < 15) return null;
  return `The price moved ${formatPercent(change)} in a day, so the amount you get can shift.`;
}

function leaveReason(coin: MarketCoin, valueUsd: number, formatMoney: (usd: number) => string): string {
  if (coin.priceUsd == null) {
    return "No CoinGecko price came back, so this coin stays out of the plan.";
  }
  if (valueUsd < DUST_USD) return "Too small to matter for this purchase.";
  const reserve = reserveOf(coin);
  const volume = volumeOf(coin);
  if (reserve == null || volume == null || volume <= 0) {
    return "Almost nothing traded in the last day, so Purse will not count it.";
  }
  return `Leave it alone. On paper it is about ${formatMoney(valueUsd)}, but the best pool only has about ${formatUsd(reserve)} USD in it and about ${formatUsd(volume)} USD traded in a day. Selling the bag would be the market.`;
}

function spendReason(
  coin: MarketCoin,
  amount: number,
  valueUsd: number,
  spendUsd: number,
  spendAmount: number,
  formatMoney: (usd: number) => string,
): string {
  const bag = `${formatTokenAmount(spendAmount)} ${coin.symbol}`;
  const money = formatMoney(spendUsd);
  const capped = spendableUsd(coin, valueUsd) < valueUsd - 0.5;
  if (capped) {
    return `Use ${bag} (about ${money}), not the whole ${formatTokenAmount(amount)}. More than that would be a big slice of the pool.`;
  }
  if (spendUsd < valueUsd - 0.5) {
    return `Use ${bag} (about ${money}). You do not need the rest.`;
  }
  if (isCoreMint(coin.mint)) {
    const volume = volumeOf(coin);
    const traded = volume != null ? ` About ${formatUsd(volume)} USD traded in a day.` : "";
    return `Use ${bag}.${traded}`;
  }
  return `Use ${bag}, about ${money}. The pool is deep enough for the whole amount.`;
}

export function buildPlan(input: BuildPlanInput): Plan {
  const targetUsd = input.targetUsd;
  if (!Number.isFinite(targetUsd) || targetUsd <= 0) {
    throw new Error("Enter an amount greater than zero.");
  }
  const label = input.label.trim() || "This purchase";
  const coinsByMint = new Map(input.coins.map((coin) => [coin.mint, coin]));
  const merged = new Map<string, number>();
  for (const holding of input.holdings) {
    if (!Number.isFinite(holding.amount) || holding.amount <= 0) continue;
    merged.set(holding.mint, (merged.get(holding.mint) ?? 0) + holding.amount);
  }

  interface Draft {
    coin: MarketCoin;
    amount: number;
    valueUsd: number;
    spendable: number;
    spendUsd: number;
    spendAmount: number;
  }

  const drafts: Draft[] = [];
  for (const [mint, amount] of merged) {
    const known = coinsByMint.get(mint);
    const coin: MarketCoin = known ?? {
      mint,
      symbol: `${mint.slice(0, 4)}…`,
      name: "Unknown coin",
      decimals: 0,
      imageUrl: null,
      priceUsd: null,
      totalReserveUsd: null,
      volume24hUsd: null,
      pool: null,
    };
    const price = coin.priceUsd != null && coin.priceUsd > 0 ? coin.priceUsd : null;
    const valueUsd = price == null ? 0 : amount * price;
    drafts.push({
      coin,
      amount,
      valueUsd,
      spendable: spendableUsd(coin, valueUsd),
      spendUsd: 0,
      spendAmount: 0,
    });
  }

  const ranked = drafts
    .filter((draft) => draft.spendable >= DUST_USD)
    .sort((a, b) => {
      const rank = priority(a.coin.mint) - priority(b.coin.mint);
      if (rank !== 0) return rank;
      const depth = (reserveOf(b.coin) ?? 0) - (reserveOf(a.coin) ?? 0);
      if (depth !== 0) return depth;
      return b.spendable - a.spendable;
    });

  let remaining = targetUsd;
  for (const draft of ranked) {
    if (remaining <= 0.005) break;
    const take = Math.min(remaining, draft.spendable);
    const finishes = take >= remaining - 1e-6;
    const meaningful = take >= NIBBLE_USD || take >= remaining * NIBBLE_SHARE;
    if (!finishes && !meaningful) continue;
    draft.spendUsd = take;
    draft.spendAmount = draft.coin.priceUsd ? take / draft.coin.priceUsd : 0;
    if (draft.valueUsd - draft.spendUsd < 0.01) {
      draft.spendUsd = draft.valueUsd;
      draft.spendAmount = draft.amount;
    }
    remaining -= take;
  }

  const lines: PlanLine[] = drafts.map((draft) => {
    const capped = draft.spendable < draft.valueUsd - 0.5;
    let stance: Stance;
    if (draft.spendUsd > 0) stance = "spend";
    else if (draft.spendable >= DUST_USD && !capped) stance = "spare";
    else stance = "leave";
    const reason =
      stance === "spare"
        ? "You could use this, but you do not need it for this purchase."
        : stance === "spend"
          ? spendReason(draft.coin, draft.amount, draft.valueUsd, draft.spendUsd, draft.spendAmount, input.formatMoney)
          : leaveReason(draft.coin, draft.valueUsd, input.formatMoney);
    return {
      mint: draft.coin.mint,
      symbol: draft.coin.symbol,
      name: draft.coin.name,
      imageUrl: draft.coin.imageUrl,
      amount: draft.amount,
      priceUsd: draft.coin.priceUsd,
      valueUsd: draft.valueUsd,
      spendableUsd: draft.spendable,
      spendUsd: draft.spendUsd,
      spendAmount: draft.spendAmount,
      stance,
      partial: stance === "spend" && draft.spendAmount < draft.amount - 1e-9,
      reason,
      poolNote: poolNote(draft.coin),
      priceNote: priceNote(draft.coin),
    };
  });

  const ordered = [
    ...lines.filter((line) => line.stance === "spend").sort((a, b) => priority(a.mint) - priority(b.mint)),
    ...lines.filter((line) => line.stance === "spare").sort((a, b) => priority(a.mint) - priority(b.mint)),
    ...lines.filter((line) => line.stance === "leave").sort((a, b) => b.valueUsd - a.valueUsd),
  ];

  const nominalUsd = ordered.reduce((sum, line) => sum + line.valueUsd, 0);
  const spendableTotal = ordered.reduce((sum, line) => sum + line.spendableUsd, 0);
  const coveredUsd = Math.min(targetUsd, ordered.reduce((sum, line) => sum + line.spendUsd, 0));
  const verdict = coveredUsd <= 0.005 ? "none" : coveredUsd >= targetUsd - 0.01 ? "covered" : "short";

  return {
    targetUsd,
    label,
    nominalUsd,
    spendableUsd: spendableTotal,
    coveredUsd,
    verdict,
    lines: ordered,
  };
}

export function narrate(plan: Plan): Narration {
  const nice = plan.label.charAt(0).toUpperCase() + plan.label.slice(1);
  const spend = joinNames(plan.lines.filter((line) => line.stance === "spend").map((line) => line.symbol));
  const spare = plan.lines.filter((line) => line.stance === "spare").map((line) => line.symbol);
  const leave = plan.lines.filter((line) => line.stance === "leave").map((line) => line.symbol);
  const spareText = spare.length > 2 ? "the rest of the easy coins" : joinNames(spare);
  const leaveText = joinNames(leave);
  const tail = [
    spareText ? `Keep ${spareText} for later.` : "",
    leaveText ? `Leave ${leaveText} alone.` : "",
  ]
    .filter(Boolean)
    .join(" ");

  if (plan.verdict === "covered") {
    return {
      stamp: "Covered",
      headline: `Yes. ${nice} is covered.`,
      detail: [`Use ${spend}.`, tail].filter(Boolean).join(" "),
    };
  }
  if (plan.verdict === "short") {
    return {
      stamp: "Short",
      headline: `Not quite. ${nice} is short.`,
      detail: [`Use ${spend}.`, tail].filter(Boolean).join(" "),
    };
  }
  return {
    stamp: "Not yet",
    headline: `${nice} is not covered.`,
    detail: leaveText
      ? `None of these coins can be sold cleanly for this. Leave ${leaveText} alone.`
      : "Purse could not price these coins.",
  };
}

export function figuresOf(plan: Plan, formatMoney: (usd: number) => string): PlanFigures {
  return {
    target: formatMoney(plan.targetUsd),
    nominal: formatMoney(plan.nominalUsd),
    spendable: formatMoney(plan.spendableUsd),
    covered: formatMoney(plan.coveredUsd),
  };
}
