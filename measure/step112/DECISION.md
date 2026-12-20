# Step 112 — the series past the joint line: the case for Hector's yes or no

The one question: **may views past the joint line (zoom 1e7 or deeper and 41 or more skipped steps) give up
"the same picture, byte for byte" for "the same to the eye", so the explorer draws them with the cubic series
approximation?** Everything below is already measured in steps 101–111; nothing new was measured for this page.

## What the series is

A reference orbit at the view's centre, and the first three terms of each pixel's offset from it, let every pixel start
N steps in instead of at step zero (Kalles Fraktaler / FractalShark style series approximation). It runs only on the
drawing workers of branch `experiment-step108-series-ship` (built and gated in step 108, not merged).

## The numbers, view class by view class

| View class (past the line unless said) | Time saved | Where measured | Picture |
|---|---|---|---|
| Edge-dominated: 0.3664 + 0.5915i at 1e7 | about a quarter: 33 → 26 ms quiet (6 of 6 rounds, step 108 / 110); 43 → 32 ms with four busy programs, faster in 11 of 12 rounds (step 109) | Chrome 4x, `measure/step108`, `measure/step109`, `measure/step110` | differs from main, same to the eye |
| Edge-dominated: the dendrite at 3e8 | about a quarter quiet: 43 → 32 ms (step 108); 48 → 43 ms busy, 10 of 12 rounds (step 109) | Chrome 4x | differs, same to the eye |
| Round a tiny copy of the set (period-273 nucleus near the seahorse at 1e8, 4.9% inside) | about a twentieth: 210.6 → 199.7 ms, 6 of 6 quiet rounds; Node 6.4% (step 110) | Chrome 4x, Node | differs, same to the eye |
| Inside-dominated: seahorse valley at 1e8 | none, and no loss: 249.7 vs 248.2 ms, 7 of 12 rounds, sign test p 0.774 (step 111); setup 0.011 ms, 0 of 812 rows redrawn (step 109) | Chrome 4x, Node | differs, same to the eye |
| All 67 views tried (steps 104–108) | the line lets 36 through, median 30% in Node (step 108); out of sample 8 of 8 hold (step 107), 12 of 12 at the edge (step 108) | Node, `scripts/series-gate.cjs --joint` | every one within the one-ulp noise floor |
| Under the line (five ladder rungs, two Julia sets, eight deep views kept out) | none — the series never runs | headless Chrome, `scripts/canvas-sha.mjs` (step 108) | **byte for byte the same as main** (15 of 15 views) |

## What "same to the eye" means here

The yardstick is the page's own rounding: the same view with its centre moved by one ulp (the smallest step a number
can take) along x or y, up or down. A view past the line holds when the series moves **no more pixels**, and looks
**no further off by FLIP** (Andersson et al. 2020, NVIDIA), than the largest of those four one-ulp moves, at 1x (2 by 2
device pixels averaged). On step 92's deepest view: series FLIP 0.0051 against 0.0059 and 0.0063 for the one-ulp moves,
4,870 of 158,340 1x pixels moved against 5,635 and 6,387, none by half the colour scale (step 103). The moved pixels sit
98.6% on steep colour edges along the filaments (step 102). Every one of the 36 views past the line holds (steps 105–108).

## The speed verdict, formally

`scripts/count-gate.mjs measure/step108/rotate-quiet measure/step109/rotate-hogs main sa --paired` (the paired sign test,
Georges, Buytaert & Eeckhout 2007; Kalibera & Jones 2013): pooled over the three views it **fails** (8 of 12 loaded
rounds, p 0.388), because the seahorse is a wash; view by view the two edge views **pass** (11 / 10 of 12, p 0.006 /
0.039), the seahorse fails (5 of 12). So: faster where the edge dominates, never slower.

## What each answer does

- **Yes** — merge `experiment-step108-series-ship` into main (main merged into it first), push, live-verify: index.html
  MD5, `scripts/canvas-sha.mjs` under the line equal to main's SHA-1s, the two past views different, `final-split
  --headful` at `--cpu=4` and 1x. Deep views past the line then draw about a quarter faster where the edge dominates.
- **No** — STATUS closes the series line; nothing is deleted, the branch stays for later.

Until one of the two, the page keeps its loop, byte for byte, and the branch stays as it is (step 108 onward).
