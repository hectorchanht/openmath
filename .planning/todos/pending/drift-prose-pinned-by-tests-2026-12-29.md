# Tests pin old status text, and one README line holds 146,284 characters

Severity: low. Source: `.planning/audits/drift-2026-12-29.md` D8, checked at `1f7d9b5`.

## Evidence
`test.js` has 1,793 regex tests against the README or STATUS text (`.test(readme` and `.test(st[1]` / `st[2]`); for example `test.js:9780` and `9812`. `README.en.md:9` is one line of 146,284 characters. Any rewording of an old step needs a matching test edit.

## Do
Move the step history to its own file and test facts against the data in `measure/`. Keep wording checks for the newest step only.
