"""Compare formal uncertainties for unique DR3 and DR4 orbit fits."""
import csv
from collections import defaultdict
from math import isfinite
from pathlib import Path
from statistics import median

ROOT = Path(__file__).resolve().parent
PARAMETERS = ("period", "period_error", "eccentricity", "eccentricity_error")


def read(name):
    with (ROOT / name).open(newline="") as file:
        return list(csv.DictReader(file))


def metrics(row):
    values = [float(row[key] or "nan") for key in PARAMETERS]
    p, dp, e, de = values
    if all(map(isfinite, values)) and p > 0 and dp > 0 and 0 <= e < 1 and de > 0:
        return values


old = defaultdict(list)
for row in read("dr3-orbits.csv"):
    if row["nss_solution_type"] in {"Orbital", "AstroSpectroSB1"} and metrics(row):
        old[row["source_id"]].append(row)

pairs = []
for new in read("usable-orbits.csv"):
    same_type = [row for row in old[new["dr3_source_id"]]
                 if row["nss_solution_type"] == new["solution_type"]]
    if len(same_type) != 1:
        continue
    p3, dp3, e3, de3 = metrics(same_type[0])
    p4, dp4, e4, de4 = metrics(new)
    pairs.append({
        "dr3_source_id": new["dr3_source_id"], "dr4_source_id": new["source_id"],
        "solution_type": new["solution_type"], "period_dr3_days": p3,
        "period_dr4_days": p4, "period_error_dr3_days": dp3, "period_error_dr4_days": dp4,
        "ecc_dr3": e3, "ecc_dr4": e4, "ecc_error_dr3": de3, "ecc_error_dr4": de4,
        "period_precision_gain": dp3 / dp4, "ecc_precision_gain": de3 / de4,
    })

assert len({row["dr3_source_id"] for row in pairs}) == len(pairs)
with (ROOT / "dr3-dr4-comparison.csv").open("w", newline="") as file:
    writer = csv.DictWriter(file, fieldnames=list(pairs[0]))
    writer.writeheader()
    writer.writerows(pairs)


def report(label, sample):
    print(label, len(sample))
    for key in ("period_precision_gain", "ecc_precision_gain"):
        gains = [row[key] for row in sample]
        print(key, round(median(gains), 3), sum(g > 1 for g in gains))


report("all same-type pairs", pairs)
for low, high in ((0, 200), (200, 500), (500, 800), (800, float("inf"))):
    report(f"{low} <= DR3 period < {high} days",
           [r for r in pairs if low <= r["period_dr3_days"] < high])
stable = [r for r in pairs if abs(r["period_dr4_days"] / r["period_dr3_days"] - 1) <= .1]
report("periods agree within 10 percent of DR3", stable)
print("DR3 input IDs:", len({r["source_id"] for r in read("dr3-orbits.csv")}))
print("DR4 screened IDs:", len(read("usable-orbits.csv")))
