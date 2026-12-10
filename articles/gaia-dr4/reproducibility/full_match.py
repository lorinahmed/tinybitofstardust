"""Scan ESA crossmatch and orbit shards for the published candidate IDs."""
import csv
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import subprocess
import tempfile

import duckdb
from astropy.table import Table

ROOT = Path(__file__).resolve().parent
CDN = "https://cdn.gea.esac.esa.int/Gaia/gdr4/"
PRODUCTS = {"Dr3Neighbourhood": "Cross_match", "NssTwoBodyOrbit": "Non-single_stars"}


def manifest(product):
    return [(path.removeprefix("./"), int(size))
            for path, size in (line.split() for line in
                               (ROOT / f"{product}.manifest").read_text().splitlines())]


def partition(path):
    return Path(path).stem.split("_", 1)[1]


def scan(product, files, ids, sql):
    def read(item):
        path, size = item
        with tempfile.TemporaryDirectory() as temp:
            local = Path(temp) / "data.parquet"
            url = CDN + f"{PRODUCTS[product]}/{product}/{path}"
            subprocess.run(["curl", "-fsSL", "--retry", "2", "--max-time", "90",
                            "-o", str(local), url], check=True)
            if local.stat().st_size != size:
                raise ValueError(f"Unexpected file size for {path}")
            with duckdb.connect(config={"threads": 1}) as db:
                return partition(path), db.execute(sql, [str(local), ids]).fetchall()

    print(f"Scanning {len(files)} {product} files ({sum(n for _, n in files)/1e9:.2f} GB)",
          flush=True)
    with ThreadPoolExecutor(max_workers=8) as workers:
        for index, result in enumerate(workers.map(read, files), 1):
            if index % 100 == 0:
                print(f"{product}: {index}/{len(files)}", flush=True)
            yield result


def main():
    candidates = [int(i) for i in Table.read(ROOT / "candidates.xml")["dr3_source_id"]]
    neighbours = manifest("Dr3Neighbourhood")
    orbital = manifest("NssTwoBodyOrbit")
    if {partition(p) for p, _ in neighbours} != {partition(p) for p, _ in orbital}:
        raise ValueError("Partition inventories differ")
    # Orbit files are small relative to the crossmatch and can use different
    # intra-region splits. Scan them all to preserve coverage.
    with (ROOT / "full-neighbours.csv").open("w", newline="") as out:
        writer = csv.writer(out)
        writer.writerow(("dr3_source_id", "source_id", "probable_match"))
        ids = set()
        for _, rows in scan("Dr3Neighbourhood", neighbours, candidates, """
            SELECT dr3_source_id, source_id, probable_match FROM read_parquet(?)
            WHERE dr3_source_id IN (SELECT unnest(?))
        """):
            writer.writerows(rows)
            ids.update(row[1] for row in rows if row[1] is not None)

    with (ROOT / "full-orbits.csv").open("w", newline="") as out:
        writer = csv.writer(out)
        writer.writerow(("source_id", "solution_type", "period", "period_error",
                         "eccentricity", "eccentricity_error"))
        for _, rows in scan("NssTwoBodyOrbit", orbital, sorted(ids), """
            SELECT source_id, solution_type, period, period_error, eccentricity,
                   eccentricity_error FROM read_parquet(?)
            WHERE source_id IN (SELECT unnest(?))
        """):
            writer.writerows(rows)


if __name__ == "__main__":
    main()
