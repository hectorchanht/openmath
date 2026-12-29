# The smoke check waits a fixed 90 s, so it can pass on the previous deploy

Severity: low. Source: `.planning/audits/drift-2026-12-29.md` D6, checked at `1f7d9b5`.

## Evidence
`.github/workflows/smoke.yml:22` is `sleep 90`. On `c84b78a` `check-site` completed at 14:16:20Z, 43 s before the Pages check completed (14:17:03Z), so it probably read the old site. `dawn-publish.yml` waits for the live site with `live . --wait=1200`.

## Do
Wait until the live `index.html` equals the pushed one, then check. The workflow is vendored from dawn-test-kit, so fix it there.
