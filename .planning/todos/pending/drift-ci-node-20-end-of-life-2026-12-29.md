# CI tests on Node 20, which is past end of life

Severity: medium. Source: `.planning/audits/drift-2026-12-29.md` D3, checked at `1f7d9b5`.

## Evidence
`.github/workflows/test.yml:10` has `node-version: 20` (end of life April 2026). `.github/workflows/dawn-publish.yml:18` already uses 24.

## Do
Move `test.yml` to 24, check that the suite passes there, and keep one version across the workflows.
