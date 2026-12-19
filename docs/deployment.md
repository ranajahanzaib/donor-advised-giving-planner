# Deployment

1. Install dependencies with `pnpm install --frozen-lockfile`.
2. Authenticate with Wrangler using your own Cloudflare account.
3. Run `pnpm exec wrangler d1 create grant-out`.
4. Replace the placeholder database ID in `wrangler.jsonc` with the returned ID. Do not commit production identifiers.
5. Configure AUTH_URL as the public HTTPS origin in your deployment configuration. Set AUTH_SECRET using `pnpm exec wrangler secret put AUTH_SECRET`.
6. Run `pnpm exec wrangler d1 migrations apply grant-out --remote`.
7. Import the desired snapshot with `pnpm data:import <IRS-CSV-URL> --apply-remote` or apply the generated seed SQL remotely.
8. Run `pnpm deploy`.

The hourly Cron Trigger is configured in Wrangler. Email delivery is optional. To enable it, configure a verified sending domain with Resend, set `EMAIL_FROM` to a sender on that domain, and store `RESEND_API_KEY` using `wrangler secret put`. Email-enabled deployments require account email verification. Users must opt into generic reminder emails and upload their preferences. The Worker retries delivery up to three times within the provider's idempotency window. No balances or charity preferences are included in email. Verify the deployed origin, account sign-in, workspace upload, and scheduled notification generation in your own environment.

## Rollback

Use `pnpm exec wrangler deployments list` and `pnpm exec wrangler rollback <version-id>` to roll back Worker code. Database migrations are independent of code rollbacks. Back up D1 before migrations. Directory rollback can restore a previously validated run ID in active_snapshot. Review the target environment before executing remote commands.

The reminder cron processes up to 25 workspaces per invocation using a persistent cursor and up to 10 new notifications per workspace. Increase capacity or move to queues for larger deployments. Run migrations before deploying code that depends on new tables.
