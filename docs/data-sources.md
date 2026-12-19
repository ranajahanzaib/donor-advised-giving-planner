# Data sources

The bundled sample is selected from the IRS California EO BMF extract. Its source URL and retrieval timestamp are included in the fixture. Records are selected for diversity of NTEE categories and are not endorsements.

- [EO BMF documentation and download links](https://www.irs.gov/charities-non-profits/exempt-organizations-business-master-file-extract-eo-bmf)
- [Public disclosure datasets](https://www.irs.gov/charities-non-profits/public-disclosure-datasets-and-downloads)
- [Tax Exempt Organization Search](https://www.irs.gov/charities-non-profits/search-for-tax-exempt-organizations)

EO BMF addresses are registered filing addresses. They may differ from service areas. Revenue and assets refer to the source tax period. Missing values remain unknown. Evidence is marked for additional verification until independently reviewed.

## Import

```sh
pnpm data:import https://www.irs.gov/pub/irs-soi/eo_ca.csv
pnpm data:import https://www.irs.gov/pub/irs-soi/eo_ca.csv --apply-local
```

A local CSV path is also supported. The script streams records, validates EINs, deduplicates on staging insertion, and writes numbered SQL files to a temporary directory. With an apply flag it executes files in order, stopping on error. The final file switches the active snapshot. `--apply-remote` explicitly targets the configured remote D1 database.

Each import replaces the complete active directory. Supply the desired complete dataset for the new snapshot. Retain old staging records for rollback by updating the active_snapshot pointer to a prior validated run. Failed runs remain inactive and can be deleted after investigation. National imports require substantial D1 storage and time; test against a staging database and monitor platform limits before activation. The importer accepts EO BMF CSV, not Publication 78 or revocation formats.

Matching uses NTEE cause and registered location. Smaller organization preference uses known revenue only. Matching does not measure impact, effectiveness, or trustworthiness.

Sponsor links and source references are maintained in `packages/domain/sponsors.ts`. Published minimums are advisory and must be rechecked with the sponsor.
