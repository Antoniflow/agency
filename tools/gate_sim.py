#!/usr/bin/env python3
"""Simulated answers through Agency's gate, to see what it lets through. A computation, not a measurement of Agency in use.

Table 1: how often a session of a given accuracy earns a domain within n counted answers, under the streak alone, under
the streak and the Wilson bound, and under the full gate (also one blind right inside the streak). Blind questions are
drawn one in five; their accuracy can be set lower than the shown ones (--blind-drop) to model a session whose shown
predictions are agreed with more than they deserve. The gate is checked after every answer, as Agency does, so these
are the rates of a test looked at repeatedly, not of one test.

Table 2: once a domain is earned, each decision taken alone is audited with probability 1/5. A wrong audit revokes the
domain. How many decisions, and how many wrong decisions applied without an audit, before that happens. Undos by the
owner revoke it too; they are left out, so these numbers are the worst case.

Usage: python3 tools/gate_sim.py [n] [runs] [--blind-drop 0.2]
n defaults to 54, the judged answers outside release questions and reserved domains in three weeks of the deployment
described in docs/measurement.md."""
import math
import random
import sys

BLIND_EVERY = AUDIT_EVERY = 5


def wilson_low(right, n, z=1.96):
    p = right / n
    return (p + z * z / (2 * n) - z * math.sqrt(p * (1 - p) / n + z * z / (4 * n * n))) / (1 + z * z / n)


def earns(p, n, rule, rng, drop):
    runs = []  # blind flags of the current streak
    right = 0
    for i in range(1, n + 1):
        blind = rng.randrange(BLIND_EVERY) == 0
        if rng.random() < (p - drop if blind else p):
            runs.append(blind)
            right += 1
        else:
            runs = []
        if len(runs) >= 5 and (rule == 0 or wilson_low(right, i) >= 0.5) and (rule < 2 or any(runs)):
            return True
    return False


def after(p, rng, cap=100000):
    decisions = unaudited_wrong = 0
    while decisions < cap:
        decisions += 1
        wrong = rng.random() >= p
        if rng.randrange(AUDIT_EVERY) == 0:
            if wrong:
                break
        elif wrong:
            unaudited_wrong += 1
    return decisions, unaudited_wrong


def main():
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    drop = float(sys.argv[sys.argv.index("--blind-drop") + 1]) if "--blind-drop" in sys.argv else 0.0
    if "--blind-drop" in sys.argv:
        args = [a for a in args if a != sys.argv[sys.argv.index("--blind-drop") + 1]]
    n = int(args[0]) if args else 54
    runs = int(args[1]) if len(args) > 1 else 100000
    print("Earned within %d answers, %d runs each, seed 1, blind accuracy %s" % (n, runs, "as shown" if not drop else "%.0f points lower" % (100 * drop)))
    print("accuracy  streak alone  streak and bound  full gate (and a blind right)")
    for p in (0.5, 0.6, 0.7, 0.8, 0.9):
        out = []
        for rule in (0, 1, 2):
            rng = random.Random(1)
            out.append(sum(earns(p, n, rule, rng, drop) for _ in range(runs)) / runs)
        print("  %3.0f %%     %5.1f %%        %5.1f %%           %5.1f %%" % (100 * p, *(100 * x for x in out)))
    print()
    print("After earning: one decision in %d audited, a wrong audit revokes the domain (%d runs each, seed 1)" % (AUDIT_EVERY, runs))
    print("accuracy  decisions before revoked (mean)  wrong decisions applied unaudited (mean)")
    for p in (0.5, 0.7, 0.8, 0.9, 0.95):
        rng = random.Random(1)
        got = [after(p, rng) for _ in range(runs)]
        print("  %3.0f %%     %6.1f                          %4.2f" % (100 * p, sum(g[0] for g in got) / runs, sum(g[1] for g in got) / runs))


if __name__ == "__main__":
    main()
