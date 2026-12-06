# Purse

Which of your Solana coins can actually pay for this?

Live demo: https://purse-drab.vercel.app

Purse is a mobile-first web app for people who hold SOL, a dollar token, and a pile of long-tail coins, and still have to pay for dinner. You name the expense in ordinary money. Purse reads the coins, asks CoinGecko what each pool can absorb, and answers in one sentence: use these, keep these, leave that thin one alone.

A balance can say $200 and only $100 of it can be sold without becoming the market. That gap is the product.

Built by Pixelcraft for the Long Tail consumer track. New project, started for this hackathon.

![Dinner plan on a desktop browser](docs/screenshots/desktop-dinner.png)

## How to run

You do not need an API key, a wallet, or funds. The sample purse uses a saved CoinGecko snapshot, and the app says so on the plan.

```bash
git clone https://github.com/pixelcraftslab/purse.git
cd purse
npm install
npm test
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Tap **Dinner for two**, **Coffee**, or **A new phone**.

To build the production app:

```bash
npm run build
npm start
```

### Live CoinGecko data

Copy the env file and add a free Demo key. The key stays on the server. It is never sent to the browser, and it must never be committed.

```bash
cp .env.example .env
```

`.env.example` and `env.example` are the same file under the two names the track's checklists use.

```
COINGECKO_API_KEY=your_demo_key
COINGECKO_API_PLAN=demo
```

Demo keys use `https://api.coingecko.com/api/v3` and the header `x-cg-demo-api-key`. A complimentary Analyst key uses the pro host. Set `COINGECKO_API_PLAN=pro` for that key. Purse still calls only endpoints that exist on the free Demo tier.

If the key is missing, rate-limited, or a coin is unknown to the snapshot, the plan falls back coin by coin and labels the source: live, mixed, or saved snapshot. Missing prices are left blank. They are not invented.

### A real wallet

Choose **A wallet**, paste a Solana address, and check the expense. Purse reads native SOL plus SPL Token and Token-2022 accounts from a public RPC (`SOLANA_RPC_URL`, or a public mainnet endpoint). It keeps SOL, USDC, and USDT, then the largest other balances, up to 12 coins.

If Phantom is installed, **Use Phantom, read only** asks for the public key and nothing else. There is no sign button and no transaction.

## Deploy

Vercel and Netlify both run this Next.js app. Set the env vars in the host's dashboard, not in the repo.

- Vercel: import the repo, framework Next.js, add `COINGECKO_API_KEY` and `COINGECKO_API_PLAN`.
- Netlify: same env vars, Next.js runtime. Build command `npm run build`.

The sample purse works on a deploy with no key.

## How CoinGecko API is used

CoinGecko data is the decision, not a badge. For every coin, Purse needs a USD price, the top pool's reserve, and the last day's volume. Those three numbers decide how much of the bag is safe to count on (2% of pool reserve, and at most half of one day's volume). SOL, USDC, and USDT use the token's own day volume, because one pool understates them.

| Call | Why |
| --- | --- |
| `GET /onchain/networks/solana/tokens/{address}?include=top_pools` | Price, top pool, reserve, day volume, 24h move. Network id is `solana`. |
| `GET /exchange_rates` | Turns the expense into USD. Rates are BTC-quoted. The screen shows the currency you picked. |

Demo host: `https://api.coingecko.com/api/v3` with `x-cg-demo-api-key`. Pro/Analyst host: `https://pro-api.coingecko.com/api/v3` with `x-cg-pro-api-key`. Same paths.

With no key, coins already in the snapshot are served from `data/snapshot.json` (fetched 6 Dec 2026 from the keyless onchain API and `/exchange_rates`). Up to four unknown mints are tried on the public GeckoTerminal onchain API, then given up. The plan says when a figure is from the snapshot.

The UI attributes data next to the plan: "Data provided by Coingecko" and "On-chain data provided by GeckoTerminal", using the wording in the [attribution guide](https://brand.coingecko.com/resources/attribution-guide).

## How Solana is used

- A pasted address is read with Solana JSON-RPC: `getBalance`, plus `getTokenAccountsByOwner` for the Token program and Token-2022.
- Phantom connect, when present, returns the public key only. The client never calls a sign or send method.
- Every price is a Solana mint on CoinGecko's `solana` network, including wrapped SOL for the native balance.

No program is invoked and no one is asked to pay.

## Architecture

```mermaid
flowchart LR
  user[Person] --> ui[Purse UI]
  ui -->|expense and coins| plan["POST /api/plan"]
  ui -->|wallet address| wallet["GET /api/wallet"]
  wallet --> rpc[Solana JSON-RPC]
  plan --> quote[Quote]
  quote --> demo[CoinGecko Demo or Pro API]
  quote --> snap[Saved snapshot]
  quote --> logic[Spend plan]
  logic --> ui
```

The spend plan is pure and covered by unit tests: `npm test`. It does not touch the network. Story tests lock the sample purse: dinner is covered without selling Sauce, coffee comes out of USDC, a $400 phone is short.

## Screenshots

The sample purse, no API key.

![The ask, desktop](docs/screenshots/desktop-ask.png)

![Dinner is covered, desktop](docs/screenshots/desktop-dinner.png)

![Dinner is covered, phone](docs/screenshots/mobile-dinner.png)

![A new phone is short, phone](docs/screenshots/mobile-phone.png)

## What this is not

Purse does not swap, send, or hold funds. Pool depth is a guide, not a guaranteed sale price, and it is not a safety audit of mint authority or holders. The screen says that.

## Project

Pixelcraft · [pixelcraftslab/purse](https://github.com/pixelcraftslab/purse)

Demo script: [DEMO.md](DEMO.md). Submission text: [SUBMISSION.md](SUBMISSION.md). Why this idea: [NOTES.md](NOTES.md).
