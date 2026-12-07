# OpenMath

Make Math Stupid Again.

Live: https://openmath.dawnstudio.app/

Status: First exhibit live — the Mandelbrot explorer (whole set on open; drag, pinch, scroll or tap to zoom). Next: Julia sets.

Source: founding idea file in Dawn's records (2026-11-21).

## Files
- `index.html` — the page (EN / 繁中). STATUS lives here and is updated in the same change as any work that lands.
- `mandel.js` — Mandelbrot explorer core: z → z² + c, view maths, URL state, canvas renderer. No build, no dependencies.
- `test.js` — `node test.js`. Must pass before any deploy (CI runs it on every push).

## Rules the tests enforce
- The whole set fits on open at any width, with no stretch (same units across and down).
- Zoom keeps the point under the finger / cursor still; zoom stops at 10¹² where 64-bit numbers run out.
- URL = state: `?x=&y=&z=` round-trips to the same pixels; bad values fall back to the whole set.
- The escape test matches brute-force z → z² + c.
- STATUS (EN + 繁中) names what has actually shipped.
