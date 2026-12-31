# Contributing

Thanks for your interest in contributing to sms-kit!

## Ways to Contribute

- Report bugs or request features via GitHub Issues.
- Improve documentation or examples.
- Add provider integrations or improve existing adapters.
- Write tests or improve tooling.

## Development Setup

1. Fork the repository and create a feature branch.
2. Install dependencies:
   ```sh
   bun install
   ```
3. Check, test and build (needs Bun, and Node 22.12+ for tests):
   ```sh
   bun run typecheck
   bun run test
   bun run build
   bun run check:treeshake
   bun run check:docs
   ```

## Adding a Provider

1. Create `src/providers/<id>.ts` exporting an adapter named `<id>`.
   Call the API with `request` (not `fetch`), pass credentials as its third argument so they are redacted, and throw `SmsError` on failures, including ones reported with HTTP 200.
2. Add it to `src/types.ts`, `src/providers/registry.ts` and `src/index.ts`.
3. Add its `exports` and `typesVersions` entries in `package.json`.

## Coding Guidelines

- Keep the public API simple and typed.
- Give every public export and field a JSDoc comment. Its `ts` examples are type-checked.
- Avoid external runtime dependencies.
- Prefer small, focused provider adapters.
- Add or update README examples when adding providers.

## Pull Requests

- Describe the changes and the motivation.
- Link related issues when possible.
- Ensure typecheck, tests and build pass before submitting.

## Security

If you discover a security issue, please report it via a GitHub issue with the
"security" label or contact the maintainer directly.
