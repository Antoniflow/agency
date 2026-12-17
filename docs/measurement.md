# Measurement

What Agency measures, how, the counts observed, and what they cannot show.

## The quantity

For every question an agent asks the founder, the agent writes its predicted answer first. The founder's real answer scores the prediction:

- accepting the predicted answer: `right`;
- picking another proposed choice: `wrong`;
- free words: judged afterwards on their meaning, `right` or `wrong`, by the session that asked, under the rule that the judgement follows the founder's words and never the agent's opinion of its own work.

**Accuracy** is right divided by judged, per domain and per ISO week (`python3 .agency/agency.py stats --json`). Questions in the domain `production` (merges and releases) are reported apart, because a founder who agrees to most merges inflates accuracy without saying anything about taste.

**Autonomy** follows from the same answers, read from the queue: a domain is earned at five consecutive `right` verdicts from the founder's own channel, at least two of them asked blind, with the lower end of the 95 % Wilson interval of its counted answers at 0.5 or more; one `wrong` from any channel, a wrong audit or one decision the founder undoes resets it; about one decision in five is audited, at random. An audit offers two answers, the decision and "No, not this"; any other words count as "No", and no session judges them. Which open questions are blind is shown to the founder, never to the agent, and a blind question the agent withdraws counts as a miss. Reserved domains never unlock.

**Baselines** (`stats`): on questions answered by a click among offered answers, the accuracy of a uniform guess among them and of always giving each domain's most frequent answer, next to the agent's (a founder who says yes to almost everything makes the majority baseline high, and the agent has to beat that one, not chance); in the domains that can be earned, accuracy on blind questions against accuracy with the prediction shown; and questions and decisions per ISO week.

## Observations

Source: the prediction ledgers and the decision queue of two private deployments, both software products built by one founder with Claude Code, read on 16 December 2026. The ledgers are not public. Counts only; no question text is reproduced here. In these deployments answers did not record their channel, no question was asked blind and no decision was audited.

### Deployment 1 (24 November to 15 December 2026)

| | Judged | Right | Accuracy |
| --- | ---: | ---: | ---: |
| All questions | 291 | 252 | 86.6 % |
| Release questions (`production`) | 158 | 156 | 98.7 % |
| All other questions | 133 | 96 | 72.2 % |
| of which reserved domains (money, legal, pricing, irreversible, one organisational) | 79 | 53 | 67.1 % |
| of which other domains (product, design, growth, method, support, accounts) | 54 | 43 | 79.6 % |

"Right" means the prediction matched the answer recorded. The ledger does not say whether an answer was a click, a bulk click or free words judged by the session, so an unknown share of those matches were judged by the agent itself. The difference between reserved and other domains is not significant at these sample sizes (Fisher exact test, two-sided p = 0.12).

Excluding release questions, by ISO week:

| Week | Judged | Right | Accuracy |
| --- | ---: | ---: | ---: |
| 2026-W48 (from 24 Nov) | 61 | 35 | 57.4 % |
| 2026-W49 | 26 | 22 | 84.6 % |
| 2026-W50 | 40 | 35 | 87.5 % |
| 2026-W51 (14 and 15 Dec only) | 6 | 4 | 66.7 % |

Other counts from the same deployment: 320 questions asked and 2 decisions taken alone; of 307 answers, 181 were given in the queue panel (146 accepted the prediction, 18 picked another choice, 17 free text) and 126 in the conversation (28 matching the prediction, 98 free text). One domain, `method`, reached the five-in-a-row streak (14 right of 14); no other non-reserved domain held five in a row at the end of the period.

### Deployment 2 (20 November to 15 December 2026)

The ledger holds 44 `right`, 0 `wrong` and 3 decisions taken alone. We do not report this as an accuracy. A ledger with no wrong entry in 44 more likely reflects how verdicts were recorded in that deployment than how good its predictions were.

## What these numbers cannot show

1. **Selection.** The agent chooses what to ask. The rate went from 57 % to 87 % while the mix of domains asked also changed; the change of mix alone could move that rate. Over the same weeks the agent learned which questions are worth asking and the founder learned the queue. These effects are not separated, so the rise is not evidence that the brain improved.
2. **Self-judging.** 115 of 307 answers in deployment 1 were free text, scored by the session that asked. Those verdicts are the weakest in the ledger.
3. **Bulk acceptance.** The panel's "follow the recommendations" button accepts several predictions with one click; in these deployments it cannot be told apart from individual clicks. Agency records every verdict's channel (`panel`, `terminal`, `bulk`, `chat`, `script`, `judged`), only one click or a terminal no Claude Code process started extends a streak, and about one question in five is asked blind.
4. **No baseline.** These deployments had no period without Agency, no chance baseline and no blind questions. `stats` reports chance, each domain's majority answer, and blind against shown within the domains that can be earned; a period without Agency and a comparison with an agent that predicts without a brain are still to run.
5. **Small samples.** Weekly counts are between 6 and 61 judgements; per-domain counts between 1 and 32.

## What we will measure next

- **Held-out replay.** Freeze a set of past questions with their real answers; ask the brain, as it grows, to predict them without seeing the answer. Accuracy on the frozen set measures the brain, not the choice of questions.
- **Blind second judge.** A second model scores every free-text answer without seeing the prediction; we report its agreement with the asking session's verdict.
- **First-time-right per request.** The share of requests the founder accepts with no correction, and the founder's messages per request, with Agency switched on and with it switched off.
- **Calibration of autonomy.** For each earned domain, the share of audited decisions the founder changes, and the share of decisions taken alone that the founder later undoes. The audits collect this; there are no numbers from use yet.

## The gate, simulated

The gate requires a minimum of evidence; it does not prove accuracy. [`tools/gate_sim.py`](../tools/gate_sim.py) runs simulated answers through it (100,000 runs per line, seed 1, the gate checked after every answer as Agency does). Within 54 counted answers in one domain:

| Accuracy of the agent | Streak alone | Streak and bound | With one blind right | Agency: two blind rights |
| ---: | ---: | ---: | ---: | ---: |
| 50 % | 58.3 % | 10.7 % | 8.7 % | 4.9 % |
| 60 % | 85.9 % | 45.1 % | 39.0 % | 25.3 % |
| 70 % | 98.1 % | 88.7 % | 83.2 % | 63.7 % |
| 80 % | 100.0 % | 99.7 % | 98.8 % | 89.8 % |
| 90 % | 100.0 % | 100.0 % | 100.0 % | 98.7 % |

Three caveats go with that table. A founder has several domains: with six, each at 54 answers, an agent right half the time earns at least one of them in 26.0 % of runs. A session whose shown predictions are agreed with 20 points more than its blind ones deserve (`--blind-drop 0.2`) earns a domain at 70 % shown accuracy in 36.9 % of runs, against 63.1 % with one blind right. And the bound is checked after every answer, which a fixed-sample interval does not allow for; an anytime-valid test is under What's next.

After a domain is earned, the audits keep checking. The wrong decisions applied before an audit catches one follow a geometric law with mean (1 - 1/5) / (1/5) = 4, whatever the agent's accuracy: in 10.7 % of earnings ten or more pass, in 1.2 % twenty or more. Per 100 decisions taken alone, that is 40 wrong ones at 50 % accuracy and 8 at 90 %. A revoked domain can be earned again, so over a long run the total has no bound; the numbers are per earning. Each of those decisions is shown to the founder with its undo, and an undo revokes the domain at once; the simulation leaves undos out.
