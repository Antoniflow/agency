# Brief: an agent that books and pays

**Base's words.** Under "Agentic Commerce", Base's [Request for Builders](https://base.org/blog/request-for-builders-1) (16 Jul 2026) asks for agents that take what a person wants and carry it to a completed transaction, naming shopping and checkout, booking and reservations, event tickets, and coupons. The [YC x Coinbase RFS](https://www.ycombinator.com/blog/build-onchain) (23 Sep 2025) also asks for "AI agents with wallets".

**Paste this into the session:**

> Build the first version of an agent that books one kind of thing for a person (pick one: event tickets, a table, a class) and pays for it in USDC, on Base Sepolia only.
>
> 1. product: name the user's first onchain moment and the one booking type (P-1, P-2). Write what we will measure, not a number (P-6).
> 2. payments: the seller side is a test API priced per request with Base Micropayments, the x402 clearing scheme, on Base Sepolia (G-3, [How micropayments work](https://docs.base.org/build-on-base/accept-payments/how-micropayments-work), [Pay per API request](https://docs.base.org/build-on-base/accept-payments/pay-per-api-request)). USDC by address (G-2).
> 3. wallets: the agent's wallet holds test funds from a Sepolia faucet only (W-3); a spend limit the person sets, with Coinbase Wallet SDK spend permissions (W-2).
> 4. security: what the agent may never do alone (S-9: no EIP-7702 authorization); a review before any mainnet question (P-4).
> 5. distribution: a Builder Code on the agent's transactions ([Builder Codes for agent developers](https://docs.base.org/specifications/builder-codes/for-agent-developers), D-4).
> 6. onchain-data: confirm each booking from payment events, once (O-3).
>
> Done when: one booking runs end to end on Base Sepolia, its payment is confirmed from chain data, and the spend limit refuses a booking over it. Mainnet, real funds and the price are questions for me.

**What the install already gives:** the payments, wallets and security rules cited above; the guard holds any mainnet send or a wallet tool that signs until you say yes.

**What waits for you:** mainnet (CDP x402 for production payments, per G-3), funds, prices and fees (G-5).
