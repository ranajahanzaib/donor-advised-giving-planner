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

Each import replaces the complete active directory. Supply the desired complete dataset for the new snapshot. Retain old staging records for rollback by updating the active_snapshot pointer to a prior validated run. Failed runs remain inactive and can be deleted after investigation. National imports require substantial D1 storage and time; test against a staging database and monitor platform limits before activation. The EO BMF importer accepts CSV. Separate import commands handle other IRS datasets.

Matching uses NTEE cause and registered location. Smaller organization preference uses known revenue only. Matching does not measure impact, effectiveness, or trustworthiness.

Sponsor links and source references are maintained in `packages/domain/sponsors.ts`. Published minimums are advisory and must be rechecked with the sponsor.

## Publication 78 and revocations

Download and extract the pipe-delimited ASCII files from the [IRS bulk downloads page](https://www.irs.gov/charities-non-profits/tax-exempt-organization-search-bulk-data-downloads). Check the [IRS data dictionaries](https://www.irs.gov/charities-non-profits/tax-exempt-organization-search-teos-data-dictionaries-indices) before each refresh.

```sh
pnpm evidence:import pub78 /path/to/extracted-pub78.txt --apply-local
pnpm evidence:import revocation /path/to/extracted-revocations.txt --apply-local
```

Use `--apply-remote` only after checking the configured target. Each dataset is staged and activated independently. A revocation remains marked for review even when a reinstatement date is present. A Publication 78 match provides supporting evidence and cannot guarantee sponsor approval. These scripts assume the operator has verified the downloaded files.

## Form 990 filings

Place public IRS 990 or 990-EZ XML files in a directory and run

```sh
pnpm filings:import /path/to/xml-directory --apply-local
```

The importer extracts EIN, tax year, revenue, expenses and assets when present. Supply `--source-base` with the verified public filing directory URL to link individual filings. Without it, the source link opens the IRS search page. Imported filings are displayed separately from EO BMF financial fields. Missing values remain unknown.
