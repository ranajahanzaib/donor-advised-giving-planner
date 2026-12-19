import { createReadStream, mkdirSync, writeFileSync } from "node:fs";
import { Readable } from "node:stream";
import { parse } from "csv-parse";
import { normalizeEin, causes } from "../packages/charity-matcher";
import { randomUUID } from "node:crypto";
import { readdirSync } from "node:fs";
import { execFileSync } from "node:child_process";
const source = process.argv[2];
if (!source) throw Error("Pass an IRS EO BMF CSV path or HTTPS URL");
const run = randomUUID(),
  dir = "/tmp/grant-out-import-" + run;
mkdirSync(dir);
const quote = (s: string) => "'" + s.replace(/'/g, "''") + "'";
const stamp = new Date().toISOString();
writeFileSync(
  dir + "/000-start.sql",
  "INSERT INTO import_runs VALUES(" +
    [run, source, "staging", stamp].map(quote).join(",") +
    ");",
);
let stream: Readable;
if (source.startsWith("https://")) {
  const url = new URL(source);
  if (
    url.hostname !== "www.irs.gov" ||
    !url.pathname.startsWith("/pub/irs-soi/eo_")
  )
    throw Error("Only IRS EO BMF URLs are accepted");
  const r = await fetch(url);
  if (!r.ok || !r.body) throw Error("Download failed");
  stream = Readable.fromWeb(r.body as never);
} else stream = createReadStream(source);
const parser = stream.pipe(
  parse({
    columns: true,
    bom: true,
    relax_column_count: false,
    encoding: "utf8",
  }),
);
let batch: string[] = [],
  count = 0,
  invalid = 0,
  file = 0;
function flush() {
  if (!batch.length) return;
  writeFileSync(
    dir + "/" + String(++file).padStart(6, "0") + ".sql",
    batch.join("\n"),
  );
  batch = [];
}
for await (const row of parser as AsyncIterable<Record<string, string>>) {
  try {
    const ein = normalizeEin(row.EIN);
    if (!row.NAME || !row.STATE) throw Error("Missing fields");
    const num = (s: string) => (s && /^\d+$/.test(s) ? Number(s) : null);
    const data = {
      ein,
      name: row.NAME,
      city: row.CITY || "",
      state: row.STATE,
      cause: causes[row.NTEE_CD?.[0]] || "Other",
      revenue: num(row.REVENUE_AMT),
      assets: num(row.ASSET_AMT),
      year: row.TAX_PERIOD || "",
      source,
      retrieved: stamp,
    };
    batch.push(
      "INSERT OR IGNORE INTO charity_staging VALUES(" +
        [run, ein, JSON.stringify(data)].map(quote).join(",") +
        ");",
    );
    count++;
    if (batch.length >= 2000) flush();
  } catch {
    invalid++;
  }
}
flush();
if (!count || invalid > count * 0.01)
  throw Error("Import validation failed; staging files retained");
writeFileSync(
  dir + "/999999-activate.sql",
  `INSERT INTO active_snapshot(singleton,run_id)
SELECT 1,${quote(run)} WHERE (SELECT COUNT(*) FROM charity_staging WHERE run_id=${quote(run)})>0
ON CONFLICT(singleton) DO UPDATE SET run_id=excluded.run_id;
UPDATE import_runs SET status='active' WHERE id=${quote(run)} AND EXISTS(SELECT 1 FROM active_snapshot WHERE run_id=${quote(run)});`,
);
console.log(JSON.stringify({ run, dir, count, invalid }));
console.log(
  "Apply numbered SQL files in order using wrangler d1 execute; activation is the final file.",
);

const target = process.argv.find(
  (a) => a === "--apply-local" || a === "--apply-remote",
);
if (target) {
  for (const file of readdirSync(dir)
    .filter((f) => f.endsWith(".sql"))
    .sort()) {
    console.log("Applying", file);
    execFileSync(
      "pnpm",
      [
        "exec",
        "wrangler",
        "d1",
        "execute",
        "grant-out",
        target === "--apply-local" ? "--local" : "--remote",
        "--file=" + dir + "/" + file,
      ],
      { stdio: "inherit" },
    );
  }
}
