# Grant-Out Club

A private, local-first giving planner for US donor-advised fund holders. Report a balance, explore public charity records, schedule recommendations, and record outcomes yourself.

Grant-Out Club is an independent planning application. DAF sponsors retain control of contributed assets and determine whether recommendations can be approved. The application never moves money, collects sponsor credentials, submits grants, or calculates tax deductions.

![Example giving plan overview](docs/screenshots/overview.png)

## Features

- Guest workspace with local persistence and a resettable example plan.
- Guided setup, recurring schedules, allocation editing, draft saving, and balance reconciliation.
- Searchable IRS EO BMF sample, staged snapshot imports, and optional Publication 78, revocation, and Form 990 imports.
- Calendar, manual grant status records, sponsor handoff, and giving summary.
- CSV, JSON, ICS, and printable views.
- Optional email/password accounts with explicit workspace upload and download.
- In-app reminders, scheduled Worker notification generation, and optional opt-in email delivery.
- Responsive light and dark themes.

## Explore the workspace

The example plan brings the giving schedule and balance into one view. The directory lets you search public charity records before adding recommendations.

![Charity directory search](docs/screenshots/discovery.png)

![Landing page](docs/screenshots/landing.png)

## Local development

Requirements are Node.js 22 or later and pnpm 10.

```sh
pnpm install --frozen-lockfile
pnpm db:migrate
pnpm db:seed
pnpm exec wrangler d1 execute grant-out --local --file=/tmp/grant-out-seed.sql
pnpm dev
```

Open the Vite URL printed in the terminal. The guest experience works without a Worker or external credentials. To enable account sync and the API, copy `.dev.vars.example` to `.dev.vars`, set `AUTH_SECRET` to a value generated with `openssl rand -hex 32`, and run the Worker in a second terminal.

```sh
pnpm exec wrangler dev --port 8787
```

Vite proxies API requests to port 8787. Alternatively, run `pnpm build` followed by Wrangler to serve the built application and API together at port 8787. Local secrets and Wrangler state are ignored by Git.

## Architecture

```text
React workspace ── localStorage
       │ explicit account sync
       ▼
Cloudflare Worker / Hono ── Better Auth
       │                     │
       └──────── D1 ──────────┘
                 │
         staged IRS snapshots
                 │
         scheduled reminders
```

Shared packages contain the planning engine, matching logic, validation, database schema and sponsor directory. The browser uses the same scheduling code as the Worker. See [architecture](docs/architecture.md), [planning](docs/grant-engine.md), [data sources](docs/data-sources.md), [privacy](docs/privacy.md), [API](docs/api.md), and [deployment](docs/deployment.md).

## Checks

```sh
pnpm typecheck
pnpm lint
pnpm test
pnpm build
pnpm exec playwright install chromium
pnpm test:e2e
```

For Worker integration tests, run a migrated local Worker and set `TEST_WORKER_URL=http://localhost:8787 pnpm test:integration`.

Browser tests run against Vite on port 4175 in desktop and mobile Chromium profiles. Set `PLAYWRIGHT_CHROMIUM_PATH` to use an existing Chromium executable.

## Deployment

Create a D1 database, replace the placeholder database ID in `wrangler.jsonc`, set the authentication secret and public URL, apply migrations, and deploy. See [deployment](docs/deployment.md) for commands and rollback guidance.

## Limitations

The bundled directory is a 104-record California sample. Import a current IRS snapshot for broader coverage. EO BMF records alone do not establish current grant eligibility. Publication 78, revocation, and Form 990 imports are optional imports. Financial fields may be missing or stale. The application does not claim sponsor approval.

Guest data remains in browser storage and can be lost when browser data is cleared. Account synchronization is explicit and detects conflicting revisions. Email delivery is optional and requires provider configuration and verified, opted-in accounts. In-app guest reminders require the workspace to be open. Worker reminders are generated for uploaded account workspaces. Production deployments should include security and accessibility reviews.

## License & Custom Work

[![Hire me](https://img.shields.io/badge/Open%20to%20work-work%40withrana.com-brightgreen)](mailto:work@withrana.com) [![LinkedIn](https://img.shields.io/badge/LinkedIn-workwithrana-0A66C2?style=flat&logo=linkedin&logoColor=white)](https://www.linkedin.com/in/workwithrana)
[![Upwork](https://img.shields.io/badge/Upwork-Hire%20Me-14A800?style=flat&logo=upwork&logoColor=white)](https://www.upwork.com/freelancers/~01bbcf6edb91a8df5f)
[![Contra](https://img.shields.io/badge/Contra-Hire%20Me-000000?style=flat)](https://contra.com/ranajahanzaib/)

**License:** MIT, see [LICENSE](LICENSE). Free for personal, academic, and commercial use.

**Author:** Rana Jahanzaib

**Need this built for your stack?** Email me what you’re working on: work@withrana.com
