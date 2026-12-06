# Submission text

Paste these into the Long Tail consumer listing on Superteam Earn. The questions below are the form's fields, in order. The repo, live app, and payout wallet are filled. The video URL is still empty: record from [DEMO.md](DEMO.md) and paste a public link before you submit. Do not submit while that video line is blank.

The listing also asks for a live app or demo link in "What to submit", even though that box is not one of the seven form questions. It is at the top of the README and below. If the submit screen has an extra URL box, use the live app URL. The video description should use the same URL.

## Live app

https://purse-drab.vercel.app

The sample purse loads with no wallet and no API key. The plan says the figures are the saved CoinGecko snapshot.

## Payout wallet (Solana, USDC)

7kddoePrfJ1qGqUnbLt5nL61uwwB8V8sbo8d7Yn7fPWb

Team name: Pixelcraft.

## 1. Public GitHub repository

https://github.com/pixelcraftslab/purse

## 2. Demo video, up to 3 minutes (YouTube, Loom or X), viewable by anyone with the link

Record this before submit. Anyone with the link must be able to watch it. No login.

The script is [DEMO.md](DEMO.md). Two minutes and fifteen seconds, under the three-minute cap, against the live URL, sample purse only.

## 3. Project name and one-line pitch

Purse — See which Solana coins can actually pay for a real expense.

## 4. What role does Coingecko API play in your project?

CoinGecko is the decision, not a price badge. Purse answers "can these Solana coins cover this expense?" from three figures on each coin: the onchain USD price, the top pool's reserve, and the last day's volume (`GET /onchain/networks/solana/tokens/{address}?include=top_pools`, network id `solana`). A coin is only counted up to 2% of that pool and half of one day's volume, so a long-tail bag that looks valuable on paper is left alone when the pool is thin. `GET /exchange_rates` turns the expense (USD, EUR, GBP, JPY, and a few other codes) into USD. SOL, USDC, and USDT use the token's own day volume, because a single pool understates them. The same Demo-tier endpoints run with a Demo key or, if `COINGECKO_API_PLAN=pro`, an Analyst key. With no key, the app serves a saved CoinGecko snapshot from 6 Dec 2026 and says so on the plan. It does not invent prices. "Data provided by Coingecko" and "On-chain data provided by GeckoTerminal" sit on the plan.

## 5. How does your project use Solana?

The coins are Solana. Purse reads a wallet over public JSON-RPC: native SOL via `getBalance`, and SPL Token plus Token-2022 accounts via `getTokenAccountsByOwner`. It keeps SOL, USDC, and USDT, then the largest other balances, up to 12. If Phantom is installed, connect is used only to obtain the public key. The client has no sign or send call, and the demo never moves funds. Every CoinGecko price is requested for the `solana` network, with wrapped SOL standing in for the native balance. The sample purse is labeled as example balances so a judge can run the story with no wallet at all.

## 6. Team members' X handles

Pixelcraft — @pixelcraftslab

Do not add anyone else's name.

## 7. Any feedback on building with Coingecko API?

Optional.

The Demo-tier onchain token endpoint with `include=top_pools` was enough to ship a consumer decision, not just a price. Two things that cost time: a token's "top" pool can be a strange deep pair (SOL's top pool in the snapshot is not a SOL/USDC pool), so dollar tokens and SOL should be judged on the token's own day volume, not that one pool. And a hackathon Analyst key is a pro key, while the free Demo key is a different host and header. Supporting both, against the same Demo-tier paths, let the project run in the room and also on the complimentary key. The keyless onchain API was a good safety net for the sample purse, as long as the UI says the numbers are a snapshot.

## Social post

Ready to paste from @pixelcraftslab. Under 280 characters. It includes the live app, the repo, @coingecko_api, and @superteam.

```
Purse tells you which Solana coins can actually pay for dinner, and which only look valuable because the pool is thin.

Pixelcraft. @coingecko_api @superteam

https://purse-drab.vercel.app
https://github.com/pixelcraftslab/purse
```

## Before you press submit

- Repo is public and the default branch contains this app, the README, `.env.example`, and the screenshots.
- No API key anywhere in the git history.
- Live app URL loads the sample purse with no key: https://purse-drab.vercel.app
- Video is public, under three minutes, and follows DEMO.md. Paste that link into field 2 first.
- X post is up if you want the "build in public" step the listing asks for. The form does not have a field for the post URL. The text above is final.
- Claim the complimentary Analyst key only through the access form if you still want it. That form is separate from this submission, and the deadline on the listing for access was 12 Dec 2026, 23:59 UTC.
