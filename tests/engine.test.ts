import { describe, expect, it } from "vitest";
import {
  charities,
  discover,
  match,
  normalizeEin,
} from "../packages/charity-matcher";
import {
  addMonths,
  allocate,
  generate,
  reconcile,
  type Rule,
} from "../packages/grant-engine";
const rule: Rule = {
  id: "r",
  ein: "123456789",
  cents: 100,
  start: "2024-01-31",
  end: "2024-04-30",
  frequency: "monthly",
};
describe("planning", () => {
  it("allocates every cent deterministically", () => {
    expect(allocate(101, [1, 1, 1])).toEqual([34, 34, 33]);
    expect(() => allocate(2, [0])).toThrow();
  });
  it("preserves original day across month ends and leap years", () => {
    expect(addMonths("2024-01-31", 1)).toBe("2024-02-29");
    expect(generate([rule]).map((g) => g.date)).toEqual([
      "2024-01-31",
      "2024-02-29",
      "2024-03-31",
      "2024-04-30",
    ]);
  });
  it("rejects overlapping schedules", () =>
    expect(() => generate([rule, { ...rule, id: "other" }])).toThrow());
  it("does not count disbursements already reflected in snapshots", () => {
    const g = generate([rule]);
    g[0].status = "disbursed";
    expect(reconcile(300, 0, g, "2024-01-31").shortfall).toBe(0);
    expect(reconcile(200, 0, g, "2024-01-31").shortfall).toBe(100);
  });
});
describe("directory", () => {
  it("normalizes EINs", () => {
    expect(normalizeEin("12-3456789")).toBe("123456789");
    expect(() => normalizeEin("bad")).toThrow();
  });
  it("does not infer size from missing revenue", () => {
    expect(match({ ...charities[0], revenue: null }, [], "", true).score).toBe(
      0,
    );
  });
  it("searches by EIN", () =>
    expect(discover(charities[0].ein, "", "")).toHaveLength(1));
});
