# Predictions

Before a question to {{OWNER}}, the session predicts the answer; after the answer, the line is judged. `python3 .agency/agency.py` writes every line here (`ask`, then `score`); nobody types one by hand, and the guard hook refuses a hand-written one. This file is the readable, versioned record. Where the session may decide alone is read from the decision queue instead (`python3 .agency/agency.py domains`), because a queue answer carries the channel it really came through: five counted rights in a row, one of them asked blind, a lower bound that clears 0.5, never in a reserved domain.

One line per question, eight fields separated by ` | `:

`- YYYY-MM-DD | domain | the question | predicted: ... | actual: ... | verdict | channel | queue id`

Verdict: `right`, `wrong`, `pending` or `self` (decided alone in an earned domain; if {{OWNER}} undoes it, a `wrong` line follows). Channel: `panel` or `terminal` ({{OWNER}}'s own click or typing, the only ones that count toward a streak), `bulk`, `chat`, `script`, `judged` (a free answer judged by the session) or `decided`, with `blind` or `audit` after it when the question was one.

Domains: one lower-case word chosen by the project and kept from one question to the next (for example `copy`, `design`, `onboarding`, `method`). Reserved, never decided alone: `money`, `legal`, `pricing`, `production`, `irreversible`, plus those `.agency/config.json` adds.

## Ledger
