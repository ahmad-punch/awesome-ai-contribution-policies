# Changelog

## 0.2.0 - 2026-11-11

- Publishable npm package: `getPolicy()` and `listPolicies()` as plain ESM with type declarations, no runtime dependencies, Node 20 or later.
- `ai-policy` CLI: prints the policy for the current repo (`upstream` remote first, then `origin`), for `owner/repo` or a remote URL, with `--json` and `--list`. Documented exit codes.
- Lookups fall back to organisation-wide entries (Kubeflow, Linux Foundation) for repos in that organisation.
- `npm run root-links` lists entries that link to a repository home page. 17 of them now point at the policy file, re-read on 2026-11-11.
- Unit and CLI tests with `node:test`; CI runs them on Node 20, 22 and 24 and checks the package contents.
- README demo is now CLI output generated from the data.

## 0.1.0 - 2026-10-28

- First release with 101 entries, all verified on 2026-10-21.
- JSON Schema (2020-12) for entries, plus a validator for duplicates and sort order.
- README generated from data, with per-stance tables and a disclosure cheat-sheet.
- CI for validation and README freshness; weekly source link check.
- Issue forms for new policies and policy changes.
