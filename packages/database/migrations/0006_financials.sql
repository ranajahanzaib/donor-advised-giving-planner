CREATE TABLE charity_financials (
 filing_id TEXT PRIMARY KEY, ein TEXT NOT NULL, tax_year TEXT NOT NULL,
 revenue INTEGER, expenses INTEGER, assets INTEGER,
 source TEXT NOT NULL, imported_at TEXT NOT NULL
);
CREATE INDEX financials_ein_year ON charity_financials(ein,tax_year DESC,imported_at DESC);
