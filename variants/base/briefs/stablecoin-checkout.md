# Brief: stablecoin checkout for an ordinary business

**Base's words.** Base's post on [Y Combinator's Request for Onchain Startups](https://base.org/blog/y-combinator-request-for-onchain-startups) (23 Sep 2025) lists, under Stablecoins, infrastructure that helps traditional businesses accept stablecoin payments. Payments is also one of the areas [Base Batches](https://www.base.org/batches) names, and Base's [2026 strategy](https://base.org/blog/2026-mission-vision-and-strategy) names payments and stablecoins among its priorities.

**Paste this into the session:**

> Build a USDC checkout a small business can add to its site, with refunds and a daily reconciliation, on Base Sepolia only.
>
> 1. product: the merchant's first paid order is the first onchain moment (P-1); one kind of merchant to start.
> 2. payments: the lifecycle Base documents with the Commerce Payments Protocol: authorize at checkout, capture when the order ships, refund on return (G-1, [Accept payments](https://docs.base.org/get-started/accept-payments)). USDC by address (G-2).
> 3. onchain-data: watch payment events, backfill missed blocks, claim each order once (O-3, [Watch for payments](https://docs.base.org/build-on-base/accept-payments/watch-for-payments)); read an order as final at the finalized tag, provisional before.
> 4. onchain-ux: what the shopper sees while a payment is provisional, and in plain words when it fails.
> 5. wallets: wagmi and viem, Coinbase Wallet opening the checkout as a standard web app (W-1, W-6).
> 6. security: a review before any mainnet question (P-4).
>
> Done when: an order is authorized, captured and refunded on Base Sepolia, and the reconciliation matches every event. Mainnet, the merchant's fees and real funds are questions for me.

**What the install already gives:** the payment lifecycle, event and finality rules cited above; the guard holds mainnet sends and keys.

**What waits for you:** mainnet, fees and pricing (G-5), and any money the business moves.
