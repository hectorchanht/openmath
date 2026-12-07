# OpenMath

Make Math Stupid Again.

Live: https://openmath.dawnstudio.app/

Status: Four exhibits live — the Mandelbrot explorer (whole set on open; drag, pinch, scroll or tap to zoom), Julia sets (long-press any point, or "Julia here" at the centre cross, to open the Julia set of that c), "One rule, repeated": the Sierpinski triangle and the Koch snowflake, and nature's fractals: a branching tree (bend + shrink knobs, presets for broccoli, lightning, river delta) and Barnsley's fern — all step 0 → n with a slider / "One more step", zoomable to show self-similarity. Next: the depth ladder — each toy's maths, one rung deeper.

Source: founding idea file in Dawn's records (2026-11-21).

## Files
- `index.html` — the page (EN / 繁中). STATUS lives here and is updated in the same change as any work that lands.
- `mandel.js` — explorer core for both exhibits: z → z² + c (Mandelbrot: z starts at 0, c = pixel; Julia: c fixed, z = pixel), view maths, URL state, canvas renderer. No build, no dependencies.
- `rule.js` — "One rule, repeated": Sierpinski (cut the middle triangle out, repeat), Koch (bump on the middle third of every edge, repeat), the branching tree (every branch grows two children turned ±a, r times as long) and Barnsley's fern (four affine rules, one seeded dot). Reuses `mandel.js` view maths (`viewMaths`), gestures (`bindGestures`) and the shared URL (`mergeSearch`); owns URL keys `f, n, ta, tr, fx, fy, fz` (`f` = `s | k | t | b`; `ta`/`tr` only for the tree, only when not 25° / 0.7).
- `test.js` — `node test.js`. Must pass before any deploy (CI runs it on every push).

## Rules the tests enforce
- The whole set fits on open at any width, with no stretch (same units across and down).
- Zoom keeps the point under the finger / cursor still; zoom stops at 10¹² where 64-bit numbers run out.
- URL = state: `?x=&y=&z=` round-trips to the same pixels; Julia adds `?j=1&cx=&cy=` (c kept exact); bad values fall back to the whole set.
- Julia escape matches brute force; c inside the Mandelbrot set ⇔ z = 0 stays bounded in its Julia set (connected); the whole Julia set (|z| ≤ 2) fits on open.
- The escape test matches brute-force z → z² + c.
- Sierpinski step n: 3ⁿ triangles, area (3/4)ⁿ of the start. Koch step n: 3·4ⁿ edges, perimeter (4/3)ⁿ × start, area 8/5 − 3/5·(4/9)ⁿ → 8/5 of the start triangle; both shapes fit on open, no stretch.
- Tree step n: 2ⁿ⁺¹ − 1 branches; level k has 2ᵏ branches each rᵏ long; total length = 1 + 2r + … + (2r)ⁿ; each child grows from its parent's tip turned exactly ±a; each side branch is the whole tree one step smaller; the whole tree fits on open for every preset, no stretch.
- Fern step n: 10·4ⁿ dots, every one inside −2.1820 < x < 2.6558, 0 ≤ y < 9.9983; step n is the start of step n+1; the "smaller fern" rule maps the fern onto itself.
- One URL, several exhibits: each owns its keys (`x,y,z,j,cx,cy` vs `f,n,ta,tr,fx,fy,fz`) and rewrites only those; `?f=k&n=5` round-trips, bad values fall back to the default.
- STATUS (EN + 繁中) names what has actually shipped.
