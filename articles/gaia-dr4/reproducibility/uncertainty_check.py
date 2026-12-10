"""Compare changes in eccentricity and formal error for the same Gaia orbits."""
import csv
from pathlib import Path

import numpy as np
from scipy.stats import spearmanr

with Path(__file__).with_name("dr3-dr4-comparison.csv").open(newline="") as file:
    rows = list(csv.DictReader(file))
period, e3, e4, error3, error4 = np.array([
    [float(row[key]) for key in (
        "period_dr3_days", "ecc_dr3", "ecc_dr4", "ecc_error_dr3", "ecc_error_dr4"
    )]
    for row in rows
]).T

for label, mask in (
    ("All same-type fits", np.ones(len(rows), dtype=bool)),
    ("Under 200 days in DR3", period < 200),
    ("200 to under 600 days in DR3", (period >= 200) & (period < 600)),
):
    delta_e = (e3 - e4)[mask]
    delta_error = (error3 - error4)[mask]
    print(f"{label} (N={mask.sum()}): Spearman rho = "
          f"{spearmanr(delta_error, delta_e).statistic:.3f}")
