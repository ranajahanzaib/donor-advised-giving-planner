export type Frequency = "once" | "monthly" | "quarterly" | "annual";
export type Status =
  | "planned"
  | "recommended"
  | "approved"
  | "disbursed"
  | "skipped"
  | "cancelled";
export interface Rule {
  id: string;
  ein: string;
  cents: number;
  start: string;
  end: string;
  frequency: Frequency;
}
export interface Grant {
  id: string;
  ruleId: string;
  ein: string;
  cents: number;
  date: string;
  frequency: Frequency;
  status: Status;
  notes?: string;
  disbursedOn?: string;
}
export function money(c: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: c % 100 ? 2 : 0,
  }).format(c / 100);
}
export function cents(n: number) {
  if (!Number.isFinite(n) || n < 0 || n > 1e10) throw Error("Invalid amount");
  return Math.round(n * 100);
}
export function allocate(total: number, weights: number[]): number[] {
  if (
    !Number.isSafeInteger(total) ||
    total < 0 ||
    weights.some((w) => !Number.isFinite(w) || w < 0) ||
    !weights.length ||
    !weights.some(Boolean)
  )
    throw Error("Invalid allocation");
  const scaled = weights.map((w) => Math.round(w * 1_000_000));
  if (scaled.some((w) => !Number.isSafeInteger(w)) || !scaled.some(Boolean))
    throw Error("Invalid allocation weights");
  const integerWeights = scaled.map(BigInt);
  const sum = integerWeights.reduce((a, b) => a + b, 0n);
  const numerators = integerWeights.map((w) => BigInt(total) * w);
  const result = numerators.map((n) => Number(n / sum));
  let remainder = total - result.reduce((a, b) => a + b, 0);
  const order = numerators
    .map((n, i) => ({ i, f: n % sum }))
    .sort((a, b) => (a.f === b.f ? a.i - b.i : a.f > b.f ? -1 : 1));
  for (let i = 0; remainder > 0; i++, remainder--)
    result[order[i % order.length].i]++;
  return result;
}
export function validDate(s: string) {
  return (
    /^\d{4}-\d{2}-\d{2}$/.test(s) &&
    !Number.isNaN(Date.parse(s)) &&
    new Date(s + "T00:00:00Z").toISOString().slice(0, 10) === s
  );
}
export function addMonths(s: string, n: number) {
  if (!validDate(s)) throw Error("Invalid date");
  const [y, m, d] = s.split("-").map(Number);
  const target = new Date(Date.UTC(y, m - 1 + n, 1));
  const last = new Date(
    Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0),
  ).getUTCDate();
  target.setUTCDate(Math.min(d, last));
  return target.toISOString().slice(0, 10);
}
export function generate(rules: Rule[]): Grant[] {
  const seen = new Set<string>(),
    ids = new Set<string>();
  const out: Grant[] = [];
  for (const r of rules) {
    if (
      ids.has(r.id) ||
      !validDate(r.start) ||
      !validDate(r.end) ||
      r.end < r.start ||
      !Number.isSafeInteger(r.cents) ||
      r.cents <= 0
    )
      throw Error("Invalid or duplicate rule");
    ids.add(r.id);
    const step = { once: 0, monthly: 1, quarterly: 3, annual: 12 }[r.frequency];
    for (let i = 0; i < 600; i++) {
      const date = addMonths(r.start, i * step);
      if (date > r.end) break;
      const key = r.ein + ":" + date;
      if (seen.has(key)) throw Error("Overlapping recipient schedules");
      seen.add(key);
      out.push({
        id: r.id + "@" + date,
        ruleId: r.id,
        ein: r.ein,
        cents: r.cents,
        date,
        frequency: r.frequency,
        status: "planned",
      });
      if (!step) break;
    }
  }
  return out.sort(
    (a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id),
  );
}
export function reconcile(
  balance: number,
  reserve: number,
  grants: Grant[],
  snapshot: string,
) {
  const active = grants.filter(
    (g) => !["skipped", "cancelled"].includes(g.status),
  );
  const spent = active
    .filter(
      (g) => g.status === "disbursed" && (g.disbursedOn || g.date) > snapshot,
    )
    .reduce((s, g) => s + g.cents, 0);
  const pending = active
    .filter((g) => g.status !== "disbursed")
    .reduce((s, g) => s + g.cents, 0);
  return {
    spent,
    pending,
    remaining: balance - reserve - spent - pending,
    shortfall: Math.max(0, reserve + spent + pending - balance),
  };
}
