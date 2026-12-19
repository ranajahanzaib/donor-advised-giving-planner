import { it, expect, describe } from "vitest";
import {
  parseEvidenceLine,
  evidenceStatus,
} from "../packages/charity-matcher/evidence";
import { remindersDue, localDay } from "../packages/domain/reminders";
import type { Grant } from "../packages/grant-engine";
describe("IRS evidence", () => {
  it("parses both IRS pipe formats", () => {
    expect(
      parseEvidenceLine("123456789|Example|City|CA||PC", "pub78")?.code,
    ).toBe("PC");
    expect(
      parseEvidenceLine(
        "123456789|Example||Address|City|CA|12345|US|03|01/01/2020|02/01/2020|03/01/2022",
        "revocation",
      )?.reinstatement_date,
    ).toBe("03/01/2022");
  });
  it("keeps revocation conflicts visible even after reinstatement", () => {
    const record = {
      code: "PC",
      effective_date: null,
      posting_date: null,
      reinstatement_date: "2022",
      source: "https://www.irs.gov/",
      imported_at: "2026-01-01",
    };
    expect(evidenceStatus({ pub78: record, revocation: record })).toBe(
      "Revocation record requires review",
    );
    expect(evidenceStatus({ pub78: record, revocation: null })).toBe(
      "Current supporting IRS record found",
    );
  });
});
describe("reminders", () => {
  const grant: Grant = {
    id: "g",
    ruleId: "r",
    ein: "123456789",
    cents: 100,
    date: "2024-03-31",
    frequency: "once",
    status: "planned",
  };
  const w = {
    asOf: "2024-03-01",
    grants: [grant],
    selected: [],
    notifications: {},
  };
  it("handles deadlines and deduplication preferences", () => {
    const now = new Date("2024-03-29T12:00:00Z");
    expect(remindersDue(w, now).map((r) => r.id)).toContain("g");
    expect(
      remindersDue({ ...w, notifications: { g: "dismissed" } }, now).map(
        (r) => r.id,
      ),
    ).not.toContain("g");
    expect(
      remindersDue(
        {
          ...w,
          reminderPreferences: {
            enabled: false,
            daysBefore: 3,
            timeZone: "UTC",
          },
        },
        now,
      ),
    ).toEqual([]);
    expect(remindersDue(w, now).map((r) => r.title)).toContain(
      "Quarterly giving review",
    );
  });
  it("uses the donor's local date", () =>
    expect(
      localDay(new Date("2024-01-01T01:00:00Z"), "America/Los_Angeles"),
    ).toBe("2023-12-31"));
});
