# OpenMath

Make Math Stupid Again.

Live: https://openmath.dawnstudio.app/

Status: Four exhibits live — the Mandelbrot explorer (whole set on open; drag, pinch, scroll or tap to zoom), Julia sets (long-press any point, or "Julia here" at the centre cross, to open the Julia set of that c), "One rule, repeated": the Sierpinski triangle and the Koch snowflake, and nature's fractals: a branching tree (bend + shrink knobs, presets for broccoli, lightning, river delta) and Barnsley's fern — all step 0 → n with a slider / "One more step", zoomable to show self-similarity. The depth ladder's first two rungs are live on every one-rule toy ("Go deeper"): How many? (step → pieces, size of each piece) and How rough? (box-counting dimension drawn live on the shape). The Mandelbrot explorer has its own ladder ("Go deeper" under it): Follow z hop (tap a point, see z → z² + c hop by hop, dots joined on the picture and a hop / z / |z| table; inside it settles into a loop, outside it passes |z| = 2) and Why squaring spins (z, z² and z² + c as arrows from 0: double the angle, square the length, then slide by c) and Count the hops (every colour outside is the hop at which |z| passed 2: the picked point's hop and band on a palette strip; Colour by hops repaints in flat whole-hop bands, so the bands read as contour lines; Julia too). Next: the night side — every dark bulb is a loop length.

Source: founding idea file in Dawn's records (2026-11-21).

## Files
- `index.html` — the page (EN / 繁中). STATUS lives here and is updated in the same change as any work that lands.
- `mandel.js` — explorer core for both exhibits: z → z² + c (Mandelbrot: z starts at 0, c = pixel; Julia: c fixed, z = pixel), view maths, URL state, canvas renderer, and the explorer's depth ladder: `orbit` (z0, z1, … until |z| > 2), `orbitLoop` (the loop a bounded orbit settles into), `spin` (z → z²: angle doubled, length squared), `escapeHops` / `escapeHopsJulia` (rung 3: the whole hop at which |z| passes 2, -1 inside), `pixelColour` (smooth, or banded = `colour(hops)` for Colour by hops), `legend` (the palette strip's range + ticks). Owns URL keys `x, y, z, j, cx, cy, md` (`md` = explorer ladder rung `1 | 2 | 3`, absent when closed; while it is open a tap picks the point instead of zooming, via `bindGestures`' optional `tap`). No build, no dependencies.
- `rule.js` — "One rule, repeated": Sierpinski (cut the middle triangle out, repeat), Koch (bump on the middle third of every edge, repeat), the branching tree (every branch grows two children turned ±a, r times as long) and Barnsley's fern (four affine rules, one seeded dot). Reuses `mandel.js` view maths (`viewMaths`), gestures (`bindGestures`) and the shared URL (`mergeSearch`); owns URL keys `f, n, ta, tr, fx, fy, fz, d` (`f` = `s | k | t | b`; `ta`/`tr` only for the tree, only when not 25° / 0.7; `d` = depth-ladder rung `1 | 2`, absent when closed). Also the depth ladder's maths: `ladderRows` (rung 1, How many?) and `boxCount` (rung 2, How rough?: halve the ruler on a 2.4-unit grid down to 1/256, slope fitted over rulers 1/4 … 1/256).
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
- Depth ladder: the count table is `R.count(f, n)` for every shape and step; box-counting lands Sierpinski step 8 and Koch step 7 within ±0.05 of log 3 / log 2 and log 4 / log 3, the fern at 1.7–1.8, a filled triangle near 2, a plain edge near 1; the tree's roughness moves with bend + shrink.
- Explorer ladder: the orbit is brute-force z → z² + c hop by hop; it passes |z| = 2 exactly where `escape()` / `escapeJulia()` say outside; c = 0, −1, −0.1226+0.7449i never pass 2 within maxIter and settle into loops of 1, 2, 3; arg(z²) = 2·arg(z), |z²| = |z|²; `md` round-trips beside the rule state and the Julia state; a tap handled by `o.tap` never zooms. Rung 3: the banded colour of a pixel is `colour(floor(hop count))` from brute force (Mandelbrot and Julia); `orbit`'s escape hop and the band agree on a grid; inside stays night; Colour by hops off leaves the smooth colours unchanged; `md=3` round-trips, bad `md` closes.
- One URL, several exhibits: each owns its keys (`x,y,z,j,cx,cy,md` vs `f,n,ta,tr,fx,fy,fz,d`) and rewrites only those; `?f=k&n=5` round-trips, bad values fall back to the default.
- STATUS (EN + 繁中) names what has actually shipped.
