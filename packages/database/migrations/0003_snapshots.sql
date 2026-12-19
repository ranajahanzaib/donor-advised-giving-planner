CREATE TABLE active_snapshot(singleton INTEGER PRIMARY KEY CHECK(singleton=1),run_id TEXT NOT NULL REFERENCES import_runs(id));
CREATE INDEX staging_name ON charity_staging(run_id,json_extract(data,'$.name'));
CREATE INDEX staging_location ON charity_staging(run_id,json_extract(data,'$.state'),json_extract(data,'$.cause'));
CREATE VIEW directory_charities AS
SELECT ein,json_extract(data,'$.name') AS name,json_extract(data,'$.city') AS city,
 json_extract(data,'$.state') AS state,json_extract(data,'$.cause') AS cause,
 json_extract(data,'$.revenue') AS revenue,json_extract(data,'$.assets') AS assets,
 json_extract(data,'$.year') AS tax_period,json_extract(data,'$.source') AS source,
 json_extract(data,'$.retrieved') AS retrieved
FROM charity_staging WHERE run_id=(SELECT run_id FROM active_snapshot WHERE singleton=1)
UNION ALL
SELECT ein,name,city,state,cause,revenue,assets,tax_period,source,retrieved FROM charities
WHERE NOT EXISTS(SELECT 1 FROM active_snapshot WHERE singleton=1);
