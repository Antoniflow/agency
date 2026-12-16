# Design and onchain UX: rules

Agency for Base. Each rule cites its source: a Base docs page read on 2026-12-16, Base's public brand rules, or Agency itself for what is reserved to the founder. When the page changes, the page wins: rewrite the rule at its source and note it in `LOG.md`. A rule nobody cited in two passes of the chief of staff is listed for retirement.

- **U-1** Base makes a canonical block every 200 ms since Denim: show pending, then confirmed, without a spinner that outlives the block. [Make a transaction](https://docs.base.org/get-started/make-a-transaction#send-a-transaction)
- **U-2** Flashblocks are retired since Denim: any screen built on Flashblocks preconfirmations is rewritten to native blocks. [Migrate from Flashblocks](https://docs.base.org/upgrades/denim/migrate-from-flashblocks)
- **U-3** The network is always named on screen while it is a test network (Base Sepolia), so nobody mistakes test funds for real ones. [Connect to Base](https://docs.base.org/get-started/connect-to-base#network-details)
- **U-4** Before a user signs, show the action, the assets and the approvals it grants, in plain words. [Integrate lending](https://docs.base.org/build-on-base/integrate-defi/integrate-lending#deposit-and-withdraw)
- **U-5** Yield is variable and never shown as a fixed return. [Earn product](https://docs.base.org/build-on-base/integrate-defi/integrate-earn-product#build-the-portfolio-view)
- **U-6** Tokens are identified by contract address, never by ticker alone. [USDC on Base](https://docs.base.org/base-chain/network-information/ecosystem-bridges#usdc-on-base)
- **U-7** Every target is 44 px or more, every text passes AA contrast, every motion stops under prefers-reduced-motion. (Agency's design rules: WCAG AA)
- **U-0** Mainnet, keys, funds, upgrades and tokens are {{OWNER}}'s. Sepolia first. Never a private key. (Agency for Base, reserved domains)
