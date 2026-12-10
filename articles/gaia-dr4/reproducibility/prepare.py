"""Prepare the corrected Shahaf et al. candidate sample for TAP upload."""
from pathlib import Path

from astropy.io import fits
from astropy.table import Table

ROOT = Path(__file__).resolve().parent

with fits.open(ROOT / "sample.fits") as hdus:
    rows = hdus[1].data
    selected = rows[rows["red_prob"] < 0.64]
    ids = selected["source_id"]
    if len(ids) != 3145 or len(set(ids)) != len(ids):
        raise ValueError("Expected 3,145 distinct candidates from the corrected census")
    Table({"dr3_source_id": ids}).write(
        ROOT / "candidates.xml", format="votable", overwrite=True
    )
    print(f"{len(rows):,} parent rows, {len(ids):,} unique candidate IDs")
