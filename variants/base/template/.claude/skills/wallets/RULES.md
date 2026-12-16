# Wallets and onboarding: rules

Agency for Base. Each rule cites its source: a Base docs page read on 2026-12-16, Base's public brand rules, or Agency itself for what is reserved to the founder. When the page changes, the page wins: rewrite the rule at its source and note it in `LOG.md`. A rule nobody cited in two passes of the chief of staff is listed for retirement.

- **W-1** Build wallet connection, reads and transactions with wagmi and viem; OnchainKit is retired and has no replacement library. [Migrated products](https://docs.base.org/sdks/migrated-products#onchainkit)
- **W-2** Smart wallet sign in, sub accounts and spend permissions live in the Coinbase Wallet SDK on Coinbase Developer Platform; the package is still `@base-org/account`. [Migrated products](https://docs.base.org/sdks/migrated-products#base-account-sdk)
- **W-3** Test funds come from a Base Sepolia faucet named in the docs; real funds are never requested by an agent. [Get funds](https://docs.base.org/get-started/get-funds#testnet-base-sepolia)
- **W-4** Chain IDs: Base Mainnet 8453, Base Sepolia 84532. A wallet prompt always names which. [Connect to Base](https://docs.base.org/get-started/connect-to-base#network-details)
- **W-5** Send transactions through the sequencer endpoint and read through the RPC endpoint. [Connect to Base](https://docs.base.org/get-started/connect-to-base#network-details)
- **W-6** Coinbase Wallet (formerly Base App) opens every app as a standard web app in its in-app browser: no MiniKit or manifest needed. [Build on Base](https://docs.base.org/build-on-base/overview#build-for-coinbase-wallet)
- **W-0** Mainnet, keys, funds, upgrades and tokens are {{OWNER}}'s. Sepolia first. Never a private key. (Agency for Base, reserved domains)
