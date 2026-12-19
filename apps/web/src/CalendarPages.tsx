import React, { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, X, ExternalLink } from "lucide-react";
import { useStore, update, totals, today } from "./state";
import { charities, causes } from "../../../packages/charity-matcher";
import {
  money,
  cents,
  validDate,
  Status,
} from "../../../packages/grant-engine";
import {
  defaultReminders,
  remindersDue,
  shiftDay,
  localDay,
} from "../../../packages/domain/reminders";
import { sponsors as sponsorDirectory } from "../../../packages/domain/sponsors";
import { Button } from "../../../packages/ui/button";
import { Input } from "../../../packages/ui/input";
import { Heading } from "./Heading";
import { exportFile } from "./export-file";
const sponsors = Object.fromEntries(
  Object.entries(sponsorDirectory).map(([name, s]) => [name, s.url]),
);
export function Calendar({ history = false }: { history?: boolean }) {
  const s = useStore(),
    [view, V] = useState("Agenda"),
    [month, M] = useState(today().slice(0, 7)),
    [status, T] = useState(""),
    [selected, S] = useState(""),
    [date, D] = useState(""),
    [note, N] = useState(""),
    [newStatus, NewStatus] = useState<Status>("planned"),
    [amount, Amount] = useState(""),
    [disbursedOn, DisbursedOn] = useState(""),
    [error, E] = useState("");
  const grant = s.grants.find((g) => g.id === selected),
    c = charities.find((c) => c.ein === grant?.ein);
  const checkedEvidence = useQuery({
    queryKey: ["grant-evidence", grant?.ein],
    enabled: !!grant,
    queryFn: async () => {
      const r = await fetch(
        "/api/v1/charities/" +
          encodeURIComponent(grant?.ein || "") +
          "/evidence",
      );
      if (!r.ok) throw Error("Evidence unavailable");
      return (await r.json()) as { status: string; retrieved: string };
    },
    retry: false,
  });
  const statuses: Status[] = [
    "planned",
    "recommended",
    "approved",
    "disbursed",
    "skipped",
    "cancelled",
  ];
  const list = s.grants.filter(
    (g) =>
      (!history || g.status !== "planned") &&
      (!status || g.status === status) &&
      (view === "Agenda" ||
        (view === "Year" && g.date.startsWith(month.slice(0, 4))) ||
        (view === "Month" && g.date.startsWith(month)) ||
        (view === "Quarter" &&
          g.date.slice(0, 4) === month.slice(0, 4) &&
          Math.floor((+g.date.slice(5, 7) - 1) / 3) ===
            Math.floor((+month.slice(5, 7) - 1) / 3))),
  );
  function patch(p: Partial<typeof grant>) {
    if (!grant) return;
    update({
      grants: s.grants.map((g) => (g.id === grant.id ? { ...g, ...p } : g)),
    });
  }
  return (
    <>
      <Heading
        eyebrow={history ? "GIVING JOURNAL" : "RECOMMENDATION SCHEDULE"}
        title={history ? "Grant history" : "Grant calendar"}
        desc="External outcomes are recorded manually by you."
      />
      <div className="filters">
        <label>
          View
          <select value={view} onChange={(e) => V(e.target.value)}>
            {["Agenda", "Month", "Quarter", "Year"].map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
        </label>
        <label>
          Period
          <Input
            type="month"
            value={month}
            onChange={(e) => M(e.target.value)}
          />
        </label>
        <label>
          Status
          <select
            aria-label="Status"
            value={status}
            onChange={(e) => T(e.target.value)}
          >
            <option value="">All statuses</option>
            {statuses.map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </label>
        <Button className="secondary" onClick={() => exportFile("ics")}>
          Export ICS
        </Button>
        <Button className="secondary" onClick={() => exportFile("csv")}>
          Export CSV
        </Button>
      </div>
      {grant && (
        <section className="panel formpanel">
          <div className="row">
            <h2>Review recommendation</h2>
            <Button
              className="iconbtn"
              onClick={() => S("")}
              aria-label="Close review"
            >
              <X />
            </Button>
          </div>
          <h3>{c?.name}</h3>
          <p>
            {money(grant.cents)} · EIN {grant.ein}
          </p>
          <p>
            {sponsorDirectory[s.sponsor]?.instructions}{" "}
            {sponsorDirectory[s.sponsor]?.minimum &&
            grant.cents < sponsorDirectory[s.sponsor].minimum!
              ? "This amount is below the published sponsor minimum."
              : ""}
          </p>
          <p>
            Evidence:{" "}
            {checkedEvidence.data?.status ||
              c?.evidence ||
              "Insufficient information"}
            . {checkedEvidence.isError ? "Live evidence unavailable. " : ""}
            Check the IRS record and your sponsor’s requirements.
          </p>
          <div className="actions">
            <Button
              className="secondary"
              onClick={() => exportFile("csv", [grant.id])}
            >
              Export this grant
            </Button>
            <Button
              onClick={() => {
                const url = sponsors[s.sponsor];
                if (url) window.open(url, "_blank", "noopener,noreferrer");
                else E("Choose a sponsor in settings first.");
              }}
            >
              Open sponsor website <ExternalLink size={15} />
            </Button>
            <Button
              className="secondary"
              onClick={() => {
                void navigator.clipboard
                  .writeText(
                    `${c?.name} · EIN ${grant.ein} · ${money(grant.cents)}`,
                  )
                  .catch(() => E("Clipboard unavailable"));
              }}
            >
              Copy recommendation
            </Button>
          </div>
          <label>
            Reported status
            <select
              value={newStatus}
              onChange={(e) => NewStatus(e.target.value as Status)}
            >
              {statuses.map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </label>
          {grant.status === "planned" && (
            <label>
              Planned amount (USD)
              <Input
                type="number"
                min=".01"
                step=".01"
                value={amount}
                onChange={(e) => Amount(e.target.value)}
              />
            </label>
          )}
          {newStatus === "disbursed" && (
            <label>
              Reported disbursement date
              <Input
                type="date"
                value={disbursedOn}
                onChange={(e) => DisbursedOn(e.target.value)}
              />
            </label>
          )}
          <label>
            Scheduled date
            <Input
              type="date"
              value={date || grant.date}
              onChange={(e) => D(e.target.value)}
            />
          </label>
          <label>
            Notes
            <Input
              value={note}
              onChange={(e) => N(e.target.value)}
              placeholder={grant.notes || "Optional"}
            />
          </label>
          <Button
            onClick={() => {
              if (date && !["planned"].includes(grant.status)) {
                E("Only planned grants can be rescheduled.");
                return;
              }
              if (
                date &&
                s.grants.some(
                  (g) =>
                    g.id !== grant.id && g.ein === grant.ein && g.date === date,
                )
              ) {
                E("A grant already exists on this date.");
                return;
              }
              try {
                const value =
                  grant.status === "planned" ? cents(+amount) : grant.cents;
                if (!value) throw Error("Enter a positive grant amount.");
                if (newStatus === "disbursed" && !validDate(disbursedOn))
                  throw Error("Enter the reported disbursement date.");
                const changes = {
                  date: date || grant.date,
                  notes: note || grant.notes,
                  cents: value,
                  status: newStatus,
                  ...(newStatus === "disbursed" ? { disbursedOn } : {}),
                };
                const grants = s.grants.map((g) =>
                  g.id === grant.id ? { ...g, ...changes } : g,
                );
                if (
                  totals({ ...s, grants }).shortfall > totals(s).shortfall &&
                  newStatus !== "disbursed"
                )
                  throw Error(
                    "This change exceeds the available planning balance.",
                  );
                patch(changes);
              } catch (e) {
                E((e as Error).message);
                return;
              }
              S("");
              E("");
              D("");
              N("");
            }}
          >
            Save record
          </Button>
          <p role="alert">{error}</p>
        </section>
      )}
      <section className="panel">
        {list.length ? (
          list.map((g) => (
            <div className="listrow" key={g.id}>
              <div className="datebox">{g.date.slice(5)}</div>
              <div className="grow">
                <strong>{charities.find((c) => c.ein === g.ein)?.name}</strong>
                <small>
                  {g.date} · {g.status} · {s.sponsor}
                </small>
              </div>
              <b>{money(g.cents)}</b>
              <Button
                className="secondary"
                onClick={() => {
                  S(g.id);
                  NewStatus(g.status);
                  Amount(String(g.cents / 100));
                  DisbursedOn(g.disbursedOn || today());
                  D("");
                  N("");
                  E("");
                  window.scrollTo(0, 0);
                }}
              >
                Review
              </Button>
            </div>
          ))
        ) : (
          <p>No records in this view.</p>
        )}
      </section>
    </>
  );
}
export function Impact() {
  const s = useStore();
  const [year, Y] = useState(String(new Date().getUTCFullYear())),
    [cause, C] = useState("");
  const years = [
    ...new Set([
      String(new Date().getUTCFullYear()),
      ...s.grants.map((g) => (g.disbursedOn || g.date).slice(0, 4)),
    ]),
  ]
    .sort()
    .reverse();
  const records = s.grants.filter(
    (g) =>
      (g.disbursedOn || g.date).startsWith(year) &&
      (!cause || charities.find((c) => c.ein === g.ein)?.cause === cause),
  );
  const reported = records.filter((g) => g.status === "disbursed"),
    total = reported.reduce((n, g) => n + g.cents, 0);
  const months = Array.from({ length: 12 }, (_, i) => {
    const month = year + "-" + String(i + 1).padStart(2, "0");
    return {
      month,
      reported: reported
        .filter((g) => (g.disbursedOn || g.date).startsWith(month))
        .reduce((n, g) => n + g.cents, 0),
      planned: records
        .filter(
          (g) =>
            g.date.startsWith(month) &&
            !["skipped", "cancelled"].includes(g.status),
        )
        .reduce((n, g) => n + g.cents, 0),
    };
  });
  const groups = new Map<string, number>();
  for (const g of reported) {
    const name = charities.find((c) => c.ein === g.ein)?.cause || "Unknown";
    groups.set(name, (groups.get(name) || 0) + g.cents);
  }
  return (
    <>
      <Heading
        eyebrow="REPORTED GIVING"
        title="Your giving summary"
        desc="A journal of disbursements you have reported."
      />
      <div className="filters">
        <label>
          Year
          <select value={year} onChange={(e) => Y(e.target.value)}>
            {years.map((y) => (
              <option key={y}>{y}</option>
            ))}
          </select>
        </label>
        <label>
          Cause
          <select value={cause} onChange={(e) => C(e.target.value)}>
            <option value="">All causes</option>
            {[...new Set(Object.values(causes))].sort().map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>
      </div>
      <div className="metrics">
        <div className="metric">
          <span>Reported giving</span>
          <strong>{money(total)}</strong>
        </div>
        <div className="metric">
          <span>Reported recipients</span>
          <strong>{new Set(reported.map((g) => g.ein)).size}</strong>
        </div>
        <div className="metric">
          <span>Months with giving</span>
          <strong>{months.filter((m) => m.reported > 0).length} / 12</strong>
        </div>
      </div>
      <section className="panel">
        <h2>Giving by cause</h2>
        {[...groups].map(([name, n]) => (
          <div className="legend" key={name}>
            {name}
            <b>{money(n)}</b>
          </div>
        ))}
      </section>
      <section className="panel">
        <h2>Monthly giving</h2>
        <table>
          <thead>
            <tr>
              <th>Month</th>
              <th>Scheduled</th>
              <th>Reported</th>
            </tr>
          </thead>
          <tbody>
            {months.map((m) => (
              <tr key={m.month}>
                <td>{m.month}</td>
                <td>{money(m.planned)}</td>
                <td>{money(m.reported)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      <section className="panel">
        <h2>Reported activity</h2>
        {reported.length ? (
          reported.map((g) => (
            <div className="listrow" key={g.id}>
              <span>{g.disbursedOn || g.date}</span>
              <strong className="grow">
                {charities.find((c) => c.ein === g.ein)?.name || g.ein}
              </strong>
              {money(g.cents)}
            </div>
          ))
        ) : (
          <p>No disbursements reported for this period.</p>
        )}
        <Link to="/calendar" className="textlink">
          Open calendar <ArrowRight size={16} />
        </Link>
      </section>
    </>
  );
}
export function Reminders() {
  const s = useStore(),
    prefs = s.reminderPreferences || defaultReminders;
  const features = useQuery({
    queryKey: ["features"],
    queryFn: async () => {
      try {
        const r = await fetch("/api/v1/features");
        return r.ok
          ? ((await r.json()) as { email: boolean })
          : { email: false };
      } catch {
        return { email: false };
      }
    },
    retry: false,
  });
  const [zone, Z] = useState(prefs.timeZone),
    [error, E] = useState("");
  const evidenceDates = Object.fromEntries(
    charities.map((c) => [c.ein, c.retrieved]),
  );
  const due = remindersDue(s, new Date(), evidenceDates);
  function saveZone() {
    try {
      new Intl.DateTimeFormat("en-US", { timeZone: zone });
      update({ reminderPreferences: { ...prefs, timeZone: zone } });
      E("");
    } catch {
      E("Enter a valid IANA time zone, such as America/New_York.");
    }
  }
  return (
    <>
      <Heading
        eyebrow="NOTIFICATION CENTER"
        title="Upcoming reminders"
        desc="Guest reminders appear while the workspace is open."
      />
      <section className="panel formpanel">
        <h2>Reminder preferences</h2>
        <label className="locklabel">
          <Input
            type="checkbox"
            checked={prefs.enabled}
            onChange={(e) =>
              update({
                reminderPreferences: { ...prefs, enabled: e.target.checked },
              })
            }
          />
          Enable reminders
        </label>
        <label>
          Days before a recommendation
          <Input
            type="number"
            min={0}
            max={90}
            value={prefs.daysBefore}
            onChange={(e) =>
              update({
                reminderPreferences: {
                  ...prefs,
                  daysBefore: Math.max(
                    0,
                    Math.min(90, Math.floor(+e.target.value)),
                  ),
                },
              })
            }
          />
        </label>
        {features.data?.email && (
          <label className="locklabel">
            <Input
              type="checkbox"
              checked={!!prefs.emailEnabled}
              onChange={(e) =>
                update({
                  reminderPreferences: {
                    ...prefs,
                    emailEnabled: e.target.checked,
                  },
                })
              }
            />
            Email generic reminders after uploading this workspace to your
            verified account
          </label>
        )}
        <label>
          Time zone
          <Input
            value={zone}
            onChange={(e) => Z(e.target.value)}
            placeholder="America/New_York"
          />
        </label>
        <Button className="secondary" onClick={saveZone}>
          Save time zone
        </Button>
        <p role="alert">{error}</p>
      </section>
      <section className="panel">
        <h2>Reminder inbox</h2>
        {due.length ? (
          due.map((r) => {
            const grant = s.grants.find((g) => g.id === r.grantId);
            return (
              <div className="listrow" key={r.id}>
                <div className="grow">
                  <strong>{r.title}</strong>
                  <small>
                    {r.date}
                    {grant
                      ? " · " +
                        (charities.find((c) => c.ein === grant.ein)?.name ||
                          grant.ein) +
                        " · " +
                        money(grant.cents)
                      : ""}
                  </small>
                </div>
                <Button
                  className="secondary"
                  onClick={() =>
                    update({
                      notifications: {
                        ...s.notifications,
                        [r.id]: shiftDay(
                          localDay(new Date(), prefs.timeZone),
                          1,
                        ),
                      },
                    })
                  }
                >
                  Snooze
                </Button>
                <Button
                  className="secondary"
                  onClick={() =>
                    update({
                      notifications: {
                        ...s.notifications,
                        [r.id]: "dismissed",
                      },
                    })
                  }
                >
                  Dismiss
                </Button>
              </div>
            );
          })
        ) : (
          <p>No reminders in this window.</p>
        )}
        <Link to="/calendar" className="textlink">
          Review calendar
        </Link>
      </section>
      <AccountInbox />
    </>
  );
}
function AccountInbox() {
  const [signed, S] = useState(false);
  const inbox = useQuery({
    queryKey: ["account-notifications"],
    enabled: signed,
    queryFn: async () => {
      const r = await fetch("/api/v1/notifications");
      if (!r.ok) throw Error("Unable to load account notifications");
      return (await r.json()) as { id: string; payload: string | null }[];
    },
  });
  React.useEffect(() => {
    void fetch("/api/auth/get-session")
      .then((r) => r.json() as Promise<{ user?: unknown }>)
      .then((v: { user?: unknown }) => S(Boolean(v?.user)))
      .catch(() => {});
  }, []);
  if (!signed) return null;
  return (
    <section className="panel">
      <h2>Account notifications</h2>
      {inbox.isError && <p role="alert">Could not load notifications.</p>}
      {inbox.data?.length ? (
        inbox.data.map((n) => {
          let payload: { title?: string; date?: string } = {};
          try {
            payload = JSON.parse(n.payload || "{}");
          } catch {
            /* legacy record */
          }
          return (
            <div className="listrow" key={n.id}>
              <div className="grow">
                <strong>{payload.title || "Giving reminder"}</strong>
                <small>{payload.date}</small>
              </div>
              <Button
                className="secondary"
                onClick={async () => {
                  const r = await fetch(
                    "/api/v1/notifications/" + encodeURIComponent(n.id),
                    { method: "PATCH" },
                  );
                  if (r.ok) void inbox.refetch();
                }}
              >
                Dismiss
              </Button>
            </div>
          );
        })
      ) : (
        <p>No account notifications.</p>
      )}
    </section>
  );
}
