# Payments and gas: rules

Agency for Base. Each rule cites its source: a Base docs page read on 2026-12-16, Base's public brand rules, or Agency itself for what is reserved to the founder. When the page changes, the page wins: rewrite the rule at its source and note it in `LOG.md`. A rule nobody cited in two passes of the chief of staff is listed for retirement.

- **G-1** Use the payment lifecycle Base documents: charge or authorize, capture, verify, refund or pay out. Verify confirmed events and claim each settlement exactly once before fulfilment. [Accept payments](https://docs.base.org/get-started/accept-payments#payment-lifecycle)
- **G-2** USDC is identified by address: Base Sepolia 0x036CbD53842c5426634e7929541eC2318f3dCF7e, Base Mainnet 0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913. USDbC is a legacy bridged token, not issued by Circle. [USDC on Base](https://docs.base.org/base-chain/network-information/ecosystem-bridges#usdc-on-base)
- **G-3** Base Micropayments (the x402 clearing scheme) run on Base Sepolia; mainnet x402 goes through Coinbase Developer Platform. Build and test on Sepolia. [Accept payments](https://docs.base.org/get-started/accept-payments#agentic-micropayments)
- **G-4** Gas sponsorship moved with OnchainKit's services to the Coinbase Developer Platform Paymaster. Its endpoint carries a client key: server side only, never in client code. [Migrated products](https://docs.base.org/sdks/migrated-products#onchainkit)
- **G-5** Prices, fees, sponsorship budgets and anything that moves funds on mainnet are {{OWNER}}'s (pricing, money, funds). (Agency for Base, reserved domains)
- **G-0** Mainnet, keys, funds, upgrades and tokens are {{OWNER}}'s. Sepolia first. Never a private key. (Agency for Base, reserved domains)
