import { sponsors as sponsorDirectory } from "../../../packages/domain/sponsors";
import React, { useState } from "react";
import { RotateCcw } from "lucide-react";
import { useStore, update, reset, totals, get } from "./state";
import { cents } from "../../../packages/grant-engine";
import { Button } from "../../../packages/ui/button";
import { Input } from "../../../packages/ui/input";
import { Heading } from "./Heading";
import { exportFile } from "./export-file";
const sponsors = Object.fromEntries(
  Object.entries(sponsorDirectory).map(([name, s]) => [name, s.url]),
);
export function SettingsPage() {
  const s = useStore(),
    [b, B] = useState(String(s.balance / 100)),
    [d, D] = useState(s.asOf),
    [r, R] = useState(String(s.reserve / 100)),
    [err, E] = useState("");
  React.useEffect(() => {
    B(String(s.balance / 100));
    D(s.asOf);
    R(String(s.reserve / 100));
  }, [s.balance, s.asOf, s.reserve]);
  return (
    <>
      <Heading
        eyebrow="WORKSPACE SETTINGS"
        title="Your preferences"
        desc="Manage your locally stored planning information."
      />
      <section className="panel formpanel">
        <h2>Reported fund</h2>
        <label>
          Balance (USD)
          <Input
            type="number"
            min="0"
            value={b}
            onChange={(e) => B(e.target.value)}
          />
        </label>
        <label>
          Balance as of
          <Input type="date" value={d} onChange={(e) => D(e.target.value)} />
        </label>
        <label>
          Reserve (USD)
          <Input
            type="number"
            min="0"
            value={r}
            onChange={(e) => R(e.target.value)}
          />
        </label>
        <label>
          Sponsor
          <select
            value={s.sponsor}
            onChange={(e) => update({ sponsor: e.target.value })}
          >
            {Object.keys(sponsors).map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </label>
        <Button
          onClick={() => {
            try {
              const balance = cents(+b),
                reserve = cents(+r);
              if (!d || reserve > balance)
                throw Error("Invalid balance or reserve");
              update({ balance, reserve, asOf: d });
              E(
                "Saved. " +
                  (balance <
                  reserve + totals({ ...s, balance, reserve, asOf: d }).pending
                    ? "Your plan has a shortfall."
                    : "Balance updated."),
              );
            } catch (e) {
              E((e as Error).message);
            }
          }}
        >
          Save balance
        </Button>
        <p role="status">{err}</p>
      </section>
      <AccountPanel />
      <section className="panel">
        <h2>Workspace data</h2>
        <div className="actions">
          <Button className="secondary" onClick={() => exportFile("json")}>
            Export personal data
          </Button>
          <Button className="secondary" onClick={() => exportFile("csv")}>
            Export CSV
          </Button>
          <Button className="secondary" onClick={() => exportFile("ics")}>
            Export calendar
          </Button>
          <Button className="secondary" onClick={() => exportFile("print")}>
            Print plan
          </Button>
          <Button
            className="secondary"
            onClick={() => {
              if (confirm("Replace all local records with the demo?")) reset();
            }}
          >
            <RotateCcw size={16} /> Reset demo
          </Button>
        </div>
        <p>
          Guest data is stored in this browser. Exports are planning records and
          do not constitute sponsor receipts or tax documentation.
        </p>
      </section>
    </>
  );
}
function AccountPanel() {
  const [email, F] = useState(""),
    [password, P] = useState(""),
    [name, N] = useState(""),
    [user, U] = useState(""),
    [revision, R] = useState(0),
    [message, M] = useState("");
  React.useEffect(() => {
    void fetch("/api/auth/get-session")
      .then((r) => r.json() as Promise<{ user?: { email: string } }>)
      .then((v) => {
        if (v?.user) {
          U(v.user.email);
          return fetch("/api/v1/workspace")
            .then((r) => r.json() as Promise<{ revision: number }>)
            .then((w: { revision: number }) => R(w.revision || 0));
        }
      })
      .catch(() => {});
  }, []);
  async function request(path: string, body?: unknown, method = "POST") {
    const r = await fetch(path, {
      method,
      headers: { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const v = (await r.json()) as {
      message?: string;
      error?: string;
      user: { email: string };
      revision: number;
      state: unknown;
    };
    if (!r.ok) throw Error(v.message || v.error || "Request failed");
    return v;
  }
  async function sign(up: boolean) {
    try {
      await request("/api/auth/" + (up ? "sign-up/email" : "sign-in/email"), {
        email,
        password,
        ...(up ? { name } : {}),
      });
      P("");
      const session = await request("/api/auth/get-session", undefined, "GET");
      if (!session?.user) {
        M("Check your email to verify your account, then sign in.");
        return;
      }
      U(session.user.email);
      const w = await request("/api/v1/workspace", undefined, "GET");
      R(w.revision);
      M("Signed in. Choose whether to load or upload a workspace.");
    } catch (e) {
      M((e as Error).message);
    }
  }
  return (
    <section className="panel formpanel">
      <h2>Account & sync</h2>
      <p>
        Optional account sync stores your planning data privately on the server.
      </p>
      {user ? (
        <>
          <p>Signed in as {user}</p>
          <div className="actions">
            <Button
              onClick={async () => {
                if (!confirm("Upload this local workspace to your account?"))
                  return;
                try {
                  const v = await request(
                    "/api/v1/workspace?revision=" + revision,
                    get(),
                    "PUT",
                  );
                  R(v.revision);
                  M("Workspace uploaded.");
                } catch (e) {
                  M((e as Error).message);
                }
              }}
            >
              Upload local workspace
            </Button>
            <Button
              className="secondary"
              onClick={async () => {
                if (
                  !confirm("Replace local workspace with the account version?")
                )
                  return;
                try {
                  const v = await request(
                    "/api/v1/workspace",
                    undefined,
                    "GET",
                  );
                  if (!v.state) {
                    M("No saved account workspace.");
                    return;
                  }
                  const { workspaceSchema } =
                    await import("../../../packages/validation");
                  const parsed = workspaceSchema.parse(v.state);
                  update(parsed);
                  R(v.revision);
                  M("Account workspace loaded.");
                } catch (e) {
                  M((e as Error).message);
                }
              }}
            >
              Load account workspace
            </Button>
            <Button
              className="secondary"
              onClick={async () => {
                try {
                  await request("/api/auth/sign-out", {});
                  U("");
                  R(0);
                  M("Signed out.");
                } catch (e) {
                  M((e as Error).message);
                }
              }}
            >
              Sign out
            </Button>
            <Button
              className="secondary"
              onClick={async () => {
                if (
                  !confirm("Permanently delete your account and server data?")
                )
                  return;
                try {
                  await request("/api/v1/account", undefined, "DELETE");
                  await request("/api/auth/sign-out", {});
                  U("");
                  R(0);
                  M("Account deleted. Local data remains on this device.");
                } catch (e) {
                  M((e as Error).message);
                }
              }}
            >
              Delete account
            </Button>
          </div>
        </>
      ) : (
        <>
          <label>
            Name for new account
            <Input
              value={name}
              onChange={(e) => N(e.target.value)}
              autoComplete="name"
            />
          </label>
          <label>
            Email
            <Input
              type="email"
              value={email}
              onChange={(e) => F(e.target.value)}
              autoComplete="email"
            />
          </label>
          <label>
            Password
            <Input
              type="password"
              value={password}
              onChange={(e) => P(e.target.value)}
              autoComplete="current-password"
            />
          </label>
          <div className="actions">
            <Button onClick={() => void sign(false)}>Sign in</Button>
            <Button className="secondary" onClick={() => void sign(true)}>
              Create account
            </Button>
          </div>
        </>
      )}
      <p role="status">{message}</p>
    </section>
  );
}
export function Sources() {
  return (
    <>
      <Heading eyebrow="TRANSPARENCY" title="Data sources & methodology" />
      <section className="panel">
        <h2>IRS public records</h2>
        <p>
          The included California sample comes from the IRS Exempt Organizations
          Business Master File. Records reflect registered addresses and may not
          represent service areas. Financial amounts are reported in the source
          tax period and may be missing or stale.
        </p>
        <p>
          <a
            href="https://www.irs.gov/charities-non-profits/exempt-organizations-business-master-file-extract-eo-bmf"
            target="_blank"
            rel="noreferrer"
          >
            EO BMF extract
          </a>
        </p>
        <p>
          <a
            href="https://www.irs.gov/charities-non-profits/public-disclosure-datasets-and-downloads"
            target="_blank"
            rel="noreferrer"
          >
            Public disclosure datasets
          </a>
        </p>
        <p>
          <a
            href="https://www.irs.gov/charities-non-profits/search-for-tax-exempt-organizations"
            target="_blank"
            rel="noreferrer"
          >
            Tax Exempt Organization Search
          </a>
        </p>
        <p>
          Directory matches use NTEE classifications and registered location.
          Matching does not measure effectiveness or trustworthiness. Sponsors
          determine grant approval.
        </p>
      </section>
    </>
  );
}
