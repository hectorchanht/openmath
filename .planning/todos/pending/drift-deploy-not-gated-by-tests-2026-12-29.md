# Deploys are not gated by `test.js`, though both READMEs say so

Severity: high. Source: `.planning/audits/drift-2026-12-29.md` D1, checked at `1f7d9b5`.

## Evidence
`README.md:62` (部署前必須通過) and `README.en.md:44` ("Must pass before any deploy"). Cloudflare Pages deploys each push to `main` on its own and `main` has no branch protection (GitHub API: `protected: false`). On `c84b78a` the Pages check completed at 14:17:03Z on 2026-12-21 and `test` failed at 14:25:54Z; on `eac1120` 08:31:09Z and 08:42:03Z on 2026-12-20. Five of the 166 `test` runs on `main` failed: `2b25cdb`, `17acb43`, `76153a7`, `eac1120`, `c84b78a`.

## Do
Either make it true (deploy from a workflow job that needs `test`, or a protected `main` that takes only green commits) or change both sentences to say what happens. D2 decides how much waiting a gate costs.
