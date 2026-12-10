"""Compare eccentricity using one-to-one matches on observed Gaia covariates."""
import csv
from pathlib import Path

import numpy as np
from scipy.optimize import linear_sum_assignment

ROOT = Path(__file__).resolve().parent


def read(name):
    with (ROOT / name).open(newline="") as file:
        return list(csv.DictReader(file))


controls = {}
for row in read("dr4-controls.csv"):
    key = row["source_id"], row["solution_type"]
    if key in controls:
        raise ValueError(f"Duplicate Gaia control row: {key}")
    controls[key] = row

groups = [[], []]
for orbit in read("usable-orbits.csv"):
    period = float(orbit["period"])
    row = controls.get((orbit["source_id"], orbit["solution_type"]))
    if period >= 600 or row is None:
        continue
    mag, plx, plx_error, significance = (
        float(row[k] or "nan") for k in
        ("phot_g_mean_mag", "parallax", "parallax_error", "significance")
    )
    if not np.all(np.isfinite([mag, plx, plx_error, significance])):
        continue
    if plx_error <= 0 or plx < 10 * plx_error or significance <= 0:
        continue
    groups[int(period >= 200)].append((
        orbit["source_id"], orbit["solution_type"], float(orbit["eccentricity"]),
        (mag, np.log10(1000 / plx), np.log10(significance)),
    ))

short, mid = groups
x, y = (np.array([r[3] for r in group]) for group in groups)
e_short, e_mid = (np.array([r[2] for r in group]) for group in groups)
same_type = np.equal.outer([r[1] for r in short], [r[1] for r in mid])
rng = np.random.default_rng(41)
print("Eligible samples:", len(short), len(mid))
print("Eligible unmatched median e:", np.median(e_short), np.median(e_mid))

for name, calipers in [("primary", (.35, .15, .20)), ("tighter", (.25, .10, .15))]:
    separation = np.abs(x[:, None] - y[None, :]) / calipers
    allowed = same_type & np.all(separation <= 1, axis=2)
    distance = np.where(allowed, (separation ** 2).sum(axis=2), np.inf)
    # A dummy match costs more than any possible sum of real match costs.
    cost = np.column_stack((distance, np.full((len(short), len(short)), 4 * len(short))))
    i, j = linear_sum_assignment(cost)
    keep = j < len(mid)
    i, j = i[keep], j[keep]
    a, b = e_short[i], e_mid[j]
    draw = rng.integers(0, len(i), (4000, len(i)))
    low, high = np.quantile(np.median(b[draw], axis=1) - np.median(a[draw], axis=1),
                            [.025, .975])
    scale = np.sqrt((x.var(axis=0, ddof=1) + y.var(axis=0, ddof=1)) / 2)
    print(name, "pairs", len(i), "median e", np.median(a), np.median(b),
          "delta", np.median(b)-np.median(a), "95% paired bootstrap", low, high)
    print("Standardized differences before", (y.mean(0)-x.mean(0))/scale,
          "after", (y[j].mean(0)-x[i].mean(0))/scale)
    if name == "primary":
        with (ROOT / "eccentricity-matched-pairs.csv").open("w", newline="") as file:
            writer = csv.writer(file)
            writer.writerow(["short_dr4_id", "mid_dr4_id", "solution_type", "short_e", "mid_e"])
            writer.writerows((short[k][0], mid[l][0], short[k][1], e_short[k], e_mid[l])
                             for k, l in zip(i, j))
