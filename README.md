<h1 align="center">The Last Harness</h1>

<p align="center">
  <strong>Introducing Agency, a harness for Claude Code.</strong>
</p>

<p align="center">
  <a href="https://agency-framework.vercel.app">Website</a> · <a href="https://agency-framework.vercel.app/research">Research</a> · <a href="#install">Install</a> · <a href="#ready-for-base">Ready for Base</a> · <a href="#limits">Limits</a> · <a href="CONTRIBUTING.md">Contribute</a>
</p>

One founder, one orchestrator, and your own swarm agent team on your computer: many expert agents, each with its own memory, expertise and guardrails. They ask each other first, settle the unknown through a governance built in, and clone your brain as you answer, while the orchestrator keeps the whole team sharp.

Agency is open source under the MIT license. Read the code, fork it, make it yours.

## 01. One Founder, One Orchestrator, Many Experts

You set the direction; your own swarm agent team does the work. You talk to one conversation, your orchestrator, and every conversation keeps a short context. Each request goes around the same loop.

1. **Your request.** You say what you want, in plain words, to your main Claude Code session: your orchestrator and chief of staff.
2. **One brief.** It pulls only the context that matters, turns your request into a brief and splits it between the teams that own each part.
3. **Teams in parallel.** Each team runs its part in its own session, side by side, with its own memory, expertise and guardrails, until it delivers. Money, legal, pricing, releases and anything irreversible stay yours.
4. **Merged and checked.** The orchestrator brings the deliveries back, merges them and checks them against the brief before you see the result.
5. **Each team keeps it.** Every team writes what it learned into its own rules and log, so less needs saying next time. The whole harness and each team's own grow sharper, and so does what one founder can ship.

## 02. Agents That Ask Each Other First

A swarm compounds only when its agents share what they know. Before a question reaches you, it climbs four rungs and stops at the first one that knows.

1. **Already written.** A keyword search of your brain (a short file of your rules, in your words), every team's rules and memory, your past answers, the logs and earlier answers between teams. Every agent's brief tells it to search here first: `agency.py room ask <me> <team> "<question>"`.
2. **The team that knows.** The expert team is woken once and answers in the room, where teams ask each other. An answer without a source is refused.
3. **The chief of staff.** A team that does not know raises it. Your main session searches, answers, or sends it up.
4. **You.** One queue for whatever is left, each question with the answer the agent predicts. One click.

For example: an agent writing the e-mail for a failed payment needs its exact wording. Your own rules say nothing about it, so Agency asks your writing team, which answers with the line and the rule it comes from. The question never reaches you.

## 03. Governance, Built In

Agents meet questions nobody wrote down, and teams disagree. Your swarm settles both the same way: with evidence first, then with the team that knows, then with your chief of staff, and only then with you.

- **The unknown.** A question of fact is settled with a file, a record, a test or a measure before it ever reaches you. Your queue holds decisions, not lookups.
- **The conflict.** When an expert or a measured number contradicts one of your rules, you hear it in one line before the rule applies. A real measurement beats a taste.
- **The release.** A merge, a publish or a deploy waits for your yes. A guard outside the agents holds the command, and your yes lets one release run, within the hour.

## 04. Clone Your Brain

Every question an agent asks you is a bet on your answer, and your answer scores it. Your rules, in your words, go into a short file that every session reads: your brain. Domain by domain, the record decides when your agents may stop asking. The more you answer, the less you are asked.

Five right in a row in one domain, two of them asked without the prediction on screen, and the agent decides there alone, with an undo and about one choice in five still sent back to you at random. Money, legal, pricing and production never unlock.

## 05. An Orchestrator That Keeps the Team Sharp

A team grows rules and a log as it works. Left alone, both bloat, and a team that bloats applies its rules less. Agency watches every team's health and tidies it, as much as you allow.

- **With you or alone.** See the signals, have each fix proposed, or let the safe upkeep run once a week in a draft pull request. A rule's meaning, a new or deleted agent and every merge stay yours.
- **After every project.** When a card on your board finishes, a light pass reads what you typed while it was built and fixes each correction at its root: a rule rewritten, or a point for the tool that let it slip. It proposes; you merge or revert.
- **After every wave.** The chief of staff reads your real reactions, rewrites the rules you corrected, reinforces the ones you approved and keeps your brain current. It proposes; you merge or revert.

## Install

Running in one session. One Python file, standard library only, no network call. It needs [Claude Code](https://docs.claude.com/en/docs/claude-code/overview), Python 3.8 or later, git 2.31 or later, and macOS or Linux. Windows is not supported; WSL is untested.

**1. Add Agency to your Claude Code.**

```sh
# Get Agency, then install it in your product's repository
gh repo clone Antoniflow/agency ~/.agency
cd your-product
python3 ~/.agency/agency.py init --owner "Your name"
python3 .agency/agency.py doctor && claude
```

Once per machine, in Claude Code, add the Agency pane: `/plugin install agency --marketplace Antoniflow/agency` ([the mod](#the-mod)).

**2. It asks a few questions.** The first session asks for your North Star, the one outcome that says your product works, and proposes the teams it would start with from your code. You keep them, or change them.

**3. Use it. It gets better.** Keep one conversation with your orchestrator and let it open a session per subject, so the work runs in parallel. Every answer you give lands in your brain or scores a prediction, so the next piece of work starts closer to your taste, and fewer questions reach you. Commit Agency with your product:

```sh
git add .agency .claude .gitattributes && git commit -m "Agency"
```

**4. More than one project? One Agency each, one meta Agency above them.** Run `init` in every project. Each one keeps its own brain, teams, rules and queue; nothing of one project reaches another. What they share is the core: the guard, the hooks, the charter, the chief of staff and `agency.py`. Above them, keep one more conversation open, your meta Agency, in the clone: `cd ~/.agency && claude`. That is where you look across projects and keep their core current:

```sh
python3 agency.py home                                 # every project: questions waiting, its core, what to merge
git pull                                               # the latest published core
python3 agency.py update --all --branch                # a branch in every project, nothing merged
```

Each project gets a branch with the new core merged into its own changes. Where both changed the same lines, the project keeps its version and the core's waits beside it as `<file>.core-new`; files that depend on each other move together, or not at all. The chief of staff settles each branch at its next pass, and you merge it like any other change. When one project improves a core file in a way the others would want, `python3 .agency/agency.py lift <file> --why "<why>"` puts that change on a branch of `~/.agency`. `home` lists it until you merge it there, and the next `update --all` brings it to every project. Pushed to your fork, the same branch is a pull request for everyone.

Try it on a sample week: `bash ~/.agency/examples/minimal/panel-demo.sh`. Watch it run, start to finish: `bash ~/.agency/examples/minimal/demo.sh`.

`init` adds a `.agency/` folder (the brain, the ledgers, the charter and a copy of `agency.py`), a `chief-of-staff` agent, three hooks in `.claude/settings.json` (the session brief, the answers at each turn, and the guard before each tool call) and a `.gitattributes` line so ledgers from two branches merge without a conflict. It writes the checksum of the copy it installs to `.agency/agency.py.sha256`, and `doctor` compares the installed copy against it. It never overwrites a brain, a ledger or a setting that already exists. To upgrade one product, `python3 .agency/agency.py update` brings the core (the guard, the hooks, `agency.py`, the charter, the chief of staff) up to date and keeps your own changes to those files; your brain, ledgers, settings and teams are never touched. `--check` shows what would change, `--branch` puts it on a new branch instead, and `--all` does every project you installed on this machine. `doctor` runs the hooks once, tries the guard on calls it must refuse and calls it must let through, and warns while the brain is empty. `python3 .agency/agency.py off` switches Agency off for one clone and changes nothing else.

In plain words: a **domain** is a kind of decision (copy, design, pricing). A **prediction** is the answer the agent bets you will give. A **streak** is how many predictions in a row matched your answer in one domain. The **brain** is a short file of your rules, in your words. The **queue** is the list of questions waiting for you. A **ledger** is a plain text file in git where every scored prediction is kept. The **room** is where agents ask each other before they ask you.

## It Works, and Research Says Why

- 72% of 133 predictions matched over the three weeks, release questions not counted.
- 4.9% of simulated agents right only half the time earn a domain within 54 answers. Guessing does not unlock autonomy.

Each part of Agency stands on research older than agents: active learning, mixed initiative interfaces, trust matched to demonstrated reliability, and the oldest warning in automation. The [Research page](https://agency-framework.vercel.app/research) takes it section by section; [docs/measurement.md](docs/measurement.md) gives the method and every count.

## Ready for Base

The Last Harness, Ready for Base: the same harness, already set up to build on Base. Your own swarm of ten teams, Base Sepolia first, and mainnet, keys and funds always yours. See [the page](https://agency-framework.vercel.app/base.html) and [variants/base](variants/base).

```sh
cd your-base-app && python3 ~/.agency/variants/base/install.py --owner "Your name"
```

It is independent, not made or endorsed by Base or Coinbase.

## Safe to install

Three questions every founder asks before letting agents near their machine.

- **Will it take over my computer?** No. Agency is one Python file inside your product's folder, and it acts only inside your Claude Code sessions. It gives Claude Code no new permission: its guard can only refuse. A merge, a push to main, a force push or a deploy waits for your yes. The guard keeps your agents to your rules: it is a guardrail against drift, not a defence against an attacker, and it runs with your own rights. Treat a repository that carries Agency like any code you run: open it only if you trust it. The Agency pane runs only the copy of `agency.py` you installed yourself.
- **Could I lose something?** Install writes only inside your project, never over a file you already have, and you commit it as one change. Switch it off with `python3 .agency/agency.py off`, or revert that commit and your code is back as it was.
- **Will it leak my information?** Agency itself makes no network call: no server, no account, no telemetry. Your brain is a file in your repository and goes where your code goes. The pane runs on your machine only, and the queue refuses API keys, card numbers and e-mail addresses before they are written. Your Claude Code sessions reach the model as they always do ([Data and network](#data-and-network)).

## Contributing

Found a bug, or taught your team something every founder should have? [Open an issue](https://github.com/Antoniflow/agency/issues) or send a pull request; [CONTRIBUTING.md](CONTRIBUTING.md) says how.

## Data and network

Agency makes no network call. It has no telemetry and no server, and runs only `git` on your machine. The panel listens on 127.0.0.1; the mod runs `agency.py` on your machine and makes no network call either. What it reads and writes:

- **Committed with your product** (`.agency/*.md`): the brain; one line per scored prediction, with the question, the predicted answer and your answer in full (`predictions.md`); behaviour scores that quote your words (`scores.md`); the chief of staff's reports (`reports.md`); bets (`bets.md`). On a public repository, all of it is public.
- **Kept out of git** (in the git common folder): the queue with your answers, the room, projects, settings and the on/off switch.
- **Read, never copied**: the panel's Results read this repository's Claude Code transcripts in `~/.claude/projects`, on your machine, to count requests, corrections and tokens.
- **Sent to the model**: the hooks add the brain and the chief of staff's instructions to every Claude Code session, and each answer to the session that asked. Like everything in a session, they reach the model provider.

The queue refuses common secrets (API keys, private keys, database URLs) and common personal data shapes: e-mail addresses, phone numbers, US social security numbers, IBANs (checked with their checksum, so a product code is not one) and card numbers (checked with Luhn). The guard refuses the same shapes written into a committed `.agency/*.md` file, and refuses any shell write to the brain. It is not a personal data filter: names, dates of birth and health details pass, so a health or finance product should keep patient and customer data out of questions.

## The mod

The panel is the founder's view of Agency, in five places: In progress, To do, To decide, Teams, Learning. It sits in a pane beside the chat, inside your own Claude Code, as a mod. Install it once per machine, at the prompt of a Claude Code session in a terminal:

```
/plugin install agency --marketplace Antoniflow/agency
```

Answer `y` to add the marketplace, then pick the user scope. From a shell, the same: `claude plugin install agency --marketplace Antoniflow/agency`. In the desktop app, where `/plugin` does not run: click + next to the prompt box, then Plugins, Add marketplace with `Antoniflow/agency`, then Add plugin. The install line works on Claude Code 2.1.275 or later.

In a project where Agency is installed, the pane opens when a session starts, `/agency` opens it again, and the status line says how many questions wait for you. The pane's title names the project: "Agency · Agency Mode" for a repository in a folder named `agency-mode`, the same from every work copy (git worktree) of it. In a project without Agency, `/agency` says how to install it. The pane reads Agency through `agency.py pane state`, the data the browser panel reads, and each click goes through `agency.py pane write`, recorded as a panel click. Both refuse a shell that Claude Code starts for an agent, a subagent or a hook, so no agent reads which questions are blind or answers in your name. The autonomy level and the other settings are changed in the browser panel or the terminal. The mod keeps no data of its own: what the pane shows lives in the repository's Agency files, and the pane holds only what it is showing during the session.

The same five places, with more detail, open in your browser. Use it where your Claude Code does not run mods, or to look from a browser:

```sh
python3 .agency/agency.py panel
```

The browser panel reads the same files as the command line, refreshes every few seconds and has five tabs:

- **In progress**: each big project as a card (bar, time left, moving or waiting on you, its lots and their steps, then the steps paid once for all: merge, full check, real-user test, ship), and what finished lately. Sessions feed it with `agency.py project open | step | done`; a small task is never written there. A card whose steps are all done finishes itself: at once when it has a release, else after ten minutes without news. A step put back, or a new lot, opens it again. A finished card owes the chief of staff's light pass (see below). A card follows whichever session does the work, wherever its code and folder are: the brief gives these commands with the full path of the repository that holds Agency, so a session working in a separate code repository, or one that moved there, writes the same card. Nothing is inferred from branches or transcripts; a card moves when a session writes it, and turns silent after two hours without news. The session brief sets the order of a big project: its card first, then a spec reviewed by the project's product and business teams before anything is built, then one session per lot, each launching its teams by their agent type, never a general agent for work that has a team. When a session cannot be opened, the session proposes one card per session and says so in one line, instead of running the lots as agents inside itself.
- **To do**: what comes later, such as a reminder or a check on a date, grouped as overdue, today, this week, later and no date. Each line says which project it came from, and you tick it or drop it with one click. A session adds one with `agency.py project point <id> "<what>" --by <YYYY-MM-DD>`, or `agency.py todo add` when no card is open. It never holds a project open, and a question for you still goes to To decide.
- **To decide**: the open questions (one click accepts the prediction, a reserved question asks for its own confirmation, a blind question hides the prediction, "follow the recommendations" for the rest, recorded as bulk clicks that never extend a streak, or your own words), what was decided for you (with Undo), what you answered and whether the prediction was right.
- **Teams**: Team (the agents of `.claude/agents/`, grouped by a `group:` line, active or at rest, missions in 14 days), Health (a log or a rules file over its cap, an agent at rest; safe to fix or needs you), Results (first-try success and messages per request over 14 days against the 14 before, cost per first-try success priced at public API list prices, which is not what a subscription costs, where the resource went by team; read from this repository's Claude Code transcripts, and when there are none the screen says what it will measure instead of a number), Settings (autonomy 1 See, 2 Propose, 3 Automatic upkeep, which never merges; open the panel at session start).
- **Learning**: the system at a glance and the predictions by domain, Notes (to review, to reinforce, under observation), Room, Bets (`agency.py bet add`, a new idea written before it is tried, with how we will know and how we undo it), the chief of staff's Report, Brain, Guardrails.

Teams and Learning carry the switch that turns Agency off or on for this clone. The panel listens on this machine only (127.0.0.1). Its link carries a token that works once: the page trades it for a session key kept in the tab, so a copied link opens nothing, and another website open in the same browser can neither read the panel nor write to it. Started from a shell that Claude Code runs, the panel opens in your browser and prints no link, so an agent never holds it. To try it on a sample week: `bash ~/.agency/examples/minimal/panel-demo.sh`.

## How a question travels

```sh
# The agent asks, with its prediction. It does not wait: it keeps working.
python3 .agency/agency.py ask copy "Label of the signup button?" --predict "Start now" --choice "Create account"

# The founder empties the queue in one go: in the panel, or in the terminal (Enter accepts the prediction).
python3 .agency/agency.py panel     # or: python3 .agency/agency.py review

# At the agent's next turn, the answer arrives; the prediction is scored in the queue.
python3 .agency/agency.py score q1
# The ledger tracked by git catches up once per pass, in its own pull request.
python3 .agency/agency.py journal

# Five right in a row in "copy", from your own clicks or terminal, two of them asked blind:
# the agent may now decide copy alone, says so, and says how to undo it.
python3 .agency/agency.py domains
python3 .agency/agency.py decide copy "Label of the cancel link?" --decision "Cancel" --undo "Back to Close"
```

The sections below cover the seven parts of Agency:

1. **[A brain in the founder's words](#a-brain-in-the-founders-words):** decision rules are dated quotations, not summaries, loaded at the start of every session and kept under 200 lines, Claude Code's own guidance, so they never crowd out the work.
2. **[Every question is a prediction](#every-question-is-a-prediction):** a question cannot enter the queue without the agent's predicted answer, so every interruption of the founder produces a labelled data point.
3. **[Autonomy is earned per domain](#autonomy-is-earned-per-domain):** five right predictions in a row from your own answers, two of them asked blind, with enough evidence overall, unlock reversible decisions in that domain only; about one in five is audited, at random; one wrong or one undo resets it; reserved domains never unlock.
4. **[One queue, many sessions](#one-queue-many-sessions):** questions from every session and work copy wait in one ranked queue; sessions never block on a question that does not block them.
5. **[A room where teams staff each other](#a-room-where-teams-staff-each-other):** the knowledge ladder above: what is already written answers first, then the team that knows, then the chief of staff, and only then the founder's queue.
6. **[A reinforcement pass, not a reward model](#a-reinforcement-pass-not-a-reward-model):** after each release a chief-of-staff agent scores behaviours with the founder's words as proof and proposes rule changes in a pull request the founder can read and revert.
7. **[A guard the agent does not run](#a-guard-the-agent-does-not-run):** a hook that Claude Code calls before each tool call refuses forged answers, edits to Agency's own state and any release the founder has not said yes to.

## A brain in the founder's words

Most agent memory stores what the agent concluded. Agency stores what the founder said, with the date of their latest words, so a rule can be traced, questioned and retired. Three lines from the [example](examples/minimal/brain.md):

```
- [rule] (2026-12-02) A new user sends a first invoice in under two minutes. "two minutes, from sign-up to a sent invoice"
- [taste] (2026-12-01) Shorter text wins over complete text. "cut it in half"
- [proof] (2026-12-09) The "money owed" dashboard keeps more new users than the invoice list, so it stays the home screen. "the numbers win"
```

The core (`.agency/brain.md`) holds what is true for all work and is sent by the `SessionStart` hook, with the instructions that make the session a chief of staff. Domain detail lives in annexes read only when the work touches that domain. A line older than 60 days is sent marked "reconfirm". A `proof` line, a real measurement that contradicted a taste, wins over the taste. Above 300 lines the brain is not sent at all, so a brain that grows without pruning fails at once and visibly instead of degrading slowly.

## Every question is a prediction

`ask` refuses a question without `--predict`. The founder's answer scores it: accepting the prediction is `right`, picking another proposed choice is `wrong`, and free words are judged afterwards on their meaning (`score q7 --verdict right|wrong`), never on the agent's opinion of its own work. Each judged prediction becomes one line of `.agency/predictions.md`, a plain append-only ledger in git:

```
- 2026-12-03 | copy | Label of the signup button? | predicted: Start now | actual: "Start now" | right | panel | q12
```

The seventh field says where the answer came from: `panel` (one click, in the pane or the browser panel), `terminal` (typed by you), `bulk` (the follow-all button), `chat` (relayed by the session), `script` (typed from a shell with no terminal, or from any shell Claude Code started) or `judged` (free words judged by the session), with `blind` or `audit` added when they apply. The last field is the question's id in the queue. The ledger is the readable record; the gate reads the queue, where each answer carries the channel it really came through, so a line typed into the ledger by hand earns nothing. About one question in five is asked **blind**, drawn at random when it is asked: the panel and `review` hide the prediction and show the choices in a fixed order, so those answers say how good the brain is, not how often you accept a default. Which open questions are blind is shown to the founder, never to the agent, and a blind question the agent withdraws counts as a miss, so withdrawing and asking again cannot redraw it.

The queue also refuses what should never be written there: secrets, common personal data shapes, personal questions, and any merge or release question outside the reserved domain `production`.

## Autonomy is earned per domain

`decide` reads the domain's answers from the queue, in the order they were given, and lets the agent act alone only when all of these hold:

- the last five verdicts are `right` and came from the founder's own channel: one click in the panel, or typing in a terminal that no Claude Code process started. Bulk clicks, chat relays, script answers and free answers judged by the session never extend a streak; a `wrong` from any channel, an undo, or a wrong audit resets it;
- at least two of the rights in that run were asked blind, so the streak is not only agreement with a prediction already on screen (with one, a session that guesses is a coin flip away);
- the lower end of the 95 % Wilson interval of the domain's counted answers is 0.5 or more: five of five passes (0.57); one miss followed by five rights, six of seven, does not yet (0.49);
- no free answer in the domain waits for its verdict, and no audit in the domain waits for the founder.

Then the agent may take a reversible decision there without asking, and must say how to undo it (`--undo`). The decision is written to the queue, shown to the founder and undoable with `undo`. About one decision in five, drawn at random, is not taken: it goes to the founder as an **audit** question, with the decision as its prediction, and the domain decides nothing else until it is answered. An audit offers two answers, the decision and "No, not this"; any other words count as "No", and no session judges them. An audit cannot be withdrawn, and the audited question cannot be decided again alone.

`decide` also refuses, under any domain, a merge or release and the common wordings of a price, a contract, a payment or an irreversible act, so a reserved decision cannot slip in under the label `copy`. [`tests/wordings.txt`](tests/wordings.txt) lists the wordings that must be refused and ordinary product questions that must pass; the test suite checks every line. A wording the tool does not recognise passes into an ordinary domain; every decision states its undo, and audits sample them at random.

The gate requires a minimum of evidence; it does not prove accuracy. [`tools/gate_sim.py`](tools/gate_sim.py) runs simulated answers through it: an agent right only half the time earns a domain within 54 answers in 4.9% of runs. [docs/measurement.md](docs/measurement.md#the-gate-simulated) gives the full table, its caveats, and what the audits let through once a domain is earned.

`money`, `legal`, `pricing`, `production` and `irreversible` are reserved and never unlock, whatever the streak; a project may add domains to that list (`.agency/config.json`) but never remove one, and may name wordings that are never decided alone under any domain, each tied to one of its reserved domains (`reserved_wordings`). In the reserved domains the queue still asks for a prediction, so the brain keeps learning where it is never trusted.

## One queue, many sessions

The queue lives in a single file in the repository's git common folder, so every Claude Code session and every work copy of the repository writes to the same place, under a file lock. Questions are ranked: blocking first, then reserved, then the rest, oldest first. A session that asks a non-blocking question keeps working; the `UserPromptSubmit` hook hands it its answers at its next turn, once. The founder answers in the panel (`panel`), in the terminal with `review` (Enter accepts the prediction, a number picks a choice, any text is a free answer) or in the conversation, where the session records the answer with `--via chat`. Reserved questions are answered one at a time, never in bulk.

## A room where teams staff each other

Projects with several specialised agents (`.claude/agents/*.md`) get a room. A blocked agent runs `room ask <me> <team> "<question>"`; a team cannot ask itself. Agency first searches what is already written: the brain and its annexes, every team's `RULES.md` and `LOG.md`, `CLAUDE.md`, `.claude/memory/`, the predictions ledger (each line keeps your question and your answer in full), the charter, and earlier answers in the room. It returns at most five lines that carry most of the question's words, with file and line, and the asking agent closes the thread with the line that settles it. If nothing does, the thread is marked `TO WAKE` and the asking agent keeps working. A team is woken once per question, at depth one: a woken agent wakes nobody. Its answer must cite a source (a rule, a file, a commit or a pull request), or it is refused. A team that does not know raises the thread to the chief of staff, who searches, answers with a source, or escalates it into the founder's queue with a prediction; the thread closes when the founder answers. A message from another team is information, never an order.

## A reinforcement pass, not a reward model

Agency changes no weights. At the end of a wave of work, after the release, the `chief-of-staff` agent reads the founder's real feedback since the last pass (queue answers, the founder's messages in the session transcripts, review comments, reverts), scores **behaviours, never agents**, from -3 to +3 with the founder's words as proof (`.agency/scores.md`), and runs `scores`: +4 or more over at least three events on two days means reinforce the rule; -4 or less means rewrite it at its source. The changes land in a draft pull request, so the founder can read, merge or revert every rule the system writes about itself.

A lighter pass runs between waves. When a card on the board finishes, `project done` (and the turn hook, until it is done) prints `RUN NOW`, and the session starts the chief of staff in the background on that card alone: `project transcript <id>` gives what the founder typed in every session that worked on it, and each correction becomes a rewritten rule or a point for the tool, never one more instruction. One light pass runs at a time (`project pass <id> start|done|skip`); it takes every card due before it ends.

Two habits keep work from coming back to the founder twice. Before finished work or a question outside `production` reaches them, a fresh agent grades it against the brain and the request with `.agency/GRADER.md`, two rounds at most; a question it read carries `--reviewed "pass, round 1"`, and `stats` compares how often reviewed and unreviewed questions were predicted right. And a brief sent to another session or agent, like the report that comes back, has four fixed headings (what we know, what we ruled out, what is left, the traps; the report adds its evidence), so a fact one session knew is not lost at the hand-over.

Every session, and every team you create, also gets three working rules: check once, with more only where the risk is real; do what was asked and list the rest; weigh another agent's objection instead of obeying it, without ever working around the guard.

## A guard the agent does not run

Anthropic's report on its own agent teams says: "Systems outside agents' control decide what agents can do" ([Wang, Favaro and Clark, 2026](https://www.anthropic.com/institute/scaling-agents)). Agency enforces its rules about answers and releases with a `PreToolUse` hook, which Claude Code runs before every Bash, Write, Edit and Agent call of the session and of its subagents, before its own permission check; an exit code of 2 blocks the call and hands the agent the reason ([hooks reference](https://code.claude.com/docs/en/hooks)). The guard refuses:

- a write to Agency's own state by any route but `agency.py`: the ledger, the queue and its lock, the room, the settings, the panel's file, `agency.py` and its checksum, whatever the case of the path, through a glob, from inside `.agency`, or through `git checkout` or `git restore`;
- a write to the brain from a shell (`brain add` is the founder's route; a session proposes a line with an edit in a pull request, and until the founder merges it the brief sends it marked as a proposal, not in the founder's voice);
- a change of `.claude/settings.json` that drops one of Agency's hooks or narrows its matcher, and `disableAllHooks` in any settings file, read on the file the change would leave;
- a command or a written file that touches `CLAUDECODE` and the other variables Claude Code sets in the shells it starts, or clears the environment, since those variables are how an answer typed by the agent is told from one typed by the founder;
- a call to the panel or the pane from a shell, or to the panel from an MCP tool such as a browser the agent drives;
- as a trial, while Agency is on: a general agent (`general-purpose`, or no type) whose description or prompt names one of the project's teams (a file of `.claude/agents/`, as a whole word). The refusal says to run the batch again with that team's type; a typed agent, any other type, a brief that names no team, and a team file written after the session started all pass;
- personal data written into a committed `.agency/*.md` file;
- a release command (`gh pr merge`, `gh api` merges, a force push, a push to the main branch by name, refspec or `HEAD`, a pushed tag, `npm publish`, `vercel --prod` and their kin; a project adds its own in `.agency/config.json`) unless the founder said yes, from their own channel, to a `production` question that carries that very command in its `--command` list. The question itself stays in plain words (what goes live, for whom); the exact commands sit beside it, up to six, permitted until the `--until` time or 60 minutes after the yes, so a blocked or failed attempt never costs a second question; a `production` question without its commands is refused. The yes can be a click, or a yes the founder types in the conversation: the session records it with `--via chat`, and the guard lets that through for a `production` question only when it finds the typed yes in the session's own transcript, after the question.

The founder's own acts (`brain add`, `off`, `settings`, `review`, `init` over an install) need a terminal or the panel: the agent's Bash tool has none. The panel opens through the system's own opener, never `$BROWSER`, so the single-use link never passes through a program the agent chose. `doctor` tries the guard on calls it must refuse and calls it must let through. When the guard fails internally, it refuses a call that names a release or Agency's own files and lets any other through, so a bug in Agency does not stop ordinary work. The test suite runs the guard on the payloads Claude Code documents, in 60 cases; it has not been observed blocking a call inside a live Claude Code session.

The guard matches what an agent types; it is not a sandbox. It runs with the founder's rights, so a program written on purpose to get around it can: it can run a script it wrote to a temporary folder, or rename a command through a variable. For releases, the branch protection of your git host is the stronger lock, and Agency is meant to sit in front of it, not to replace it.

## Measurement

`python3 .agency/agency.py stats` reports the share of predictions that matched the founder's answer, by domain, by channel and by ISO week, with release questions counted apart: a "yes, merge it" says little about how well the brain models the founder. It also reports three baselines read from the queue:

- **chance and majority**: on questions answered by a click among offered answers, the accuracy of a uniform guess among them and of always giving each domain's most frequent answer, next to the agent's. A founder who says yes to almost everything makes the majority baseline high, and the agent has to beat that one, not chance;
- **blind against shown**: in the domains that can be earned, accuracy on blind questions next to accuracy when the prediction was on screen; the gap is how much the founder's agreement is anchored by the prediction;
- **load**: questions to the founder and decisions taken alone, per ISO week.

Over the three weeks measured so far, 72% of 133 predictions matched the founder's answer, release questions apart. [docs/measurement.md](docs/measurement.md) gives the method, every count, and what these counts cannot show.

## Limits

- **Tested by one founder on one machine so far.** Every measured number comes from one person's projects.
- **The guard runs with your own rights.** It stops drift, not a program written on purpose to get around it. Use your git host's branch protection for releases as well.
- **The agent chooses which questions it asks, and in which domain**, so measured accuracy reflects that choice. Random audits sample what it actually decides alone.
- **No period without Agency has been measured yet**, so no time saving is claimed.
- **The gate is checked after every answer**, while its bound assumes one look at a fixed sample, so its stated error rate is approximate.

The guards, and what each one answers, are in the [charter](template/.agency/CHARTER.md).

## Make it yours

Agency is meant to be forked. A fork that declares itself is listed next to the base on the project page:

1. Fork this repository.
2. Edit [`variant.json`](variant.json): `"kind": "variant"`, its name, a one-line tagline, up to five lines on what it changes, and whether it keeps the guardrails.
3. Add the topic `agency-variant` to your repository.

Once a week a workflow lists the forks and the tagged repositories, reads their `variant.json` and how many changes they carry, and the project page shows them ([`tools/variants.py`](tools/variants.py)). Improvements that help everyone start as a proposal: anyone can try it in a copy of their project, and what proves itself becomes the default ([how a proposal is tried and decided](https://agency-framework.vercel.app/improve)). The paths are in [CONTRIBUTING.md](CONTRIBUTING.md).

A variant can also live in this repository with its own installer. The first is [The Last Harness, Ready for Base](variants/base), for founders building on Base: `python3 ~/.agency/variants/base/install.py --owner "Your name"`. It is independent, not made or endorsed by Base or Coinbase.

### Head starts

A head start, packaged as a diskette, holds the teams, rules, memory and brain lines of a field (a domain diskette, like Base), of one founder (a founder diskette), or of one craft, such as a product designer's (a craft diskette). It is data only, markdown and JSON, so inserting someone else's diskette never runs anything from it. It only adds: it never unlocks or removes a reserved domain, never weakens the guard, never overwrites a file you have. Its brain lines are borrowed taste: kept apart in `.agency/disks/<id>/brain.md`, labelled `(borrowed, disk <id>)` in search and in the room, always ranked after your own lines, and never counted as your words.

```bash
python3 .agency/agency.py disk insert <folder>            # shows every file it adds, keeps or ignores; writes nothing
python3 .agency/agency.py disk insert <folder> --yes      # from your own terminal: writes it
python3 .agency/agency.py disk list                       # the disks inserted here
python3 .agency/agency.py disk eject <id> --yes           # removes the files it added that you did not change
python3 .agency/agency.py disk export <out> --id <id> --name "<name>" --yes   # your teams and brain lines, scrubbed
```

Export drops any line with a secret, personal data or a personal or private mark, replaces e-mail addresses and home folders, and prints the whole diskette before writing anything. Ready for Base inserts the same way, as Diskette 01: `python3 .agency/agency.py disk insert ~/.agency/variants/base`.

## Repository

| Path | What it is |
| --- | --- |
| [`agency.py`](agency.py) | The whole framework: setup, queue, ledgers, room, scores, search, hooks |
| [`template/`](template) | What `init` adds to a project: the brain, the ledgers, the charter, the chief-of-staff agent |
| [`examples/minimal/`](examples/minimal) | An example founder's brain, a guided tour and the panel on a sample week |
| [`docs/measurement.md`](docs/measurement.md) | How accuracy is measured, the counts, and what comes next |
| [`mod/`](mod) | The Agency mod: the five places in a pane beside the chat, read and clicked through `agency.py pane`; its tests run with `claude plugin test mod` |
| [`.claude-plugin/marketplace.json`](.claude-plugin/marketplace.json) | Makes this repository the marketplace the mod installs from |
| [`tests/test.sh`](tests/test.sh) | End-to-end test in a temporary repository: `bash tests/test.sh` |
| [`tests/update_test.sh`](tests/update_test.sh) | `update` across versions: the core arrives, the project's own files and changes stay |
| [`tools/ship.sh`](tools/ship.sh) | The only way the launch page goes online: the checks, then a preview, or production from the pushed main (`--prod`) |
| [`tests/base_variant_test.sh`](tests/base_variant_test.sh) | Agency for Base installed from scratch: teams, memories, reserved domains, the mainnet guard, the room; and inserted as Diskette 01, with the same result |
| [`variants/base/`](variants/base) | Agency for Base, an independent variant for founders building on Base, with its own installer |
| [`tests/wordings.txt`](tests/wordings.txt) | Wordings `decide` must refuse under any domain, and ordinary questions it must let through |
| [`variant.json`](variant.json) | This version's identity card; a fork edits it to declare itself |
| [`tools/variants.py`](tools/variants.py) | Lists the forks and the `agency-variant` repositories for the page, once a week |
| [`tools/gate_sim.py`](tools/gate_sim.py) | How often an agent of a given accuracy earns a domain, and what the audits let through after |

## What's next

- **A gate that stays valid when checked after every answer.** The Wilson bound assumes one look at a fixed sample; Agency looks after every answer. A confidence sequence ([Howard et al., 2021](https://doi.org/10.1214/20-AOS1991)) or a sequential probability ratio test would keep the error rate where it is stated.
- **Does the brain or the choice of questions drive accuracy?** A held-out replay will freeze past questions with their real answers and ask each new version of the brain to predict them blind.
- **How far can a session's own verdicts be trusted?** A second model will score free answers without seeing the prediction, and its agreement with the asking session will be reported.
- **What does an earned domain get wrong?** The audits give, for each earned domain, the share of decisions the founder changes. There are no numbers from use yet.
- **Does Agency save the founder time?** The panel counts requests accepted without a correction and messages per request, with a keyword rule deciding what counts as a correction. A period with Agency switched off is still to run.

## Related work

Deciding when an agent should act and when it should ask is old ground. Mixed-initiative interfaces weigh the expected value of acting against the cost of asking ([Horvitz, 1999](https://doi.org/10.1145/302979.303030)); human factors research hands authority over function by function ([Parasuraman, Sheridan and Wickens, 2000](https://doi.org/10.1109/3468.844354)) and asks that reliance match demonstrated reliability ([Lee and See, 2004](https://doi.org/10.1518/hfes.46.1.50_30392)); selective prediction acts only where it is likely to be right ([Geifman and El-Yaniv, 2017](https://arxiv.org/abs/1705.08500)). Learning to defer trains a model to hand a case to a human when the human is likely to do better ([Madras, Pitassi and Zemel, 2018](https://arxiv.org/abs/1711.06664); [Mozannar and Sontag, 2020](https://arxiv.org/abs/2006.01862)), and robots that ask for help use conformal prediction to ask only when unsure ([Ren et al., 2023](https://arxiv.org/abs/2307.01928)). Agency applies those ideas per domain, with one founder's own answers as the only labels, and it changes no model weights, unlike learning from human preferences ([Christiano et al., 2017](https://arxiv.org/abs/1706.03741)). Asking a model to elicit a person's preferences is studied as such ([Li et al., 2023](https://arxiv.org/abs/2310.11589)), and predicting an individual's answers is best read against that person's own consistency from one day to the next ([Park et al., 2024](https://arxiv.org/abs/2411.10109)), a ceiling Agency does not measure yet.

Random audits with a fixed budget, and monitors the agent cannot edit, come from AI control, which assumes the agent may try to get around them ([Greenblatt et al., 2023](https://arxiv.org/abs/2312.06942)); Agency borrows the mechanism and, by design, not that threat model. Showing the prediction can anchor the answer ([Tversky and Kahneman, 1974](https://doi.org/10.1126/science.185.4157.1124)) and invite automation bias ([Parasuraman and Manzey, 2010](https://doi.org/10.1177/0018720810376055)), which is why blind questions exist. A session judging free answers about its own predictions is a model judging its own output, which models tend to favour ([Zheng et al., 2023](https://arxiv.org/abs/2306.05685); [Panickssery, Bowman and Feng, 2024](https://arxiv.org/abs/2404.13076)); that is why judged answers never extend a streak. Repeated looks at a running test inflate its error rate ([Johari et al., 2017](https://doi.org/10.1145/3097983.3097992)).

Agency puts these mechanisms together inside Claude Code, for one founder: a queue every session shares, predictions that turn each interruption into a label, a per-domain gate on those labels, and a hook that enforces the limits the agent should not control itself.

On agent teams, Anthropic's report on its own platform describes agents that check each other's work, settle questions of fact with evidence, and act under limits set outside their control ([Wang, Favaro and Clark, 2026](https://www.anthropic.com/institute/scaling-agents)); a companion study finds that agent teams pile up rules far faster than they retire them and that prescriptive rules worked better than incentives ([Hall et al., 2026](https://www.anthropic.com/research/multi-agent-governance)). Agency took five practices from them: the guard outside the agent's control, random audits of the agent's own decisions, blind questions as a controlled condition, a cost, a cap and a sunset for rules (a brain line comes from the founder's own command or from a pull request the founder merges, the brain stops loading past 18 KB, a line older than 60 days asks to be reconfirmed), and facts settled with evidence rather than by asking (the room requires a source, and the brief keeps lookups out of the founder's queue).

## License

MIT. See [LICENSE](LICENSE).
