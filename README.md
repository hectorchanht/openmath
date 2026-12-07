# OpenMath

Make Math Stupid Again.

Live: https://openmath.dawnstudio.app/

Status: Three exhibits live — the Mandelbrot explorer (whole set on open; drag, pinch, scroll or tap to zoom), Julia sets (long-press any point, or "Julia here" at the centre cross, to open the Julia set of that c), and "One rule, repeated": the Sierpinski triangle and the Koch snowflake, step 0 → n with a slider / "One more step", zoomable to show self-similarity. Next: nature's fractals.

Source: founding idea file in Dawn's records (2026-11-21).

## Files
- `index.html` — the page (EN / 繁中). STATUS lives here and is updated in the same change as any work that lands.
- `mandel.js` — explorer core for both exhibits: z → z² + c (Mandelbrot: z starts at 0, c = pixel; Julia: c fixed, z = pixel), view maths, URL state, canvas renderer. No build, no dependencies.
- `rule.js` — "One rule, repeated": Sierpinski (cut the middle triangle out, repeat) and Koch (bump on the middle third of every edge, repeat) as vector shapes. Reuses `mandel.js` view maths (`viewMaths`), gestures (`bindGestures`) and the shared URL (`mergeSearch`); owns URL keys `f, n, fx, fy, fz`.
- `test.js` — `node test.js`. Must pass before any deploy (CI runs it on every push).

## Rules the tests enforce
- The whole set fits on open at any width, with no stretch (same units across and down).
- Zoom keeps the point under the finger / cursor still; zoom stops at 10¹² where 64-bit numbers run out.
- URL = state: `?x=&y=&z=` round-trips to the same pixels; Julia adds `?j=1&cx=&cy=` (c kept exact); bad values fall back to the whole set.
- Julia escape matches brute force; c inside the Mandelbrot set ⇔ z = 0 stays bounded in its Julia set (connected); the whole Julia set (|z| ≤ 2) fits on open.
- The escape test matches brute-force z → z² + c.
- Sierpinski step n: 3ⁿ triangles, area (3/4)ⁿ of the start. Koch step n: 3·4ⁿ edges, perimeter (4/3)ⁿ × start, area 8/5 − 3/5·(4/9)ⁿ → 8/5 of the start triangle; both shapes fit on open, no stretch.
- One URL, several exhibits: each owns its keys (`x,y,z,j,cx,cy` vs `f,n,fx,fy,fz`) and rewrites only those; `?f=k&n=5` round-trips, bad values fall back to the default.
- STATUS (EN + 繁中) names what has actually shipped.
