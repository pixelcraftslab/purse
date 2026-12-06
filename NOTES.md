# Idea notes

Three directions, judged against this track: a real next-week job, CoinGecko data doing the work, a Solana action a newcomer can follow, and a demo that is not a reskin of the wallet-interface recipe.

## 1. Pre-swap safety card

Paste a mint, get mint authority, holder concentration, pool age, and a plain "don't buy this" line.

Useful, and it is the first prompt on the listing, so a large share of the track will look like it. Token-security fields also sit outside the free Demo tier Purse is built to run on. Parked.

## 2. Pay with any token

A checkout that prices a bill in ordinary money and quotes a Solana coin the buyer already holds, after checking the pool can take the swap.

Strong data use (fiat rates, onchain price, pool depth). Settlement wants a signed transaction. This demo is not allowed to ask for that, so the product would stop at a quote and feel unfinished.

## 3. Purse — chosen

You name a real expense. Purse reads a Solana wallet, or a sample purse, prices every coin from CoinGecko onchain pools, and answers which coins can cover it without becoming the market.

The wallet-interface recipe shows balances. Purse makes a decision: on paper versus actually spendable. A long-tail coin can be the biggest line in the purse and still be the one you leave alone, because its pool is a couple hundred dollars deep and almost nothing traded today. That is the long tail, in one sentence, for someone who does not trade.

Why it should score:

- Usefulness. People hold airdrops and memes and still have to pay for dinner. "Can I use this?" is the question, not another chart.
- CoinGecko at work. The verdict is the price, the top pool's reserve, and the day's volume. Remove that data and there is no product.
- Solana. Balances come from a public RPC (native SOL, SPL Token, Token-2022). Phantom, when it is installed, is asked only for the public key.
- Newcomer lens. One expense, one stamp: Covered, Short, or Not yet. The pool name and the dollar depth sit under the sentence, not in a dashboard.
- Not the recipe. No portfolio homepage, no swap button, no fake settlement.
