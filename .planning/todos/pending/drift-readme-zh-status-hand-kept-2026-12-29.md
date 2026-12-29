# The default README's status is kept by hand and nothing checks it

Severity: medium. Source: `.planning/audits/drift-2026-12-29.md` D4, checked at `1f7d9b5`.

## Evidence
`README.md:15` states a date and "第 112 步"; `README.md:24` states the next step. `scripts/status-step.mjs:40-41` updates only `index.html` and `README.en.md`, and the README check in `test.js:8858-8862` looks at language and switcher only. The text is right today; step 113 will make it stale with every check green. The README became the default in `5328f5e`, after the tool was written.

## Do
Have `status-step.mjs` update the step numbers in `README.md`, or have a test compare them with `#statusNew` in `index.html`.
