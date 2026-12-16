<h1 align="center">Agency</h1>

<p align="center">
  <strong>For the solo founder building a product with Claude Code: agents that learn how you decide from your own words, and stop asking only where their predictions have matched your answers.</strong>
</p>

<p align="center">
  <a href="#install">Install</a> · <a href="template/.agency/CHARTER.md">Charter</a> · <a href="docs/measurement.md">Measurement</a> · <a href="examples/minimal">Example</a> · <a href="#limits">Limits</a>
</p>

You are building a product on your own. With [Claude Code](https://docs.claude.com/en/docs/claude-code/overview) you can set up a designer, a copywriter, a back-end engineer and a reviewer as agents in an afternoon. Agency organises the work around them: the main session acts as your chief of staff, the agents get a room to ask each other before they ask you, and the decisions that are yours wait in one queue. Agency keeps a **brain**: the founder's decision rules, in the founder's own dated words. Every question the agent asks carries a **prediction** of the founder's answer, and each prediction is scored against the real answer. The agent earns the right to decide alone **domain by domain**, only after five correct predictions in a row from the founder's own clicks, two of them asked without the prediction on screen, and never in money, legal, pricing, production or anything irreversible. A hook that Claude Code runs before each tool call enforces those limits in code. Agency is one Python file with no dependencies and installs into any git repository in a few commands. An earlier, French-language version has run daily since November 2026 on two private software products built by one founder; the numbers below come from it. This English release is new.

In plain words: a **domain** is a kind of decision (copy, design, pricing). A **prediction** is the answer the agent bets you will give. A **streak** is how many predictions in a row matched your answer in one domain. The **brain** is a short file of your rules, in your words. The **queue** is the list of questions waiting for you. A **ledger** is a plain text file in git where every scored prediction is kept.

## The problem

When one founder builds a product with a team of agents, the founder becomes the bottleneck. Every agent stops to ask: the label of a button, what an empty screen shows, whether the free plan gets exports, whether to merge. The questions arrive one at a time across sessions, and the founder answers the same kind of question again and again. The agents do not remember how the founder decides, so the founder spends time restating the same preferences instead of on the calls only a founder makes, such as who the product is for, what it costs and when it launches. Letting the agent decide more is unsafe without evidence that it decides the way the founder would.

## The solution

Agency scores every question. Before asking, the agent writes the answer it predicts the founder will give. The founder answers in one place, a queue shared by every session. Each answer marks the prediction right or wrong, and the count is kept per domain (copy, design, onboarding, method). After five correct predictions in a row in a domain, the agent may decide reversible matters there alone; the founder sees each such decision and can undo it. About one of those decisions in five, drawn at random, goes back to the founder first, and a single wrong answer or undo resets the count. The founder's corrections become dated lines in the brain, so the next session starts from what the last one learned.

## Install

**The repository is private for now**, so the commands below work only for people it is shared with. It needs [Claude Code](https://docs.claude.com/en/docs/claude-code/overview), Python 3.8 or later, git 2.31 or later, and macOS or Linux. Windows is not supported; WSL is untested.

```sh
# 1. Get Agency
gh repo clone Antoniflow/agency ~/.agency

# 2. Install it into your product's git repository, naming whose decisions it learns
cd your-product
python3 ~/.agency/agency.py init --owner "Your name"

# 3. Write three of your rules, in your own words (one command per rule)
python3 .agency/agency.py brain add rule "New users reach a first result in two minutes" "two minutes, no more"

# 4. Commit, check, then work in Claude Code as usual
git add .agency .claude .gitattributes && git commit -m "Agency"
python3 .agency/agency.py doctor
claude
```

`init` adds a `.agency/` folder (the brain, the ledgers, the charter and a copy of `agency.py`), a `chief-of-staff` agent, three hooks in `.claude/settings.json` (the session brief, the answers at each turn, and the guard before each tool call) and a `.gitattributes` line so ledgers from two branches merge without a conflict. It writes the checksum of the copy it installs to `.agency/agency.py.sha256`, and `doctor` compares the installed copy against it. It never overwrites a brain, a ledger or a setting that already exists; run it again to upgrade, from your own terminal. `doctor` runs the hooks once, tries the guard on calls it must refuse and calls it must let through, and warns while the brain is empty. `python3 .agency/agency.py off` switches Agency off for one clone and changes nothing else.

To see it work, with a fictional founder, in a throwaway repository: `bash ~/.agency/examples/minimal/demo.sh`.

## Data and network

Agency makes no network call. It has no telemetry and no server, and runs only `git` on your machine. The panel listens on 127.0.0.1. What it reads and writes:

- **Committed with your product** (`.agency/*.md`): the brain; one line per scored prediction, with the question, the predicted answer and your answer in full (`predictions.md`); behaviour scores that quote your words (`scores.md`); the chief of staff's reports (`reports.md`); bets (`bets.md`). On a public repository, all of it is public.
- **Kept out of git** (in the git common folder): the queue with your answers, the room, projects, settings and the on/off switch.
- **Read, never copied**: the panel's Results read this repository's Claude Code transcripts in `~/.claude/projects`, on your machine, to count requests, corrections and tokens.
- **Sent to the model**: the hooks add the brain and the chief of staff's instructions to every Claude Code session, and each answer to the session that asked. Like everything in a session, they reach the model provider.

The queue refuses common secrets (API keys, private keys, database URLs) and common personal data shapes: e-mail addresses, phone numbers, US social security numbers, IBANs (checked with their checksum, so a product code is not one) and card numbers (checked with Luhn). The guard refuses the same shapes written into a committed `.agency/*.md` file, and refuses any shell write to the brain. It is not a personal data filter: names, dates of birth and health details pass, so a health or finance product should keep patient and customer data out of questions.

## The panel

```sh
python3 .agency/agency.py panel
```

The panel is the founder's view of Agency in the browser. It reads the same files as the command line, refreshes every few seconds and has four tabs:

- **In progress**: each big project as a card (bar, time left, moving or waiting on you, its lots and their steps, then the steps paid once for all: merge, full check, real-user test, ship), and what finished lately. Sessions feed it with `agency.py project open | step | point | done`; a small task is never written there.
- **To decide**: the open questions (one click accepts the prediction, a reserved question asks for its own confirmation, a blind question hides the prediction, "follow the recommendations" for the rest, recorded as bulk clicks that never extend a streak, or your own words), what was decided for you (with Undo), what you answered and whether the prediction was right.
- **Teams**: Team (the agents of `.claude/agents/`, grouped by a `group:` line, active or at rest, missions in 14 days), Health (a log or a rules file over its cap, an agent at rest; safe to fix or needs you), Results (first-try success and messages per request over 14 days against the 14 before, cost per first-try success priced at public API list prices, which is not what a subscription costs, where the resource went by team; read from this repository's Claude Code transcripts, and when there are none the screen says what it will measure instead of a number), Settings (autonomy 1 See, 2 Propose, 3 Automatic upkeep, which never merges; open the panel at session start).
- **Learning**: the system at a glance and the predictions by domain, Notes (to review, to reinforce, under observation), Room, Bets (`agency.py bet add`, a new idea written before it is tried, with how we will know and how we undo it), the chief of staff's Report, Brain, Guardrails.

Teams and Learning carry the switch that turns Agency off or on for this clone. The panel listens on this machine only (127.0.0.1). Its link carries a token that works once: the page trades it for a session key kept in the tab, so a copied link opens nothing, and another website open in the same browser can neither read the panel nor write to it. Started from a shell that Claude Code runs, the panel opens in your browser and prints no link, so an agent never holds it. To see it on a fictional week, with nothing of yours in it and fictional transcripts for the measures: `bash ~/.agency/examples/minimal/panel-demo.sh`.

## How a question travels

```sh
# The agent asks, with its prediction. It does not wait: it keeps working.
python3 .agency/agency.py ask copy "Label of the signup button?" --predict "Start now" --choice "Create account"

# The founder empties the queue in one go: in the panel, or in the terminal (Enter accepts the prediction).
python3 .agency/agency.py panel     # or: python3 .agency/agency.py review

# At the agent's next turn, the answer arrives; the prediction is scored.
python3 .agency/agency.py score q1

# Five right in a row in "copy", from your own clicks or terminal, two of them asked blind:
# the agent may now decide copy alone, says so, and says how to undo it.
python3 .agency/agency.py domains
python3 .agency/agency.py decide copy "Label of the cancel link?" --decision "Cancel" --undo "Back to Close"
```

The sections below cover the seven parts of Agency:

1. **[A brain in the founder's words](#a-brain-in-the-founders-words):** decision rules are dated quotations, not summaries, loaded at the start of every session and capped at 12 KB so they never crowd out the work.
2. **[Every question is a prediction](#every-question-is-a-prediction):** a question cannot enter the queue without the agent's predicted answer, so every interruption of the founder produces a labelled data point.
3. **[Autonomy is earned per domain](#autonomy-is-earned-per-domain):** five right predictions in a row from your own answers, two of them asked blind, with enough evidence overall, unlock reversible decisions in that domain only; about one in five is still audited, at random; one wrong or one undo resets it; reserved domains never unlock.
4. **[One queue, many sessions](#one-queue-many-sessions):** questions from every session and work copy wait in one ranked queue; sessions never block on a question that does not block them.
5. **[A room where teams staff each other](#a-room-where-teams-staff-each-other):** a blocked agent asks the team that knows; what is already written answers first; a question no team can answer ends in the founder's queue.
6. **[A reinforcement pass, not a reward model](#a-reinforcement-pass-not-a-reward-model):** after each release a chief-of-staff agent scores behaviours with the founder's words as proof and proposes rule changes in a pull request the founder can read and revert.
7. **[A guard the agent does not run](#a-guard-the-agent-does-not-run):** a hook that Claude Code calls before each tool call refuses forged answers, edits to Agency's own state and any release the founder has not said yes to.

## A brain in the founder's words

Most agent memory stores what the agent concluded. Agency stores what the founder said, with the date of their latest words, so a rule can be traced, questioned and retired. Three lines from the [fictional example](examples/minimal/brain.md):

```
- [rule] (2026-12-02) A new user sends a first invoice in under two minutes. "two minutes, from sign-up to a sent invoice"
- [taste] (2026-12-01) Shorter text wins over complete text. "cut it in half"
- [proof] (2026-12-09) The "money owed" dashboard keeps more new users than the invoice list, so it stays the home screen. "the numbers win"
```

The core (`.agency/brain.md`) holds what is true for all work and is sent by the `SessionStart` hook, with the instructions that make the session a chief of staff. Domain detail lives in annexes read only when the work touches that domain. A line older than 60 days is sent marked "reconfirm". A `proof` line, a real measurement that contradicted a taste, wins over the taste. Above 18 KB the brain is not sent at all, so a brain that grows without pruning fails at once and visibly instead of degrading slowly.

## Every question is a prediction

`ask` refuses a question without `--predict`. The founder's answer scores it: accepting the prediction is `right`, picking another proposed choice is `wrong`, and free words are judged afterwards on their meaning (`score q7 --verdict right|wrong`), never on the agent's opinion of its own work. Each judged prediction becomes one line of `.agency/predictions.md`, a plain append-only ledger in git:

```
- 2026-12-03 | copy | Label of the signup button? | predicted: Start now | actual: "Start now" | right | panel | q12
```

The seventh field says where the answer came from: `panel` (one click), `terminal` (typed by you), `bulk` (the follow-all button), `chat` (relayed by the session), `script` (typed from a shell with no terminal, or from any shell Claude Code started) or `judged` (free words judged by the session), with `blind` or `audit` added when they apply. The last field is the question's id in the queue. The ledger is the readable record; the gate reads the queue, where each answer carries the channel it really came through, so a line typed into the ledger by hand earns nothing. About one question in five is asked **blind**, drawn at random when it is asked: the panel and `review` hide the prediction and show the choices in a fixed order, so those answers say how good the brain is, not how often you accept a default. Which open questions are blind is shown to the founder, never to the agent, and a blind question the agent withdraws counts as a miss, so withdrawing and asking again cannot redraw it.

The queue also refuses what should never be written there: secrets, common personal data shapes, personal questions, and any merge or release question outside the reserved domain `production`.

## Autonomy is earned per domain

`decide` reads the domain's answers from the queue, in the order they were given, and lets the agent act alone only when all of these hold:

- the last five verdicts are `right` and came from the founder's own channel: one click in the panel, or typing in a terminal that no Claude Code process started. Bulk clicks, chat relays, script answers and free answers judged by the session never extend a streak; a `wrong` from any channel, an undo, or a wrong audit resets it;
- at least two of the rights in that run were asked blind, so the streak is not only agreement with a prediction already on screen (with one, a session that guesses is a coin flip away);
- the lower end of the 95 % Wilson interval of the domain's counted answers is 0.5 or more: five of five passes (0.57); one miss followed by five rights, six of seven, does not yet (0.49);
- no free answer in the domain waits for its verdict, and no audit in the domain waits for the founder.

Then the agent may take a reversible decision there without asking, and must say how to undo it (`--undo`). The decision is written to the queue, shown to the founder and undoable with `undo`. About one decision in five, drawn at random, is not taken: it goes to the founder as an **audit** question, with the decision as its prediction, and the domain decides nothing else until it is answered. An audit offers two answers, the decision and "No, not this"; any other words count as "No", and no session judges them. An audit cannot be withdrawn, and the audited question cannot be decided again alone.

`decide` also refuses, under any domain, a merge or release and the common wordings of a price, a contract, a payment or an irreversible act, so a reserved decision cannot slip in under the label `copy`. [`tests/wordings.txt`](tests/wordings.txt) lists the wordings that must be refused and ordinary product questions that must pass; the test suite checks every line.

The gate requires a minimum of evidence; it does not prove accuracy. [`tools/gate_sim.py`](tools/gate_sim.py) runs simulated answers through it (100,000 runs per line, seed 1, the gate checked after every answer as Agency does). Within 54 counted answers in one domain:

| Accuracy of the agent | Streak alone | Streak and bound | With one blind right | Agency: two blind rights |
| ---: | ---: | ---: | ---: | ---: |
| 50 % | 58.3 % | 10.7 % | 8.7 % | 4.9 % |
| 60 % | 85.9 % | 45.1 % | 39.0 % | 25.3 % |
| 70 % | 98.1 % | 88.7 % | 83.2 % | 63.7 % |
| 80 % | 100.0 % | 99.7 % | 98.8 % | 89.8 % |
| 90 % | 100.0 % | 100.0 % | 100.0 % | 98.7 % |

Three caveats go with that table. A founder has several domains: with six, each at 54 answers, an agent right half the time earns at least one of them in 26.0 % of runs. A session whose shown predictions are agreed with 20 points more than its blind ones deserve (`--blind-drop 0.2`) earns a domain at 70 % shown accuracy in 36.9 % of runs, against 63.1 % with one blind right. And the bound is checked after every answer, which a fixed-sample interval does not allow for; an anytime-valid test is under What's next.

After a domain is earned, the audits keep checking. The wrong decisions applied before an audit catches one follow a geometric law with mean (1 - 1/5) / (1/5) = 4, whatever the agent's accuracy: in 10.7 % of earnings ten or more pass, in 1.2 % twenty or more. Per 100 decisions taken alone, that is 40 wrong ones at 50 % accuracy and 8 at 90 %. A revoked domain can be earned again, so over a long run the total has no bound; the numbers are per earning. Each of those decisions is shown to the founder with its undo, and an undo revokes the domain at once; the simulation leaves undos out.

`money`, `legal`, `pricing`, `production` and `irreversible` are reserved and never unlock, whatever the streak; a project may add domains to that list (`.agency/config.json`) but never remove one. In the reserved domains the queue still asks for a prediction, so the brain keeps learning where it is never trusted.

## One queue, many sessions

The queue lives in a single file in the repository's git common folder, so every Claude Code session and every work copy of the repository writes to the same place, under a file lock. Questions are ranked: blocking first, then reserved, then the rest, oldest first. A session that asks a non-blocking question keeps working; the `UserPromptSubmit` hook hands it its answers at its next turn, once. The founder answers in the panel (`panel`), in the terminal with `review` (Enter accepts the prediction, a number picks a choice, any text is a free answer) or in the conversation, where the session records the answer with `--via chat`. Reserved questions are answered one at a time, never in bulk.

## A room where teams staff each other

Projects with several specialised agents (`.claude/agents/*.md`) get a room. A blocked agent runs `room ask <me> <team> "<question>"`. Agency first searches what is already written (the brain, the team's rules and logs, earlier answers) and returns at most five lines that carry most of the question's words. If nothing does, the thread is marked `TO WAKE` and the asking agent keeps working. A team is woken once per question, at depth one: a woken agent wakes nobody. A team that does not know raises the thread to the chief of staff, who searches, answers with a source, or escalates it into the founder's queue with a prediction. Every thread ends with an answer and its source.

## A reinforcement pass, not a reward model

Agency changes no weights. At the end of a wave of work, after the release, the `chief-of-staff` agent reads the founder's real feedback since the last pass (queue answers, the founder's messages in the session transcripts, review comments, reverts), scores **behaviours, never agents**, from -3 to +3 with the founder's words as proof (`.agency/scores.md`), and runs `scores`: +4 or more over at least three events on two days means reinforce the rule; -4 or less means rewrite it at its source. The changes land in a draft pull request, so the founder can read, merge or revert every rule the system writes about itself.

## A guard the agent does not run

Anthropic's report on its own agent teams says: "Systems outside agents' control decide what agents can do" ([Wang, Favaro and Clark, 2026](https://www.anthropic.com/institute/scaling-agents)). Agency's rules about answers and releases used to depend on the agent's instructions and on git history. They are now enforced by a `PreToolUse` hook, which Claude Code runs before every Bash, Write and Edit call of the session and of its subagents, before its own permission check; an exit code of 2 blocks the call and hands the agent the reason ([hooks reference](https://code.claude.com/docs/en/hooks)). The guard refuses:

- a write to Agency's own state by any route but `agency.py`: the ledger, the queue and its lock, the room, the settings, the panel's file, `agency.py` and its checksum, whatever the case of the path, through a glob, from inside `.agency`, or through `git checkout` or `git restore`;
- a write to the brain from a shell (`brain add` is the founder's route; a session proposes a line with an edit in a pull request, and until the founder merges it the brief sends it marked as a proposal, not in the founder's voice);
- a change of `.claude/settings.json` that drops one of Agency's hooks or narrows its matcher, and `disableAllHooks` in any settings file, read on the file the change would leave;
- a command or a written file that touches `CLAUDECODE` and the other variables Claude Code sets in the shells it starts, or clears the environment, since those variables are how an answer typed by the agent is told from one typed by the founder;
- a call to the panel from a shell, or from an MCP tool such as a browser the agent drives;
- personal data written into a committed `.agency/*.md` file;
- a release command (`gh pr merge`, `gh api` merges, a force push, a push to the main branch by name, refspec or `HEAD`, a pushed tag, `npm publish`, `vercel --prod` and their kin; a project adds its own in `.agency/config.json`) unless the founder said yes, from their own channel, in the last 60 minutes, to a `production` question that quotes that very command. Each yes permits that command once.

The founder's own acts (`brain add`, `off`, `settings`, `review`, `init` over an install) need a terminal or the panel: the agent's Bash tool has none. The panel opens through the system's own opener, never `$BROWSER`, so the single-use link never passes through a program the agent chose. `doctor` tries the guard on calls it must refuse and calls it must let through. When the guard fails internally, it refuses a call that names a release or Agency's own files and lets any other through, so a bug in Agency does not stop ordinary work. We have run the guard on the payloads Claude Code documents, in 48 test cases; we have not yet watched it block a call inside a live Claude Code session.

The guard matches what an agent types; it is not a sandbox. It runs with the founder's rights, so a program written on purpose to get around it can: it can run a script it wrote to a temporary folder, or rename a command through a variable. For releases, the branch protection of your git host is the stronger lock, and Agency is meant to sit in front of it, not to replace it.

## Measurement

`python3 .agency/agency.py stats` reports the share of predictions that matched the founder's answer, by domain, by channel and by ISO week, with release questions counted apart: a "yes, merge it" says little about how well the brain models the founder. It also reports three baselines read from the queue:

- **chance and majority**: on questions answered by a click among offered answers, the accuracy of a uniform guess among them and of always giving each domain's most frequent answer, next to the agent's. A founder who says yes to almost everything makes the majority baseline high, and the agent has to beat that one, not chance;
- **blind against shown**: in the domains that can be earned, accuracy on blind questions next to accuracy when the prediction was on screen; the gap is how much the founder's agreement is anchored by the prediction;
- **load**: questions to the founder and decisions taken alone, per ISO week.

The numbers below come from the earlier French-language version, before verdicts recorded their channel, and before blind questions, audits and these baselines existed. On the larger of its two private deployments (24 Nov to 15 Dec 2026, one founder), the agent asked 320 questions and took 2 decisions alone: so far it mostly asks, and every merge question (158 of them) will always be asked. Excluding release questions, 96 of 133 predictions matched the answer recorded (72.2 %); that version did not record whether an answer was a click, a bulk click or free words judged by the session, so an unknown share of those matches were judged by the agent itself. The rate went from 35 of 61 in the first week to 35 of 40 in the third, while the mix of domains asked also changed; the change of mix alone could move that rate. In reserved domains 53 of 79 were right, against 43 of 54 elsewhere; at this sample size that difference is not significant (Fisher exact test, two-sided p = 0.12). How many questions per week reach the founder, before and after, is not measured yet. These numbers carry biases we cannot yet separate; [docs/measurement.md](docs/measurement.md) gives the method, every count, and what we will measure next.

## Limits

Each limit an earlier version had, and where this version stands. "Tested" means a case in `bash tests/test.sh` fails if the fix breaks.

| Limit | Verdict | How |
| --- | --- | --- |
| **The agent writes its own exam**: it chooses what to ask, how to word it, the other choices and the domain label. | Bounded | What keeps a domain earned is the audit: a random sample of the decisions the agent actually takes alone, drawn with `secrets`, answered only by the founder. Blind questions measure the brain without the prediction on screen; the agent cannot see which ones are blind, and withdrawing one counts as a miss. `stats` reports a majority baseline the agent has to beat. Still open: the agent picks the questions and their domain label, and the overall accuracy reflects that choice. Tested. |
| **Free answers are judged by the session that asked** (115 of 307 in the deployment below). | Fixed for autonomy | A judged `right` never extends a streak; a judged `wrong` resets it; an answer waiting for its verdict pauses the domain. An audit is never judged by a session: any answer but the decision counts as wrong. Free-answer accuracy in `stats` is still self-judged. Tested. |
| **Bulk acceptance** could be posted as single clicks. | Fixed | The panel's server records the follow-all button as `bulk` and refuses blind, audit and reserved questions in it. The link that unlocks the panel is opened by the system opener, never `$BROWSER`, and never printed in an agent's shell. Tested. |
| **A weak agent reaches five in a row by luck.** | Bounded | With the bound and two blind rights, a coin-flip agent earns one domain within 54 answers in 4.9 % of runs, and at least one of six domains in 26.0 %; once earned, the wrong decisions before an audit revokes it follow a geometric law of mean 4. Simulated, see above. |
| **A reserved decision filed under another domain.** | Fixed for the release commands the guard recognises, bounded for the rest | Release commands, in the forms listed above, are held until the founder's yes to a question quoting that command. Prices, contracts, payments and irreversible acts are refused by wording, in a fixture of 47 wordings; every decision states its undo, and audits sample them at random. A wording outside the fixture, or a release command written in a form the guard does not parse, can still pass. Tested. |
| **Forgery**: an agent could fake an answer, type a ledger line, call the panel, edit `agency.py` or switch the guard off. | Mitigated against drift | Answers from any shell Claude Code started, or from a script without a terminal, are `script`; the gate reads the queue, not the ledger; the guard refuses writes to Agency's state, settings changes that drop its hooks, calls to the panel and touches to the variables that tell the agent apart; the founder's own acts need a terminal; `doctor` checks `agency.py` against a checksum kept in the git folder, where no checkout reaches. A program written to evade the guard on purpose, with the founder's own rights, still can: that is the open limit below. Tested. |
| **No baseline**: no period without Agency, no comparison. | Instrumented, no data yet | `stats` compares predictions with chance and with each domain's majority answer, blind answers with shown ones in the same domains, and counts questions and decisions per week. A period without Agency, and a held-out replay, are still to run. |
| **Tested by one founder on one machine so far.** Every number here comes from one person's projects. The queue lives on one machine, and the guard runs with that person's rights, so it is not a security boundary against an agent that sets out to get around it. | Open | No server, by design. The ledgers travel with git and merge without conflict between branches. For releases, use your git host's branch protection as well. |

The full list, with the rule that answers each risk, is in the [charter](template/.agency/CHARTER.md).

## Make it yours

Agency is meant to be forked. A fork that declares itself is listed next to the base on the project page:

1. Fork this repository.
2. Edit [`variant.json`](variant.json): `"kind": "variant"`, its name, a one-line tagline, up to five lines on what it changes, and whether it keeps the guardrails.
3. Add the topic `agency-variant` to your repository.

Once a week a workflow lists the forks and the tagged repositories, reads their `variant.json` and how many changes they carry, and the project page shows them ([`tools/variants.py`](tools/variants.py)). Improvements that help everyone come back to the base as pull requests. Both paths are in [CONTRIBUTING.md](CONTRIBUTING.md).

## Repository

| Path | What it is |
| --- | --- |
| [`agency.py`](agency.py) | The whole framework: setup, queue, ledgers, room, scores, search, hooks |
| [`template/`](template) | What `init` adds to a project: the brain, the ledgers, the charter, the chief-of-staff agent |
| [`examples/minimal/`](examples/minimal) | A fictional founder's brain, a scripted tour and the panel on a fictional week |
| [`docs/measurement.md`](docs/measurement.md) | How accuracy is measured, the counts so far, and what comes next |
| [`tests/test.sh`](tests/test.sh) | End-to-end test in a throwaway repository: `bash tests/test.sh` (271 checks) |
| [`tests/wordings.txt`](tests/wordings.txt) | Wordings `decide` must refuse under any domain, and ordinary questions it must let through |
| [`variant.json`](variant.json) | This version's identity card; a fork edits it to declare itself |
| [`tools/variants.py`](tools/variants.py) | Lists the forks and the `agency-variant` repositories for the page, once a week |
| [`tools/gate_sim.py`](tools/gate_sim.py) | How often an agent of a given accuracy earns a domain, and what the audits let through after |

## What's next

- **A gate that stays valid when checked after every answer.** The Wilson bound assumes one look at a fixed sample; Agency looks after every answer. A confidence sequence ([Howard et al., 2021](https://doi.org/10.1214/20-AOS1991)) or a sequential probability ratio test would keep the error rate where it is stated.
- **Does the brain or the choice of questions drive accuracy?** A held-out replay will freeze past questions with their real answers and ask each new version of the brain to predict them blind.
- **How far can a session's own verdicts be trusted?** A second model will score free answers without seeing the prediction, and its agreement with the asking session will be reported.
- **What does an earned domain get wrong?** The audits now give, for each earned domain, the share of decisions the founder changes. The first numbers will come from the next weeks of use.
- **Does Agency save the founder time?** The panel counts requests accepted without a correction and messages per request; a keyword rule still decides what counts as a correction, and a period with Agency switched off is still to run.

## Related work

Deciding when an agent should act and when it should ask is old ground. Mixed-initiative interfaces weigh the expected value of acting against the cost of asking ([Horvitz, 1999](https://doi.org/10.1145/302979.303030)); human factors research hands authority over function by function ([Parasuraman, Sheridan and Wickens, 2000](https://doi.org/10.1109/3468.844354)) and asks that reliance match demonstrated reliability ([Lee and See, 2004](https://doi.org/10.1518/hfes.46.1.50_30392)); selective prediction acts only where it is likely to be right ([Geifman and El-Yaniv, 2017](https://arxiv.org/abs/1705.08500)). Learning to defer trains a model to hand a case to a human when the human is likely to do better ([Madras, Pitassi and Zemel, 2018](https://arxiv.org/abs/1711.06664); [Mozannar and Sontag, 2020](https://arxiv.org/abs/2006.01862)), and robots that ask for help use conformal prediction to ask only when unsure ([Ren et al., 2023](https://arxiv.org/abs/2307.01928)). Agency applies those ideas per domain, with one founder's own answers as the only labels, and it changes no model weights, unlike learning from human preferences ([Christiano et al., 2017](https://arxiv.org/abs/1706.03741)). Asking a model to elicit a person's preferences is studied as such ([Li et al., 2023](https://arxiv.org/abs/2310.11589)), and predicting an individual's answers is best read against that person's own consistency from one day to the next ([Park et al., 2024](https://arxiv.org/abs/2411.10109)), a ceiling Agency does not measure yet.

Random audits with a fixed budget, and monitors the agent cannot edit, come from AI control, which assumes the agent may try to get around them ([Greenblatt et al., 2023](https://arxiv.org/abs/2312.06942)); Agency borrows the mechanism and, by design, not that threat model. Showing the prediction can anchor the answer ([Tversky and Kahneman, 1974](https://doi.org/10.1126/science.185.4157.1124)) and invite automation bias ([Parasuraman and Manzey, 2010](https://doi.org/10.1177/0018720810376055)), which is why blind questions exist. A session judging free answers about its own predictions is a model judging its own output, which models tend to favour ([Zheng et al., 2023](https://arxiv.org/abs/2306.05685); [Panickssery, Bowman and Feng, 2024](https://arxiv.org/abs/2404.13076)); that is why judged answers never extend a streak. Repeated looks at a running test inflate its error rate ([Johari et al., 2017](https://doi.org/10.1145/3097983.3097992)).

Agency puts these mechanisms together inside Claude Code, for one founder: a queue every session shares, predictions that turn each interruption into a label, a per-domain gate on those labels, and a hook that enforces the limits the agent should not control itself.

On agent teams, Anthropic's report on its own platform describes agents that check each other's work, settle questions of fact with evidence, and act under limits set outside their control ([Wang, Favaro and Clark, 2026](https://www.anthropic.com/institute/scaling-agents)); a companion study finds that agent teams pile up rules far faster than they retire them and that prescriptive rules worked better than incentives ([Hall et al., 2026](https://www.anthropic.com/research/multi-agent-governance)). Agency took five practices from them: the guard outside the agent's control, random audits of the agent's own decisions, blind questions as a controlled condition, a cost, a cap and a sunset for rules (a brain line comes from the founder's own command or from a pull request the founder merges, the brain stops loading past 18 KB, a line older than 60 days asks to be reconfirmed), and facts settled with evidence rather than by asking (the room requires a source, and the brief keeps lookups out of the founder's queue).

## License

MIT. See [LICENSE](LICENSE).
