import { sponsors as sponsorDirectory } from "../../../packages/domain/sponsors";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, Plus, X } from "lucide-react";
import { useStore, update, today, setRules } from "./state";
import { charities, match } from "../../../packages/charity-matcher";
import {
  money,
  cents,
  allocate,
  addMonths,
  generate,
  Rule,
  Frequency,
} from "../../../packages/grant-engine";
import { Button } from "../../../packages/ui/button";
import { Input } from "../../../packages/ui/input";
import { Heading } from "./Heading";
const sponsors = Object.fromEntries(
  Object.entries(sponsorDirectory).map(([name, s]) => [name, s.url]),
);
export function Onboarding() {
  const s = useStore(),
    navTo = useNavigate();
  const [step, S] = useState(0),
    [balance, B] = useState(String(s.balance / 100)),
    [date, D] = useState(s.asOf),
    [sponsor, F] = useState(s.sponsor),
    [nickname, Nickname] = useState(s.nickname || ""),
    [period, Period] = useState("12"),
    [minimum, Minimum] = useState(String((s.minimumGrant || 0) / 100)),
    [goal, G] = useState(String(s.goal / 100)),
    [mode, Q] = useState("Amount"),
    [interests, I] = useState(s.interests),
    [geo, H] = useState("Nationwide"),
    [location, L] = useState(""),
    [small, Small] = useState(s.preferSmall || false),
    [ceiling, Ceiling] = useState(
      String((s.revenueCeiling || 100000000) / 100),
    ),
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
      if (
        step === 1 &&
        mode !== "Full balance" &&
        (+goal <= 0 || !Number.isFinite(+goal))
      )
        throw Error("Enter a valid goal.");
      if (step === 4 && (+reserve < 0 || +reserve > +balance))
        throw Error("Reserve must fit the balance.");
      if (step < 5) {
        S(step + 1);
        E("");
        return;
      }
      if (
        mode === "Full balance" &&
        (!Number.isInteger(+period) || +period < 1 || +period > 60)
      )
        throw Error("Enter a period from 1 to 60 months.");
      const minimumCents = cents(+minimum);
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
          matches.sort(
            (a, b) =>
              match(
                b,
                interests,
                geo === "Local community" || geo === "Selected city or state"
                  ? location
                  : "",
                small,
                { preferredEins: s.saved, maxRevenue: +ceiling },
              ).score -
                match(
                  a,
                  interests,
                  geo === "Local community" || geo === "Selected city or state"
                    ? location
                    : "",
                  small,
                  { preferredEins: s.saved, maxRevenue: +ceiling },
                ).score ||
              (small ? (a.revenue ?? Infinity) - (b.revenue ?? Infinity) : 0),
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
        count = Math.ceil(
          (mode === "Full balance" ? +period : 12) /
            (freq === "quarterly" ? 3 : 1),
        ),
        interval = freq === "quarterly" ? 3 : 1;
      const rules: Rule[] = picks.flatMap((ein, i) => {
        const base = Math.floor(parts[i] / count),
          remainder = parts[i] % count;
        if (base < Math.max(1, minimumCents))
          throw Error(
            "Goal is too small for the selected minimum grant amount.",
          );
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
        nickname,
        minimumGrant: minimumCents,
        geography:
          geo === "Local community" || geo === "Selected city or state"
            ? location
            : "",
        preferSmall: small,
        revenueCeiling: cents(+ceiling),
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
              Account nickname (optional)
              <Input
                maxLength={100}
                value={nickname}
                onChange={(e) => Nickname(e.target.value)}
              />
            </label>
            <label>
              Reported balance (USD)
              <Input
                type="number"
                min="0"
                value={balance}
                onChange={(e) => B(e.target.value)}
              />
            </label>
            <label>
              Balance as of
              <Input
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
            {mode === "Full balance" && (
              <label>
                Planning period (months)
                <Input
                  type="number"
                  min={1}
                  max={60}
                  value={period}
                  onChange={(e) => Period(e.target.value)}
                />
              </label>
            )}
            {mode !== "Full balance" && (
              <label>
                {mode === "Percentage" ? "Percentage" : "Amount (USD)"}
                <Input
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
                <Input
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
                <Input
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
              <Input
                type="checkbox"
                checked={small}
                onChange={(e) => Small(e.target.checked)}
              />{" "}
              Prefer smaller reported revenue
            </label>
            {small && (
              <label>
                Preferred maximum annual revenue (USD)
                <Input
                  type="number"
                  min={0}
                  value={ceiling}
                  onChange={(e) => Ceiling(e.target.value)}
                />
              </label>
            )}
            <label className="locklabel">
              <Input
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
              Minimum planned grant (USD)
              <Input
                type="number"
                min={0}
                step=".01"
                value={minimum}
                onChange={(e) => Minimum(e.target.value)}
              />
            </label>
            <label>
              Reserve (USD)
              <Input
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
          <Button
            disabled={!step}
            className="secondary"
            onClick={() => {
              S(step - 1);
              E("");
            }}
          >
            Back
          </Button>
          <Button onClick={next}>
            {step === 5 ? "Create plan" : "Continue"} <ArrowRight size={16} />
          </Button>
        </div>
      </section>
    </>
  );
}
export function Planner() {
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
            <Button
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
            </Button>
          </div>
          {rules.map((r, i) => (
            <article className="rule" key={r.id}>
              <div className="row">
                <h3>{charities.find((c) => c.ein === r.ein)?.name}</h3>
                <Button
                  className="iconbtn"
                  aria-label="Remove recipient"
                  onClick={() => {
                    R(rules.filter((_, j) => j !== i));
                    S(false);
                  }}
                >
                  <X size={16} />
                </Button>
              </div>
              <label className="locklabel">
                <Input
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
              <label className="allocation-slider">
                Share of annual goal
                <Input
                  type="range"
                  min={0}
                  max={100}
                  step={1}
                  value={Math.min(
                    100,
                    Math.round(
                      (preview
                        .filter((g) => g.ruleId === r.id)
                        .reduce((n, g) => n + g.cents, 0) /
                        Math.max(s.goal, 1)) *
                        100,
                    ),
                  )}
                  onChange={(e) => {
                    let count = 1;
                    try {
                      count = generate([r]).length || 1;
                    } catch {
                      /* invalid dates */
                    }
                    change(i, {
                      cents: Math.round(
                        (s.goal * +e.target.value) / 100 / count,
                      ),
                    });
                  }}
                />
              </label>
              <div className="fieldgrid">
                <label>
                  Amount per grant ($)
                  <Input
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
                  <Input
                    type="date"
                    value={r.start}
                    onChange={(e) => change(i, { start: e.target.value })}
                  />
                </label>
                <label>
                  End
                  <Input
                    type="date"
                    value={r.end}
                    onChange={(e) => change(i, { end: e.target.value })}
                  />
                </label>
              </div>
            </article>
          ))}
          <div className="actions">
            <Button className="secondary" onClick={distribute}>
              Distribute goal
            </Button>
            <Button
              className="secondary"
              onClick={() => {
                localStorage.setItem("grant-out-draft", JSON.stringify(rules));
                Msg("Draft saved on this device.");
              }}
            >
              Save draft
            </Button>
            <Button
              className="secondary"
              onClick={() => {
                Alt(rules.map((r) => ({ ...r })));
                Msg("Alternative captured for comparison.");
              }}
            >
              Capture alternative
            </Button>
            <Button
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
            </Button>
            <Button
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
            </Button>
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
              <Button
                className="secondary"
                onClick={() => {
                  R(alternative);
                  Alt(rules);
                  S(false);
                }}
              >
                Swap plans
              </Button>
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
