# Measurement

What Agency measures, how, the counts observed so far, and what they cannot show.

## The quantity

For every question an agent asks the founder, the agent writes its predicted answer first. The founder's real answer scores the prediction:

- accepting the predicted answer: `right`;
- picking another proposed choice: `wrong`;
- free words: judged afterwards on their meaning, `right` or `wrong`, by the session that asked, under the rule that the judgement follows the founder's words and never the agent's opinion of its own work.

**Accuracy** is right divided by judged, per domain and per ISO week (`python3 .agency/agency.py stats --json`). Questions in the domain `production` (merges and releases) are reported apart, because a founder who agrees to most merges inflates accuracy without saying anything about taste.

**Autonomy** follows from the same answers, read from the queue: a domain is earned at five consecutive `right` verdicts from the founder's own channel, at least two of them asked blind, with the lower end of the 95 % Wilson interval of its counted answers at 0.5 or more; one `wrong` from any channel, a wrong audit or one decision the founder undoes resets it; about one decision in five is audited, at random. An audit offers two answers, the decision and "No, not this"; any other words count as "No", and no session judges them. Which open questions are blind is shown to the founder, never to the agent, and a blind question the agent withdraws counts as a miss. Reserved domains never unlock.

**Baselines** (`stats`): on questions answered by a click among offered answers, the accuracy of a uniform guess among them and of always giving each domain's most frequent answer, next to the agent's (a founder who says yes to almost everything makes the majority baseline high, and the agent has to beat that one, not chance); in the domains that can be earned, accuracy on blind questions against accuracy with the prediction shown; and questions and decisions per ISO week.

## Observations so far

Source: the prediction ledgers and the decision queue of two private deployments, both software products built by one founder with Claude Code, read on 16 December 2026. The ledgers are not public. Counts only; no question text is reproduced here. The deployments ran an earlier, French-language version of this framework, under an earlier rule: five right in a row on any channel, no blind questions, no audits, no channel recorded.

### Deployment 1 (24 November to 15 December 2026)

| | Judged | Right | Accuracy |
| --- | ---: | ---: | ---: |
| All questions | 291 | 252 | 86.6 % |
| Release questions (`production`) | 158 | 156 | 98.7 % |
| All other questions | 133 | 96 | 72.2 % |
| of which reserved domains (money, legal, pricing, irreversible, one organisational) | 79 | 53 | 67.1 % |
| of which other domains (product, design, growth, method, support, accounts) | 54 | 43 | 79.6 % |

"Right" means the prediction matched the answer recorded. That version did not record whether an answer was a click, a bulk click or free words judged by the session, so an unknown share of those matches were judged by the agent itself. The difference between reserved and other domains is not significant at these sample sizes (Fisher exact test, two-sided p = 0.12).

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
3. **Bulk acceptance.** The panel had a "follow the recommendations" button for non-reserved questions. One click accepts several predictions at once; in these deployments it cannot be told apart from individual clicks. From this version on, every verdict records its channel (`panel`, `terminal`, `bulk`, `chat`, `script`, `judged`), only one click or a terminal no Claude Code process started extends a streak, and about one question in five is asked blind.
4. **No baseline.** These deployments had no period without Agency, no chance baseline and no blind questions. This version reports chance, each domain's majority answer, and blind against shown within the domains that can be earned, in `stats`; a period without Agency and a comparison with an agent that predicts without a brain are still to run.
5. **Small samples.** Weekly counts are between 6 and 61 judgements; per-domain counts between 1 and 32.

## What we will measure next

- **Held-out replay.** Freeze a set of past questions with their real answers; ask each new version of the brain to predict them without seeing the answer. Accuracy on the frozen set measures the brain, not the choice of questions.
- **Blind second judge.** A second model scores every free-text answer without seeing the prediction; we report its agreement with the asking session's verdict.
- **First-time-right per request.** The share of requests the founder accepts with no correction, and the founder's messages per request, before and after Agency is switched on.
- **Calibration of autonomy.** For each earned domain, the share of audited decisions the founder changes, and the share of decisions taken alone that the founder later undoes. The audits are built; the first numbers will come from use.
