# Stale repo description, smoke record, and merged branches

Severity: low. Source: `.planning/audits/drift-2026-12-29.md` D9, checked at `1f7d9b5`.

## Evidence
The GitHub description still says "Founding — initialized, first release in preparation"; four exhibits are live. `.smoke/RESULTS.md` dates from 2026-12-10 and nothing updates it. 61 local branches are already merged into `main`, and `.claude/worktrees` holds 203 MB.

## Do
Update the description. Drop `RESULTS.md` or have CI write it. Remove merged worktrees after checking that no live session uses them and none holds uncommitted work; keep the `experiment-*` branches that `README.en.md` cites.
