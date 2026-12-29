# Analytics: an opt-out in another tab is not honoured at session end, and error scrubbing can miss quoted text

Severity: medium. Source: `.planning/audits/drift-2026-12-29.md` D12, checked at `1f7d9b5`.

## Evidence
`test.js:10136-10139`: `endSession` and `flush` do not look at the opt-out, so a tab already open still sends `session_end` after another tab opts out. `test.js:10169-10171`: in the error message `Can't find user 'ann lee'` the apostrophe pairs with the next quote and `ann lee'` is sent. Both were found on 2026-12-28.

## Do
Fix both in the shared hectorchanht/dawn-analytics module, not in this copy, then re-sync the copy here and turn the two `known(...)` checks into `check(...)`.
