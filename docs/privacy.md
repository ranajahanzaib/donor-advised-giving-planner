# Privacy

Guest planning information is stored in the browser's localStorage. Clearing browser data removes it. Account upload requires explicit confirmation. Account data is stored in D1 and accessed through authenticated, owner-scoped queries. Account deletion cascades server records.

The app does not collect bank credentials, sponsor passwords, donor tax IDs, or payment information. It does not send preferences to advertising services. Exports can contain sensitive balances and notes. Store them securely.

The Worker uses secure headers, origin checks, session cookies, request size limits, and a D1-backed request rate limit. Configure a strong AUTH_SECRET and HTTPS AUTH_URL in production. Review access controls, password recovery, retention, and operational security before a public launch.

Optional email delivery shares the verified account email address and a generic reminder with Resend after the user opts in. No balance, recipient, or cause data is included in reminder emails. Verification emails contain a single-use account link.
