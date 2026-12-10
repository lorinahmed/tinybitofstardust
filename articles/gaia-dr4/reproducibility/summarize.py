"""Summarize the full local crossmatch with an explicit screening rule."""
import csv
from collections import Counter, defaultdict
from math import isfinite
from pathlib import Path

ROOT = Path(__file__).resolve().parent


def rows(name):
    with (ROOT / name).open(newline="") as file:
        yield from csv.DictReader(file)


def usable(row):
    solution = row["solution_type"]
    if not (solution == "Orbital" or solution.startswith("AstroSpectro")):
        return False
    try:
        period, period_error, ecc, ecc_error = (
            float(row[k]) for k in
            ("period", "period_error", "eccentricity", "eccentricity_error")
        )
    except ValueError:
        return False
    return (all(map(isfinite, (period, period_error, ecc, ecc_error)))
            and period > 0 and period_error > 0 and 0 <= ecc < 1 and ecc_error > 0)


matches = defaultdict(set)
probable = defaultdict(set)
for row in rows("full-neighbours.csv"):
    old, new = row["dr3_source_id"], row["source_id"]
    if new:
        matches[old].add(new)
        if row["probable_match"] == "True":
            probable[old].add(new)
unique = {old: next(iter(new)) for old, new in probable.items() if len(new) == 1}
multiplicity = Counter(unique.values())
unique = {old: new for old, new in unique.items() if multiplicity[new] == 1}
orbits = defaultdict(list)
for row in rows("full-orbits.csv"):
    orbits[row["source_id"]].append(row)
types = Counter(row["solution_type"] for new in unique.values() for row in orbits[new])
selected = [(old, row) for old, new in unique.items() for row in orbits[new] if usable(row)]
with (ROOT / "usable-orbits.csv").open("w", newline="") as file:
    writer = csv.DictWriter(file, fieldnames=[
        "dr3_source_id", "source_id", "solution_type", "period", "period_error",
        "eccentricity", "eccentricity_error"])
    writer.writeheader()
    for old, row in selected:
        writer.writerow({"dr3_source_id": old, **row})
print("Candidates with any neighbour:", len(matches))
print("Unique probable matches, excluding shared counterparts:", len(unique))
print("Unique matches with any two-body solution:", sum(bool(orbits[n]) for n in unique.values()))
print("Solution row types:", dict(types))
print("Candidates passing preliminary astrometric orbit screen:", len({old for old, _ in selected}))
