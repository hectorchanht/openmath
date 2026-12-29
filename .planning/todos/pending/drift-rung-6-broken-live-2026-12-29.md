# Rung 6 of the live ladder is broken, and the suite stays green

Severity: high. Source: `.planning/audits/drift-2026-12-29.md` D11, checked at `1f7d9b5`.

## Evidence
`mandel.js:4869` (rung 6, neighbour pairs) and `mandel.js:4892` (rung 12, ray pairs) both declare `pairNow` in the same mount, so the later one wins and rung 6 reads rung 12's pair. In the test run rung 6 opens on `{"k":1,"n":7}` instead of the bulbs 1/2 and 1/3, and three more of its checks fail (`test.js:10006-10020`). The live `mandel.js` equals the one in `main`, so visitors get this: "Find the biggest between" does nothing. The bug was found on 2026-12-21, per the comment at `test.js:10001`. `README.md:39` still lists the rung as working (級 5–7).

## Do
Rename one of the two functions, then turn the five `known(...)` checks into `check(...)`.
