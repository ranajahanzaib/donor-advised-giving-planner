import { get } from "./state";
import { charities } from "../../../packages/charity-matcher";
import { money } from "../../../packages/grant-engine";
export function exportFile(
  kind: "csv" | "ics" | "json" | "print",
  ids?: string[],
) {
  const s = get();
  const grants = ids ? s.grants.filter((g) => ids.includes(g.id)) : s.grants;
  const rows = grants.map((g) => {
    const c = charities.find((c) => c.ein === g.ein);
    return [
      c?.name || "",
      g.ein,
      (g.cents / 100).toFixed(2),
      g.date,
      g.frequency,
      c?.cause || "",
      s.sponsor,
      g.status,
      c?.evidence || "",
      c?.retrieved.slice(0, 10) || "",
      g.notes || "",
    ];
  });
  let body = "",
    mime = "text/plain";
  if (kind === "csv") {
    const safe = (v: string) => {
      const t = /^[\s]*[=+@-]/.test(v) ? "'" + v : v;
      return '"' + t.replace(/"/g, '""') + '"';
    };
    body = [
      [
        "Recipient legal name",
        "EIN",
        "Grant amount",
        "Scheduled date",
        "Recurrence",
        "Cause",
        "DAF sponsor",
        "Workflow status",
        "Evidence status",
        "Evidence retrieval date",
        "User notes",
      ],
      ...rows,
    ]
      .map((r) => r.map(safe).join(","))
      .join("\r\n");
    mime = "text/csv";
  }
  if (kind === "json") {
    body = JSON.stringify(
      { label: "Planning and user-reported records", state: s },
      null,
      2,
    );
    mime = "application/json";
  }
  if (kind === "ics") {
    const esc = (v: string) =>
      v
        .replace(/\\/g, "\\\\")
        .replace(/\n/g, "\\n")
        .replace(/,/g, "\\,")
        .replace(/;/g, "\\;");
    body = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Grant-Out Club//Giving Plan//EN",
      ...grants
        .filter((g) => g.status === "planned")
        .flatMap((g) => [
          "BEGIN:VEVENT",
          "UID:" + g.id + "@grantout.local",
          "DTSTAMP:" +
            new Date()
              .toISOString()
              .replace(/[-:]/g, "")
              .replace(/\.\d{3}/, ""),
          "DTSTART;VALUE=DATE:" + g.date.replace(/-/g, ""),
          "SUMMARY:" +
            esc(
              "Review " +
                (charities.find((c) => c.ein === g.ein)?.name || g.ein),
            ),
          "DESCRIPTION:" + esc(money(g.cents) + " planned recommendation"),
          "END:VEVENT",
        ]),
      "END:VCALENDAR",
    ].join("\r\n");
    mime = "text/calendar";
  }
  if (kind === "print") {
    window.print();
    return;
  }
  const url = URL.createObjectURL(new Blob([body], { type: mime }));
  const a = document.createElement("a");
  a.href = url;
  a.download = "grant-out-plan." + kind;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
