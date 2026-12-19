CREATE TABLE evidence_runs (
 id TEXT PRIMARY KEY, kind TEXT NOT NULL CHECK(kind IN ('pub78','revocation')),
 source TEXT NOT NULL, imported_at TEXT NOT NULL, record_count INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE evidence_records (
 run_id TEXT NOT NULL REFERENCES evidence_runs(id) ON DELETE CASCADE,
 ein TEXT NOT NULL, code TEXT, effective_date TEXT, posting_date TEXT, reinstatement_date TEXT,
 PRIMARY KEY(run_id,ein)
);
CREATE INDEX evidence_ein ON evidence_records(ein,run_id);
CREATE TABLE active_evidence (
 kind TEXT PRIMARY KEY CHECK(kind IN ('pub78','revocation')),
 run_id TEXT NOT NULL REFERENCES evidence_runs(id)
);
