import { SOL_MINT, USDC_MINT, USDT_MINT } from "./mints";

const ALPHABET = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
const TOKEN_PROGRAM = "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA";
const TOKEN_2022 = "TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb";
const PINNED = [SOL_MINT, USDC_MINT, USDT_MINT];

export interface WalletHolding {
  mint: string;
  amount: number;
  decimals: number;
}

export function decodeBase58(value: string): Uint8Array | null {
  if (!value) return null;
  const bytes = [0];
  for (const char of value) {
    const index = ALPHABET.indexOf(char);
    if (index < 0) return null;
    let carry = index;
    for (let j = 0; j < bytes.length; j += 1) {
      carry += bytes[j] * 58;
      bytes[j] = carry % 256;
      carry = Math.floor(carry / 256);
    }
    while (carry > 0) {
      bytes.push(carry % 256);
      carry = Math.floor(carry / 256);
    }
  }
  for (const char of value) {
    if (char !== "1") break;
    bytes.push(0);
  }
  return Uint8Array.from(bytes.reverse());
}

export function isSolanaAddress(value: string): boolean {
  const decoded = decodeBase58(value.trim());
  return decoded?.length === 32;
}

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}

function parseTokenAccounts(payload: unknown): WalletHolding[] {
  const root = asRecord(payload);
  const result = asRecord(root?.result);
  const value = result?.value;
  if (!Array.isArray(value)) return [];
  const holdings: WalletHolding[] = [];
  for (const entry of value) {
    const info = asRecord(asRecord(asRecord(asRecord(asRecord(entry)?.account)?.data)?.parsed)?.info);
    const tokenAmount = asRecord(info?.tokenAmount);
    const mint = typeof info?.mint === "string" ? info.mint : null;
    if (!mint || !tokenAmount) continue;
    const decimals = typeof tokenAmount.decimals === "number" ? tokenAmount.decimals : 0;
    const ui = typeof tokenAmount.uiAmount === "number" ? tokenAmount.uiAmount : null;
    const raw = typeof tokenAmount.amount === "string" ? Number(tokenAmount.amount) : NaN;
    const amount = ui != null ? ui : Number.isFinite(raw) ? raw / 10 ** decimals : 0;
    if (!Number.isFinite(amount) || amount <= 0) continue;
    if (decimals <= 0) continue;
    holdings.push({ mint, amount, decimals });
  }
  return holdings;
}

export function selectHoldings(holdings: WalletHolding[], limit = 12): WalletHolding[] {
  const merged = new Map<string, WalletHolding>();
  for (const holding of holdings) {
    if (holding.amount <= 0) continue;
    if (holding.decimals <= 0 && holding.mint !== SOL_MINT) continue;
    const prev = merged.get(holding.mint);
    if (prev) prev.amount += holding.amount;
    else merged.set(holding.mint, { ...holding });
  }
  const all = [...merged.values()];
  const pinned = PINNED.map((mint) => all.find((holding) => holding.mint === mint)).filter(
    (holding): holding is WalletHolding => Boolean(holding),
  );
  const rest = all
    .filter((holding) => !PINNED.includes(holding.mint))
    .sort((a, b) => b.amount - a.amount);
  return [...pinned, ...rest].slice(0, limit);
}

export function holdingsFromRpc(input: { lamports: number; tokenAccounts: unknown[] }): WalletHolding[] {
  const holdings: WalletHolding[] = [];
  if (Number.isFinite(input.lamports) && input.lamports > 0) {
    holdings.push({ mint: SOL_MINT, amount: input.lamports / 1_000_000_000, decimals: 9 });
  }
  for (const payload of input.tokenAccounts) {
    holdings.push(...parseTokenAccounts(payload));
  }
  return selectHoldings(holdings);
}

interface RpcResponse {
  result?: unknown;
  error?: { message?: string };
}

async function rpcCall(rpcUrl: string, method: string, params: unknown[]): Promise<unknown> {
  const response = await fetch(rpcUrl, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) {
    throw new Error(`Solana RPC answered ${response.status}.`);
  }
  const body = (await response.json()) as RpcResponse;
  if (body.error) {
    throw new Error(body.error.message || "Solana RPC rejected the request.");
  }
  return body.result;
}

export async function readWallet(address: string, rpcUrl: string): Promise<WalletHolding[]> {
  const trimmed = address.trim();
  if (!isSolanaAddress(trimmed)) {
    throw new Error("That does not look like a Solana address.");
  }
  const [balance, token, token2022] = await Promise.all([
    rpcCall(rpcUrl, "getBalance", [trimmed, { commitment: "confirmed" }]),
    rpcCall(rpcUrl, "getTokenAccountsByOwner", [
      trimmed,
      { programId: TOKEN_PROGRAM },
      { encoding: "jsonParsed", commitment: "confirmed" },
    ]).catch(() => null),
    rpcCall(rpcUrl, "getTokenAccountsByOwner", [
      trimmed,
      { programId: TOKEN_2022 },
      { encoding: "jsonParsed", commitment: "confirmed" },
    ]).catch(() => null),
  ]);
  const lamports =
    typeof balance === "object" && balance && "value" in balance ? Number((balance as { value: unknown }).value) : NaN;
  const payloads = [token, token2022]
    .filter((payload) => payload != null)
    .map((result) => ({ result }));
  if (!Number.isFinite(lamports) && payloads.length === 0) {
    throw new Error("Solana did not return this wallet.");
  }
  return holdingsFromRpc({ lamports: Number.isFinite(lamports) ? lamports : 0, tokenAccounts: payloads });
}

export const DEFAULT_RPCS = ["https://solana-rpc.publicnode.com", "https://api.mainnet-beta.solana.com"];
