#!/usr/bin/env python3
"""What a short mood log can and can't show. Made-up people, no real data. Standard library only.

    python3 small-samples.py            (about 20 seconds; writes small-samples-results.json)
    python3 small-samples.py --seed 7   (new random numbers, to see how much the answers move)

Mood is a number from 1 to 5: 40% of days are a 3, 20% each a 2 or a 4, 10% each a 1 or a 5.

1. weekdays  Mood has nothing to do with the day of the week. How far apart are the best and the
             worst weekday after some weeks, by chance alone?
2. habit     A habit really does lift mood by a set amount on the days it is done, which are a random
             half of all days. You look once, at the end. How often does it look worse than useless,
             and how many days until 8 people in 10 see a gap too big for chance? "Too big for chance"
             means beyond 95 of 100 gaps from the same number of days with a habit that does nothing.
3. gaps      A 30-day log with days missing: at random, or more often when the day was hard.
"""
import argparse, bisect, json, random, statistics as st

ap = argparse.ArgumentParser(); ap.add_argument("--seed", type=int, default=20261224); ap.add_argument("--out", default="small-samples-results.json")
a = ap.parse_args(); rng = random.Random(a.seed)
N = st.NormalDist(); CUTS = [N.inv_cdf(p) for p in (.1, .3, .7, .9)]


def weights(shift):
    """Chance of each rating when the feeling underneath is moved up by `shift`."""
    c = [N.cdf(x - shift) for x in CUTS] + [1]
    return [c[0]] + [c[i] - c[i - 1] for i in range(1, 5)]


def average(w): return sum(r * p for r, p in zip(range(1, 6), w))


def shift_for(points):
    lo, hi = 0, 5
    for _ in range(50):
        mid = (lo + hi) / 2
        lo, hi = (mid, hi) if average(weights(mid)) - 3 < points else (lo, mid)
    return lo


def mean_of(w, days): return sum(rng.choices(range(1, 6), w, k=days)) / days


out = {"seed": a.seed}

# 1. weekdays
R = 20000; out["weekdays"] = {}
for weeks in (4, 8, 12, 26, 52):
    gaps = []
    for _ in range(R if weeks < 26 else 5000):
        m = [mean_of(weights(0), weeks) for _ in range(7)]; gaps.append(max(m) - min(m))
    out["weekdays"][weeks] = {"typical_gap": round(st.median(gaps), 2), "gap_in_1_of_20": round(sorted(gaps)[int(.95 * len(gaps))], 2), "gap_of_1_or_more": round(100 * sum(g >= 1 for g in gaps) / len(gaps), 1)}

# 2. habit
R = 4000; null = {}


def cut(days):
    if days not in null:
        g = sorted(abs(mean_of(weights(0), days // 2) - mean_of(weights(0), days // 2)) for _ in range(R)); null[days] = g[int(.95 * R)]
    return null[days]


def look(points, days):
    up, base = weights(shift_for(points)), weights(0)
    g = [mean_of(up, days // 2) - mean_of(base, days // 2) for _ in range(R)]
    return {"looks_worse": round(100 * sum(x < 0 for x in g) / R, 1), "clear": round(100 * sum(x > cut(days) for x in g) / R, 1)}


out["habit"] = {}
for points in (1, .5, .25):
    row = {d: look(points, d) for d in (14, 28, 56, 90)}
    days = 14
    while look(points, days)["clear"] < 80: days += 14 if points < .5 else 4
    out["habit"][points] = {"by_days": row, "days_for_8_in_10": days}

out["habit"]["gap_chance_makes_1_time_in_20"] = {d: round(cut(d), 2) for d in (28, 56, 90, 150)}

# the same half-point habit when mood also carries over from one day to the next
def carry(points, days, rho=.3):
    s, res = shift_for(points), []
    for _ in range(R):
        x = rng.gauss(0, 1); done = [1] * (days // 2) + [0] * (days // 2); rng.shuffle(done); t = [0, 0]
        for d in done:
            t[d] += bisect.bisect_right(CUTS, x + s * d) + 1; x = rho * x + (1 - rho * rho) ** .5 * rng.gauss(0, 1)
        res.append((t[1] - t[0]) / (days // 2))
    return res


z = sorted(map(abs, carry(0, 152)))[int(.95 * R)]
out["habit"]["half_point_with_carry_over_152_days_clear"] = round(100 * sum(g > z for g in carry(.5, 152)) / R, 1)

# 3. gaps
R = 20000; out["gaps"] = {}
for name, skip in (("nothing missing", lambda r: 0), ("a third missing, any day", lambda r: 1 / 3),
                   ("hard days missing more often", lambda r: .6 if r <= 2 else .1)):
    avg, low, kept_n, off = [], [], [], []
    for _ in range(R):
        month = rng.choices(range(1, 6), weights(0), k=30); kept = [r for r in month if rng.random() >= skip(r)]
        if not kept: continue
        avg.append(st.fmean(kept)); low.append(sum(r <= 2 for r in kept) / len(kept)); kept_n.append(len(kept)); off.append(abs(st.fmean(kept) - st.fmean(month)))
    out["gaps"][name] = {"days_written": round(st.fmean(kept_n), 1), "average_mood": round(st.fmean(avg), 2),
                         "hard_days_percent": round(100 * st.fmean(low), 1), "typical_error": round(st.median(off), 2)}

json.dump(out, open(a.out, "w"), indent=1); print(json.dumps(out, indent=1))
