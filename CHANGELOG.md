# Changelog

## Unreleased

- Re-verified all 94 entries last checked before 2026-11-23 against their live sources; 41 changed. Among them: SQLite lifted its ban, QEMU relaxed its ban to restricted rules, Godot is recorded as restricted rather than a ban, Node.js now requires disclosure, pydantic accepts only trivial outside fixes, and curl and FastAPI gained policies. Several repositories now limit pull requests to collaborators, including the MCP specification repository.
- Zig cites the strict no-LLM policy in its Code of Conduct instead of a news article.
- Dependencies and CI actions updated.
- Corrected seven entries after re-reading their sources: Gitea, Shaka Player, Gemara, Documenso, OpenHands, Hugging Face Transformers and OpenJDK. Their `source_url` now points at the exact file and `last_verified` is 2026-12-16.
- Gemara is now keyed as `gemaraproj/gemara` (moved from `ossf/gemara`).
- OpenJDK now cites the primary policy page on openjdk.org instead of press coverage.
- The link check reports 401, 403 and 429 responses as "blocked, could not verify" warnings and no longer fails on them. 404, 410, DNS errors and other failures still fail the run.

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
