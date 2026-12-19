import { openapi } from "./openapi";
import { sponsors } from "../../packages/domain/sponsors";
import { Hono } from "hono";
import { secureHeaders } from "hono/secure-headers";
import { bodyLimit } from "hono/body-limit";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { drizzle } from "drizzle-orm/d1";
import { authSchema } from "../../packages/database/schema";
import { workspaceSchema, planSchema } from "../../packages/validation";
import { generate, reconcile } from "../../packages/grant-engine";
import { charities, discover } from "../../packages/charity-matcher";
type Env = {
  DB: D1Database;
  ASSETS: Fetcher;
  AUTH_SECRET: string;
  AUTH_URL: string;
};
function auth(env: Env) {
  return betterAuth({
    database: drizzleAdapter(drizzle(env.DB, { schema: authSchema }), {
      provider: "sqlite",
      schema: authSchema,
    }),
    secret: env.AUTH_SECRET,
    baseURL: env.AUTH_URL,
    emailAndPassword: { enabled: true },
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

app.all("/api/auth/*", (c) => auth(c.env).handler(c.req.raw));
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
const mapCharity = (r: CharityRow) => ({
  ...r,
  year: r.tax_period,
  evidence: "Additional verification needed",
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
  const where =
    " WHERE (?='' OR name LIKE ? OR ein LIKE ? OR city LIKE ?) AND (?='' OR cause=?) AND (?='' OR state=?)";
  const term = "%" + (q.q || "") + "%",
    state = (q.state || "").toUpperCase(),
    cause = q.cause || "";
  const args = [q.q || "", term, term, term, cause, cause, state, state];
  const count = await db
    .prepare("SELECT COUNT(*) AS total FROM directory_charities" + where)
    .bind(...args)
    .first<{ total: number }>();
  if (!count?.total && !q.q && !q.cause && !q.state) {
    const list = discover("", "", "");
    return c.json({
      total: list.length,
      items: list.slice(offset, offset + limit),
    });
  }
  const rows = await db
    .prepare(
      "SELECT * FROM directory_charities" +
        where +
        " ORDER BY name,ein LIMIT ? OFFSET ?",
    )
    .bind(...args, limit, offset)
    .all<CharityRow>();
  return c.json({
    total: count?.total || 0,
    items: rows.results.map(mapCharity),
  });
});
app.get("/api/v1/charities/:ein", async (c) => {
  const row = c.env.DB
    ? await c.env.DB.prepare("SELECT * FROM directory_charities WHERE ein=?")
        .bind(c.req.param("ein"))
        .first<CharityRow>()
    : null;
  const item = row
    ? mapCharity(row)
    : charities.find((x) => x.ein === c.req.param("ein"));
  return item ? c.json(item) : c.json({ error: "Not found" }, 404);
});
app.get("/api/v1/charities/:ein/evidence", async (c) => {
  const row = c.env.DB
    ? await c.env.DB.prepare("SELECT * FROM directory_charities WHERE ein=?")
        .bind(c.req.param("ein"))
        .first<CharityRow>()
    : null;
  const item = row
    ? mapCharity(row)
    : charities.find((x) => x.ein === c.req.param("ein"));
  return item
    ? c.json({
        status: item.evidence,
        source: item.source,
        retrieved: item.retrieved,
      })
    : c.json({ error: "Not found" }, 404);
});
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
    .pick({ status: true })
    .safeParse(await c.req.json());
  if (!p.success) return c.json({ error: "Invalid status" }, 400);
  const id = c.req.param("id");
  if (!w.state.grants.some((g) => g.id === id))
    return c.json({ error: "Not found" }, 404);
  const grants = w.state.grants.map((g) =>
    g.id === id ? { ...g, status: p.data.status } : g,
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
  const rows = await env.DB.prepare("SELECT user_id,data FROM workspaces").all<{
    user_id: string;
    data: string;
  }>();
  const day = new Date().toISOString().slice(0, 10),
    limit = new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10);
  for (const row of rows.results) {
    const parsed = workspaceSchema.safeParse(JSON.parse(row.data));
    if (!parsed.success) continue;
    for (const g of parsed.data.grants.filter(
      (g) => g.status === "planned" && g.date <= limit && g.date >= day,
    )) {
      const id = row.user_id + ":" + g.id;
      await env.DB.batch([
        env.DB.prepare(
          "INSERT OR IGNORE INTO reminder_jobs(id,user_id,due_date,status) VALUES(?,?,?,?)",
        ).bind(id, row.user_id, day, "pending"),
        env.DB.prepare(
          "INSERT OR IGNORE INTO notifications(id,user_id,job_id,created_at) VALUES(?,?,?,?)",
        ).bind(id, row.user_id, id, new Date().toISOString()),
        env.DB.prepare(
          "UPDATE reminder_jobs SET status='done' WHERE id=?",
        ).bind(id),
      ]);
    }
  }
}
export default {
  fetch: app.fetch,
  scheduled: async (_controller: ScheduledController, env: Env) =>
    reminders(env),
};
