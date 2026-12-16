# Brief: customer rewards in tokenized stocks

**Base's words.** Base's [Request for Builders: Tokenized Stocks](https://base.org/blog/request-for-builders-tokenized-stocks) (1 Sep 2026) lists "Gifting and Rewards": personal gifts of investments, and corporate loyalty tools where businesses give customers ownership directly.

**Start with the legal question.** Coinbase tokenized stocks are offered under Regulation S, only to persons in eligible jurisdictions outside the United States ([Tokenized stocks](https://docs.base.org/build-on-base/integrate-defi/list-tokenized-stocks)). Rule P-5 makes that a legal question for you before anything is built for real users.

**Paste this into the session:**

> Prototype a loyalty program that rewards a business's customers with fractions of a tokenized stock, on Base Sepolia with a test token only.
>
> 1. product: ask me the legal question first, with the Regulation S page as evidence (P-5): who may receive the reward, where. Build nothing for real users before my answer.
> 2. onchain-data: read tokenized stock records from the public Tokenized Stocks API ([overview](https://docs.base.org/sdks/tokenized-stocks/overview)); balances are raw units, multiplier events indexed (O-5); a price feed checked for freshness (S-5).
> 3. payments: rewards sent as one referenced batch with the payout contract, using a test ERC-20 on Base Sepolia in place of the stock ([Send a payout](https://docs.base.org/build-on-base/accept-payments/send-a-payout)).
> 4. onchain-ux: what a customer sees: the reward, its value with its source (O-4), and where it can be used.
> 5. security: a review before any mainnet question (P-4).
>
> Done when: a test batch of rewards is paid on Base Sepolia, each customer's balance reads back right, and the legal question waits in my queue. Mainnet, real stocks, funds and the legal answer are mine.

**What the install already gives:** the Regulation S rule, the tokenized stock data rules and the payout guide cited above; `legal`, `funds` and `mainnet` never unlock.

**What waits for you:** the legal answer, mainnet, real funds and which stocks.
