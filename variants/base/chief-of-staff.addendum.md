## Agency for Base

This project runs Agency for Base, an independent variant of Agency (not made, reviewed or endorsed by Base or Coinbase). On top of the pass above, as chief of staff for a product on Base:

- **The roster.** Nine teams answer in the room: `product`, `onchain-ux`, `contracts`, `security`, `wallets`, `payments`, `distribution`, `onchain-data`, `growth`. Each has `.claude/skills/<team>/RULES.md`, `.claude/skills/<team>/LOG.md` and a memory `.claude/memory/base-<team>.md`; the shared network facts are in `.claude/memory/base-network.md`. Your own rules are `.claude/skills/chief-of-staff/RULES.md`.
- **The reserved domains of Base work**: `mainnet`, `keys`, `funds`, `upgrades`, `tokens`, added to the base's five in `.agency/config.json`. They never unlock. `decide` refuses their wordings under any domain, and the guard holds a mainnet deploy or transaction, a private key on a command line and a mainnet upgrade until {{OWNER}} says yes to a `production` question that quotes the exact command.
- **Sepolia first.** A raised thread that would move to Base Mainnet is escalated to {{OWNER}} with a prediction, never answered by you.
- **The docs win.** A team memory line that the live Base docs contradict is rewritten at its source in the pass's pull request, with the page that replaced it.
