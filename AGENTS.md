# Agency

Rules for an agent working on this repository.

- One file, `agency.py`, Python 3.8+ standard library only. No dependency, no build step.
- Every behaviour change comes with a check in `tests/test.sh`, and `bash tests/test.sh` ends with `0 failed` before a commit.
- A refusal exits 2 and writes nothing. A hook never fails a turn: on an internal error it prints nothing and exits 0.
- The tool holds the reserved domains, the streak, the refusals and the brain caps. Never weaken one to make a test pass.
- `template/` is what lands in a user's project. Nothing personal there, nothing about a real person or product: the only brain shipped with real-looking lines is `examples/minimal/brain.md`, and it says it is fictional.
- Every number in `README.md` and `docs/` names its source and its sample size. A number that was not measured is written as something to measure.
- No long dash or en dash in prose.
