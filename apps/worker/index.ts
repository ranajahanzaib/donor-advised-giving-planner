import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { drizzle } from "drizzle-orm/d1";
import { Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import { secureHeaders } from "hono/secure-headers";
import { charities, discover } from "../../packages/charity-matcher";
import {
  evidenceStatus,
  type Evidence,
  type EvidenceKind,
  type EvidenceRecord,
} from "../../packages/charity-matcher/evidence";
import { authSchema } from "../../packages/database/schema";
import { remindersDue } from "../../packages/domain/reminders";
import { sponsors } from "../../packages/domain/sponsors";
import { generate, reconcile } from "../../packages/grant-engine";
import { planSchema, workspaceSchema } from "../../packages/validation";
import { openapi } from "./openapi";
type Env = {
  DB: D1Database;
  ASSETS: Fetcher;
  AUTH_SECRET: string;
  AUTH_URL: string;
  RESEND_API_KEY?: string;
  EMAIL_FROM?: string;
};
async function sendEmail(
  env: Env,
  to: string,
  subject: string,
  text: string,
  key: string,
) {
  if (!env.RESEND_API_KEY || !env.EMAIL_FROM)
    throw Error("Email is not configured");
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: "Bearer " + env.RESEND_API_KEY,
      "Content-Type": "application/json",
      "Idempotency-Key": key,
    },
    body: JSON.stringify({ from: env.EMAIL_FROM, to: [to], subject, text }),
  });
  if (!response.ok) throw Error("Email provider rejected request");
}
function auth(env: Env) {
  const emailConfigured = Boolean(env.RESEND_API_KEY && env.EMAIL_FROM);
  return betterAuth({
    database: drizzleAdapter(drizzle(env.DB, { schema: authSchema }), {
      provider: "sqlite",
      schema: authSchema,
    }),
    secret: env.AUTH_SECRET,
    baseURL: env.AUTH_URL,
    emailAndPassword: {
      enabled: true,
      requireEmailVerification: emailConfigured,
    },
    ...(emailConfigured
      ? {
          emailVerification: {
            sendOnSignUp: true,
            sendOnSignIn: true,
            sendVerificationEmail: async ({
              user,
              url,
            }: {
              user: { email: string };
              url: string;
            }) => {
              await sendEmail(
                env,
                user.email,
                "Verify your Grant-Out Club account",
                "Confirm your email address: " + url,
                "verify/" + crypto.randomUUID(),
              );
            },
          },
        }
      : {}),
    session: { cookieCache: { enabled: false } },
    trustedOrigins: [
      env.AUTH_URL,
      ...(env.AUTH_URL.startsWith("http://localhost")
        ? Array.from({ length: 12 }, (_, i) => "http://localhost:" + (3000 + i))
        : []),
    ],
  });
}
const app = new Hono<{ Bindings: Env; Variables: { userId: string } }>();
app.use(
  "*",
  secureHeaders({
    contentSecurityPolicy: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", "data:"],
      connectSrc: ["'self'"],
      frameAncestors: ["'none'"],
    },
  }),
);
app.use("/api/*", bodyLimit({ maxSize: 2000000 }));
app.use("/api/*", async (c, next) => {
  const origin = c.req.header("Origin");
  if (
    !["GET", "HEAD", "OPTIONS"].includes(c.req.method) &&
    origin &&
    origin !== new URL(c.req.url).origin &&
    !(
      c.env.AUTH_URL?.startsWith("http://localhost") &&
      /^http:\/\/localhost:30\d\d$/.test(origin)
    )
  )
    return c.json({ error: "Invalid origin" }, 403);
  if (c.env.DB) {
    const minute = Math.floor(Date.now() / 60000);
    const raw = (c.req.header("CF-Connecting-IP") || "local") + ":" + minute;
    const hash = await crypto.subtle.digest(
      "SHA-256",
      new TextEncoder().encode(raw),
    );
    const bucket = Array.from(new Uint8Array(hash), (b) =>
      b.toString(16).padStart(2, "0"),
    ).join("");
    const row = await c.env.DB.prepare(
      "INSERT INTO rate_limits(bucket,count,expires) VALUES(?,1,?) ON CONFLICT(bucket) DO UPDATE SET count=count+1 RETURNING count",
    )
      .bind(bucket, (minute + 2) * 60)
      .first<{ count: number }>();
    if ((row?.count || 0) > 120)
      return c.json({ error: "Too many requests" }, 429);
  }
  await next();
});

app.all("/api/auth/*", (c) => {
  if (!c.env.AUTH_SECRET || c.env.AUTH_SECRET.length < 32 || !c.env.AUTH_URL)
    return c.json({ error: "Authentication is not configured" }, 503);
  return auth(c.env).handler(c.req.raw);
});
type CharityRow = {
  ein: string;
  name: string;
  city: string;
  state: string;
  cause: string;
  revenue: number | null;
  assets: number | null;
  tax_period: string;
  source: string;
  retrieved: string;
};
async function evidenceFor(
  db: D1Database,
  eins: string[],
): Promise<Map<string, Evidence>> {
  const result = new Map<string, Evidence>();
  if (!eins.length) return result;
  const rows = await db
    .prepare(
      `SELECT r.ein,a.kind,r.code,r.effective_date,r.posting_date,r.reinstatement_date,s.source,s.imported_at
 FROM evidence_records r JOIN active_evidence a ON a.run_id=r.run_id JOIN evidence_runs s ON s.id=r.run_id
 WHERE r.ein IN (${eins.map(() => "?").join(",")})`,
    )
    .bind(...eins)
    .all<EvidenceRecord & { ein: string; kind: EvidenceKind }>();
  for (const row of rows.results) {
    const entry = result.get(row.ein) || { pub78: null, revocation: null };
    const {
      code,
      effective_date,
      posting_date,
      reinstatement_date,
      source,
      imported_at,
    } = row;
    entry[row.kind] = {
      code,
      effective_date,
      posting_date,
      reinstatement_date,
      source,
      imported_at,
    };
    result.set(row.ein, entry);
  }
  return result;
}
type FinancialRow = {
  ein: string;
  tax_year: string;
  revenue: number | null;
  expenses: number | null;
  assets: number | null;
  source: string;
  imported_at: string;
};
async function financialsFor(db: D1Database, eins: string[]) {
  const result = new Map<string, FinancialRow>();
  if (!eins.length) return result;
  const rows = await db
    .prepare(
      "SELECT * FROM charity_financials WHERE ein IN (" +
        eins.map(() => "?").join(",") +
        ") ORDER BY tax_year DESC,imported_at DESC,filing_id DESC",
    )
    .bind(...eins)
    .all<FinancialRow>();
  for (const row of rows.results)
    if (!result.has(row.ein)) result.set(row.ein, row);
  return result;
}
const mapCharity = (r: CharityRow, e?: Evidence, f?: FinancialRow) => ({
  ...r,
  year: r.tax_period,
  evidence: e ? evidenceStatus(e) : "Additional verification needed",
  ...(e ? { evidenceDetails: e } : {}),
  ...(f
    ? {
        financialDetails: {
          year: f.tax_year,
          revenue: f.revenue,
          expenses: f.expenses,
          assets: f.assets,
          source: f.source,
          importedAt: f.imported_at,
        },
      }
    : {}),
});
app.get("/api/v1/charities", async (c) => {
  const q = c.req.query(),
    limit = Math.min(100, Math.max(1, Number(q.limit) || 20)),
    offset = Math.max(0, Number(q.offset) || 0);
  const db = c.env.DB;
  if (!db) {
    const list = discover(q.q || "", q.cause || "", q.state || "");
    return c.json({
      total: list.length,
      items: list.slice(offset, offset + limit),
    });
  }
  const clauses = [
    "(?='' OR name LIKE ? OR ein LIKE ? OR city LIKE ?)",
    "(?='' OR cause=?)",
    "(?='' OR state=?)",
  ];
  const term = "%" + (q.q || "") + "%",
    state = (q.state || "").toUpperCase(),
    cause = q.cause || "";
  const args: (string | number)[] = [
    q.q || "",
    term,
    term,
    term,
    cause,
    cause,
    state,
    state,
  ];
  if (q.city) {
    clauses.push("city LIKE ?");
    args.push("%" + q.city + "%");
  }
  for (const [key, op] of [
    ["minRevenue", ">="],
    ["maxRevenue", "<="],
  ] as const) {
    if (q[key] !== undefined && q[key] !== "") {
      const n = Number(q[key]);
      if (!Number.isFinite(n) || n < 0)
        return c.json({ error: "Invalid revenue filter" }, 400);
      clauses.push("revenue " + op + " ?");
      args.push(n);
    }
  }
  if (q.financial === "available") clauses.push("revenue IS NOT NULL");
  if (q.financial === "missing") clauses.push("revenue IS NULL");
  const exists = (kind: string) =>
    "EXISTS(SELECT 1 FROM evidence_records er JOIN active_evidence ae ON ae.run_id=er.run_id WHERE er.ein=directory_charities.ein AND ae.kind='" +
    kind +
    "')";
  if (q.evidence === "revocation") clauses.push(exists("revocation"));
  if (q.evidence === "supporting")
    clauses.push(exists("pub78") + " AND NOT " + exists("revocation"));
  if (q.evidence === "review")
    clauses.push("NOT " + exists("pub78") + " AND NOT " + exists("revocation"));
  const where = " WHERE " + clauses.join(" AND ");
  const count = await db
    .prepare("SELECT COUNT(*) AS total FROM directory_charities" + where)
    .bind(...args)
    .first<{ total: number }>();
  if (
    !count?.total &&
    !q.q &&
    !q.cause &&
    !q.state &&
    !q.city &&
    !q.financial &&
    !q.evidence &&
    !q.minRevenue &&
    !q.maxRevenue
  ) {
    const list = discover("", "", "");
    return c.json({
      total: list.length,
      items: list.slice(offset, offset + limit),
    });
  }
  const total = count?.total || 0;
  const start = total
    ? (offset + Math.max(0, Math.floor(Number(q.rotation) || 0))) % total
    : 0;
  const select = (n: number, off: number) =>
    db
      .prepare(
        "SELECT * FROM directory_charities" +
          where +
          " ORDER BY name,ein LIMIT ? OFFSET ?",
      )
      .bind(...args, n, off)
      .all<CharityRow>();
  const first = await select(limit, start);
  const items = [...first.results];
  if (items.length < Math.min(limit, total) && start > 0) {
    const rest = await select(Math.min(limit, total) - items.length, 0);
    items.push(...rest.results);
  }
  const rows = { results: items };
  const ids = rows.results.map((r) => r.ein);
  const [evidence, financials] = await Promise.all([
    evidenceFor(db, ids),
    financialsFor(db, ids),
  ]);
  return c.json({
    total: count?.total || 0,
    items: rows.results.map((r) =>
      mapCharity(r, evidence.get(r.ein), financials.get(r.ein)),
    ),
  });
});
app.get("/api/v1/charities/:ein", async (c) => {
  const row = c.env.DB
    ? await c.env.DB.prepare("SELECT * FROM directory_charities WHERE ein=?")
        .bind(c.req.param("ein"))
        .first<CharityRow>()
    : null;
  const evidence = c.env.DB
    ? (await evidenceFor(c.env.DB, [c.req.param("ein")])).get(
        c.req.param("ein"),
      )
    : undefined;
  const item = row
    ? mapCharity(
        row,
        evidence,
        (await financialsFor(c.env.DB, [row.ein])).get(row.ein),
      )
    : charities.find((x) => x.ein === c.req.param("ein"));
  return item ? c.json(item) : c.json({ error: "Not found" }, 404);
});
app.get("/api/v1/charities/:ein/evidence", async (c) => {
  const row = c.env.DB
    ? await c.env.DB.prepare("SELECT * FROM directory_charities WHERE ein=?")
        .bind(c.req.param("ein"))
        .first<CharityRow>()
    : null;
  const evidence = c.env.DB
    ? (await evidenceFor(c.env.DB, [c.req.param("ein")])).get(
        c.req.param("ein"),
      )
    : undefined;
  const item = row
    ? mapCharity(
        row,
        evidence,
        (await financialsFor(c.env.DB, [row.ein])).get(row.ein),
      )
    : charities.find((x) => x.ein === c.req.param("ein"));
  return item
    ? c.json({
        status: item.evidence,
        source: item.source,
        retrieved: item.retrieved,
        details: "evidenceDetails" in item ? item.evidenceDetails : null,
      })
    : c.json({ error: "Not found" }, 404);
});
app.get("/api/v1/features", (c) =>
  c.json({ email: Boolean(c.env.RESEND_API_KEY && c.env.EMAIL_FROM) }),
);
app.get("/api/openapi.json", (c) => c.json(openapi));
app.get("/api/v1/sponsors", (c) =>
  c.json(
    Object.entries(sponsors)
      .filter(([, s]) => s.url)
      .map(([name, s]) => ({ name, ...s })),
  ),
);
app.get("/api/v1/data-sources", (c) =>
  c.json([
    {
      source: "IRS EO BMF",
      url: charities[0].source,
      retrieved: charities[0].retrieved,
      coverage: "California sample",
    },
  ]),
);
app.use("/api/v1/*", async (c, next) => {
  if (!c.env.AUTH_SECRET || c.env.AUTH_SECRET.length < 32 || !c.env.AUTH_URL)
    return c.json({ error: "Authentication is not configured" }, 503);
  const session = await auth(c.env).api.getSession({
    headers: c.req.raw.headers,
  });
  if (!session) return c.json({ error: "Authentication required" }, 401);
  c.set("userId", session.user.id);
  await next();
});
app.get("/api/v1/workspace", async (c) => {
  const row = await c.env.DB.prepare(
    "SELECT data,revision FROM workspaces WHERE user_id=?",
  )
    .bind(c.get("userId"))
    .first<{ data: string; revision: number }>();
  return c.json(
    row
      ? { state: JSON.parse(row.data), revision: row.revision }
      : { state: null, revision: 0 },
  );
});
app.put("/api/v1/workspace", async (c) => {
  const parsed = workspaceSchema.safeParse(await c.req.json());
  if (!parsed.success) return c.json({ error: "Invalid workspace" }, 400);
  const revision = Number(c.req.query("revision") || 0),
    id = c.get("userId");
  const now = new Date().toISOString(),
    db = c.env.DB;
  const result =
    revision === 0
      ? await db
          .prepare(
            "INSERT OR IGNORE INTO workspaces(user_id,data,revision,updated_at) VALUES(?,?,1,?)",
          )
          .bind(id, JSON.stringify(parsed.data), now)
          .run()
      : await db
          .prepare(
            "UPDATE workspaces SET data=?,revision=revision+1,updated_at=? WHERE user_id=? AND revision=?",
          )
          .bind(JSON.stringify(parsed.data), now, id, revision)
          .run();
  if (!result.meta.changes)
    return c.json(
      { error: "Workspace changed on another device. Reload before saving." },
      409,
    );
  return c.json({ revision: revision + 1 });
});
app.delete("/api/v1/account", async (c) => {
  await c.env.DB.prepare("DELETE FROM user WHERE id=?")
    .bind(c.get("userId"))
    .run();
  return c.json({ deleted: true });
});
app.get("/api/v1/notifications", async (c) => {
  const r = await c.env.DB.prepare(
    "SELECT * FROM notifications WHERE user_id=? AND dismissed=0 ORDER BY created_at DESC",
  )
    .bind(c.get("userId"))
    .all();
  return c.json(r.results);
});
app.patch("/api/v1/notifications/:id", async (c) => {
  await c.env.DB.prepare(
    "UPDATE notifications SET dismissed=1 WHERE id=? AND user_id=?",
  )
    .bind(c.req.param("id"), c.get("userId"))
    .run();
  return c.json({ ok: true });
});
app.post("/api/v1/plans/preview", async (c) => {
  const p = planSchema.safeParse(await c.req.json());
  if (!p.success) return c.json({ error: "Invalid plan" }, 400);
  try {
    const grants = generate(p.data.rules);
    return c.json({
      grants,
      ...reconcile(p.data.balance, p.data.reserve, grants, p.data.asOf),
    });
  } catch (e) {
    return c.json({ error: (e as Error).message }, 400);
  }
});
type Workspace = ReturnType<typeof workspaceSchema.parse>;
async function readWorkspace(
  db: D1Database,
  id: string,
): Promise<{ state: Workspace; revision: number } | null> {
  const row = await db
    .prepare("SELECT data,revision FROM workspaces WHERE user_id=?")
    .bind(id)
    .first<{ data: string; revision: number }>();
  return row
    ? {
        state: workspaceSchema.parse(JSON.parse(row.data)),
        revision: row.revision,
      }
    : null;
}
async function writeWorkspace(
  db: D1Database,
  id: string,
  state: Workspace,
  revision: number,
) {
  const result = revision
    ? await db
        .prepare(
          "UPDATE workspaces SET data=?,revision=revision+1,updated_at=? WHERE user_id=? AND revision=?",
        )
        .bind(JSON.stringify(state), new Date().toISOString(), id, revision)
        .run()
    : await db
        .prepare(
          "INSERT OR IGNORE INTO workspaces(user_id,data,revision,updated_at) VALUES(?,?,1,?)",
        )
        .bind(id, JSON.stringify(state), new Date().toISOString())
        .run();
  return !!result.meta.changes;
}
app.get("/api/v1/accounts", async (c) => {
  const w = await readWorkspace(c.env.DB, c.get("userId"));
  return c.json(
    w
      ? [
          {
            id: "primary",
            sponsor: w.state.sponsor,
            balance: w.state.balance,
            asOf: w.state.asOf,
          },
        ]
      : [],
  );
});
app.post("/api/v1/accounts", async (c) => {
  const p = workspaceSchema.safeParse(await c.req.json());
  if (!p.success) return c.json({ error: "Provide a valid workspace" }, 400);
  const ok = await writeWorkspace(c.env.DB, c.get("userId"), p.data, 0);
  return ok
    ? c.json({ id: "primary" }, 201)
    : c.json({ error: "Account already exists" }, 409);
});
app.post("/api/v1/accounts/:id/balances", async (c) => {
  if (c.req.param("id") !== "primary")
    return c.json({ error: "Not found" }, 404);
  const w = await readWorkspace(c.env.DB, c.get("userId"));
  if (!w) return c.json({ error: "Not found" }, 404);
  const p = workspaceSchema
    .pick({ balance: true, asOf: true })
    .safeParse(await c.req.json());
  if (!p.success) return c.json({ error: "Invalid balance" }, 400);
  const ok = await writeWorkspace(
    c.env.DB,
    c.get("userId"),
    { ...w.state, ...p.data },
    w.revision,
  );
  return ok ? c.json(p.data) : c.json({ error: "Conflict" }, 409);
});
app.get("/api/v1/plans", async (c) => {
  const w = await readWorkspace(c.env.DB, c.get("userId"));
  return c.json(
    w
      ? { rules: w.state.rules, goal: w.state.goal, reserve: w.state.reserve }
      : null,
  );
});
app.post("/api/v1/plans", async (c) => {
  const w = await readWorkspace(c.env.DB, c.get("userId"));
  if (!w) return c.json({ error: "Create an account first" }, 404);
  const p = planSchema
    .pick({ rules: true, goal: true, reserve: true })
    .safeParse(await c.req.json());
  if (!p.success) return c.json({ error: "Invalid plan" }, 400);
  try {
    generate(p.data.rules);
  } catch (e) {
    return c.json({ error: (e as Error).message }, 400);
  }
  const state = { ...w.state, ...p.data };
  return (await writeWorkspace(c.env.DB, c.get("userId"), state, w.revision))
    ? c.json({ id: "primary", status: "draft" }, 201)
    : c.json({ error: "Conflict" }, 409);
});
app.patch("/api/v1/plans/:id", async (c) => {
  if (c.req.param("id") !== "primary")
    return c.json({ error: "Not found" }, 404);
  const w = await readWorkspace(c.env.DB, c.get("userId"));
  if (!w) return c.json({ error: "Not found" }, 404);
  const p = planSchema
    .pick({ rules: true, goal: true, reserve: true })
    .safeParse(await c.req.json());
  if (!p.success) return c.json({ error: "Invalid plan" }, 400);
  try {
    generate(p.data.rules);
  } catch (e) {
    return c.json({ error: (e as Error).message }, 400);
  }
  return (await writeWorkspace(
    c.env.DB,
    c.get("userId"),
    { ...w.state, ...p.data },
    w.revision,
  ))
    ? c.json({ ok: true })
    : c.json({ error: "Conflict" }, 409);
});
app.post("/api/v1/plans/:id/activate", async (c) => {
  if (c.req.param("id") !== "primary")
    return c.json({ error: "Not found" }, 404);
  const w = await readWorkspace(c.env.DB, c.get("userId"));
  if (!w) return c.json({ error: "Not found" }, 404);
  try {
    const generated = generate(w.state.rules);
    const historical = w.state.grants.filter((g) => g.status !== "planned");
    const grants = [
      ...historical,
      ...generated.filter(
        (g) =>
          !historical.some(
            (h) => h.id === g.id || (h.ein === g.ein && h.date === g.date),
          ),
      ),
    ];
    if (
      reconcile(w.state.balance, w.state.reserve, grants, w.state.asOf)
        .shortfall
    )
      return c.json({ error: "Insufficient balance" }, 400);
    return (await writeWorkspace(
      c.env.DB,
      c.get("userId"),
      { ...w.state, grants },
      w.revision,
    ))
      ? c.json({ grants })
      : c.json({ error: "Conflict" }, 409);
  } catch (e) {
    return c.json({ error: (e as Error).message }, 400);
  }
});
app.get("/api/v1/grants", async (c) => {
  const w = await readWorkspace(c.env.DB, c.get("userId"));
  return c.json(w?.state.grants || []);
});
app.get("/api/v1/calendar", async (c) => {
  const w = await readWorkspace(c.env.DB, c.get("userId"));
  return c.json(w?.state.grants || []);
});
app.get("/api/v1/dashboard", async (c) => {
  const w = await readWorkspace(c.env.DB, c.get("userId"));
  return c.json(
    w
      ? {
          balance: w.state.balance,
          asOf: w.state.asOf,
          ...reconcile(
            w.state.balance,
            w.state.reserve,
            w.state.grants,
            w.state.asOf,
          ),
        }
      : null,
  );
});
app.post("/api/v1/grants/:id/events", async (c) => {
  const w = await readWorkspace(c.env.DB, c.get("userId"));
  if (!w) return c.json({ error: "Not found" }, 404);
  const p = workspaceSchema.shape.grants.element
    .pick({ status: true, disbursedOn: true })
    .safeParse(await c.req.json());
  if (!p.success) return c.json({ error: "Invalid status" }, 400);
  if (p.data.status === "disbursed" && !p.data.disbursedOn)
    return c.json({ error: "Reported disbursement date required" }, 400);
  const id = c.req.param("id");
  if (!w.state.grants.some((g) => g.id === id))
    return c.json({ error: "Not found" }, 404);
  const grants = w.state.grants.map((g) =>
    g.id === id ? { ...g, ...p.data } : g,
  );
  return (await writeWorkspace(
    c.env.DB,
    c.get("userId"),
    { ...w.state, grants },
    w.revision,
  ))
    ? c.json({ ok: true })
    : c.json({ error: "Conflict" }, 409);
});
app.patch("/api/v1/grants/:id", async (c) => {
  const w = await readWorkspace(c.env.DB, c.get("userId"));
  if (!w) return c.json({ error: "Not found" }, 404);
  const p = workspaceSchema.shape.grants.element
    .pick({ date: true, notes: true })
    .partial()
    .safeParse(await c.req.json());
  if (!p.success) return c.json({ error: "Invalid update" }, 400);
  const id = c.req.param("id"),
    g = w.state.grants.find((g) => g.id === id);
  if (!g || g.status !== "planned")
    return c.json({ error: "Planned grant not found" }, 404);
  if (
    p.data.date &&
    w.state.grants.some(
      (x) => x.id !== id && x.ein === g.ein && x.date === p.data.date,
    )
  )
    return c.json({ error: "Duplicate date" }, 409);
  const grants = w.state.grants.map((g) =>
    g.id === id ? { ...g, ...p.data } : g,
  );
  return (await writeWorkspace(
    c.env.DB,
    c.get("userId"),
    { ...w.state, grants },
    w.revision,
  ))
    ? c.json({ ok: true })
    : c.json({ error: "Conflict" }, 409);
});
app.get("/api/v1/exports/grants", async (c) => {
  const w = await readWorkspace(c.env.DB, c.get("userId"));
  return c.json({
    label: "User-reported planning records",
    grants: w?.state.grants || [],
  });
});

app.onError((err, c) => {
  console.error("Request failed", err.message);
  return c.json({ error: "Request failed" }, 500);
});
app.all("/api/*", (c) => c.json({ error: "Not found" }, 404));
app.all("*", (c) => c.env.ASSETS.fetch(c.req.raw));
async function reminders(env: Env) {
  await env.DB.prepare("DELETE FROM rate_limits WHERE expires < ?")
    .bind(Math.floor(Date.now() / 1000))
    .run();
  const cursor = await env.DB.prepare(
    "SELECT last_id FROM cron_cursors WHERE name='reminders'",
  ).first<{ last_id: string }>();
  const rows = await env.DB.prepare(
    "SELECT user_id,data FROM workspaces WHERE user_id>? ORDER BY user_id LIMIT 25",
  )
    .bind(cursor?.last_id || "")
    .all<{ user_id: string; data: string }>();
  const last = rows.results.at(-1)?.user_id || "";
  await env.DB.prepare(
    "INSERT INTO cron_cursors(name,last_id) VALUES('reminders',?) ON CONFLICT(name) DO UPDATE SET last_id=excluded.last_id",
  )
    .bind(rows.results.length === 25 ? last : "")
    .run();
  for (const row of rows.results) {
    let data: unknown;
    try {
      data = JSON.parse(row.data);
    } catch {
      continue;
    }
    const parsed = workspaceSchema.safeParse(data);
    if (!parsed.success) continue;
    const evidenceDates: Record<string, string> = {};
    if (parsed.data.selected.length) {
      const records = await env.DB.prepare(
        "SELECT ein,retrieved FROM directory_charities WHERE ein IN (" +
          parsed.data.selected.map(() => "?").join(",") +
          ")",
      )
        .bind(...parsed.data.selected)
        .all<{ ein: string; retrieved: string }>();
      for (const record of records.results)
        evidenceDates[record.ein] = record.retrieved;
    }
    const existing = await env.DB.prepare(
      "SELECT job_id FROM notifications WHERE user_id=?",
    )
      .bind(row.user_id)
      .all<{ job_id: string }>();
    const notified = new Set(existing.results.map((n) => n.job_id));
    for (const reminder of remindersDue(parsed.data, new Date(), evidenceDates)
      .filter((r) => !notified.has(row.user_id + ":" + r.id))
      .slice(0, 10)) {
      const id = row.user_id + ":" + reminder.id;
      await env.DB.batch([
        env.DB.prepare(
          "INSERT OR IGNORE INTO reminder_jobs(id,user_id,due_date,status) VALUES(?,?,?,?)",
        ).bind(id, row.user_id, reminder.date, "done"),
        env.DB.prepare(
          "INSERT OR IGNORE INTO notifications(id,user_id,job_id,created_at,payload,email_status) VALUES(?,?,?,?,?,?)",
        ).bind(
          id,
          row.user_id,
          id,
          new Date().toISOString(),
          JSON.stringify(reminder),
          parsed.data.reminderPreferences?.emailEnabled &&
            env.RESEND_API_KEY &&
            env.EMAIL_FROM
            ? "pending"
            : "off",
        ),
      ]);
    }
  }
  if (env.RESEND_API_KEY && env.EMAIL_FROM) {
    const pending = await env.DB.prepare(
      `SELECT n.id,n.email_attempts,n.email_first_attempt,u.email,u.emailVerified,w.data
   FROM notifications n JOIN user u ON u.id=n.user_id JOIN workspaces w ON w.user_id=n.user_id
   WHERE n.email_status='pending' AND n.email_attempts<3 ORDER BY n.created_at LIMIT 20`,
    ).all<{
      id: string;
      email: string;
      emailVerified: number;
      data: string;
      email_attempts: number;
      email_first_attempt: string | null;
    }>();
    for (const item of pending.results) {
      let enabled = false;
      try {
        const w = workspaceSchema.parse(JSON.parse(item.data));
        enabled =
          !!w.reminderPreferences?.enabled &&
          !!w.reminderPreferences.emailEnabled;
      } catch {
        /* invalid workspace */
      }
      const expired =
        item.email_first_attempt &&
        Date.now() - Date.parse(item.email_first_attempt) > 20 * 3600000;
      if (!enabled || !item.emailVerified || expired) {
        await env.DB.prepare(
          "UPDATE notifications SET email_status='off' WHERE id=?",
        )
          .bind(item.id)
          .run();
        continue;
      }
      const now = new Date().toISOString();
      // Claim an attempt before contacting the provider. Provider idempotency covers retries.
      const claim = await env.DB.prepare(
        "UPDATE notifications SET email_attempts=email_attempts+1,email_first_attempt=COALESCE(email_first_attempt,?) WHERE id=? AND email_status='pending' AND email_attempts=?",
      )
        .bind(now, item.id, item.email_attempts)
        .run();
      if (!claim.meta.changes) continue;
      try {
        const hash = await crypto.subtle.digest(
          "SHA-256",
          new TextEncoder().encode(item.id),
        );
        const key =
          "reminder/" +
          Array.from(new Uint8Array(hash), (b) =>
            b.toString(16).padStart(2, "0"),
          ).join("");
        await sendEmail(
          env,
          item.email,
          "Your giving workspace has a reminder",
          "Review your reminders at " + env.AUTH_URL + "/reminders",
          key,
        );
        await env.DB.prepare(
          "UPDATE notifications SET email_status='sent' WHERE id=?",
        )
          .bind(item.id)
          .run();
      } catch {
        console.error("Reminder email delivery failed");
      }
    }
  }
}
export default {
  fetch: app.fetch,
  scheduled: async (_controller: ScheduledController, env: Env) =>
    reminders(env),
};
