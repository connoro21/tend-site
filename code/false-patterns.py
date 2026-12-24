#!/usr/bin/env python3
"""How often does a simple rule find a pattern in pure chance?

Every person here is made up. Each day they flip a coin for each habit and draw a mood from 1 to 5.
No habit has any effect on mood, so every pattern a rule shows is false.

Each evening, each rule looks at all the days so far. We count the people who have been shown
at least one pattern by day 7, 14, 30, 60 and 90.

Run:  python3 false-patterns.py            (standard library only, a few seconds)
      python3 false-patterns.py --seed 7 --people 2000

This tests rules, not apps. It says nothing about how any real app works.
"""
import argparse
import json
import math
import random
from multiprocessing import Pool

DAYS = 90
CHECKPOINTS = (7, 14, 30, 60, 90)
MOODS = (1, 2, 3, 4, 5)
MOOD_WEIGHTS = (10, 20, 40, 20, 10)  # out of 100: most days are a 3

# Each rule: days needed on each side, the test, and which days' mood it compares.
# "gap" shows a pattern when the two averages differ by at least half a point.
# "test" shows one when a two-sided t-test gives p < 0.05.
# "strict" is the same test with 0.05 shared out between the habits.
# Lag 0 is the same day's mood, 1 the next day's, 2 the day after that.
RULES = {
    "eager":  dict(side=3,  how="gap",    lags=(0,)),
    "gap":    dict(side=5,  how="gap",    lags=(0,)),
    "test":   dict(side=5,  how="test",   lags=(0,)),
    "lags":   dict(side=5,  how="test",   lags=(0, 1, 2)),
    "strict": dict(side=10, how="strict", lags=(0,)),
}


def t_cutoff(z, df):
    """The t value that matches a normal cutoff z, by the usual series in 1/df."""
    return (z + (z**3 + z) / (4 * df)
            + (5 * z**5 + 16 * z**3 + 3 * z) / (96 * df**2)
            + (3 * z**7 + 19 * z**5 + 17 * z**3 - 15 * z) / (384 * df**3))


def normal_cutoff(p):
    """The z with p in the two tails together, by halving."""
    low, high = 0.0, 10.0
    for _ in range(60):
        mid = (low + high) / 2
        low, high = (mid, high) if math.erfc(mid / math.sqrt(2)) > p else (low, mid)
    return low


def cutoffs(p):
    z = normal_cutoff(p)
    return [math.inf] * 4 + [t_cutoff(z, df) for df in range(4, 2 * DAYS)]


def shows(rule, sums, cut):
    """Does this rule show a pattern, given (days, total, total of squares) without and with?"""
    (n0, s0, q0), (n1, s1, q1) = sums
    if min(n0, n1) < rule["side"]:
        return False
    gap = s1 / n1 - s0 / n0
    if rule["how"] == "gap":
        return abs(gap) >= 0.5 - 1e-9
    df = n0 + n1 - 2
    spread = (q0 - s0 * s0 / n0 + q1 - s1 * s1 / n1) / df  # pooled variance
    if spread <= 1e-12:
        return False
    return abs(gap) / math.sqrt(spread * (1 / n0 + 1 / n1)) > cut[df]


def person(job):
    """One made-up person. For each rule: the first day it shows a pattern, and how many show on day 90."""
    seed, number, habits, chance, carry = job
    rng = random.Random(f"{seed}/{number}")
    cut = {"gap": None, "test": CUT[1], "strict": CUT[habits]}
    sums = {lag: [[[0, 0, 0], [0, 0, 0]] for _ in range(habits)] for lag in (0, 1, 2)}
    done, first, mood = [], {}, None
    for day in range(1, DAYS + 1):
        done.append([rng.random() < chance for _ in range(habits)])
        if mood is None or rng.random() >= carry:  # carry: chance that yesterday's mood stays
            mood = rng.choices(MOODS, MOOD_WEIGHTS)[0]
        for lag in (0, 1, 2):
            if day - lag >= 1:
                for h, did in enumerate(done[day - 1 - lag]):
                    side = sums[lag][h][did]
                    side[0] += 1
                    side[1] += mood
                    side[2] += mood * mood
        for name, rule in RULES.items():
            if name not in first and any(shows(rule, sums[lag][h], cut[rule["how"]])
                                         for lag in rule["lags"] for h in range(habits)):
                first[name] = day
    last = {name: sum(any(shows(rule, sums[lag][h], cut[rule["how"]]) for lag in rule["lags"])
                      for h in range(habits)) for name, rule in RULES.items()}
    return first, last


def start(habits):
    global CUT
    CUT = {1: cutoffs(0.05), habits: cutoffs(0.05 / habits)}


def world(people, seed, habits=8, chance=0.5, carry=0.0):
    with Pool(initializer=start, initargs=(habits,)) as pool:
        results = pool.map(person, [(seed, i, habits, chance, carry) for i in range(people)], 50)
    out = {}
    for name in RULES:
        seen = [first.get(name, DAYS + 1) for first, _ in results]
        out[name] = {
            "seen_by": {d: round(100 * sum(f <= d for f in seen) / people, 1) for d in CHECKPOINTS},
            "on_screen_day_90": round(sum(last[name] for _, last in results) / people, 2),
            "none_left_day_90": round(100 * sum(f <= DAYS and not last[name] for f, (_, last)
                                                in zip(seen, results)) / people, 1),
        }
    return out


if __name__ == "__main__":
    ask = argparse.ArgumentParser()
    ask.add_argument("--people", type=int, default=10000)
    ask.add_argument("--seed", default="tend-site-2026-12-23")
    ask.add_argument("--habits", type=int, default=8)
    ask.add_argument("--chance", type=float, default=0.5, help="chance a habit is done on a day")
    ask.add_argument("--carry", type=float, default=0.0, help="chance yesterday's mood stays")
    a = ask.parse_args()
    print(json.dumps({"settings": vars(a), "results": world(a.people, a.seed, a.habits, a.chance, a.carry)},
                     indent=1))
