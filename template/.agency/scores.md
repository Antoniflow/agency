# Scores

The chief of staff's ledger of events, written at each pass. Score a behaviour (a rule by its id, or `new:<name>` when no rule exists), never an agent. Read by `python3 .agency/agency.py scores`, which says what to reinforce, keep or rewrite. Append only. No agent brief cites this file.

`- YYYY-MM-DD | team | behaviour | points | signal | proof`

| Signal | Points | When |
|---|---|---|
| `correction` | -2, or -3 when the same theme came back three times | {{OWNER}} corrects delivered work |
| `agreement` | +2 | {{OWNER}} approves, first time, work clearly tied to this behaviour |
| `miss` | -3 | a defect reached production, or a rollback |
| `result` | -3 to +3 | a real product measure, for a change that wrote its target before release |
| `help` | +1 | a room answer unblocked another team: judged on what the receiving team did next (it finished its work with the answer and did not ask again), never on the answer itself |
| `reinvented` | -1 | a solution redone although it was already written |
| `bet` | 0 to +2, never negative | what a bet taught, won or lost |
| `blocked` | +1 | a team said "I am blocked" or reported its own defect instead of guessing |
| `opinion` | -1 or +1, counts half | the chief of staff's own judgement, always written as such |

The proof is mandatory: {{OWNER}}'s words in quotes, a pull request number, a room thread. Verdicts: +4 or more over at least 3 events on 2 days, reinforce; -4 or less, rewrite the rule at its source; otherwise keep.

## Ledger

