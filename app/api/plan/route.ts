import { NextResponse } from "next/server";
import { formatTokenAmount } from "@/lib/format";
import { fiatToUsd, isCurrency, makeMoneyFormatter } from "@/lib/money";
import { buildPlan, figuresOf, narrate } from "@/lib/plan";
import { quoteMarkets } from "@/lib/quote";
import { isSolanaAddress } from "@/lib/solana";
import { DISCLAIMER, type Holding, type PlanResponse } from "@/lib/types";

export const dynamic = "force-dynamic";

function bad(error: string, status = 400) {
  return NextResponse.json({ error }, { status });
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return bad("Send a JSON body.");
  }
  if (!body || typeof body !== "object") return bad("Send a JSON body.");
  const record = body as Record<string, unknown>;
  const amount = typeof record.amount === "number" ? record.amount : Number(record.amount);
  const currency = typeof record.currency === "string" ? record.currency.toUpperCase() : "";
  const label = typeof record.label === "string" ? record.label.slice(0, 80) : "";
  if (!Number.isFinite(amount) || amount <= 0 || amount > 1_000_000_000) {
    return bad("Enter an amount greater than zero.");
  }
  if (!isCurrency(currency)) return bad("Pick a currency Purse can convert.");
  if (!Array.isArray(record.holdings) || record.holdings.length === 0 || record.holdings.length > 16) {
    return bad("Add between 1 and 16 coins.");
  }

  const holdings: Holding[] = [];
  for (const entry of record.holdings) {
    if (!entry || typeof entry !== "object") return bad("A coin entry was incomplete.");
    const item = entry as Record<string, unknown>;
    const mint = typeof item.mint === "string" ? item.mint.trim() : "";
    const coinAmount = typeof item.amount === "number" ? item.amount : Number(item.amount);
    if (!isSolanaAddress(mint)) return bad("One of the coin addresses is not a Solana mint.");
    if (!Number.isFinite(coinAmount) || coinAmount < 0 || coinAmount > 1e18) {
      return bad("One of the coin amounts is not usable.");
    }
    if (coinAmount > 0) holdings.push({ mint, amount: coinAmount });
  }
  if (holdings.length === 0) return bad("Add a coin with a balance.");

  try {
    const quote = await quoteMarkets(holdings.map((holding) => holding.mint));
    const targetUsd = fiatToUsd(amount, currency, quote.rates);
    const formatMoney = makeMoneyFormatter(currency, quote.rates);
    if (targetUsd == null || !formatMoney) return bad("Purse does not have a rate for that currency.");
    const plan = buildPlan({
      targetUsd,
      label,
      holdings,
      coins: quote.coins,
      formatMoney,
    });
    const narration = narrate(plan);
    const response: PlanResponse = {
      source: quote.source,
      asOf: quote.asOf,
      currency,
      headline: narration.headline,
      detail: narration.detail,
      stamp: narration.stamp,
      figures: figuresOf(plan, formatMoney),
      spendableShare: plan.nominalUsd > 0 ? plan.spendableUsd / plan.nominalUsd : 0,
      lines: plan.lines.map((line) => ({
        mint: line.mint,
        symbol: line.symbol,
        name: line.name,
        imageUrl: line.imageUrl,
        stance: line.stance,
        partial: line.partial,
        amountLabel: `${formatTokenAmount(line.amount)} ${line.symbol}`,
        spendLabel: line.spendUsd > 0 ? `${formatTokenAmount(line.spendAmount)} ${line.symbol}` : null,
        reason: line.reason,
        poolNote: line.poolNote,
        priceNote: line.priceNote,
      })),
      disclaimer: DISCLAIMER,
    };
    return NextResponse.json(response);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Purse could not build a plan.";
    return bad(message);
  }
}
