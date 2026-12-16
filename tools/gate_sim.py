#!/usr/bin/env python3
"""How often an agent of a given accuracy earns a domain within n counted answers, under the streak alone and under
the gate Agency uses (five in a row and the lower end of the 95 % Wilson interval at 0.5 or more).

A computation on simulated answers, not a measurement of Agency in use. Usage: python3 tools/gate_sim.py [n] [runs]
n defaults to 54, the number of judged answers outside release questions and reserved domains in three weeks of the
deployment described in docs/measurement.md."""
import math
import random
import sys


def wilson_low(right, n, z=1.96):
    p = right / n
    return (p + z * z / (2 * n) - z * math.sqrt(p * (1 - p) / n + z * z / (4 * n * n))) / (1 + z * z / n)


def earns(p, n, bound, rng):
    streak = right = 0
    for i in range(1, n + 1):
        if rng.random() < p:
            streak, right = streak + 1, right + 1
        else:
            streak = 0
        if streak >= 5 and (not bound or wilson_low(right, i) >= 0.5):
            return True
    return False


def main():
    n = int(sys.argv[1]) if len(sys.argv) > 1 else 54
    runs = int(sys.argv[2]) if len(sys.argv) > 2 else 100000
    print("accuracy  streak alone  streak and bound   (earned within %d answers, %d runs each, seed 1)" % (n, runs))
    for p in (0.5, 0.6, 0.7, 0.8, 0.9):
        out = []
        for bound in (False, True):
            rng = random.Random(1)
            out.append(sum(earns(p, n, bound, rng) for _ in range(runs)) / runs)
        print("  %3.0f %%     %5.1f %%        %5.1f %%" % (100 * p, 100 * out[0], 100 * out[1]))


if __name__ == "__main__":
    main()
