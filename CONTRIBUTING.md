# Contributing

Bug reports, documentation improvements and code contributions are welcome.

## Development

Follow the [local setup instructions](README.md#local-development). Create a branch for your change, make the update and open a pull request describing its purpose.

Run the checks before submitting.

```sh
pnpm typecheck
pnpm lint
pnpm test
pnpm build
pnpm test:e2e
```

Include tests for changes to planning calculations, data imports and account behavior. Keep credentials, donor information and private exports out of issues and pull requests.

## Reporting issues

Include steps to reproduce a bug, the expected behavior and the relevant environment. Report vulnerabilities privately as described in the [security policy](.github/SECURITY.md).
