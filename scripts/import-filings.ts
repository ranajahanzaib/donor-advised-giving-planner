import { readdirSync, readFileSync, mkdirSync, writeFileSync } from "node:fs";
import { createHash, randomUUID } from "node:crypto";
import { execFileSync } from "node:child_process";
import { parse990 } from "../packages/data-ingestion/form990";
const [dir, ...flags] = process.argv.slice(2);
if (!dir)
  throw Error(
    "Usage: pnpm filings:import XML_DIRECTORY [--source-base URL] [--apply-local|--apply-remote]",
  );
const base = flags.includes("--source-base")
  ? flags[flags.indexOf("--source-base") + 1]
  : "";
if (base) {
  const url = new URL(base);
  if (
    url.protocol !== "https:" ||
    !(
      url.hostname === "apps.irs.gov" ||
      url.hostname === "www.irs.gov" ||
      (url.hostname === "s3.amazonaws.com" &&
        url.pathname.startsWith("/irs-form-990/"))
    )
  )
    throw Error("Use an IRS public filing source URL");
}
if (flags.includes("--apply-local") && flags.includes("--apply-remote"))
  throw Error("Choose one target");
const out = "/tmp/grant-out-filings-" + randomUUID();
mkdirSync(out);
const quote = (s: string | number | null) =>
  s === null
    ? "NULL"
    : typeof s === "number"
      ? String(s)
      : "'" + s.replace(/'/g, "''") + "'";
let lines: string[] = [],
  index = 0,
  count = 0,
  invalid = 0;
function flush() {
  if (!lines.length) return;
  writeFileSync(
    out + "/" + String(++index).padStart(6, "0") + ".sql",
    lines.join("\n"),
  );
  lines = [];
}
for (const file of readdirSync(dir).filter((f) => f.endsWith(".xml"))) {
  try {
    const xml = readFileSync(dir + "/" + file, "utf8"),
      r = parse990(xml),
      id = createHash("sha256").update(xml).digest("hex");
    const source = base
      ? new URL(
          encodeURIComponent(file),
          base.endsWith("/") ? base : base + "/",
        ).href
      : "https://www.irs.gov/charities-non-profits/search-for-tax-exempt-organizations";
    lines.push(
      "INSERT OR IGNORE INTO charity_financials VALUES(" +
        [
          id,
          r.ein,
          r.year,
          r.revenue,
          r.expenses,
          r.assets,
          source,
          new Date().toISOString(),
        ]
          .map(quote)
          .join(",") +
        ");",
    );
    count++;
    if (lines.length >= 1000) flush();
  } catch {
    invalid++;
  }
}
flush();
if (!count || invalid > count * 0.01)
  throw Error("Filing validation failed. Generated files remain at " + out);
console.log(JSON.stringify({ out, count, invalid }));
const target = flags.find(
  (f) => f === "--apply-local" || f === "--apply-remote",
);
if (target)
  for (const file of readdirSync(out).sort())
    execFileSync(
      "pnpm",
      [
        "exec",
        "wrangler",
        "d1",
        "execute",
        "grant-out",
        target === "--apply-local" ? "--local" : "--remote",
        "--file=" + out + "/" + file,
      ],
      { stdio: "inherit" },
    );
