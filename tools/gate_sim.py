#!/usr/bin/env python3
"""Simulated answers through Agency's gate, to see what it lets through. A computation, not a measurement of Agency in use.

Table 1: how often a session of a given accuracy earns one domain within n counted answers in that domain, under four
rules: the streak alone; the streak and the Wilson bound; those and one blind right inside the streak (Agency until
16 Dec 2026); those and two blind rights (Agency now). Blind questions are drawn one in five; their accuracy can be set
lower than the shown ones (--blind-drop) to model a session whose shown predictions are agreed with more than they
deserve. The gate is checked after every answer, as Agency does, so these are the rates of a test looked at
repeatedly, not of one test.

Table 2: the same, for a founder with several domains (--domains, default 6): how often at least one of them is earned.
This is the rate that matters to one founder, and it is higher than the rate for one domain.

Table 3: once a domain is earned, each decision taken alone is audited with probability 1/5. A wrong audit revokes the
domain. The wrong decisions applied without an audit before that follow a geometric law whose mean is (1 - a) / a = 4
with a = 1/5, whatever the accuracy; the table gives the mean, the tail, and the rate per 100 decisions. Undos by the
owner revoke it too; they are left out, so these numbers are the worst case. A domain can be earned again after a
revocation, so over a long run the total has no bound: these numbers are per earning.

Usage: python3 tools/gate_sim.py [n] [runs] [--blind-drop 0.2] [--domains 6]
n defaults to 54, the judged answers outside release questions and reserved domains in three weeks of the deployment
described in docs/measurement.md. That count is pooled over several domains; per domain it was smaller."""
import math
import random
import sys

BLIND_EVERY = AUDIT_EVERY = 5
RULES = ("streak alone", "streak and bound", "and 1 blind right", "and 2 blind rights")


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
        if len(runs) >= 5 and (rule == 0 or wilson_low(right, i) >= 0.5) and sum(runs) >= max(0, rule - 1):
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


def option(name, default, kind):
    if name in sys.argv:
        return kind(sys.argv[sys.argv.index(name) + 1])
    return default


def main():
    drop = option("--blind-drop", 0.0, float)
    domains = option("--domains", 6, int)
    skip = {sys.argv[sys.argv.index(o) + 1] for o in ("--blind-drop", "--domains") if o in sys.argv}
    args = [a for a in sys.argv[1:] if not a.startswith("--") and a not in skip]
    n = int(args[0]) if args else 54
    runs = int(args[1]) if len(args) > 1 else 100000
    accs = (0.5, 0.6, 0.7, 0.8, 0.9)
    print("Table 1. One domain earned within %d answers in it, %d runs each, seed 1, blind accuracy %s"
          % (n, runs, "as shown" if not drop else "%.0f points lower" % (100 * drop)))
    print("accuracy  " + "  ".join("%-18s" % r for r in RULES))
    single = {}
    for p in accs:
        out = []
        for rule in range(4):
            rng = random.Random(1)
            out.append(sum(earns(p, n, rule, rng, drop) for _ in range(runs)) / runs)
        single[p] = out[3]
        print("  %3.0f %%   " % (100 * p) + "  ".join("%5.1f %%            " % (100 * x) for x in out))
    print()
    print("Table 2. At least one of %d domains earned, each with %d answers, under Agency's rule" % (domains, n))
    print("accuracy  at least one of %d" % domains)
    for p in accs:
        print("  %3.0f %%   %5.1f %%" % (100 * p, 100 * (1 - (1 - single[p]) ** domains)))
    print()
    print("Table 3. After earning: one decision in %d audited, a wrong audit revokes the domain (%d runs each, seed 1)"
          % (AUDIT_EVERY, runs))
    print("accuracy  decisions (mean)  wrong unaudited: mean   10 or more   20 or more   per 100 decisions")
    for p in (0.5, 0.7, 0.8, 0.9, 0.95):
        rng = random.Random(1)
        got = [after(p, rng) for _ in range(runs)]
        d, w = sum(g[0] for g in got), sum(g[1] for g in got)
        print("  %3.0f %%   %8.1f          %5.2f               %5.1f %%      %5.1f %%      %5.1f"
              % (100 * p, d / runs, w / runs, 100 * sum(g[1] >= 10 for g in got) / runs,
                 100 * sum(g[1] >= 20 for g in got) / runs, 100 * w / d))


if __name__ == "__main__":
    main()
