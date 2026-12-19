import fixture from "../data-ingestion/fixtures/ca.json";
export const causes: Record<string, string> = {
  A: "Arts and culture",
  B: "Education",
  D: "Animal welfare",
  E: "Healthcare",
  F: "Mental health",
  G: "Healthcare",
  K: "Food security",
  L: "Housing and homelessness",
  P: "Community development",
  Q: "International relief",
  R: "Human rights",
  S: "Community development",
  W: "Disaster relief",
  C: "Environment",
};
export const normalizeEin = (s: string) => {
  const n = s.replace(/[-\s]/g, "");
  if (!/^\d{9}$/.test(n)) throw Error("Invalid EIN");
  return n;
};
export interface Charity {
  ein: string;
  name: string;
  city: string;
  state: string;
  cause: string;
  revenue: number | null;
  assets: number | null;
  year: string;
  source: string;
  retrieved: string;
  evidence: string;
}
export const charities: Charity[] = fixture.records.map((r) => ({
  ein: r.EIN,
  name: r.NAME,
  city: r.CITY,
  state: r.STATE,
  cause: causes[r.NTEE_CD[0]] || "Other",
  revenue: r.REVENUE_AMT ? Number(r.REVENUE_AMT) : null,
  assets: r.ASSET_AMT ? Number(r.ASSET_AMT) : null,
  year: r.TAX_PERIOD,
  source: fixture.source,
  retrieved: fixture.retrieved,
  evidence: "Additional verification needed",
}));
export function match(
  c: Charity,
  interests: string[],
  state: string,
  small: boolean,
) {
  const reasons: string[] = [];
  let score = 0;
  if (interests.includes(c.cause)) {
    score += 4;
    reasons.push("Matches your " + c.cause.toLowerCase() + " interest");
  }
  if (state && c.state === state.toUpperCase()) {
    score += 2;
    reasons.push("Registered in " + c.state);
  }
  if (small && c.revenue !== null && c.revenue <= 1000000) {
    score++;
    reasons.push("Reported revenue under $1 million");
  }
  return { score, reasons };
}
export function discover(
  query: string,
  cause: string,
  state: string,
  rotation = 0,
) {
  const list = charities.filter(
    (c) =>
      (!query ||
        (c.name + " " + c.ein + " " + c.city)
          .toLowerCase()
          .includes(query.toLowerCase())) &&
      (!cause || c.cause === cause) &&
      (!state || c.state === state.toUpperCase()),
  );
  return [
    ...list.slice(rotation % Math.max(1, list.length)),
    ...list.slice(0, rotation % Math.max(1, list.length)),
  ];
}
