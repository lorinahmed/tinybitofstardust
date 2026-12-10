"""Plot the observed period–eccentricity relation and test measurement cuts."""
import csv
from pathlib import Path

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
from scipy.stats import spearmanr

ROOT = Path(__file__).resolve().parent
with (ROOT / "usable-orbits.csv").open() as file:
    rows = list(csv.DictReader(file))
assert len({row["dr3_source_id"] for row in rows}) == len(rows)
period, dp, ecc, de = np.array([
    [float(row[key]) for key in ("period", "period_error", "eccentricity", "eccentricity_error")]
    for row in rows
]).T

astrometry = np.array([row["solution_type"] == "Orbital" for row in rows])
precise = (dp / period < .01) & (de < .05)
samples = {
    "All screened orbits": np.ones(len(rows), dtype=bool),
    "Tighter uncertainties": precise,
    "Astrometry only, tighter uncertainties": astrometry & precise,
}
rng = np.random.default_rng(42)
for name, cut in samples.items():
    p, e = period[cut], ecc[cut]
    rho = spearmanr(p, e).statistic
    boot = []
    for _ in range(1000):
        idx = rng.integers(0, len(p), len(p))
        boot.append(spearmanr(p[idx], e[idx]).statistic)
    lo, hi = np.quantile(boot, [.025, .975])
    print(f"{name}: N={len(p)}, rho={rho:.3f}, bootstrap 95% [{lo:.3f}, {hi:.3f}]")

# Exploratory contrast suggested by the binned plot.
for name, cut in samples.items():
    short = ecc[cut & (period < 200)]
    mid = ecc[cut & (period >= 200) & (period < 600)]
    delta = np.median(mid) - np.median(short)
    boot = [np.median(rng.choice(mid, len(mid))) - np.median(rng.choice(short, len(short)))
            for _ in range(2000)]
    lo, hi = np.quantile(boot, [.025, .975])
    print(f"{name}: middle minus short median e = {delta:.3f} [{lo:.3f}, {hi:.3f}]")

edges = [0, 200, 400, 600, 800, 1000, 1400, 2000, np.inf]
fig, ax = plt.subplots(figsize=(8, 4.9), layout="constrained")
ax.scatter(period, ecc, s=8, alpha=.17, color="#375e83", linewidths=0,
           label=f"Screened DR4 orbits ({len(rows):,})")
for label, cut, color in [
    ("All screened orbits", samples["All screened orbits"], "#143b60"),
    ("Tighter uncertainties", precise, "#a34b16"),
]:
    points = []
    for low, high in zip(edges[:-1], edges[1:]):
        within = cut & (period >= low) & (period < high)
        if within.sum() < 10:
            continue
        q25, q50, q75 = np.quantile(ecc[within], [.25, .5, .75])
        points.append((np.median(period[within]), q50, q50 - q25, q75 - q50))
        print(f"{label}, {low}–{high} d: N={within.sum()}, median e={q50:.3f}")
    x, y, lower, upper = np.array(points).T
    ax.errorbar(x, y, yerr=[lower, upper], fmt="o-", ms=4, color=color,
                capsize=2, label=f"{label}, median and middle 50%")
ax.set(xscale="log", xlabel="Gaia DR4 orbital period (days)",
       ylabel="Orbital eccentricity", ylim=(0, 1),
       title="Gaia DR4 white-dwarf binary candidates")
ax.grid(alpha=.2)
ax.legend(frameon=False, fontsize=8)
fig.savefig(ROOT / "period-eccentricity.png", dpi=180)
