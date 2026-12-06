"use client";

import { useEffect, useState } from "react";
import { Attribution } from "./Attribution";
import { formatTokenAmount } from "@/lib/format";
import { CURRENCIES } from "@/lib/mints";
import { SAMPLE_COINS, STORIES, type Story } from "@/lib/sample";
import type { PlanResponse } from "@/lib/types";

type Mode = "sample" | "wallet";

interface WalletHolding {
  mint: string;
  amount: number;
  decimals: number;
}

interface PhantomProvider {
  isPhantom?: boolean;
  connect: () => Promise<{ publicKey: { toString(): string } }>;
}

function getPhantom(): PhantomProvider | null {
  if (typeof window === "undefined") return null;
  const browser = window as Window & {
    phantom?: { solana?: PhantomProvider };
    solana?: PhantomProvider;
  };
  const provider = browser.phantom?.solana ?? browser.solana;
  return provider?.isPhantom ? provider : null;
}

function formatAsOf(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat("en", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "UTC",
    timeZoneName: "short",
  }).format(date);
}

function sourceCopy(result: PlanResponse): string {
  const when = formatAsOf(result.asOf);
  if (result.source === "live") return `Live CoinGecko prices, checked ${when}.`;
  if (result.source === "mixed") {
    return `A mix of live CoinGecko prices and the saved snapshot. Checked ${when}.`;
  }
  return `Saved CoinGecko snapshot from ${when}. Nothing here is a live quote. Add a Demo key to switch this on.`;
}

export function PurseApp() {
  const [label, setLabel] = useState(STORIES[0].label);
  const [amount, setAmount] = useState(String(STORIES[0].amount));
  const [currency, setCurrency] = useState("USD");
  const [mode, setMode] = useState<Mode>("sample");
  const [address, setAddress] = useState("");
  const [phantomReady, setPhantomReady] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [result, setResult] = useState<PlanResponse | null>(null);

  useEffect(() => {
    setPhantomReady(Boolean(getPhantom()));
  }, []);

  async function loadWallet(nextAddress: string): Promise<WalletHolding[]> {
    const response = await fetch(`/api/wallet?address=${encodeURIComponent(nextAddress)}`);
    const body = (await response.json()) as { holdings?: WalletHolding[]; error?: string };
    if (!response.ok) throw new Error(body.error || "Solana did not return this wallet.");
    return body.holdings ?? [];
  }

  async function check(overrides?: { label?: string; amount?: string; currency?: string; mode?: Mode; address?: string }) {
    const nextLabel = overrides?.label ?? label;
    const nextAmount = overrides?.amount ?? amount;
    const nextCurrency = overrides?.currency ?? currency;
    const nextMode = overrides?.mode ?? mode;
    const nextAddress = (overrides?.address ?? address).trim();
    const parsed = Number(nextAmount.replace(/,/g, ""));
    if (!Number.isFinite(parsed) || parsed <= 0) {
      setError("Enter an amount greater than zero.");
      return;
    }
    setLoading(true);
    setError("");
    setCopied(false);
    try {
      let holdings: { mint: string; amount: number }[];
      if (nextMode === "sample") {
        holdings = SAMPLE_COINS.map((coin) => ({ mint: coin.mint, amount: coin.amount }));
      } else {
        if (!nextAddress) throw new Error("Paste a Solana address, or use the sample purse.");
        const wallet = await loadWallet(nextAddress);
        if (wallet.length === 0) throw new Error("That address has no SOL or tokens Purse can read.");
        holdings = wallet.map((holding) => ({ mint: holding.mint, amount: holding.amount }));
      }
      const response = await fetch("/api/plan", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          amount: parsed,
          currency: nextCurrency,
          label: nextLabel,
          holdings,
        }),
      });
      const body = (await response.json()) as PlanResponse & { error?: string };
      if (!response.ok) throw new Error(body.error || "Purse could not build a plan.");
      setResult(body);
      document.getElementById("plan")?.scrollIntoView({ behavior: "smooth", block: "start" });
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  function runStory(story: Story) {
    setLabel(story.label);
    setAmount(String(story.amount));
    setCurrency(story.currency);
    setMode("sample");
    void check({ label: story.label, amount: String(story.amount), currency: story.currency, mode: "sample" });
  }

  async function connectPhantom() {
    const provider = getPhantom();
    if (!provider) {
      setError("Phantom is not in this browser. Paste an address instead. Purse will only read it.");
      return;
    }
    setError("");
    try {
      // Public key only. Purse never calls a sign or send method.
      const connected = await provider.connect();
      const nextAddress = connected.publicKey.toString();
      setAddress(nextAddress);
      setMode("wallet");
      await check({ mode: "wallet", address: nextAddress });
    } catch {
      setError("Phantom did not share an address. You can paste one instead.");
    }
  }

  async function copyPlan() {
    if (!result) return;
    const text = [
      result.headline,
      result.detail,
      `On paper ${result.figures.nominal}. Can spend ${result.figures.spendable}. This purchase ${result.figures.target}.`,
      "Data provided by Coingecko. On-chain data provided by GeckoTerminal.",
    ].join("\n");
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      setError("Could not copy the plan.");
    }
  }

  return (
    <div className="app">
      <header>
        <div className="brand-row">
          <p className="brand">Purse</p>
          <p className="byline">Pixelcraft</p>
        </div>
        <h1 className="tagline">Which coins can actually pay for this?</h1>
        <p className="lede">
          A balance can look like money and still sit in a pool too thin to sell. Name the expense. Purse checks Solana
          coins against CoinGecko pool depth and says what you can count on.
        </p>
      </header>
      <main className="layout">
        <section className="panel" aria-label="Expense">
          <div className="stories">
            {STORIES.map((story) => (
              <button key={story.id} type="button" className="story" onClick={() => runStory(story)}>
                <span className="story-label">{story.label}</span>
                <span className="story-amount">${story.amount}</span>
                <span className="story-hint">{story.hint}</span>
              </button>
            ))}
          </div>

          <form
            onSubmit={(event) => {
              event.preventDefault();
              void check();
            }}
          >
            <p className="section-label">Or set your own</p>
            <div className="fields">
              <label className="field">
                <span>What is it for?</span>
                <input value={label} onChange={(event) => setLabel(event.target.value)} maxLength={80} />
              </label>
              <label className="field">
                <span>Amount</span>
                <input
                  className="amount"
                  inputMode="decimal"
                  value={amount}
                  onChange={(event) => setAmount(event.target.value)}
                  aria-label="Amount"
                />
              </label>
              <label className="field">
                <span>Currency</span>
                <select value={currency} onChange={(event) => setCurrency(event.target.value)} aria-label="Currency">
                  {CURRENCIES.map((code) => (
                    <option key={code} value={code}>
                      {code}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <p className="section-label">Coins</p>
            <div className="segment" role="group" aria-label="Where the coins come from">
              <button type="button" aria-pressed={mode === "sample"} onClick={() => setMode("sample")}>
                Sample purse
              </button>
              <button type="button" aria-pressed={mode === "wallet"} onClick={() => setMode("wallet")}>
                A wallet
              </button>
            </div>

            {mode === "sample" ? (
              <>
                <ul className="coin-list">
                  {SAMPLE_COINS.map((coin) => (
                    <li key={coin.mint}>
                      <span>
                        <span className="sym">{coin.symbol}</span> <span className="quiet">{coin.name}</span>
                      </span>
                      <span>{formatTokenAmount(coin.amount)}</span>
                    </li>
                  ))}
                </ul>
                <p className="hint">Example balances, not a real wallet. Prices still come from CoinGecko.</p>
              </>
            ) : (
              <div className="stack">
                <label className="field">
                  <span>Solana address</span>
                  <input
                    value={address}
                    onChange={(event) => setAddress(event.target.value)}
                    placeholder="Paste an address"
                    autoComplete="off"
                    spellCheck={false}
                  />
                </label>
                <div className="row-actions">
                  <button type="button" className="ghost" onClick={() => void connectPhantom()}>
                    {phantomReady ? "Use Phantom, read only" : "Phantom is not in this browser"}
                  </button>
                </div>
                <p className="hint">
                  Purse reads SOL and token balances. It never asks you to sign. Up to 12 coins, with SOL and dollar
                  tokens kept first.
                </p>
              </div>
            )}

            <button className="primary" type="submit" disabled={loading}>
              {loading ? "Checking pools…" : mode === "sample" ? "Check the sample purse" : "Check this wallet"}
            </button>
            {error ? (
              <p className="alert" role="alert">
                {error}
              </p>
            ) : null}
          </form>
        </section>

        <section className="receipt" id="plan" aria-live="polite">
          <div className="receipt-top">
            <p className="kicker">Spending plan</p>
            {result ? <div className={`stamp ${result.stamp === "Not yet" ? "notyet" : result.stamp.toLowerCase()}`}>{result.stamp}</div> : null}
          </div>
          {result ? (
            <>
              <h2 className="headline">{result.headline}</h2>
              <p className="detail">{result.detail}</p>
              <div className="stats">
                <div className="stat">
                  <span>On paper</span>
                  <strong>{result.figures.nominal}</strong>
                </div>
                <div className="stat">
                  <span>Can spend</span>
                  <strong>{result.figures.spendable}</strong>
                </div>
              </div>
              <Meter result={result} />
              <p className="quiet">
                This purchase is {result.figures.target}. The plan uses {result.figures.covered}.
              </p>
              <p className="source">{sourceCopy(result)}</p>
              <Attribution />
              <PlanGroups result={result} />
              <div className="row-actions">
                <button type="button" className="ghost" onClick={() => void copyPlan()}>
                  {copied ? "Copied" : "Copy the plan"}
                </button>
              </div>
              <p className="disclaimer">{result.disclaimer}</p>
            </>
          ) : (
            <>
              <h2 className="headline">Your plan will land here.</h2>
              <p className="empty">
                Try dinner, coffee, or the phone. The sample purse is ready, so you do not need a wallet or an API key.
              </p>
              <Attribution />
            </>
          )}
        </section>
      </main>
      <footer className="footer">
        <Attribution />
      </footer>
    </div>
  );
}

function Meter({ result }: { result: PlanResponse }) {
  if (!Number.isFinite(result.spendableShare) || result.spendableShare <= 0) return null;
  const width = Math.max(4, Math.min(100, result.spendableShare * 100));
  return (
    <div className="meter" aria-hidden="true">
      <span style={{ width: `${width}%` }} />
    </div>
  );
}

function TokenMark({ symbol, imageUrl }: { symbol: string; imageUrl: string | null }) {
  const [failed, setFailed] = useState(false);
  if (!imageUrl?.startsWith("https://") || failed) {
    return (
      <span className="fallback" aria-hidden="true">
        {symbol.slice(0, 1)}
      </span>
    );
  }
  return <img src={imageUrl} alt="" width={28} height={28} onError={() => setFailed(true)} />;
}

function PlanGroups({ result }: { result: PlanResponse }) {
  const groups = [
    { id: "spend", title: "Use these", lines: result.lines.filter((line) => line.stance === "spend") },
    { id: "spare", title: "Keep for later", lines: result.lines.filter((line) => line.stance === "spare") },
    { id: "leave", title: "Leave alone", lines: result.lines.filter((line) => line.stance === "leave") },
  ];
  return (
    <>
      {groups
        .filter((group) => group.lines.length > 0)
        .map((group) => (
          <div key={group.id} className={`group ${group.id}`}>
            <h3>{group.title}</h3>
            {group.lines.map((line) => (
              <article key={line.mint} className="line">
                <div className="line-top">
                  <div className="token">
                    <TokenMark symbol={line.symbol} imageUrl={line.imageUrl} />
                    <span>
                      {line.symbol}
                      <span className="name">{line.name}</span>
                    </span>
                  </div>
                  <div className="use">
                    {line.spendLabel ? <strong>{line.spendLabel}</strong> : line.amountLabel}
                    {line.partial && line.spendLabel ? <span className="name"> of {line.amountLabel}</span> : null}
                  </div>
                </div>
                <p className="reason">{line.reason}</p>
                {line.poolNote ? <p className="pool">{line.poolNote}</p> : null}
                {line.priceNote ? <p className="pool">{line.priceNote}</p> : null}
              </article>
            ))}
          </div>
        ))}
    </>
  );
}
