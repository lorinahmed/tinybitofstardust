# Do Binary Stars Remember Their Past?

This directory reproduces the exploratory comparison of Gaia DR3 and DR4 white-dwarf binary candidates. The inputs are small extracts from public Gaia catalog tables. Gaia source identifiers are 64-bit integers. Keep them as strings when reading CSV files to preserve every digit.

## Run the analysis

Use Python 3. Install NumPy, SciPy, and Matplotlib. The following commands run from this directory.

```sh
python -m pip install numpy scipy matplotlib
python summarize.py
python compare.py
python period_eccentricity.py
python matched_eccentricity.py
python uncertainty_check.py
```

- `summarize.py` screens the DR4 fits and writes `usable-orbits.csv`. It requires a unique probable counterpart per DR3 source and discards DR4 counterparts shared across those matches. It screens for astrometric or combined orbits and finite, positive period and eccentricity uncertainties. This extract yields exactly one eligible fit for each of 3,029 sources. The plot script checks that uniqueness.
- `compare.py` requires exactly one usable DR3 fit of the same orbit type and writes `dr3-dr4-comparison.csv`. The article groups the comparisons by DR3 period. The result contains 2,811 systems, including 82 below 200 days and 1,061 from 200 to under 600 days.
- `period_eccentricity.py` generates the article’s plot. The tighter uncertainty screen uses fractional period error below 1% and eccentricity error below 0.05.
- `matched_eccentricity.py` retains DR4 fits with parallax signal-to-noise of at least 10 and positive orbit significance. It matches without replacement on exact solution type, G magnitude, log distance, and log significance. Maximum differences are 0.35 mag, 0.15 dex, and 0.20 dex, respectively. It first maximizes pair count, then minimizes the sum of squared distances scaled by these limits. The primary result is 101 pairs and a difference in medians of 0.05688 (long minus short), with a paired bootstrap interval of 0.02996 to 0.08523 using 4,000 draws and seed 41.
- `uncertainty_check.py` computes the Spearman rank correlation between the drop in fitted eccentricity and the drop in its reported uncertainty. The same-type cross-release sample gives 0.381. This is a descriptive diagnostic.

## Where the inputs came from

- `full-neighbours.csv` and `full-orbits.csv` are the local DR4 catalog extracts for the corrected census. To regenerate them, download `table_I_20250126.fits` from the [corrected Shahaf census](https://zenodo.org/records/14799795), save it here as `sample.fits`, and run `prepare.py` followed by `full_match.py`. These two scripts additionally require Astropy, DuckDB, and curl. The bulk scan uses the bundled manifests and streams the relevant public catalog shards.
- `dr3-orbits.csv` contains candidate rows from `gaiadr3.nss_two_body_orbit`. The fields used are source ID, NSS solution type, period, period error, eccentricity, and eccentricity error.
- `dr4-controls.csv` contains DR4 matching covariates. See `controls.adql` for the archive join, using the DR4 IDs from `usable-orbits.csv` as the uploaded ID table.
## Independent DR4 feasibility pilot

The matched comparison above uses the original DR3-selected cohort. The later pilot drew 512 DR4 orbits in each period bin, excluding possible counterparts of the original census. The [protocol and validation notes](dr4-replication-protocol.txt) describe the selection and the reference checks.

[The pilot selection table](amrf-pilot-colour-validation.csv) contains the 74 systems that passed the astrometric filter. Group by `period_bin` (0 for under 200 days, 1 for 200 to under 600 days) and count `colour_status=pass` to reproduce the final counts of 1 and 5. None of those systems could be paired across the two bins under the article’s matching limits. The table contains no eccentricity measurements.

Data credit ESA/Gaia/DPAC.
