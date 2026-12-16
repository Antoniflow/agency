# Predictions

Before a question to {{OWNER}}, the session predicts the answer; after the answer, the line is judged. The decision queue writes these lines (`python3 .agency/agency.py ask` then `score`): the predicted answer is the prediction. `python3 .agency/agency.py domains` reads this file and says where the session may decide alone: five right predictions in a row, never in a reserved domain. Append only.

One line per question, six fields separated by ` | `:

`- YYYY-MM-DD | domain | the question | predicted: ... | actual: ... | verdict`

Verdict: `right`, `wrong`, `pending` or `self` (decided alone in an earned domain; if {{OWNER}} undoes it, a `wrong` line follows).

Domains: one lower-case word chosen by the project and kept from one question to the next (for example `copy`, `design`, `onboarding`, `method`). Reserved, never decided alone: `money`, `legal`, `pricing`, `production`, `irreversible`, plus those `.agency/config.json` adds.

## Ledger

