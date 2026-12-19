# API

Public endpoints under `/api/v1` include:

- GET /charities with q, cause, state, limit, and offset parameters
- GET /charities/:ein and /charities/:ein/evidence
- GET /sponsors and /data-sources

Better Auth handles email/password authentication under `/api/auth`.

Authenticated endpoints include:

- GET, POST /accounts
- POST /accounts/:id/balances with balance in cents and asOf date
- GET, POST /plans
- POST /plans/preview with balance, reserve, goal, asOf and rules
- PATCH /plans/:id and POST /plans/:id/activate
- GET /grants, /calendar, /dashboard
- PATCH /grants/:id with date or notes
- POST /grants/:id/events with status
- GET /notifications and PATCH /notifications/:id
- GET /exports/grants
- GET, PUT /workspace with revision query parameter on writes
- DELETE /account

The current account and plan identifier is `primary`. Requests use JSON. Validation errors return 400, unauthenticated requests 401, conflicts 409, and rate limits 429. Workspace writes require the current revision. See validation schemas in `packages/validation`.

The generated specification is available at `/api/openapi.json`. Directory filters include city, minRevenue, maxRevenue, financial and evidence. The public `/api/v1/features` endpoint reports whether email is configured.
