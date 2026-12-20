import fixture from "../data-ingestion/fixtures/ca.json";
import type { Evidence } from "./evidence";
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
  evidenceDetails?: Evidence;
  financialDetails?: {
    year: string;
    revenue: number | null;
    expenses: number | null;
    assets: number | null;
    source: string;
    importedAt: string;
  };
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
  options: { maxRevenue?: number; preferredEins?: string[] } = {},
) {
  const reasons: string[] = [];
  let score = 0;
  if (interests.includes(c.cause)) {
    score += 4;
    reasons.push("Matches your " + c.cause.toLowerCase() + " interest");
  }
  if (
    state &&
    [c.state, c.city].some(
      (v) => v.toLowerCase() === state.trim().toLowerCase(),
    )
  ) {
    score += 2;
    reasons.push("Registered in " + state);
  }
  if (
    small &&
    c.revenue !== null &&
    c.revenue <= (options.maxRevenue ?? 1000000)
  ) {
    score++;
    reasons.push("Within your preferred reported revenue range");
  }
  if (c.evidenceDetails?.pub78 && !c.evidenceDetails.revocation) {
    score++;
    reasons.push("Supporting Publication 78 record available");
  }
  if (c.revenue !== null && c.assets !== null) {
    score++;
    reasons.push("Reported financial fields available");
  }
  if (options.preferredEins?.includes(c.ein)) {
    score++;
    reasons.push("Previously saved recipient");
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
export interface DirectoryFilters {
  city?: string;
  minRevenue?: number;
  maxRevenue?: number;
  financial?: "available" | "missing" | "";
  evidence?: "supporting" | "revocation" | "review" | "";
}
export function filterDirectory(list: Charity[], f: DirectoryFilters) {
  return list.filter((c) => {
    if (f.city && !c.city.toLowerCase().includes(f.city.toLowerCase()))
      return false;
    if (
      f.minRevenue !== undefined &&
      (c.revenue === null || c.revenue < f.minRevenue)
    )
      return false;
    if (
      f.maxRevenue !== undefined &&
      (c.revenue === null || c.revenue > f.maxRevenue)
    )
      return false;
    if (
      (f.financial === "available" && c.revenue === null) ||
      (f.financial === "missing" && c.revenue !== null)
    )
      return false;
    if (f.evidence === "revocation" && !c.evidenceDetails?.revocation)
      return false;
    if (
      f.evidence === "supporting" &&
      (!c.evidenceDetails?.pub78 || c.evidenceDetails?.revocation)
    )
      return false;
    if (
      f.evidence === "review" &&
      (c.evidenceDetails?.pub78 || c.evidenceDetails?.revocation)
    )
      return false;
    return true;
  });
}
