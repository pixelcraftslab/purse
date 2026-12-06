# Submission text

Paste these into the Long Tail consumer listing on Superteam Earn. The questions below are the form's fields, in order, from the listing payload. Links are placeholders. Replace them after the repo is public, the app is deployed, and the video is up. Do not submit with the placeholders still in.

The listing also asks for a live app or demo link in "What to submit", even though that box is not one of the seven form questions. Put it in the README (already there once you replace nothing — add the URL at the top of the README) and in the video description. If the submit screen has an extra URL box, use the live app URL.

## 1. Public GitHub repository

https://github.com/pixelcraftslab/purse

## 2. Demo video, up to 3 minutes (YouTube, Loom or X), viewable by anyone with the link

https://www.youtube.com/watch?v=REPLACE_WITH_VIDEO_ID

The script is [DEMO.md](DEMO.md). About two minutes, under the three-minute cap. Anyone with the link must be able to watch it. No login.

## 3. Project name and one-line pitch

Purse — See which Solana coins can actually pay for a real expense.

## 4. What role does Coingecko API play in your project?

CoinGecko is the decision, not a price badge. Purse answers "can these Solana coins cover this expense?" from three figures on each coin: the onchain USD price, the top pool's reserve, and the last day's volume (`GET /onchain/networks/solana/tokens/{address}?include=top_pools`, network id `solana`). A coin is only counted up to 2% of that pool and half of one day's volume, so a long-tail bag that looks valuable on paper is left alone when the pool is thin. `GET /exchange_rates` turns the expense (USD, EUR, GBP, JPY, and a few other codes) into USD. SOL, USDC, and USDT use the token's own day volume, because a single pool understates them. The same Demo-tier endpoints run with a Demo key or, if `COINGECKO_API_PLAN=pro`, an Analyst key. With no key, the app serves a saved CoinGecko snapshot from 6 Dec 2026 and says so on the plan. It does not invent prices. "Data provided by Coingecko" and "On-chain data provided by GeckoTerminal" sit on the plan.

## 5. How does your project use Solana?

The coins are Solana. Purse reads a wallet over public JSON-RPC: native SOL via `getBalance`, and SPL Token plus Token-2022 accounts via `getTokenAccountsByOwner`. It keeps SOL, USDC, and USDT, then the largest other balances, up to 12. If Phantom is installed, connect is used only to obtain the public key. The client has no sign or send call, and the demo never moves funds. Every CoinGecko price is requested for the `solana` network, with wrapped SOL standing in for the native balance. The sample purse is labeled as example balances so a judge can run the story with no wallet at all.

## 6. Team members' X handles

@pixelcraftslab

Replace this if the account that will post uses a different handle. Do not add anyone else's name.

## 7. Any feedback on building with Coingecko API?

Optional.

The Demo-tier onchain token endpoint with `include=top_pools` was enough to ship a consumer decision, not just a price. Two things that cost time: a token's "top" pool can be a strange deep pair (SOL's top pool in the snapshot is not a SOL/USDC pool), so dollar tokens and SOL should be judged on the token's own day volume, not that one pool. And a hackathon Analyst key is a pro key, while the free Demo key is a different host and header. Supporting both, against the same Demo-tier paths, let the project run in the room and also on the complimentary key. The keyless onchain API was a good safety net for the sample purse, as long as the UI says the numbers are a snapshot.

## Social post

Do not post this for me. The track asks builders to share progress and tag both accounts. Post it from the X account in field 6, with the demo link filled in.

```
Purse tells you which Solana coins can actually pay for dinner, and which only look valuable because the pool is thin.

On paper, about $200. Spendable without moving the price, about $100. The long-tail coin stays in the purse.

Built for Long Tail. Data provided by @coingecko_api. On Solana, with @superteam.

https://REPLACE_WITH_LIVE_APP
```

## Before you press submit

- Repo is public and the default branch contains this app, the README, `.env.example`, and the screenshots.
- No API key anywhere in the git history.
- Live app URL loads the sample purse with no key.
- Video is public, under three minutes, and follows DEMO.md.
- X post is up if you want the "build in public" step the listing asks for. The form does not have a field for the post URL.
- Claim the complimentary Analyst key only through the access form if you still want it. That form is separate from this submission, and the deadline on the listing for access was 12 Dec 2026, 23:59 UTC.
