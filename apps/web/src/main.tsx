import { Heading } from "./Heading";
import { exportFile } from "./export-file";

import React, { useState, Suspense, lazy } from "react";
import { createRoot } from "react-dom/client";
import {
  BrowserRouter,
  Routes,
  Route,
  Link,
  NavLink,
  useParams,
} from "react-router-dom";
import {
  QueryClient,
  QueryClientProvider,
  useQuery,
} from "@tanstack/react-query";
import {
  ArrowRight,
  ArrowUpRight,
  Leaf,
  Sun,
  Moon,
  Menu,
  LayoutDashboard,
  Compass,
  CalendarDays,
  SlidersHorizontal,
  Heart,
  Bell,
  Settings,
  BookOpen,
  Download,
  Copy,
  ExternalLink,
  ChevronRight,
  ChartNoAxesCombined,
  X,
} from "lucide-react";
import { ShieldCheck, Plus } from "lucide-react";
import { Illustration } from "./Illustration";
import { useStore, update, totals, today } from "./state";
import {
  charities,
  causes,
  discover,
  match,
  type Charity,
  filterDirectory,
} from "../../../packages/charity-matcher";
import { money, allocate, addMonths } from "../../../packages/grant-engine";
import "./style.css";
import { Button } from "../../../packages/ui/button";
import { Input } from "../../../packages/ui/input";
import { motion, MotionConfig } from "motion/react";
const Onboarding = lazy(() =>
  import("./PlanningPages").then((m) => ({ default: m.Onboarding })),
);
const Planner = lazy(() =>
  import("./PlanningPages").then((m) => ({ default: m.Planner })),
);
const Calendar = lazy(() =>
  import("./CalendarPages").then((m) => ({ default: m.Calendar })),
);
const Impact = lazy(() =>
  import("./CalendarPages").then((m) => ({ default: m.Impact })),
);
const Reminders = lazy(() =>
  import("./CalendarPages").then((m) => ({ default: m.Reminders })),
);
const SettingsPage = lazy(() =>
  import("./SettingsPages").then((m) => ({ default: m.SettingsPage })),
);
const Sources = lazy(() =>
  import("./SettingsPages").then((m) => ({ default: m.Sources })),
);
const BalanceChart = lazy(() => import("./BalanceChart"));
const nav = [
  ["/dashboard", "Overview", LayoutDashboard],
  ["/discover", "Discover", Compass],
  ["/plan", "Giving plan", SlidersHorizontal],
  ["/calendar", "Calendar", CalendarDays],
  ["/grants", "Grant history", BookOpen],
  ["/impact", "Giving summary", ChartNoAxesCombined],
  ["/reminders", "Reminders", Bell],
  ["/settings", "Settings", Settings],
] as const;
function Brand() {
  return (
    <Link to="/" className="brand">
      <span className="brandmark">
        <Leaf size={23} />
      </span>
      <span>
        Grant-Out <i>Club</i>
      </span>
    </Link>
  );
}
function Theme() {
  const s = useStore();
  return (
    <Button
      className="iconbtn"
      aria-label="Toggle color theme"
      onClick={() => update({ theme: s.theme === "light" ? "dark" : "light" })}
    >
      {s.theme === "light" ? <Moon size={19} /> : <Sun size={19} />}
    </Button>
  );
}
function Landing() {
  return (
    <>
      <header className="top">
        <Brand />
        <nav>
          <Link to="/discover">Explore charities</Link>
          <Link to="/dashboard">Demo workspace</Link>
          <Theme />
          <Link className="button" to="/onboarding">
            Get started <ArrowRight size={16} />
          </Link>
        </nav>
      </header>
      <main className="landing">
        <section className="hero">
          <div className="hero-copy">
            <div className="eyebrow">
              <span className="line" /> THE GIVING PLANNER
            </div>
            <h1>
              Your generosity is already funded.
              <br />
              <em>Give it somewhere to go.</em>
            </h1>
            <p>
              Turn your donor-advised fund balance into a thoughtful, year-round
              giving plan.
            </p>
            <div className="actions">
              <Link className="button large" to="/onboarding">
                Create my giving plan <ArrowRight size={18} />
              </Link>
              <Link className="textlink" to="/dashboard">
                Explore the demo <ArrowUpRight size={16} />
              </Link>
            </div>
            <div className="trust">
              <ShieldCheck size={17} /> Private by default <span>·</span> No
              account needed
            </div>
          </div>
          <div className="hero-art">
            <Illustration />
            <div className="art-label">
              <Leaf size={16} /> A year of intentional giving
            </div>
          </div>
        </section>
        <section className="preview">
          <div>
            <div className="eyebrow">PLAN PREVIEW</div>
            <h2>A clear path for your giving.</h2>
            <p>
              Explore an example allocation across a year. Every recommendation
              stays in your hands.
            </p>
            <Link to="/dashboard" className="textlink">
              View example plan <ArrowRight size={16} />
            </Link>
          </div>
          <Preview />
        </section>
        <section className="steps">
          <div className="eyebrow">HOW IT WORKS</div>
          <h2>From balance to a giving rhythm.</h2>
          <div className="stepgrid">
            {[
              [
                "01",
                "Enter your fund",
                "Report your current balance and set a giving goal.",
              ],
              [
                "02",
                "Find your causes",
                "Explore public charity records and choose recipients.",
              ],
              [
                "03",
                "Plan your year",
                "Schedule recommendations and review them with your sponsor.",
              ],
            ].map(([n, t, d]) => (
              <article key={n}>
                <span>{n}</span>
                <h3>{t}</h3>
                <p>{d}</p>
              </article>
            ))}
          </div>
        </section>
      </main>
      <footer>
        Grant-Out Club · Independent giving planner{" "}
        <Link to="/data-sources">Data sources & methodology</Link>
      </footer>
    </>
  );
}
function Preview() {
  const [budget, setBudget] = useState(1500);
  return (
    <div className="previewbox">
      <div className="row">
        <strong>Monthly allocation</strong>
        <span className="tag">Example</span>
      </div>
      <div className="bar">
        {[40, 30, 20, 10].map((v, i) => (
          <span key={i} style={{ width: v + "%", background: colors[i] }} />
        ))}
      </div>
      {["Food security", "Education", "Animal welfare", "Healthcare"].map(
        (c, i) => (
          <div className="legend" key={c}>
            <span className="dot" style={{ background: colors[i] }} />
            {c}
            <b>{money(allocate(budget * 100, [40, 30, 20, 10])[i])}</b>
          </div>
        ),
      )}
      <label>
        Monthly budget{" "}
        <Input
          type="range"
          min="100"
          max="5000"
          step="100"
          value={budget}
          onChange={(e) => setBudget(+e.target.value)}
        />
      </label>
    </div>
  );
}
const colors = ["#32654b", "#86a383", "#d2a15e", "#b66e53"];
function Shell() {
  const [open, setOpen] = useState(false);
  return (
    <div className="shell">
      <aside className={open ? "sidebar open" : "sidebar"}>
        <Brand />
        <div className="side-label">WORKSPACE</div>
        <nav>
          {nav.map(([p, t, I]) => (
            <NavLink key={p} to={p} onClick={() => setOpen(false)}>
              <I size={19} />
              {t}
            </NavLink>
          ))}
        </nav>
        <div className="side-bottom">
          <Link to="/data-sources">Data sources</Link>
          <Link to="/">About Grant-Out Club</Link>
        </div>
      </aside>
      <div className="workspace">
        <header className="worktop">
          <Button
            className="iconbtn mobile"
            onClick={() => setOpen(!open)}
            aria-label="Toggle navigation"
          >
            {open ? <X /> : <Menu />}
          </Button>
          <span>Giving workspace</span>
          <div className="row">
            <span className="tag">Local workspace</span>
            <Theme />
          </div>
        </header>
        <main className="content">
          <Suspense fallback={<p>Loading…</p>}>
            <Routes>
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/onboarding" element={<Onboarding />} />
              <Route path="/discover" element={<Discover />} />
              <Route path="/charities/:ein" element={<Detail />} />
              <Route path="/plan" element={<Planner />} />
              <Route path="/calendar" element={<Calendar />} />
              <Route path="/grants" element={<Calendar history />} />
              <Route path="/impact" element={<Impact />} />
              <Route path="/reminders" element={<Reminders />} />
              <Route path="/settings" element={<SettingsPage />} />
              <Route path="/data-sources" element={<Sources />} />
              <Route
                path="*"
                element={<Link to="/dashboard">Return to overview</Link>}
              />
            </Routes>
          </Suspense>
        </main>
      </div>
    </div>
  );
}
function Dashboard() {
  const s = useStore(),
    t = totals(s);
  const confirmed = s.grants
    .filter((g) => g.status === "disbursed")
    .reduce((a, g) => a + g.cents, 0);
  const upcoming = s.grants.filter((g) => g.status === "planned").slice(0, 4);
  return (
    <>
      <Heading
        eyebrow="YOUR GIVING OVERVIEW"
        title="A thoughtful year of giving."
        desc="Your reported fund and upcoming recommendations, in one place."
      >
        <Link className="button" to="/plan">
          Edit giving plan <ArrowRight size={17} />
        </Link>
      </Heading>
      <div className="metrics">
        {[
          ["Reported balance", money(s.balance), "As of " + s.asOf],
          ["Planned recommendations", money(t.pending), "Across your schedule"],
          [
            "Unallocated balance",
            money(t.remaining + s.reserve),
            money(s.reserve) + " reserved",
          ],
          ["Reported disbursements", money(confirmed), "Manually reported"],
        ].map(([a, b, c]) => (
          <div className="metric" key={a}>
            <span>{a}</span>
            <strong>{b}</strong>
            <small>{c}</small>
          </div>
        ))}
      </div>
      <div className="columns">
        <section className="panel">
          <div className="row">
            <h2>Projected balance</h2>
            <span className="tag">12 months</span>
          </div>
          <p>Planning projection from your last reported balance.</p>
          <Timeline />
        </section>
        <section className="panel">
          <h2>Giving by cause</h2>
          <CauseBar />
          <Link className="textlink" to="/plan">
            Adjust allocations <ArrowRight size={15} />
          </Link>
        </section>
      </div>
      <ActivityBreakdown />
      <Geography />
      <section className="panel">
        <h2>Annual giving goal</h2>
        <p>
          {new Date().getUTCFullYear()} · {new Set(s.selected).size} selected
          charities
        </p>
        <p>
          {money(
            s.grants
              .filter(
                (g) =>
                  g.status === "disbursed" &&
                  (g.disbursedOn || g.date).startsWith(
                    String(new Date().getUTCFullYear()),
                  ),
              )
              .reduce((n, g) => n + g.cents, 0),
          )}{" "}
          reported this year · Goal {money(s.goal)}
        </p>
        {totals(s).shortfall > 0 && (
          <p role="alert">
            Your plan exceeds the available balance by{" "}
            {money(totals(s).shortfall)}.
          </p>
        )}
      </section>
      <section className="panel">
        <div className="row">
          <h2>Upcoming recommendations</h2>
          <Link className="textlink" to="/calendar">
            Calendar <ArrowRight size={15} />
          </Link>
        </div>
        {upcoming.length ? (
          upcoming.map((g) => (
            <div className="listrow" key={g.id}>
              <div className="datebox">{g.date.slice(5)}</div>
              <div className="grow">
                <strong>{charities.find((c) => c.ein === g.ein)?.name}</strong>
                <small>
                  {g.date} · {g.frequency}
                </small>
              </div>
              <b>{money(g.cents)}</b>
              <Link
                to="/calendar"
                className="iconbtn"
                aria-label="Review grant"
              >
                <ChevronRight />
              </Link>
            </div>
          ))
        ) : (
          <p>No planned recommendations.</p>
        )}
      </section>
      <div className="actions">
        <Link className="button secondary" to="/settings">
          Update reported balance
        </Link>
        <Link className="button secondary" to="/discover">
          Find charities
        </Link>
        <Button className="button secondary" onClick={() => exportFile("csv")}>
          <Download size={16} /> Export grants
        </Button>
      </div>
    </>
  );
}
function Timeline() {
  const s = useStore();
  let bal = s.balance;
  const points = Array.from({ length: 12 }, (_, i) => {
    const m = addMonths(today(), i).slice(0, 7);
    bal -= s.grants
      .filter(
        (g) =>
          g.date.startsWith(m) &&
          !["skipped", "cancelled", "disbursed"].includes(g.status),
      )
      .reduce((a, g) => a + g.cents, 0);
    return Math.max(0, bal);
  });
  return (
    <>
      <Suspense fallback={<div className="balance-chart">Loading chart…</div>}>
        <BalanceChart
          points={points.map((balance, i) => ({
            balance,
            month: addMonths(today(), i).slice(0, 7),
          }))}
        />
      </Suspense>
      <div className="chartlabels">
        <span>{today().slice(0, 7)}</span>
        <span>{addMonths(today(), 11).slice(0, 7)}</span>
      </div>
      <details>
        <summary>Monthly projection data</summary>
        {points.map((p, i) => (
          <div key={i}>
            {addMonths(today(), i).slice(0, 7)} · {money(p)}
          </div>
        ))}
      </details>
    </>
  );
}
function ActivityBreakdown() {
  const s = useStore();
  const months = Array.from({ length: 12 }, (_, i) => {
    const month = addMonths(today(), i).slice(0, 7);
    const planned = s.grants
      .filter(
        (g) =>
          g.date.startsWith(month) &&
          !["skipped", "cancelled", "disbursed"].includes(g.status),
      )
      .reduce((n, g) => n + g.cents, 0);
    const reported = s.grants
      .filter(
        (g) =>
          (g.disbursedOn || g.date).startsWith(month) &&
          g.status === "disbursed",
      )
      .reduce((n, g) => n + g.cents, 0);
    return { month, planned, reported };
  });
  const max = Math.max(1, ...months.map((m) => m.planned + m.reported));
  return (
    <section className="panel">
      <h2>Monthly activity</h2>
      <p>Planned recommendations and reported disbursements.</p>
      <div className="activity-bars" aria-hidden="true">
        {months.map((m) => (
          <div key={m.month} className="activity-column">
            <div className="activity-track">
              <motion.span
                initial={false}
                animate={{ height: (m.planned / max) * 100 + "%" }}
                style={{ background: colors[1] }}
              />
              <motion.span
                initial={false}
                animate={{ height: (m.reported / max) * 100 + "%" }}
                style={{ background: colors[0] }}
              />
            </div>
            <small>{m.month.slice(5)}</small>
          </div>
        ))}
      </div>
      <details>
        <summary>Monthly data</summary>
        <table>
          <thead>
            <tr>
              <th>Month</th>
              <th>Planned</th>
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
      </details>
    </section>
  );
}
function Geography() {
  const s = useStore(),
    states = new Map<string, number>();
  for (const ein of new Set(s.selected)) {
    const state = charities.find((c) => c.ein === ein)?.state || "Unknown";
    states.set(state, (states.get(state) || 0) + 1);
  }
  return (
    <section className="panel">
      <h2>Registered locations</h2>
      <p>Organization counts by registered state. Service areas may differ.</p>
      {[...states]
        .sort((a, b) => b[1] - a[1])
        .map(([state, count]) => (
          <div className="legend" key={state}>
            {state}
            <b>{count}</b>
          </div>
        ))}
    </section>
  );
}
function CauseBar() {
  const s = useStore();
  const groups = new Map<string, number>();
  s.grants
    .filter((g) => !["skipped", "cancelled"].includes(g.status))
    .forEach((g) => {
      const c = charities.find((c) => c.ein === g.ein)?.cause || "Other";
      groups.set(c, (groups.get(c) || 0) + g.cents);
    });
  const arr = [...groups];
  const total = arr.reduce((a, x) => a + x[1], 0) || 1;
  return (
    <>
      <div className="bar">
        {arr.map(([c, v], i) => (
          <motion.span
            key={c}
            initial={false}
            animate={{ width: (v / total) * 100 + "%" }}
            transition={{ duration: 0.35, ease: "easeOut" }}
            style={{ background: colors[i % 4] }}
          />
        ))}
      </div>
      {arr.map(([c, v], i) => (
        <div className="legend" key={c}>
          <span className="dot" style={{ background: colors[i % 4] }} />
          {c}
          <b>{money(v)}</b>
        </div>
      ))}
    </>
  );
}
function cacheCharities(items: Charity[]) {
  for (const c of items) {
    const index = charities.findIndex((x) => x.ein === c.ein);
    if (index < 0) charities.push(c);
    else charities[index] = c;
  }
}
function Discover() {
  const [q, Q] = useState(""),
    [cause, C] = useState(""),
    [state, S] = useState(""),
    [city, City] = useState(""),
    [maxRevenue, MaxRevenue] = useState(""),
    [financial, Financial] = useState<"available" | "missing" | "">(""),
    [evidence, Evidence] = useState<
      "supporting" | "revocation" | "review" | ""
    >(""),
    [rotation, R] = useState(0),
    [page, P] = useState(0);
  const s = useStore();
  const remote = useQuery({
    queryKey: [
      "directory",
      q,
      cause,
      state,
      city,
      maxRevenue,
      financial,
      evidence,
      rotation,
      page,
    ],
    queryFn: async () => {
      try {
        const params = new URLSearchParams({
          q,
          cause,
          state,
          city,
          maxRevenue,
          financial,
          evidence,
          limit: "12",
          offset: String(page * 12),
          rotation: String(rotation),
        });
        const r = await fetch("/api/v1/charities?" + params);
        if (!r.ok) throw Error("Offline");
        const data = (await r.json()) as { total: number; items: Charity[] };
        cacheCharities(data.items);
        return data;
      } catch {
        const list = filterDirectory(discover(q, cause, state, rotation), {
          city,
          maxRevenue: maxRevenue ? Number(maxRevenue) : undefined,
          financial,
          evidence,
        });
        return {
          total: list.length,
          items: list.slice(page * 12, page * 12 + 12),
        };
      }
    },
    retry: false,
  });
  const fallback = filterDirectory(discover(q, cause, state, rotation), {
    city,
    maxRevenue: maxRevenue ? Number(maxRevenue) : undefined,
    financial,
    evidence,
  });
  const list = remote.data?.items || fallback.slice(page * 12, page * 12 + 12),
    total = remote.data?.total ?? fallback.length;
  return (
    <>
      <Heading
        eyebrow="CHARITY DIRECTORY"
        title="Discover organizations."
        desc="Explore public IRS records and choose recipients for your plan."
      />
      <div className="filters">
        <label>
          Search name or EIN
          <Input
            value={q}
            onChange={(e) => {
              Q(e.target.value);
              P(0);
            }}
            placeholder="Search organizations"
          />
        </label>
        <label>
          Cause
          <select
            value={cause}
            onChange={(e) => {
              C(e.target.value);
              P(0);
            }}
          >
            <option value="">All causes</option>
            {[...new Set(Object.values(causes))].sort().map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>
        <label>
          Registered state
          <Input
            maxLength={2}
            value={state}
            onChange={(e) => {
              S(e.target.value.toUpperCase());
              P(0);
            }}
            placeholder="CA"
          />
        </label>
        <Button
          className="secondary"
          onClick={() => {
            R((rotation + 12) % Math.max(1, total));
            P(0);
          }}
        >
          Rotate results
        </Button>
      </div>
      <details className="directory-filters">
        <summary>More filters</summary>
        <div className="filters">
          <label>
            Registered city
            <Input
              value={city}
              onChange={(e) => {
                City(e.target.value);
                P(0);
              }}
            />
          </label>
          <label>
            Maximum reported revenue ($)
            <Input
              type="number"
              min={0}
              value={maxRevenue}
              onChange={(e) => {
                MaxRevenue(e.target.value);
                P(0);
              }}
              placeholder="e.g. 1000000"
            />
          </label>
          <label>
            Financial data
            <select
              value={financial}
              onChange={(e) => {
                Financial(e.target.value as typeof financial);
                P(0);
              }}
            >
              <option value="">Any</option>
              <option value="available">Available</option>
              <option value="missing">Missing</option>
            </select>
          </label>
          <label>
            IRS evidence
            <select
              value={evidence}
              onChange={(e) => {
                Evidence(e.target.value as typeof evidence);
                P(0);
              }}
            >
              <option value="">Any</option>
              <option value="supporting">Supporting record</option>
              <option value="revocation">Revocation review</option>
              <option value="review">Additional verification</option>
            </select>
          </label>
        </div>
      </details>
      <p>{total} records · Registered address may differ from service area.</p>
      <div className="directory">
        {list.map((c) => (
          <article className="panel" key={c.ein}>
            <div className="eyebrow">{c.cause}</div>
            <h3>{c.name}</h3>
            <p>
              {c.city}, {c.state} · EIN {c.ein}
            </p>
            <div className="row">
              <Link className="textlink" to={"/charities/" + c.ein}>
                View profile <ArrowRight size={15} />
              </Link>
              <Button
                className="iconbtn"
                aria-label={
                  s.saved.includes(c.ein) ? "Unsave charity" : "Save charity"
                }
                onClick={() =>
                  update({
                    saved: s.saved.includes(c.ein)
                      ? s.saved.filter((x) => x !== c.ein)
                      : [...s.saved, c.ein],
                  })
                }
              >
                <Heart
                  fill={s.saved.includes(c.ein) ? "currentColor" : "none"}
                  size={18}
                />
              </Button>
            </div>
          </article>
        ))}
      </div>
      <div className="actions">
        <Button disabled={!page} onClick={() => P(page - 1)}>
          Previous
        </Button>
        <span>Page {page + 1}</span>
        <Button disabled={(page + 1) * 12 >= total} onClick={() => P(page + 1)}>
          Next
        </Button>
      </div>
    </>
  );
}
function Detail() {
  const { ein } = useParams();
  const remote = useQuery({
    queryKey: ["charity", ein],
    queryFn: async () => {
      const r = await fetch(
        "/api/v1/charities/" + encodeURIComponent(ein || ""),
      );
      if (!r.ok) return null;
      const c = (await r.json()) as Charity;
      cacheCharities([c]);
      return c;
    },
    retry: false,
  });
  const c = charities.find((c) => c.ein === ein) || remote.data;
  const s = useStore(),
    [msg, M] = useState("");
  if (!c) return <p>Organization not found.</p>;
  const m = match(c, s.interests, s.geography || "", s.preferSmall || false, {
    maxRevenue:
      s.revenueCeiling === undefined ? undefined : s.revenueCeiling / 100,
    preferredEins: s.saved,
  });
  return (
    <>
      <Heading
        eyebrow="ORGANIZATION PROFILE"
        title={c.name}
        desc={c.cause + " · " + c.city + ", " + c.state}
      />
      <section className="panel">
        <h2>Public record</h2>
        <dl>
          <dt>EIN</dt>
          <dd>{c.ein}</dd>
          <dt>Evidence</dt>
          <dd>{c.evidence}</dd>
          <dt>Reported revenue</dt>
          <dd>{c.revenue === null ? "Unknown" : money(c.revenue * 100)}</dd>
          <dt>Reported assets</dt>
          <dd>{c.assets === null ? "Unknown" : money(c.assets * 100)}</dd>
          <dt>Tax period</dt>
          <dd>{c.year || "Unknown"}</dd>
          <dt>Source retrieved</dt>
          <dd>{c.retrieved.slice(0, 10)}</dd>
        </dl>
        {c.financialDetails && (
          <div className="rule">
            <h3>Latest imported Form 990</h3>
            <dl>
              <dt>Tax year</dt>
              <dd>{c.financialDetails.year}</dd>
              <dt>Revenue</dt>
              <dd>
                {c.financialDetails.revenue === null
                  ? "Unknown"
                  : money(c.financialDetails.revenue * 100)}
              </dd>
              <dt>Expenses</dt>
              <dd>
                {c.financialDetails.expenses === null
                  ? "Unknown"
                  : money(c.financialDetails.expenses * 100)}
              </dd>
              <dt>Assets</dt>
              <dd>
                {c.financialDetails.assets === null
                  ? "Unknown"
                  : money(c.financialDetails.assets * 100)}
              </dd>
            </dl>
            <a
              href={c.financialDetails.source}
              target="_blank"
              rel="noreferrer"
            >
              Review filing source
            </a>
          </div>
        )}
        {c.evidenceDetails && (
          <div className="rule">
            <h3>IRS evidence</h3>
            {(["pub78", "revocation"] as const).map((kind) => {
              const record = c.evidenceDetails?.[kind];
              if (!record) return null;
              return (
                <p key={kind}>
                  {kind === "pub78" ? "Publication 78" : "Automatic revocation"}{" "}
                  · Code {record.code || "Unknown"} · Imported{" "}
                  {record.imported_at.slice(0, 10)}
                  {record.effective_date && (
                    <> · Revoked {record.effective_date}</>
                  )}
                  {record.reinstatement_date && (
                    <> · Reinstated {record.reinstatement_date}</>
                  )}
                  <br />
                  <a href={record.source} target="_blank" rel="noreferrer">
                    IRS dataset
                  </a>
                </p>
              );
            })}
          </div>
        )}
        <p>
          Registered location may differ from service area. Your sponsor makes
          the final grant approval decision.
        </p>
        <a href={c.source} target="_blank" rel="noreferrer">
          IRS source <ExternalLink size={15} />
        </a>
        <p>
          {m.reasons.join(" · ") || "No matching cause preference recorded."}
        </p>
        <div className="actions">
          <Button
            onClick={() =>
              update({
                saved: s.saved.includes(c.ein)
                  ? s.saved.filter((x) => x !== c.ein)
                  : [...s.saved, c.ein],
              })
            }
          >
            {s.saved.includes(c.ein) ? "Unsave" : "Save charity"}
          </Button>
          <Button
            onClick={() => {
              if (!s.selected.includes(c.ein))
                update({ selected: [...s.selected, c.ein] });
              M(
                "Added to your selected charities. Open the giving plan to allocate funds.",
              );
            }}
          >
            <Plus size={16} /> Select for plan
          </Button>
          <Button
            onClick={() => {
              void navigator.clipboard
                .writeText(c.ein)
                .then(() => M("EIN copied"))
                .catch(() => M("Copy unavailable"));
            }}
          >
            <Copy size={16} /> Copy EIN
          </Button>
          <Link to="/plan">Open plan</Link>
        </div>
        <p role="status">{msg}</p>
      </section>
    </>
  );
}
function PrintReport() {
  const s = useStore();
  return (
    <section className="print-report">
      <h1>Grant-Out Club · Giving plan</h1>
      <p>Planning and user-reported records · Prepared {today()}</p>
      <p>
        Reported balance {money(s.balance)} as of {s.asOf} · Reserve{" "}
        {money(s.reserve)} · {s.sponsor}
      </p>
      <table>
        <thead>
          <tr>
            <th>Date</th>
            <th>Recipient / EIN</th>
            <th>Amount</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          {s.grants.map((g) => (
            <tr key={g.id}>
              <td>{g.date}</td>
              <td>
                {charities.find((c) => c.ein === g.ein)?.name || g.ein}
                <br />
                {g.ein}
              </td>
              <td>{money(g.cents)}</td>
              <td>{g.status}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p>This plan is not an official sponsor receipt or tax documentation.</p>
    </section>
  );
}
const client = new QueryClient();
function App() {
  const s = useStore();
  React.useEffect(() => {
    document.documentElement.dataset.theme = s.theme;
  }, [s.theme]);
  React.useEffect(() => {
    const missing = [
      ...new Set([...s.selected, ...s.grants.map((g) => g.ein), ...s.saved]),
    ].filter((ein) => !charities.some((c) => c.ein === ein));
    if (!missing.length) return;
    void Promise.all(
      missing.map(async (ein) => {
        try {
          const r = await fetch("/api/v1/charities/" + encodeURIComponent(ein));
          if (r.ok) cacheCharities([(await r.json()) as Charity]);
        } catch {
          /* offline */
        }
      }),
    ).then(() => update({}));
  }, [s.selected, s.grants, s.saved]);
  return (
    <>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/*" element={<Shell />} />
      </Routes>
      <PrintReport />
    </>
  );
}
createRoot(document.getElementById("root")!).render(
  <QueryClientProvider client={client}>
    <MotionConfig reducedMotion="user">
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </MotionConfig>
  </QueryClientProvider>,
);
