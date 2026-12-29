# The READMEs leave out the publish, chrome and smoke files, and there is no CLAUDE.md

Severity: low. Source: `.planning/audits/drift-2026-12-29.md` D7, checked at `1f7d9b5`.

## Evidence
`README.md:75` says every script's usage is in `README.en.md`; `scripts/dawn-chrome.mjs` is not mentioned there. Neither README names `dawn-chrome.json`, `dawn-publish.json`, `_routes.json`, `functions/_middleware.js`, `404.html` or `.smoke/`. A new site file missing from `_routes.json` answers 404, and a contributor learns that only from a comment in `functions/_middleware.js`. The repo has no `CLAUDE.md` or `AGENTS.md`, so an agent must find the rules (`status-step.mjs`, the allowlist, the parked series branch) in a 287 KB README.

## Do
Add those files to both file lists and write a short `CLAUDE.md` with the working rules.
