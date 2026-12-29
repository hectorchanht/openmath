# Duplicate code: first baseline, and three groups worth sharing

Severity: medium. Source: `.planning/audits/drift-2026-12-29.md` D5, checked at `1f7d9b5`.

## Evidence
See the duplicate code section of the audit: 67 clones, 485 duplicated lines. (a) The Chrome DevTools launch and connect code is copied in seven scripts: `canvas-sha.mjs:20`, `final-split.mjs:121`, `ladder-longtasks.mjs:103`, `parser-slice.mjs:27`, `pick-views.mjs:24`, `step-split.mjs:99`, `worker-boot.mjs:51`. (b) The plot frame (clip path, border, grid, axis labels) is repeated across the ladder plots, e.g. `explorer.js:661`, `729`, `795`, `863`, `1191`, `1259`. (c) The same view-fitting code is at `mandel.js:854` and `1238`, and the same ray Newton step at `mandel.js:790` and `2660` (tolerances 1e-14 and 1e-15).

## Do
(a) One shared module in `scripts/`, or the vetted `puppeteer-core` or `chrome-remote-interface`. (b) and (c) One helper each, with the tolerance as a parameter. Leave the escape loops (`mandel.js:128`, `144`) until a benchmark shows that sharing them costs no speed.
