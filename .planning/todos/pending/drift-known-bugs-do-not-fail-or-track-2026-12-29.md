# Known bugs are only a console line: the suite reports 0 failed

Severity: medium. Source: `.planning/audits/drift-2026-12-29.md` D13, checked at `1f7d9b5`.

## Evidence
`known()` at `test.js:9825` and `10088` prints `KNOWN BUG` and counts nothing, so the run ends `9576 passed, 0 failed` with seven broken checks. Neither README mentions them and the repo had no todo for them before this audit. A bug that is fixed also goes unnoticed: `known()` then passes as an ordinary check.

## Do
Count known bugs in the final line, and fail when one starts to pass so that its marker is removed.
