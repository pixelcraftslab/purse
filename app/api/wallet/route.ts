import { NextResponse } from "next/server";
import { DEFAULT_RPCS, isSolanaAddress, readWallet } from "@/lib/solana";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const address = new URL(request.url).searchParams.get("address")?.trim() ?? "";
  if (!isSolanaAddress(address)) {
    return NextResponse.json({ error: "That does not look like a Solana address." }, { status: 400 });
  }
  const preferred = process.env.SOLANA_RPC_URL?.trim();
  const urls = [preferred, ...DEFAULT_RPCS].filter((url, index, all): url is string => Boolean(url) && all.indexOf(url) === index);
  let message = "Solana did not answer. Try the sample purse, or paste the address again.";
  for (const url of urls) {
    try {
      const holdings = await readWallet(address, url);
      return NextResponse.json({
        address,
        holdings: holdings.map((holding) => ({
          mint: holding.mint,
          amount: holding.amount,
          decimals: holding.decimals,
        })),
      });
    } catch (error) {
      message = error instanceof Error ? error.message : message;
      if (message.includes("does not look like")) break;
    }
  }
  return NextResponse.json({ error: message }, { status: 502 });
}
