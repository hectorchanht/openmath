# The CI test run takes 2.7 times as long as two weeks ago, with no time limit

Severity: medium. Source: `.planning/audits/drift-2026-12-29.md` D2, checked at `1f7d9b5`.

## Evidence
GitHub run times on `main`: mean 282 s on 2026-12-15 (11 runs), 605 s on 2026-12-20 (17 runs), 763 s on 2026-12-29 (1 run, `1f7d9b5`). Times vary between runs (413 s on 2026-12-22). `test.js` is one 10,191-line, 1.37 MB file run in one process. `.github/workflows/test.yml` has no `timeout-minutes` (the other two workflows do), and `on: [push, pull_request]` runs it for the branch and again for `main` on the same commit.

## Do
Time the sections first; the cause of the growth was not measured here. Then split independent sections into files that CI runs in parallel, and add `timeout-minutes`.
