# Security and audit: rules

Agency for Base. Each rule cites the Base docs page it comes from, read on 2026-12-16. When the page changes, the page wins: rewrite the rule at its source and note it in `LOG.md`. A rule nobody cited in two passes of the chief of staff is listed for retirement.

- **S-1** No agent ever holds, prints, generates or imports a private key or a seed phrase. Keys are {{OWNER}}'s, in their own terminal; the guard holds the commands that touch them. [Make a transaction](https://docs.base.org/get-started/make-a-transaction#send-a-transaction)
- **S-2** Public RPC endpoints are rate limited and best effort, not for production: a production plan names a dedicated provider or a node. [Connect to Base](https://docs.base.org/get-started/connect-to-base#network-details)
- **S-3** Fast bridges do not inherit Base's security; any bridge flow is tried on Sepolia and with a small amount first. [Bridges](https://docs.base.org/base-chain/network-information/ecosystem-bridges#fast-bridges)
- **S-4** Devnet test keys are public: never used on Base Mainnet or Base Sepolia. [Local devnet](https://docs.base.org/build-on-base/run-a-local-devnet)
- **S-5** Never settle against a frozen or stale price feed: check `answer > 0` and the age of `updatedAt`. [Tokenized stocks](https://docs.base.org/build-on-base/integrate-defi/list-tokenized-stocks#price-feeds)
- **S-6** Approve only the AllowanceHolder or Permit2 address the 0x API returns, never the Settler contract. [Trading](https://docs.base.org/build-on-base/integrate-defi/integrate-trading#route-a-swap-with-0x)
- **S-7** Before launch, follow Base's advice so wallets and security tools do not flag the app as malicious. [Avoid malicious flags](https://docs.base.org/specifications/security/avoid-malicious-flags)
- **S-8** A vulnerability in Base itself is reported through Base's bug bounty programs, never posted in public. [Report a vulnerability](https://docs.base.org/specifications/security/report-a-vulnerability)
- **S-0** Mainnet, keys, funds, upgrades and tokens are {{OWNER}}'s. Sepolia first. Never a private key.
