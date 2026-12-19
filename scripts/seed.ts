import { writeFileSync } from "node:fs";
import { charities } from "../packages/charity-matcher";
const quote = (s: string | number | null) =>
  s === null
    ? "NULL"
    : typeof s === "number"
      ? String(s)
      : "'" + s.replace(/'/g, "''") + "'";
const sql = charities
  .map(
    (c) =>
      "INSERT OR REPLACE INTO charities(ein,name,city,state,cause,revenue,assets,tax_period,source,retrieved) VALUES(" +
      [
        c.ein,
        c.name,
        c.city,
        c.state,
        c.cause,
        c.revenue,
        c.assets,
        c.year,
        c.source,
        c.retrieved,
      ]
        .map(quote)
        .join(",") +
      ");",
  )
  .join("\n");
writeFileSync("/tmp/grant-out-seed.sql", sql);
console.log(
  "Apply with: pnpm wrangler d1 execute grant-out --local --file=/tmp/grant-out-seed.sql",
);
