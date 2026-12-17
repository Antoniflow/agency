# The Base Disk

Disk 01 for Agency, installed under the name Agency for Base. Agency is a harness on your taste that learns how you decide; a disk is borrowed taste that upgrades it for one field. This one is for founders building on [Base](https://docs.base.org): Agency, plus ten teams that read the Base docs before they ask you, try everything on Base Sepolia first, and leave mainnet, keys, funds, upgrades and tokens with you.

**Independent.** The Base Disk is a variant of Agency, made by Agency's author. It is not made, reviewed, sponsored or endorsed by Base or Coinbase, and it ships no Base logo or typeface. Its facts come from the public Base docs, read on 16 December 2026, and every one links the page it comes from.

## Install

```sh
gh repo clone Antoniflow/agency ~/.agency          # private repository: access is given person by person
cd your-base-app && python3 ~/.agency/variants/base/install.py --owner "Your name"
python3 .agency/agency.py doctor && claude
```

`install.py` runs Agency's own `init` unchanged, then adds the teams and the Base lines of `.agency/config.json`. It never overwrites a file that exists and never removes a reserved domain; run it again from your own terminal to upgrade. Optional, so the teams read the docs live: `claude mcp add --transport http base-docs https://docs.base.org/mcp` ([Base docs for AI agents](https://docs.base.org/get-started/resources-for-ai-agents#quick-setup)).

## Start from what Base wants built

[`briefs/`](briefs/README.md) holds three starter briefs taken from lists Base published of the products it wants to see (agents for everyday commerce, stablecoin checkout for traditional businesses, rewards in tokenized stocks), each linked to its source. Paste one into a session in a repository where the variant is installed.

## What it adds

| Path in your project | What it is |
| --- | --- |
| `.claude/agents/<team>.md` | Nine team agents (grouped "Agency for Base" in the panel) and a Base section for the chief of staff |
| `.claude/skills/<team>/RULES.md` | Each team's rules; each rule that comes from the docs links its page |
| `.claude/skills/<team>/LOG.md` | One line per run, ending with the rules applied |
| `.claude/memory/base-<team>.md` | The team's memory, seeded from the docs, every line with its link; `base-network.md` holds the shared network facts |
| `.agency/config.json` | Five reserved domains, five release commands and the wallet tools the guard holds, five reserved wordings |
| `.agency/variant.json` | Which variant and version is installed |

## The roster

| Team | Owns | Asks first |
| --- | --- | --- |
| `product` | The user's first onchain moment, the solution area, the order of work, what goes to Sepolia first | onchain-ux, contracts, growth |
| `onchain-ux` | Connect, sign, pending, confirmed, failed; fees and networks in plain words; 200 ms blocks; 390 and 1440 px | wallets, payments, product |
| `contracts` | Solidity, Foundry tests, deploy scripts, verification, B20 integrations, every Base Sepolia deploy | security, onchain-data, payments |
| `security` | Threat models, review, audit prep, keys policy, bridge and price feed risks, incident plan | contracts, wallets, payments |
| `wallets` | wagmi and viem, the Coinbase Wallet SDK (`@base-org/account`), sign in, spend permissions, test funds, onboarding | onchain-ux, security, payments |
| `payments` | The payment lifecycle, USDC and EURC, x402 micropayments, gas sponsorship, reconciliation | contracts, onchain-data, wallets |
| `distribution` | Coinbase Wallet's in-app browser, the Base Dashboard, the Farcaster spec when wanted, Basenames, Builder Codes | growth, onchain-ux, wallets |
| `onchain-data` | RPC reads, events, backfills, confirmations, indexers, providers and rate limits | contracts, payments, growth |
| `growth` | First users, Base's builder programs, launch messages, Base Verify, growth measures | product, distribution, onchain-data |
| `chief-of-staff` | Raised threads, escalation with a prediction, the pass after each release | (the main session) |

## What stays with you

`mainnet`, `keys`, `funds`, `upgrades` and `tokens` are reserved, on top of Agency's `money`, `legal`, `pricing`, `production` and `irreversible`. They never unlock.

- `decide` refuses their wordings under any domain (`reserved_wordings` in `config.json`), and `ask` takes them only in a reserved domain.
- The guard holds, until your yes to a `production` question that quotes the exact command: a deploy or a transaction that does not name Base Sepolia or a local node; anything that names Base Mainnet with a broadcast, a send or a deploy; `--private-key`, a mnemonic, a key in the environment, `cast wallet import`; a mainnet proxy upgrade.
- The guard reads what an agent types and the MCP tools it calls. It is not a sandbox. It judges each part of a chained command alone and takes the network from the `--rpc-url`, `--fork-url` or `--chain` value; an RPC given only as a variable counts as mainnet. It cannot see inside a script: a payout script that takes mainnet from `.env` runs. Keep keys in a keystore you import yourself, out of the agent's reach.
- The install adds Claude Code deny rules to `.claude/settings.json`, so no Read tool call opens `.env` or `~/.foundry/keystores`.
- Agents run on Opus, the model Agency's teams use; each room question and answer is a model call billed to your Claude plan or API key.

## The example and the run

`example/kettle/` is Kettle, an example tip jar, and its founder Ines. It is a teaching contract, not audited: never deploy it where it could hold real funds.

`bash variants/base/e2e.sh [<output folder>]` runs the whole thing from a clean install: Agency for Base in a temporary repository, live reads on Base Sepolia, Kettle's deploy simulated against live Sepolia state, a deploy on a local fork of Base Sepolia with an unlocked dev account (no key, no funds), then a real headless Claude Code session in that repository where one team answers another in the room and the mainnet deploy stops at the founder. `--no-session` skips the Claude Code part, and `--keep` leaves the repository and the fork running. The headless session needs the `claude` command line signed in; without it, agents can work in the kept repository with each command handed first to its guard as Claude Code would (`e2e_guarded.sh`). Nothing is broadcast to Base Sepolia or Base Mainnet. The run of 16 December 2026, with every output, is in [`runs/2026-12-16.md`](runs/2026-12-16.md).

## Tests

`bash tests/base_variant_test.sh` installs from scratch in a temporary repository and checks the teams, the memories' links, the reserved domains and wordings, the guard on mainnet and Sepolia commands, the room, and a second install. No network.
