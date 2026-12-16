# Onchain data: rules

Agency for Base. Each rule cites its source: a Base docs page read on 2026-12-16, Base's public brand rules, or Agency itself for what is reserved to the founder. When the page changes, the page wins: rewrite the rule at its source and note it in `LOG.md`. A rule nobody cited in two passes of the chief of staff is listed for retirement.

- **O-1** Public endpoints are HTTP only and serve no debug, trace or txpool namespace; plan a dedicated provider or a node for those. [Connect to Base](https://docs.base.org/get-started/connect-to-base#network-details)
- **O-2** At 200 ms blocks a slow poll misses blocks: push (WebSocket) first, polling for reconciliation, an HTTPS fallback. [Vibenet](https://docs.base.org/build-on-base/test-on-vibenet#stream-with-websockets)
- **O-3** Watch payment events, backfill missed blocks, process each change idempotently. [Watch for payments](https://docs.base.org/build-on-base/accept-payments/watch-for-payments)
- **O-4** Every number shown to a user names its source: a contract, an event, a block range. [Base RPC](https://docs.base.org/base-chain/api-reference/rpc-overview)
- **O-5** Tokenized stock balances are raw `balanceOf` units; index `UIMultiplierUpdated` only. [Tokenized stocks](https://docs.base.org/build-on-base/integrate-defi/list-tokenized-stocks#integrator-rules-for-multipliers)
- **O-0** Mainnet, keys, funds, upgrades and tokens are {{OWNER}}'s. Sepolia first. Never a private key. (Agency for Base, reserved domains)
