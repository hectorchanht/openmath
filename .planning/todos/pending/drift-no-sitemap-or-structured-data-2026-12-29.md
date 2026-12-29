# No sitemap and no structured data

Severity: low. Source: `.planning/audits/drift-2026-12-29.md` D10, checked at `1f7d9b5`.

## Evidence
`https://openmath.dawnstudio.app/sitemap.xml` answers 404, `https://dawnstudio.app/sitemap.xml` does not list OpenMath, and `index.html` has no JSON-LD. The board's consistency template asks a public page for both. Title, description, canonical URL and social preview are present (`index.html:8-19`, `148`).

## Do
Add a sitemap (and its `_routes.json` entry, or it answers 404) and JSON-LD.
