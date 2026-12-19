# Architecture

The React application runs a local workspace and persists it in localStorage. Optional account synchronization uploads or loads a validated workspace through the Worker. Revision checks prevent overwriting changes made on another device.

The Hono Worker provides public directory endpoints and authenticated workspace operations. Better Auth uses a D1-backed Drizzle adapter. D1 migrations define authentication, planning, import, notification, and audit tables. The current workspace API stores the synchronized document in the workspaces table. D1 triggers project workspace writes into normalized account, balance snapshot, plan, rule, occurrence, status-event and saved-charity tables in the same transaction. Reported records are protected from accidental removal. The workspace document remains the synchronization format.

Directory imports stream CSV into SQL batches on the operator's machine. A snapshot pointer changes only after staging completes. The directory view reads the active snapshot or the seed table. Cron runs hourly to create idempotent in-app notifications for uploaded workspaces and optionally deliver opt-in email reminders. It uses a persistent cursor to bound workspace processing.

Static assets and API share a Worker deployment. The Vite development server proxies API requests to a local Wrangler runtime.
