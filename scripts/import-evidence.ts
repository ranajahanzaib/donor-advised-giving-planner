import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import {
  createReadStream,
  mkdirSync,
  readdirSync,
  writeFileSync,
} from "node:fs";
import { createInterface } from "node:readline";
import {
  parseEvidenceLine,
  type EvidenceKind,
} from "../packages/charity-matcher/evidence";
const [kind, path, ...flags] = process.argv.slice(2);
if ((kind !== "pub78" && kind !== "revocation") || !path)
  throw Error(
    "Usage: pnpm evidence:import pub78|revocation extracted.txt [--apply-local|--apply-remote]",
  );
const urls: Record<EvidenceKind, string> = {
  pub78: "https://apps.irs.gov/pub/epostcard/data-download-pub78.zip",
  revocation: "https://apps.irs.gov/pub/epostcard/data-download-revocation.zip",
};
const id = randomUUID(),
  dir = "/tmp/grant-out-evidence-" + id,
  stamp = new Date().toISOString();
mkdirSync(dir);
const q = (s: string | null) =>
  s === null ? "NULL" : "'" + s.replace(/'/g, "''") + "'";
writeFileSync(
  dir + "/000-start.sql",
  "INSERT INTO evidence_runs(id,kind,source,imported_at) VALUES(" +
    [id, kind, urls[kind], stamp].map(q).join(",") +
    ");",
);
let batch: string[] = [],
  index = 0,
  count = 0,
  invalid = 0;
function flush() {
  if (!batch.length) return;
  writeFileSync(
    dir + "/" + String(++index).padStart(6, "0") + ".sql",
    batch.join("\n"),
  );
  batch = [];
}
const lines = createInterface({
  input: createReadStream(path, { encoding: "ascii" }),
  crlfDelay: Infinity,
});
for await (const line of lines) {
  if (!line.trim()) continue;
  try {
    const record = parseEvidenceLine(line, kind);
    if (!record) {
      if (/^(TIN|EIN)\|/i.test(line.trim())) continue;
      invalid++;
      continue;
    }
    batch.push(
      "INSERT OR REPLACE INTO evidence_records VALUES(" +
        [
          id,
          record.ein,
          record.code,
          record.effective_date,
          record.posting_date,
          record.reinstatement_date,
        ]
          .map(q)
          .join(",") +
        ");",
    );
    count++;
    if (batch.length >= 2000) flush();
  } catch {
    invalid++;
  }
}
flush();
if (!count || invalid > count * 0.001)
  throw Error(
    "Evidence validation failed; inactive staging files retained at " + dir,
  );
writeFileSync(
  dir + "/999999-activate.sql",
  "UPDATE evidence_runs SET record_count=(SELECT COUNT(*) FROM evidence_records WHERE run_id=" +
    q(id) +
    ") WHERE id=" +
    q(id) +
    ";\nINSERT INTO active_evidence(kind,run_id) SELECT kind,id FROM evidence_runs WHERE id=" +
    q(id) +
    " AND record_count>0 ON CONFLICT(kind) DO UPDATE SET run_id=excluded.run_id;",
);
console.log(JSON.stringify({ id, dir, count, invalid }));
if (flags.includes("--apply-local") && flags.includes("--apply-remote"))
  throw Error("Choose one target");
const target = flags.find(
  (x) => x === "--apply-local" || x === "--apply-remote",
);
if (target)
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
