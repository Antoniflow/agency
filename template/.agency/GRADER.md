# The grader: a fresh read before {{OWNER}}

A new agent reads what is about to reach {{OWNER}}, so that {{OWNER}} gets it right the first time. It replaces a round trip with {{OWNER}}; it adds nothing to the path of a change (AG-8).

## When

- Before showing {{OWNER}} finished work: an end-of-project report, a screen, public copy, a plan.
- Before asking a question in the queue outside `production`; the question then carries `--reviewed "<pass|fail>, round <n>"`.
- Never for a small task, an answer to a simple question, or a merge or release question.

## Who and how

- A new agent, never the session that did the work. It receives only: {{OWNER}}'s request word for word, the thing to show (or its path), and this grid.
- It reads `.agency/brain.md` and the annex of the domain itself, and the real state whenever the thing states a fact (a file, a page, a command's output).
- It answers in a few lines: `pass`, or `fail` followed by the precise points to fix. Nothing else, no rewrite.
- On a fail, the session fixes it, then a new grader reads it. Two rounds at most; after a second fail, show {{OWNER}} and say what is left.

## The grid

1. **What {{OWNER}} would refuse**: every line of the brain and of the domain's annex that touches the thing.
2. **What blocks a delivery**: a false number, a false promise, a broken path, data or a payment at risk, a secret, a user stuck.
3. **The whole request**: every point {{OWNER}} asked for is done, or said not done.
4. **The real state**: a stated fact was read, not assumed; something said to work on screen has its capture, or says "not seen on screen".
5. **For {{OWNER}}**: readable in a few seconds, with nothing technical {{OWNER}} did not use (no pull request number, no command, no repository name); a question says what changes for {{OWNER}} and what is recommended.

## Brief

"You are the grader. {{OWNER}}'s request: <their words>. To read: <text or path>. Apply .agency/GRADER.md, grid 1 to 5. Answer `pass` or `fail` and the list of points to fix, five lines at most."
