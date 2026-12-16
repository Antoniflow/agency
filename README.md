<h1 align="center">Agency</h1>

<p align="center">
  <strong>For the solo founder building a product with Claude Code: agents that learn how you decide, from your own words, and stop asking where they have proved it.</strong>
</p>

<p align="center">
  <a href="#install">Install</a> · <a href="template/.agency/CHARTER.md">Charter</a> · <a href="docs/measurement.md">Measurement</a> · <a href="examples/minimal">Example</a> · <a href="#limits">Limits</a>
</p>

You are building a product on your own. With [Claude Code](https://docs.claude.com/en/docs/claude-code/overview) you can staff a designer, a copywriter, a back-end engineer and a reviewer in an afternoon; what you cannot staff is the company around them. Agency is that company: it turns the main session into your chief of staff, gives your team a room to help itself before it interrupts you, and gives you one queue for the decisions that are yours. It keeps a **brain** of the founder's decision rules, written in the founder's own dated words; it attaches a **prediction** of the founder's answer to every question it asks; it scores each prediction against the real answer; and it grants the agent the right to decide alone **domain by domain**, only after five correct predictions in a row, and never in money, legal, pricing, production or anything irreversible. It is one Python file with no dependencies and installs into any git repository in a few commands. An earlier, French-language version has run daily since November 2026 on two private software products built by one founder; the numbers below come from it. This English release is new.

In plain words: a **domain** is a kind of decision (copy, design, pricing). A **prediction** is the answer the agent bets you will give. A **streak** is how many predictions in a row matched your answer in one domain. The **brain** is a short file of your rules, in your words. The **queue** is the list of questions waiting for you. A **ledger** is a plain text file in git where every scored prediction is kept.

## The problem

Building a product alone with a team of agents, the founder becomes its bottleneck. Every agent stops to ask: the label of a button, what an empty screen shows, whether the free plan gets exports, whether to merge. The questions arrive one at a time across sessions, and the founder answers the same kind of question again and again. The agents do not remember how the founder decides, so the founder's time goes into repeating product taste instead of the calls only a founder makes: who the product is for, what it costs, when it launches. The obvious fix, letting the agent decide more, is unsafe without evidence that it decides the way the founder would.

## The solution

Agency makes every question a measurement. Before asking, the agent writes the answer it predicts the founder will give. The founder answers in one place, a queue shared by every session. Each answer scores the prediction right or wrong, and the score accumulates per domain (copy, design, onboarding, method). When the agent has predicted five answers in a row correctly in a domain, it may decide reversible matters there alone, visibly and undoably; a single undo resets the count. The founder's corrections become dated lines in the brain, so the next session starts from what the last one learned.

## Install

**The repository is private for now:** the commands below work for people it is shared with. It needs [Claude Code](https://docs.claude.com/en/docs/claude-code/overview), Python 3.8 or later, git 2.31 or later, and macOS or Linux. Windows is not supported; WSL is untested.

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

`init` adds a `.agency/` folder (the brain, the ledgers, the charter and a copy of `agency.py`), a `chief-of-staff` agent, two hooks in `.claude/settings.json` and a `.gitattributes` line so ledgers from two branches merge without a conflict. It prints the checksum of the copy it installs. It never overwrites a brain, a ledger or a setting that already exists; run it again to upgrade. `doctor` runs both hooks once and warns while the brain is empty. `python3 .agency/agency.py off` switches Agency off for one clone and changes nothing else.

To see it work, with a fictional founder, in a throwaway repository: `bash ~/.agency/examples/minimal/demo.sh`.

## Data and network

Agency makes no network call: no telemetry, no server, only `git` on your machine. The panel listens on 127.0.0.1 with a key. What it writes:

- **Committed with your product** (`.agency/*.md`): the brain, and one line per scored prediction, with the question's text. On a public repository, those lines are public.
- **Kept out of git** (in the git common folder): the queue with your answers, the room, the on/off switch.
- **Sent to the model**: the hooks add the brain and the chief of staff's instructions to every Claude Code session, and each answer to the session that asked. Like everything in a session, they reach the model provider.

The queue refuses common secrets (API keys, private keys, database URLs) and common personal data shapes (e-mail addresses, phone numbers, bank account numbers, card numbers). It is not a personal data filter: it does not recognise names, dates of birth or health details, so a health or finance product should keep patient and customer data out of questions.

## The panel

```sh
python3 .agency/agency.py panel
```

The founder's side of Agency, in the browser, read from the same files as the command line and refreshed every few seconds. Four places:

- **In progress**: each big project as a card (bar, time left, moving or waiting on you, its lots and their steps, then the steps paid once for all: merge, full check, real-user test, ship), and what finished lately. Sessions feed it with `agency.py project open | step | point | done`; a small task is never written there.
- **To decide**: the open questions (one click accepts the prediction, a reserved question asks for its own confirmation, a blind question hides the prediction, "follow the recommendations" for the rest, recorded as bulk clicks that never extend a streak, or your own words), what was decided for you (with Undo), what you answered and whether the prediction was right.
- **Teams**: Team (the agents of `.claude/agents/`, grouped by a `group:` line, active or at rest, missions in 14 days), Health (a log or a rules file over its cap, an agent at rest; safe to fix or needs you), Results (first-try success and messages per request over 14 days against the 14 before, cost per first-try success priced at public API list prices, which is not what a subscription costs, where the resource went by team; read from this repository's Claude Code transcripts, and when there are none the screen says what it will measure instead of a number), Settings (autonomy 1 See, 2 Propose, 3 Automatic upkeep, which never merges; open the panel at session start).
- **Learning**: the system at a glance and the predictions by domain, Notes (to review, to reinforce, under observation), Room, Bets (`agency.py bet add`, a new idea written before it is tried, with how we will know and how we undo it), the chief of staff's Report, Brain, Guardrails.

Teams and Learning carry the switch that turns Agency off or on for this clone. The panel listens on this machine only (127.0.0.1) and every call carries a key printed once in the terminal, so another website open in the same browser can neither read it nor write to it. To see it on a fictional week, with nothing of yours in it and fictional transcripts for the measures: `bash ~/.agency/examples/minimal/panel-demo.sh`.

## How a question travels

```sh
# The agent asks, with its prediction. It does not wait: it keeps working.
python3 .agency/agency.py ask copy "Label of the signup button?" --predict "Start now" --choice "Create account"

# The founder empties the queue in one go: in the panel, or in the terminal (Enter accepts the prediction).
python3 .agency/agency.py panel     # or: python3 .agency/agency.py review

# At the agent's next turn, the answer arrives; the prediction is scored.
python3 .agency/agency.py score q1

# Five right in a row in "copy", from your own clicks or terminal: the agent may now decide copy alone, and says so.
python3 .agency/agency.py domains
python3 .agency/agency.py decide copy "Label of the cancel link?" --decision "Cancel"
```

Agency is built around six ideas:

1. **[A brain in the founder's words](#a-brain-in-the-founders-words):** decision rules are dated quotations, not summaries, loaded at the start of every session and capped at 12 KB so they never crowd out the work.
2. **[Every question is a prediction](#every-question-is-a-prediction):** a question cannot enter the queue without the agent's predicted answer, so every interruption of the founder produces a labelled data point.
3. **[Autonomy is earned per domain](#autonomy-is-earned-per-domain):** five right predictions in a row from your own answers, with enough evidence overall, unlock reversible decisions in that domain only; one in five is still audited; one undo resets it; reserved domains never unlock.
4. **[One queue, many sessions](#one-queue-many-sessions):** questions from every session and work copy wait in one ranked queue; sessions never block on a question that does not block them.
5. **[A room where teams staff each other](#a-room-where-teams-staff-each-other):** a blocked agent asks the team that knows; what is already written answers first; nothing is a dead end, because the last step is the founder's queue.
6. **[A reinforcement pass, not a reward model](#a-reinforcement-pass-not-a-reward-model):** after each release a chief-of-staff agent scores behaviours with the founder's words as proof and proposes rule changes in a pull request the founder can read and revert.

## A brain in the founder's words

Most agent memory stores what the agent concluded. Agency stores what the founder said, with the date of their latest words, so a rule can be traced, questioned and retired. Three lines from the [fictional example](examples/minimal/brain.md):

```
- [rule] (2026-12-02) A new user sends a first invoice in under two minutes. "two minutes, from sign-up to a sent invoice"
- [taste] (2026-12-01) Shorter text wins over complete text. "cut it in half"
- [proof] (2026-12-09) The "money owed" dashboard keeps more new users than the invoice list, so it stays the home screen. "the numbers win"
```

The core (`.agency/brain.md`) holds what is true for all work and is sent by the `SessionStart` hook, with the instructions that make the session a chief of staff. Domain detail lives in annexes read only when the work touches that domain. A line older than 60 days is sent marked "reconfirm". A `proof` line, a real measurement that contradicted a taste, wins over the taste. Above 18 KB the brain is not sent at all: a brain that grows without pruning stops working loudly rather than slowly.

## Every question is a prediction

`ask` refuses a question without `--predict`. The founder's answer scores it: accepting the prediction is `right`, picking another proposed choice is `wrong`, and free words are judged afterwards on their meaning (`score q7 --verdict right|wrong`), never on the agent's opinion of its own work. Each judged prediction becomes one line of `.agency/predictions.md`, a plain append-only ledger in git:

```
- 2026-12-03 | copy | Label of the signup button? | predicted: Start now | actual: "Start now" | right | panel
```

The last field says where the answer came from: `panel` (one click), `terminal` (typed by you), `bulk` (the follow-all button), `chat` (relayed by the session), `script` (typed with no terminal, as an agent's shell does) or `judged` (free words judged by the session), with `blind` or `audit` added when they apply. One question in five is asked **blind**: the panel and `review` hide the prediction and show the choices in a fixed order, so those answers say how good the brain is, not how often you accept a default.

The queue also refuses what should never be written there: secrets, common personal data shapes, personal questions, and any merge or release question outside the reserved domain `production`.

## Autonomy is earned per domain

`decide` checks the ledger. It needs two things in the domain: five consecutive `right` verdicts from the founder's own channel (`panel` or `terminal`; bulk clicks, chat relays, script answers and session judgements are measured but never extend a streak, and any `wrong` resets it), and enough evidence overall: the lower end of the 95 % Wilson interval of the domain's counted answers at 0.5 or more. Five of five passes; one miss followed by five rights (six of seven) does not yet. Then the agent may take a reversible decision there without asking; the decision is written to the queue, shown to the founder and undoable with `undo`. One decision in five is not taken: it goes to the founder as an **audit** question, with the decision as its prediction, so an earned domain keeps being checked. An undo counts as a wrong prediction and resets the streak to zero.

`decide` also refuses, under any domain, a merge or release and the common wordings of a price, a contract or an irreversible act, so a reserved decision cannot slip in under the label `copy`.

The gate is a minimum of evidence, not a proof of accuracy. Simulated with [`tools/gate_sim.py`](tools/gate_sim.py) (100,000 runs per line, 54 counted answers, the non-reserved volume of three weeks in the deployment below): an agent right half the time earns a domain in 58 % of runs with the streak alone and 11 % with the bound; an agent right 70 % of the time still earns it in 89 % of runs. The audits are what keep checking after that. `money`, `legal`, `pricing`, `production` and `irreversible` are reserved and never unlock, whatever the streak; a project may add domains to that list (`.agency/config.json`) but never remove one. In the reserved domains the queue still asks for a prediction, so the brain keeps learning where it is never trusted.

## One queue, many sessions

The queue lives in a single file in the repository's git common folder, so every Claude Code session and every work copy of the repository writes to the same place, under a file lock. Questions are ranked: blocking first, then reserved, then the rest, oldest first. A session that asks a non-blocking question keeps working; the `UserPromptSubmit` hook hands it its answers at its next turn, once. The founder answers in the panel (`panel`), in the terminal with `review` (Enter accepts the prediction, a number picks a choice, any text is a free answer) or in the conversation, where the session records the answer with `--via chat`. Reserved questions are answered one at a time, never in bulk.

## A room where teams staff each other

Projects with several specialised agents (`.claude/agents/*.md`) get a room. A blocked agent runs `room ask <me> <team> "<question>"`. Agency first searches what is already written (the brain, the team's rules and logs, earlier answers) and returns at most five lines that carry most of the question's words. If nothing does, the thread is marked `TO WAKE` and the asking agent keeps working. A team is woken once per question, at depth one: a woken agent wakes nobody. A team that does not know raises the thread to the chief of staff, who searches, answers with a source, or escalates it into the founder's queue with a prediction. Every thread ends with an answer and its source.

## A reinforcement pass, not a reward model

Agency changes no weights. At the end of a wave of work, after the release, the `chief-of-staff` agent reads the founder's real feedback since the last pass (queue answers, the founder's messages in the session transcripts, review comments, reverts), scores **behaviours, never agents**, from -3 to +3 with the founder's words as proof (`.agency/scores.md`), and runs `scores`: +4 or more over at least three events on two days means reinforce the rule; -4 or less means rewrite it at its source. The changes land in a draft pull request, so the founder can read, merge or revert every rule the system writes about itself.

## Measurement

`python3 .agency/agency.py stats` reports the share of predictions that matched the founder's answer, by domain and by ISO week, with release questions counted apart: a "yes, merge it" says little about how well the brain models the founder.

These numbers come from the earlier French-language version, before verdicts recorded their channel. On the larger of its two private deployments (24 Nov to 15 Dec 2026, one founder), the agent asked 320 questions and took 2 decisions alone: so far it mostly asks, and every merge question (158 of them) will always be asked. Excluding release questions, 96 of 133 predictions were right (72.2 %), rising from 35 of 61 in the first week to 35 of 40 in the third. In reserved domains 53 of 79 were right, against 43 of 54 elsewhere; at this sample size that difference is not significant (Fisher exact test, two-sided p = 0.12). How many questions per week reach the founder, before and after, is not measured yet. These numbers carry biases we cannot yet separate; [docs/measurement.md](docs/measurement.md) gives the method, every count, and what we will measure next.

## Limits

Each limit, and what this version does about it.

| Limit | Status | How |
| --- | --- | --- |
| **The agent writes its own exam**: it chooses what to ask and predicts the answers, so a rising accuracy may measure easy questions. | Mitigated | One decision in five in an earned domain goes back to the founder as an audit, and one question in five is asked blind; `stats` reports both apart. The agent still chooses what it asks. |
| **Free answers are judged by the session that asked** (115 of 307 in the deployment above). | Fixed for autonomy | Those verdicts are tagged `judged` and never extend a streak; `stats` reports them apart. Their accuracy is still self-judged. |
| **Bulk acceptance cannot be told apart.** | Fixed | The follow-all button records `bulk`, never extends a streak, and skips blind and reserved questions. Tested. |
| **A weak agent can reach five in a row by luck.** | Mitigated | The Wilson lower bound and the audits (see [Autonomy](#autonomy-is-earned-per-domain)). A 70 % agent still earns a domain in most simulated runs. |
| **A reserved decision filed under another domain.** | Mitigated | `decide` refuses common wordings of merges, releases, prices, contracts and irreversible acts under any domain. Tested. Another wording still passes. |
| **Rules held by visibility, not by code**: an agent can fake an answer. | Mitigated | Answers record their real channel: from an agent's shell they are `script` and count for nothing. An agent that fakes a terminal, edits a ledger line or edits `.agency/agency.py` on purpose is not stopped; git shows it. |
| **One founder, one machine**: the queue and the switch live on one machine. | Open, by design | No server. The ledgers travel with git and merge without conflict between branches (`.gitattributes`, tested). |
| **No baseline**: no period without Agency, no held-out set. | Open | The numbers are observations from use. A held-out replay is next. |

The full list, with the guard that answers each risk, is in the [charter](template/.agency/CHARTER.md).

## Make it yours

Agency is a base meant to be forked. Make your own version, name it, change what it does, and it shows up next to the base:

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
| [`tests/test.sh`](tests/test.sh) | End-to-end test in a throwaway repository: `bash tests/test.sh` |
| [`variant.json`](variant.json) | This version's identity card; a fork edits it to declare itself |
| [`tools/variants.py`](tools/variants.py) | Lists the forks and the `agency-variant` repositories for the page, once a week |
| [`tools/gate_sim.py`](tools/gate_sim.py) | How often an agent of a given accuracy earns a domain, with and without the bound |

## What's next

- **A held-out evaluation:** replay past questions against successive versions of a brain, so accuracy measures the brain and not the choice of questions.
- **An independent judge for free answers:** a second model scores free-text answers blind to the prediction, and its agreement with the asking session is reported.
- **A judged first-time-right:** the panel's Results already measure the share of requests the founder accepts without a correction, but a keyword rule decides what counts as a correction; next, a model judges it, and its agreement with the founder is reported.

## License

MIT. See [LICENSE](LICENSE).
