# Measurement

What Agency measures, how, the counts observed so far, and what they cannot show.

## The quantity

For every question an agent asks the founder, the agent writes its predicted answer first. The founder's real answer scores the prediction:

- accepting the predicted answer: `right`;
- picking another proposed choice: `wrong`;
- free words: judged afterwards on their meaning, `right` or `wrong`, by the session that asked, under the rule that the judgement follows the founder's words and never the agent's opinion of its own work.

**Accuracy** is right divided by judged, per domain and per ISO week (`python3 .agency/agency.py stats --json`). Questions in the domain `production` (merges and releases) are reported apart, because a founder who agrees to most merges inflates accuracy without saying anything about taste.

**Autonomy** follows from the same ledger: a domain is earned at five consecutive `right` verdicts from the founder's own channel, with the lower end of the 95 % Wilson interval of its counted answers at 0.5 or more; one `wrong`, or one decision the founder undoes, resets it; one decision in five is audited. Reserved domains never unlock. The deployments below ran the earlier rule: five in a row, any channel.

## Observations so far

Source: the prediction ledgers and the decision queue of two private deployments, both software products built by one founder with Claude Code, read on 16 December 2026. The ledgers are not public. Counts only; no question text is reproduced here. The deployments ran an earlier, French-language version of this framework with the same rules.

### Deployment 1 (24 November to 15 December 2026)

| | Judged | Right | Accuracy |
| --- | ---: | ---: | ---: |
| All questions | 291 | 252 | 86.6 % |
| Release questions (`production`) | 158 | 156 | 98.7 % |
| All other questions | 133 | 96 | 72.2 % |
| of which reserved domains (money, legal, pricing, irreversible, one organisational) | 79 | 53 | 67.1 % |
| of which other domains (product, design, growth, method, support, accounts) | 54 | 43 | 79.6 % |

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

1. **Selection.** The agent chooses what to ask. The rise from 57 % to 87 % coincides with a growing brain, but also with the agent learning which questions are worth asking, and with the founder learning the queue. These effects are not separated.
2. **Self-judging.** 115 of 307 answers in deployment 1 were free text, scored by the session that asked. Those verdicts are the weakest in the ledger.
3. **Bulk acceptance.** The panel had a "follow the recommendations" button for non-reserved questions. One click accepts several predictions at once; in these deployments it cannot be told apart from individual clicks. From this version on, every verdict records its channel (`panel`, `terminal`, `bulk`, `chat`, `script`, `judged`), only one click or a real terminal extends a streak, and one question in five is asked blind.
4. **No baseline.** There is no period without Agency and no comparison with an agent that predicts without a brain.
5. **Small samples.** Weekly counts are between 6 and 61 judgements; per-domain counts between 1 and 32.

## What we will measure next

- **Held-out replay.** Freeze a set of past questions with their real answers; ask each new version of the brain to predict them without seeing the answer. Accuracy on the frozen set measures the brain, not the choice of questions.
- **Blind second judge.** A second model scores every free-text answer without seeing the prediction; we report its agreement with the asking session's verdict.
- **First-time-right per request.** The share of requests the founder accepts with no correction, and the founder's messages per request, before and after Agency is switched on.
- **Calibration of autonomy.** For each earned domain, the share of decisions taken alone that the founder later undoes.
