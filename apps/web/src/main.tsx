import React, { useState, Suspense } from "react";
import { createRoot } from "react-dom/client";
import {
  BrowserRouter,
  Routes,
  Route,
  Link,
  NavLink,
  useNavigate,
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
  RotateCcw,
  ChevronRight,
  ChartNoAxesCombined,
  X,
} from "lucide-react";
import { ShieldCheck, Plus } from "lucide-react";
import { Illustration } from "./Illustration";
import { useStore, update, reset, totals, today, setRules, get } from "./state";
import {
  charities,
  causes,
  discover,
  match,
  type Charity,
} from "../../../packages/charity-matcher";
import {
  money,
  cents,
  allocate,
  addMonths,
  generate,
  type Rule,
  type Frequency,
  type Status,
} from "../../../packages/grant-engine";
import "./style.css";
import { sponsors as sponsorDirectory } from "../../../packages/domain/sponsors";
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
    <button
      className="iconbtn"
      aria-label="Toggle color theme"
      onClick={() => update({ theme: s.theme === "light" ? "dark" : "light" })}
    >
      {s.theme === "light" ? <Moon size={19} /> : <Sun size={19} />}
    </button>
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
        <input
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
          <button
            className="iconbtn mobile"
            onClick={() => setOpen(!open)}
            aria-label="Toggle navigation"
          >
            {open ? <X /> : <Menu />}
          </button>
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
function Heading({
  eyebrow,
  title,
  desc,
  children,
}: {
  eyebrow: string;
  title: string;
  desc?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="heading">
      <div>
        <div className="eyebrow">{eyebrow}</div>
        <h1>{title}</h1>
        {desc && <p>{desc}</p>}
      </div>
      {children}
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
        <button className="button secondary" onClick={() => exportFile("csv")}>
          <Download size={16} /> Export grants
        </button>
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
  const max = Math.max(s.balance, 1);
  const line = points
    .map((v, i) => `${20 + i * 48},${150 - (v / max) * 125}`)
    .join(" ");
  return (
    <>
      <svg
        viewBox="0 0 570 175"
        className="chart"
        role="img"
        aria-label="Projected monthly balance"
      >
        <path
          d="M20 25 H548 M20 87 H548 M20 150 H548"
          stroke="var(--border)"
          fill="none"
        />
        <polygon
          points={`20,150 ${line} 548,150`}
          fill="#82a787"
          opacity=".18"
        />
        <polyline
          points={line}
          fill="none"
          stroke="var(--primary)"
          strokeWidth="3"
          strokeLinejoin="round"
        />
      </svg>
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
          <span
            key={c}
            style={{
              width: (v / total) * 100 + "%",
              background: colors[i % 4],
            }}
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
const sponsors = Object.fromEntries(
  Object.entries(sponsorDirectory).map(([name, s]) => [name, s.url]),
);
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
    [rotation, R] = useState(0),
    [page, P] = useState(0);
  const s = useStore();
  const remote = useQuery({
    queryKey: ["directory", q, cause, state, rotation, page],
    queryFn: async () => {
      try {
        const params = new URLSearchParams({
          q,
          cause,
          state,
          limit: "12",
          offset: String(page * 12 + rotation),
        });
        const r = await fetch("/api/v1/charities?" + params);
        if (!r.ok) throw Error("Offline");
        const data = (await r.json()) as { total: number; items: Charity[] };
        cacheCharities(data.items);
        return data;
      } catch {
        const list = discover(q, cause, state, rotation);
        return {
          total: list.length,
          items: list.slice(page * 12, page * 12 + 12),
        };
      }
    },
    retry: false,
  });
  const fallback = discover(q, cause, state, rotation);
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
          <input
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
          <input
            maxLength={2}
            value={state}
            onChange={(e) => {
              S(e.target.value.toUpperCase());
              P(0);
            }}
            placeholder="CA"
          />
        </label>
        <button
          className="secondary"
          onClick={() => {
            R((rotation + 12) % Math.max(1, total));
            P(0);
          }}
        >
          Rotate results
        </button>
      </div>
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
              <button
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
              </button>
            </div>
          </article>
        ))}
      </div>
      <div className="actions">
        <button disabled={!page} onClick={() => P(page - 1)}>
          Previous
        </button>
        <span>Page {page + 1}</span>
        <button disabled={(page + 1) * 12 >= total} onClick={() => P(page + 1)}>
          Next
        </button>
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
  const m = match(c, s.interests, "CA", false);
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
          <button
            onClick={() =>
              update({
                saved: s.saved.includes(c.ein)
                  ? s.saved.filter((x) => x !== c.ein)
                  : [...s.saved, c.ein],
              })
            }
          >
            {s.saved.includes(c.ein) ? "Unsave" : "Save charity"}
          </button>
          <button
            onClick={() => {
              if (!s.selected.includes(c.ein))
                update({ selected: [...s.selected, c.ein] });
              M(
                "Added to your selected charities. Open the giving plan to allocate funds.",
              );
            }}
          >
            <Plus size={16} /> Select for plan
          </button>
          <button
            onClick={() => {
              void navigator.clipboard
                .writeText(c.ein)
                .then(() => M("EIN copied"))
                .catch(() => M("Copy unavailable"));
            }}
          >
            <Copy size={16} /> Copy EIN
          </button>
          <Link to="/plan">Open plan</Link>
        </div>
        <p role="status">{msg}</p>
      </section>
    </>
  );
}
function Onboarding() {
  const s = useStore(),
    navTo = useNavigate();
  const [step, S] = useState(0),
    [balance, B] = useState(String(s.balance / 100)),
    [date, D] = useState(s.asOf),
    [sponsor, F] = useState(s.sponsor),
    [goal, G] = useState(String(s.goal / 100)),
    [mode, Q] = useState("Amount"),
    [interests, I] = useState(s.interests),
    [geo, H] = useState("Nationwide"),
    [location, L] = useState(""),
    [small, Small] = useState(false),
    [multiple, Multiple] = useState(true),
    [reserve, V] = useState(String(s.reserve / 100)),
    [freq, J] = useState<Frequency>("monthly"),
    [error, E] = useState("");
  const opts = [
    "Education",
    "Food security",
    "Housing and homelessness",
    "Healthcare",
    "Mental health",
    "Environment",
    "Animal welfare",
    "Arts and culture",
    "Disaster relief",
    "Human rights",
    "Community development",
    "International relief",
    "Other",
  ];
  function next() {
    try {
      if (step === 0 && (!date || !Number.isFinite(+balance) || +balance <= 0))
        throw Error("Enter a positive balance and date.");
      if (step === 1 && (+goal <= 0 || !Number.isFinite(+goal)))
        throw Error("Enter a valid goal.");
      if (step === 4 && (+reserve < 0 || +reserve > +balance))
        throw Error("Reserve must fit the balance.");
      if (step < 5) {
        S(step + 1);
        E("");
        return;
      }
      const b = cents(+balance),
        r = cents(+reserve);
      const total =
        mode === "Percentage"
          ? Math.round((b * +goal) / 100)
          : mode === "Monthly budget"
            ? cents(+goal) * 12
            : mode === "Quarterly budget"
              ? cents(+goal) * 4
              : mode === "Full balance"
                ? b - r
                : cents(+goal);
      if (total > b - r || total <= 0)
        throw Error("Goal exceeds available funds after reserve.");
      if (
        (geo === "Local community" || geo === "Selected city or state") &&
        !location.trim()
      )
        throw Error("Enter a city or state.");
      const candidates = charities.filter(
        (c) =>
          !location ||
          geo === "Nationwide" ||
          geo === "No geographic preference" ||
          [c.city, c.state].some(
            (v) => v.toLowerCase() === location.trim().toLowerCase(),
          ),
      );
      const picks = interests
        .flatMap((i) => {
          const matches = candidates.filter((c) => c.cause === i);
          if (small)
            matches.sort(
              (a, b) => (a.revenue ?? Infinity) - (b.revenue ?? Infinity),
            );
          return matches[0] ? [matches[0].ein] : [];
        })
        .slice(0, multiple ? 4 : 1);
      if (!picks.length)
        throw Error(
          "No matching directory records. Adjust causes or geography.",
        );
      const parts = allocate(
          total,
          picks.map(() => 1),
        ),
        count = freq === "quarterly" ? 4 : 12,
        interval = freq === "quarterly" ? 3 : 1;
      const rules: Rule[] = picks.flatMap((ein, i) => {
        const base = Math.floor(parts[i] / count),
          remainder = parts[i] % count;
        if (base < 1) throw Error("Goal is too small for this schedule.");
        const id = crypto.randomUUID(),
          start = today();
        if (!remainder)
          return [
            {
              id,
              ein,
              cents: base,
              start,
              end: addMonths(start, (count - 1) * interval),
              frequency: freq,
            },
          ];
        const last = addMonths(start, (count - 1) * interval);
        return [
          {
            id,
            ein,
            cents: base,
            start,
            end: addMonths(start, (count - 2) * interval),
            frequency: freq,
          },
          {
            id: crypto.randomUUID(),
            ein,
            cents: base + remainder,
            start: last,
            end: last,
            frequency: "once" as const,
          },
        ];
      });
      const history = s.grants.filter((g) => g.status !== "planned");
      const generated = generate(rules).filter(
        (g) => !history.some((h) => h.ein === g.ein && h.date === g.date),
      );
      const grants = [...history, ...generated];
      update({
        balance: b,
        asOf: date,
        reserve: r,
        goal: total,
        sponsor,
        interests,
        selected: picks,
        rules,
        grants,
        onboarded: true,
      });
      navTo("/plan");
    } catch (e) {
      E((e as Error).message);
    }
  }
  return (
    <>
      <Heading
        eyebrow={"SETUP · STEP " + (step + 1) + " OF 6"}
        title={
          [
            "Your fund",
            "Your giving goal",
            "Choose your causes",
            "Your geography",
            "Giving preferences",
            "Review your proposal",
          ][step]
        }
        desc="Set up a starting point. You can edit your plan afterward."
      />
      <div className="progress">
        {Array.from({ length: 6 }, (_, i) => (
          <span key={i} className={i <= step ? "filled" : ""} />
        ))}
      </div>
      <section className="panel formpanel">
        {step === 0 && (
          <>
            <label>
              DAF sponsor
              <select value={sponsor} onChange={(e) => F(e.target.value)}>
                {Object.keys(sponsors).map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </label>
            <label>
              Reported balance (USD)
              <input
                type="number"
                min="0"
                value={balance}
                onChange={(e) => B(e.target.value)}
              />
            </label>
            <label>
              Balance as of
              <input
                type="date"
                value={date}
                onChange={(e) => D(e.target.value)}
              />
            </label>
          </>
        )}
        {step === 1 && (
          <>
            <label>
              Goal type
              <select value={mode} onChange={(e) => Q(e.target.value)}>
                {[
                  "Amount",
                  "Percentage",
                  "Monthly budget",
                  "Quarterly budget",
                  "Full balance",
                ].map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </label>
            {mode !== "Full balance" && (
              <label>
                {mode === "Percentage" ? "Percentage" : "Amount (USD)"}
                <input
                  type="number"
                  min="0"
                  value={goal}
                  onChange={(e) => G(e.target.value)}
                />
              </label>
            )}
          </>
        )}
        {step === 2 && (
          <div className="choices">
            {opts.map((c) => (
              <label key={c}>
                <input
                  type="checkbox"
                  checked={interests.includes(c)}
                  onChange={() =>
                    I(
                      interests.includes(c)
                        ? interests.filter((x) => x !== c)
                        : [...interests, c],
                    )
                  }
                />
                {c}
              </label>
            ))}
          </div>
        )}
        {step === 3 && (
          <>
            <label>
              Geographic preference
              <select value={geo} onChange={(e) => H(e.target.value)}>
                {[
                  "Local community",
                  "Selected city or state",
                  "Nationwide",
                  "No geographic preference",
                ].map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </label>
            {(geo === "Local community" ||
              geo === "Selected city or state") && (
              <label>
                Registered city or state
                <input
                  value={location}
                  onChange={(e) => L(e.target.value)}
                  placeholder="City or state code"
                />
              </label>
            )}
            <p>
              The included sample covers California registered addresses.
              Registered location may differ from service area.
            </p>
          </>
        )}
        {step === 4 && (
          <>
            <label className="locklabel">
              <input
                type="checkbox"
                checked={small}
                onChange={(e) => Small(e.target.checked)}
              />{" "}
              Prefer smaller reported revenue
            </label>
            <label className="locklabel">
              <input
                type="checkbox"
                checked={multiple}
                onChange={(e) => Multiple(e.target.checked)}
              />{" "}
              Use multiple recipients
            </label>
            <label>
              Frequency
              <select
                value={freq}
                onChange={(e) => J(e.target.value as Frequency)}
              >
                <option value="monthly">Monthly</option>
                <option value="quarterly">Quarterly</option>
              </select>
            </label>
            <label>
              Reserve (USD)
              <input
                type="number"
                value={reserve}
                onChange={(e) => V(e.target.value)}
              />
            </label>
          </>
        )}
        {step === 5 && (
          <>
            <p>
              We will divide your goal equally among the first available
              directory match for each selected cause, up to four recipients.
              Review every recipient and amount in the plan builder.
            </p>
            <p>
              Reported balance {money(cents(+balance))} · Reserve{" "}
              {money(cents(+reserve))} · {freq} recommendations
            </p>
            <p>
              Starting a new plan replaces the current guest plan and its
              records.
            </p>
          </>
        )}
        <p role="alert">{error}</p>
        <div className="actions">
          <button
            disabled={!step}
            className="secondary"
            onClick={() => {
              S(step - 1);
              E("");
            }}
          >
            Back
          </button>
          <button onClick={next}>
            {step === 5 ? "Create plan" : "Continue"} <ArrowRight size={16} />
          </button>
        </div>
      </section>
    </>
  );
}
function Planner() {
  const s = useStore();
  const [rules, R] = useState<Rule[]>(() => {
      try {
        const draft = localStorage.getItem("grant-out-draft");
        return draft
          ? JSON.parse(draft)
          : [
              ...s.rules.map((r) => ({ ...r })),
              ...s.selected
                .filter((ein) => !s.rules.some((r) => r.ein === ein))
                .map((ein) => ({
                  id: crypto.randomUUID(),
                  ein,
                  cents: 10000,
                  start: today(),
                  end: addMonths(today(), 11),
                  frequency: "monthly" as const,
                })),
            ];
      } catch {
        return s.rules.map((r) => ({ ...r }));
      }
    }),
    [err, E] = useState(""),
    [saved, S] = useState(false),
    [ein, A] = useState(""),
    [locked, L] = useState<string[]>([]),
    [alternative, Alt] = useState<Rule[] | null>(null),
    [message, Msg] = useState("");
  const available = charities.filter(
    (c) => !rules.some((r) => r.ein === c.ein),
  );
  let preview: ReturnType<typeof generate> = [];
  try {
    preview = generate(rules);
  } catch {
    /* validation shown on save */
  }
  const total = preview.reduce((a, g) => a + g.cents, 0);
  function distribute() {
    try {
      const counts = rules.map((r) => generate([r]).length);
      const fixed = rules.reduce(
        (n, r, i) => n + (locked.includes(r.id) ? r.cents * counts[i] : 0),
        0,
      );
      const open = rules
        .map((r, i) => ({ r, i }))
        .filter(({ r }) => !locked.includes(r.id));
      const budget = Math.min(s.goal, s.balance - s.reserve) - fixed;
      if (budget <= 0 || !open.length)
        throw Error("No available funds or unlocked recipients.");
      const shares = allocate(
        budget,
        open.map(() => 1),
      );
      const next = rules.map((r, i) => {
        const k = open.findIndex((x) => x.i === i);
        return k < 0 ? r : { ...r, cents: Math.floor(shares[k] / counts[i]) };
      });
      if (next.some((r) => r.cents < 1))
        throw Error("Budget is too small for this schedule.");
      R(next);
      S(false);
      Msg("Available goal distributed across unlocked recipients.");
    } catch (e) {
      E((e as Error).message);
    }
  }
  function change(i: number, p: Partial<Rule>) {
    R(rules.map((r, j) => (i === j ? { ...r, ...p } : r)));
    S(false);
  }
  return (
    <>
      <Heading
        eyebrow="PLAN WORKSPACE"
        title="Shape your giving plan."
        desc="Edit recurring recommendations and review the schedule before activating."
      />
      <div className="planlayout">
        <section className="panel">
          <h2>Recipients & allocations</h2>
          <div className="row">
            <select
              aria-label="Select recipient"
              value={ein}
              onChange={(e) => A(e.target.value)}
            >
              <option value="">Choose a charity</option>
              {available.map((c) => (
                <option key={c.ein} value={c.ein}>
                  {c.name}
                </option>
              ))}
            </select>
            <button
              disabled={!ein}
              onClick={() => {
                R([
                  ...rules,
                  {
                    id: crypto.randomUUID(),
                    ein,
                    cents: 10000,
                    start: today(),
                    end: addMonths(today(), 11),
                    frequency: "monthly",
                  },
                ]);
                A("");
                S(false);
              }}
            >
              <Plus size={16} /> Add
            </button>
          </div>
          {rules.map((r, i) => (
            <article className="rule" key={r.id}>
              <div className="row">
                <h3>{charities.find((c) => c.ein === r.ein)?.name}</h3>
                <button
                  className="iconbtn"
                  aria-label="Remove recipient"
                  onClick={() => {
                    R(rules.filter((_, j) => j !== i));
                    S(false);
                  }}
                >
                  <X size={16} />
                </button>
              </div>
              <label className="locklabel">
                <input
                  type="checkbox"
                  checked={locked.includes(r.id)}
                  onChange={(e) =>
                    L(
                      e.target.checked
                        ? [...locked, r.id]
                        : locked.filter((id) => id !== r.id),
                    )
                  }
                />{" "}
                Lock amount during distribution
              </label>
              <div className="fieldgrid">
                <label>
                  Amount per grant ($)
                  <input
                    type="number"
                    min=".01"
                    step=".01"
                    value={r.cents / 100}
                    onChange={(e) =>
                      change(i, { cents: Math.round(+e.target.value * 100) })
                    }
                  />
                </label>
                <label>
                  Frequency
                  <select
                    value={r.frequency}
                    onChange={(e) =>
                      change(i, { frequency: e.target.value as Frequency })
                    }
                  >
                    {["once", "monthly", "quarterly", "annual"].map((f) => (
                      <option key={f}>{f}</option>
                    ))}
                  </select>
                </label>
                <label>
                  Start
                  <input
                    type="date"
                    value={r.start}
                    onChange={(e) => change(i, { start: e.target.value })}
                  />
                </label>
                <label>
                  End
                  <input
                    type="date"
                    value={r.end}
                    onChange={(e) => change(i, { end: e.target.value })}
                  />
                </label>
              </div>
            </article>
          ))}
          <div className="actions">
            <button className="secondary" onClick={distribute}>
              Distribute goal
            </button>
            <button
              className="secondary"
              onClick={() => {
                localStorage.setItem("grant-out-draft", JSON.stringify(rules));
                Msg("Draft saved on this device.");
              }}
            >
              Save draft
            </button>
            <button
              className="secondary"
              onClick={() => {
                Alt(rules.map((r) => ({ ...r })));
                Msg("Alternative captured for comparison.");
              }}
            >
              Capture alternative
            </button>
            <button
              className="secondary"
              onClick={() => {
                if (rules.length) {
                  const avg = allocate(
                    rules.reduce((a, r) => a + r.cents, 0),
                    rules.map(() => 1),
                  );
                  R(rules.map((r, i) => ({ ...r, cents: avg[i] })));
                  S(false);
                }
              }}
            >
              Equalize amounts
            </button>
            <button
              onClick={() => {
                try {
                  setRules(rules);
                  localStorage.removeItem("grant-out-draft");
                  E("");
                  S(true);
                } catch (e) {
                  E((e as Error).message);
                }
              }}
            >
              Activate plan
            </button>
          </div>
          <p role="status">{saved ? "Plan activated." : message}</p>
          {alternative && (
            <div className="rule">
              <h3>Alternative comparison</h3>
              <p>
                Captured total{" "}
                {money(generate(alternative).reduce((a, g) => a + g.cents, 0))}{" "}
                · Current total {money(total)}
              </p>
              <button
                className="secondary"
                onClick={() => {
                  R(alternative);
                  Alt(rules);
                  S(false);
                }}
              >
                Swap plans
              </button>
            </div>
          )}
          <p role="alert">{err}</p>
        </section>
        <aside className="panel">
          <h2>Plan summary</h2>
          <dl>
            <dt>Reported balance</dt>
            <dd>{money(s.balance)}</dd>
            <dt>Proposed total</dt>
            <dd>{money(total)}</dd>
            <dt>Reserve</dt>
            <dd>{money(s.reserve)}</dd>
            <dt>Available after proposal</dt>
            <dd>{money(s.balance - s.reserve - total)}</dd>
          </dl>
          {total + s.reserve > s.balance && (
            <p role="alert">Planning shortfall. Reduce allocations.</p>
          )}
          <h3>Schedule preview</h3>
          {[...new Set(preview.map((g) => g.date.slice(0, 7)))].map((m) => (
            <div className="legend" key={m}>
              {m}
              <b>
                {money(
                  preview
                    .filter((g) => g.date.startsWith(m))
                    .reduce((a, g) => a + g.cents, 0),
                )}
              </b>
            </div>
          ))}
        </aside>
      </div>
    </>
  );
}
function Calendar({ history = false }: { history?: boolean }) {
  const s = useStore(),
    [view, V] = useState("Agenda"),
    [month, M] = useState(today().slice(0, 7)),
    [status, T] = useState(""),
    [selected, S] = useState(""),
    [date, D] = useState(""),
    [note, N] = useState(""),
    [error, E] = useState("");
  const grant = s.grants.find((g) => g.id === selected),
    c = charities.find((c) => c.ein === grant?.ein);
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
          <input
            type="month"
            value={month}
            onChange={(e) => M(e.target.value)}
          />
        </label>
        <label>
          Status
          <select value={status} onChange={(e) => T(e.target.value)}>
            <option value="">All statuses</option>
            {statuses.map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </label>
        <button className="secondary" onClick={() => exportFile("ics")}>
          Export ICS
        </button>
        <button className="secondary" onClick={() => exportFile("csv")}>
          Export CSV
        </button>
      </div>
      {grant && (
        <section className="panel formpanel">
          <div className="row">
            <h2>Review recommendation</h2>
            <button
              className="iconbtn"
              onClick={() => S("")}
              aria-label="Close review"
            >
              <X />
            </button>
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
            Evidence: Additional verification needed. Check the IRS record and
            your sponsor’s requirements.
          </p>
          <div className="actions">
            <button
              onClick={() => {
                const url = sponsors[s.sponsor];
                if (url) window.open(url, "_blank", "noopener,noreferrer");
                else E("Choose a sponsor in settings first.");
              }}
            >
              Open sponsor website <ExternalLink size={15} />
            </button>
            <button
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
            </button>
          </div>
          <label>
            Reported status
            <select
              value={grant.status}
              onChange={(e) => patch({ status: e.target.value as Status })}
            >
              {statuses.map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </label>
          <label>
            Scheduled date
            <input
              type="date"
              value={date || grant.date}
              onChange={(e) => D(e.target.value)}
            />
          </label>
          <label>
            Notes
            <input
              value={note}
              onChange={(e) => N(e.target.value)}
              placeholder={grant.notes || "Optional"}
            />
          </label>
          <button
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
              patch({ date: date || grant.date, notes: note || grant.notes });
              S("");
              E("");
              D("");
              N("");
            }}
          >
            Save record
          </button>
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
              <button
                className="secondary"
                onClick={() => {
                  S(g.id);
                  D("");
                  N("");
                  E("");
                  window.scrollTo(0, 0);
                }}
              >
                Review
              </button>
            </div>
          ))
        ) : (
          <p>No records in this view.</p>
        )}
      </section>
    </>
  );
}
function exportFile(kind: "csv" | "ics" | "json" | "print") {
  const s = get();
  const rows = s.grants.map((g) => {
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
      ...s.grants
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
function Impact() {
  const s = useStore(),
    reported = s.grants.filter((g) => g.status === "disbursed");
  return (
    <>
      <Heading
        eyebrow="REPORTED GIVING"
        title="Your giving summary"
        desc="A journal of disbursements you have reported."
      />
      <div className="metrics">
        <div className="metric">
          <span>Reported giving</span>
          <strong>{money(reported.reduce((a, g) => a + g.cents, 0))}</strong>
        </div>
        <div className="metric">
          <span>Reported recipients</span>
          <strong>{new Set(reported.map((g) => g.ein)).size}</strong>
        </div>
      </div>
      <section className="panel">
        <h2>Reported activity</h2>
        {reported.length ? (
          reported.map((g) => (
            <div className="listrow" key={g.id}>
              <span>{g.date}</span>
              <strong className="grow">
                {charities.find((c) => c.ein === g.ein)?.name}
              </strong>
              {money(g.cents)}
            </div>
          ))
        ) : (
          <p>
            No disbursements reported yet. Record outcomes from the calendar.
          </p>
        )}
        <Link to="/calendar" className="textlink">
          Open calendar <ArrowRight size={16} />
        </Link>
      </section>
    </>
  );
}
function Reminders() {
  const s = useStore(),
    [days, D] = useState(3);
  const due = s.grants.filter(
    (g) =>
      g.status === "planned" &&
      g.date <=
        new Date(Date.now() + days * 86400000).toISOString().slice(0, 10) &&
      s.notifications[g.id] !== "dismissed" &&
      (!s.notifications[g.id] || s.notifications[g.id] <= today()),
  );
  return (
    <>
      <Heading
        eyebrow="NOTIFICATION CENTER"
        title="Upcoming reminders"
        desc="Guest reminders appear while you have the workspace open."
      />
      <section className="panel">
        <label>
          Show reminders in advance
          <select value={days} onChange={(e) => D(+e.target.value)}>
            {[0, 1, 3, 7, 14, 30].map((n) => (
              <option key={n} value={n}>
                {n} days
              </option>
            ))}
          </select>
        </label>
        {due.length ? (
          due.map((g) => (
            <div className="listrow" key={g.id}>
              <div className="grow">
                <strong>{charities.find((c) => c.ein === g.ein)?.name}</strong>
                <small>
                  {g.date} · {money(g.cents)}
                </small>
              </div>
              <button
                className="secondary"
                onClick={() =>
                  update({
                    notifications: {
                      ...s.notifications,
                      [g.id]:
                        addMonths(today(), 0) === today()
                          ? new Date(Date.now() + 86400000)
                              .toISOString()
                              .slice(0, 10)
                          : today(),
                    },
                  })
                }
              >
                Snooze
              </button>
              <button
                className="secondary"
                onClick={() =>
                  update({
                    notifications: { ...s.notifications, [g.id]: "dismissed" },
                  })
                }
              >
                Dismiss
              </button>
            </div>
          ))
        ) : (
          <p>No reminders in this window.</p>
        )}
        <Link to="/calendar">Review calendar</Link>
      </section>
    </>
  );
}
function SettingsPage() {
  const s = useStore(),
    [b, B] = useState(String(s.balance / 100)),
    [d, D] = useState(s.asOf),
    [r, R] = useState(String(s.reserve / 100)),
    [err, E] = useState("");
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
          <input
            type="number"
            min="0"
            value={b}
            onChange={(e) => B(e.target.value)}
          />
        </label>
        <label>
          Balance as of
          <input type="date" value={d} onChange={(e) => D(e.target.value)} />
        </label>
        <label>
          Reserve (USD)
          <input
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
        <button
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
        </button>
        <p role="status">{err}</p>
      </section>
      <AccountPanel />
      <section className="panel">
        <h2>Workspace data</h2>
        <div className="actions">
          <button className="secondary" onClick={() => exportFile("json")}>
            Export personal data
          </button>
          <button className="secondary" onClick={() => exportFile("csv")}>
            Export CSV
          </button>
          <button className="secondary" onClick={() => exportFile("ics")}>
            Export calendar
          </button>
          <button className="secondary" onClick={() => exportFile("print")}>
            Print plan
          </button>
          <button
            className="secondary"
            onClick={() => {
              if (confirm("Replace all local records with the demo?")) reset();
            }}
          >
            <RotateCcw size={16} /> Reset demo
          </button>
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
      const v = await request(
        "/api/auth/" + (up ? "sign-up/email" : "sign-in/email"),
        { email, password, ...(up ? { name } : {}) },
      );
      U(v.user.email);
      P("");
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
            <button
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
            </button>
            <button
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
            </button>
            <button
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
            </button>
            <button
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
            </button>
          </div>
        </>
      ) : (
        <>
          <label>
            Name for new account
            <input
              value={name}
              onChange={(e) => N(e.target.value)}
              autoComplete="name"
            />
          </label>
          <label>
            Email
            <input
              type="email"
              value={email}
              onChange={(e) => F(e.target.value)}
              autoComplete="email"
            />
          </label>
          <label>
            Password
            <input
              type="password"
              value={password}
              onChange={(e) => P(e.target.value)}
              autoComplete="current-password"
            />
          </label>
          <div className="actions">
            <button onClick={() => void sign(false)}>Sign in</button>
            <button className="secondary" onClick={() => void sign(true)}>
              Create account
            </button>
          </div>
        </>
      )}
      <p role="status">{message}</p>
    </section>
  );
}
function Sources() {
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
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/*" element={<Shell />} />
    </Routes>
  );
}
createRoot(document.getElementById("root")!).render(
  <QueryClientProvider client={client}>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </QueryClientProvider>,
);
