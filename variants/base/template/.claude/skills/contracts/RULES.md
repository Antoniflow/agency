# Smart contracts: rules

Agency for Base. Each rule cites the Base docs page it comes from, read on 2026-12-16. When the page changes, the page wins: rewrite the rule at its source and note it in `LOG.md`. A rule nobody cited in two passes of the chief of staff is listed for retirement.

- **C-1** Sepolia first: every deploy goes to Base Sepolia (chain ID 84532, RPC https://sepolia.base.org) or a local node. A mainnet deploy is a release: ask production with the exact command, and the guard holds it. [Deploy a contract](https://docs.base.org/build-on-base/deploy-a-smart-contract#deploy-a-contract)
- **C-2** The signer is a Foundry keystore (`--account <name>`) that {{OWNER}} imports in their own terminal, or `--unlocked` on a local node. Never `--private-key`, never a key in a file, an argument or the environment. [Deploy a contract](https://docs.base.org/build-on-base/deploy-a-smart-contract#deploy-a-contract)
- **C-3** `forge create` without `--broadcast` is a dry run: run it first. [Deploy a contract](https://docs.base.org/build-on-base/deploy-a-smart-contract#deploy-a-contract)
- **C-4** Foundry v1.8.4 or later for Base's native precompiles, v1.9.0 or later with `hardfork = "base:Denim"` for Denim; earlier versions make B20 calls fail locally. Check `forge --version` before blaming the code. [Deploy a contract](https://docs.base.org/build-on-base/deploy-a-smart-contract#how-base-differs)
- **C-5** With 200 ms blocks about five blocks share a timestamp: count time with `block.timestamp`, never with block numbers. [Local devnet](https://docs.base.org/build-on-base/run-a-local-devnet#block-timing)
- **C-6** B20 method and event signatures are consensus surface and can change at a network upgrade: read the changelog before each upgrade. [Deploy a contract](https://docs.base.org/build-on-base/deploy-a-smart-contract#token-standards)
- **C-7** An upgradeable proxy, its admin and any upgrade are reserved to {{OWNER}} (domain upgrades).
- **C-0** Mainnet, keys, funds, upgrades and tokens are {{OWNER}}'s. Sepolia first. Never a private key.
