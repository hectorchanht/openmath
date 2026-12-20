/* OpenMath — Mandelbrot explorer core.
 * One formula: z -> z^2 + c, starting from z = 0. A point c is in the set when z never escapes.
 * Rules (test.js fails if any breaks):
 *  - The whole set is on screen when the page opens (zoom 1 fits it at any width, no stretch:
 *    one complex unit is the same number of pixels across and down).
 *  - Zooming keeps the point under the finger / cursor still.
 *  - The URL is the state: ?x=&y=&z= round-trips; bad or missing values fall back to the whole set.
 *  - Zoom stops at MAX_ZOOM, where 64-bit numbers run out of digits, instead of showing mush.
 * Julia mode (same formula, flipped): c is fixed, every pixel is the starting z. A view with
 * j=1 carries its c as cx, cy; the URL adds ?j=1&cx=&cy=. Long-press (or "Julia here") on the
 * Mandelbrot view opens the Julia set of that point. One renderer, one view maths, one URL for both.
 * Shared with rule.js: viewMaths (no-stretch view, finger-anchored zoom), bindGestures, mergeSearch (one URL, each
 * exhibit owns its keys).
 * Plain script, no build, no dependencies. Exposes window.OpenMathMandel and module.exports for tests.
 */
(function (root) {
  'use strict';

  // The set lives in real [-2, 0.47], imaginary [-1.12, 1.12]; HOME frames it with a margin.
  var HOME = { x: -0.75, y: 0, z: 1 };
  var SPAN_X = 3.0;  // complex units across at zoom 1 (if width-limited)
  var SPAN_Y = 2.6;  // complex units down at zoom 1 (if height-limited)
  var MIN_ZOOM = 0.5;
  var MAX_ZOOM = 1e12;
  var LIMIT_X = [-3, 2];
  var LIMIT_Y = [-2, 2];
  // Every Julia set of a c in the Mandelbrot set lies inside |z| <= 2; JULIA_HOME frames that square.
  var JULIA_HOME = { x: 0, y: 0, z: 0.62 };
  var JULIA_LIMIT = [-2.5, 2.5];
  var C_LIMIT = 2;  // |cx|, |cy| beyond 2 escape at once: nothing to see

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

  // View maths for any picture on a plane: a view is { x, y, z } (centre + zoom). One unit is the
  // same number of CSS pixels across and down (no stretch); zoom keeps the point under the finger.
  // frame: { spanX, spanY } = units across / down at z = 1, { minZ, maxZ }, and
  // moved(view, x, y, z) -> the view at a new position (keeps the view's own extras, clamps).
  // The Mandelbrot/Julia explorer and the rule-repeated exhibit (rule.js) share this one copy.
  function viewMaths(frame) {
    function unitsPerPx(view, w, h) {
      return Math.max(frame.spanX / w, frame.spanY / h) / view.z;
    }
    function pxToComplex(view, px, py, w, h) {
      var u = unitsPerPx(view, w, h);
      return { re: view.x + (px - w / 2) * u, im: view.y - (py - h / 2) * u };
    }
    function complexToPx(view, re, im, w, h) {
      var u = unitsPerPx(view, w, h);
      return { px: w / 2 + (re - view.x) / u, py: h / 2 - (im - view.y) / u };
    }
    // Zoom by factor while the point under (px, py) stays under (px, py).
    function zoomAt(view, px, py, factor, w, h) {
      var z = clamp(view.z * factor, frame.minZ, frame.maxZ);
      var anchor = pxToComplex(view, px, py, w, h);
      var u = unitsPerPx({ x: 0, y: 0, z: z }, w, h);
      return frame.moved(view, anchor.re - (px - w / 2) * u, anchor.im + (py - h / 2) * u, z);
    }
    // Drag the picture by (dx, dy) CSS pixels.
    function pan(view, dx, dy, w, h) {
      var u = unitsPerPx(view, w, h);
      return frame.moved(view, view.x - dx * u, view.y + dy * u, view.z);
    }
    return { unitsPerPx: unitsPerPx, pxToComplex: pxToComplex, complexToPx: complexToPx, zoomAt: zoomAt, pan: pan };
  }

  var VM = viewMaths({ spanX: SPAN_X, spanY: SPAN_Y, minZ: MIN_ZOOM, maxZ: MAX_ZOOM, moved: moved });
  var unitsPerPx = VM.unitsPerPx, pxToComplex = VM.pxToComplex, complexToPx = VM.complexToPx;
  var zoomAt = VM.zoomAt, pan = VM.pan;

  function normalize(view) {
    if (view.j) {
      return {
        x: clamp(view.x, JULIA_LIMIT[0], JULIA_LIMIT[1]),
        y: clamp(view.y, JULIA_LIMIT[0], JULIA_LIMIT[1]),
        z: clamp(view.z, MIN_ZOOM, MAX_ZOOM),
        j: 1, cx: clamp(view.cx, -C_LIMIT, C_LIMIT), cy: clamp(view.cy, -C_LIMIT, C_LIMIT)
      };
    }
    return {
      x: clamp(view.x, LIMIT_X[0], LIMIT_X[1]),
      y: clamp(view.y, LIMIT_Y[0], LIMIT_Y[1]),
      z: clamp(view.z, MIN_ZOOM, MAX_ZOOM)
    };
  }

  // Same mode (and same c) as view, new position.
  function moved(view, x, y, z) {
    return normalize(view.j ? { x: x, y: y, z: z, j: 1, cx: view.cx, cy: view.cy } : { x: x, y: y, z: z });
  }

  function homeOf(view) {
    return view && view.j ? normalize({ x: JULIA_HOME.x, y: JULIA_HOME.y, z: JULIA_HOME.z, j: 1, cx: view.cx, cy: view.cy })
      : { x: HOME.x, y: HOME.y, z: HOME.z };
  }

  // Enough digits for c that it lands on the same pixel at this zoom, and no more (clean links).
  function cDigits(z) { return clamp(Math.ceil(Math.log10(Math.max(1, z))) + 6, 6, 17); }

  // The Julia set of the Mandelbrot point under (px, py): whole Julia set, c rounded to pixel precision.
  function juliaAt(view, px, py, w, h) {
    var c = pxToComplex(view, px, py, w, h), d = cDigits(view.z);
    return homeOf({ j: 1, cx: Number(c.re.toPrecision(d)), cy: Number(c.im.toPrecision(d)) });
  }

  // Deeper zooms need more steps before we can tell "inside" from "slow to escape".
  function maxIterFor(z) {
    return Math.round(clamp(120 + 60 * Math.log2(Math.max(1, z)), 120, 3000));
  }

  // Step 86, periodicity checking (Brent's cycle detection, as escape-time renderers like Fractint do it): the escape loops
  // keep a saved point, z0 and then z at hops 8, 16, 32, … (PERIOD_FIRST, doubling), and answer -1 (never
  // escapes) the moment z lands on it EXACTLY (===, no tolerance). The map is deterministic, so an exact repeat goes round that
  // same loop forever, and every point of the loop has already passed the escape check: the answer maxIter hops would give,
  // with no pixel changed (a tolerance would call slow escapers near the edge inside). ±0 compare equal, and a zero's sign
  // never changes a later |z|. In a settled interior z falls exactly onto its cycle in double precision after some dozens to
  // hundreds of hops (a Julia set's attracting cycle: most stop long before maxIter); a Mandelbrot interior point near a bulb's
  // rim takes longer than the view's maxIter (the plain explorer: median 250 hops against 120), and a Siegel disc's interior
  // never repeats: those pay the compare (1–10% of their loop) for nothing. Only the path to -1 changes, never a value.
  var PERIOD_FIRST = 8;
  // The two biggest regions skipped outright (they never escape): the main cardioid and the period-2 bulb.
  function bigBulbs(cx, cy) {
    var q = (cx - 0.25) * (cx - 0.25) + cy * cy;
    return q * (q + (cx - 0.25)) <= 0.25 * cy * cy || (cx + 1) * (cx + 1) + cy * cy <= 0.0625;
  }
  // Smooth escape count for c = (cx, cy); -1 when c stays bounded for maxIter steps (inside the set).
  function escape(cx, cy, maxIter) {
    if (bigBulbs(cx, cy)) return -1;
    var x = 0, y = 0, x2 = 0, y2 = 0, i = 0, sx = 0, sy = 0, lim = PERIOD_FIRST;
    while (i < maxIter && x2 + y2 <= 256) {
      y = 2 * x * y + cy;
      x = x2 - y2 + cx;
      x2 = x * x; y2 = y * y;
      i++;
      if (x === sx && y === sy) return -1;  // step 86: back exactly on a point already passed: a cycle, never escapes
      if (i === lim) { sx = x; sy = y; lim += lim; }
    }
    if (i >= maxIter) return -1;
    // Continuous colouring: fractional part from how far past the escape radius z landed.
    return i + 1 - Math.log(Math.log(Math.sqrt(x2 + y2))) / Math.LN2;
  }

  // Julia: c fixed, z starts at the pixel (zx, zy). Same escape radius and smooth count as escape().
  function escapeJulia(zx, zy, cx, cy, maxIter) {
    var x = zx, y = zy, x2 = x * x, y2 = y * y, i = 0, sx = x, sy = y, lim = PERIOD_FIRST;
    while (i < maxIter && x2 + y2 <= 256) {
      y = 2 * x * y + cy;
      x = x2 - y2 + cx;
      x2 = x * x; y2 = y * y;
      i++;
      if (x === sx && y === sy) return -1;
      if (i === lim) { sx = x; sy = y; lim += lim; }
    }
    if (i >= maxIter) return -1;
    return i + 1 - Math.log(Math.log(Math.sqrt(x2 + y2))) / Math.LN2;
  }

  // --- The explorer's depth ladder --------------------------------------------------------
  // Rung 1 (follow z hop): the orbit z0, z1 = z0² + c, z2 = z1² + c, ... one hop at a time.
  // Mandelbrot: z0 = 0, c = the picked point. Julia: z0 = the picked point, c = the view's c.
  // Stops at n hops, or at the first hop with |z| > 2 (from there it flies off forever).
  // { pts: [[x, y], ...] (n + 1 points, fewer if it escaped), escaped: hop index of the first |z| > 2, or -1 }
  var ORBIT_R2 = 4;
  function orbit(zx, zy, cx, cy, n) {
    var pts = [[zx, zy]], x = zx, y = zy, escaped = x * x + y * y > ORBIT_R2 ? 0 : -1;
    for (var k = 1; k <= n && escaped < 0; k++) {
      var t = x * x - y * y + cx;
      y = 2 * x * y + cy; x = t;
      pts.push([x, y]);
      if (x * x + y * y > ORBIT_R2) escaped = k;
    }
    return { pts: pts, escaped: escaped };
  }

  // Where a bounded orbit ends up: after many hops, does it repeat every p hops? p (1..64), or 0
  // when it escapes or has not settled (points on the edge can wander for thousands of hops).
  function orbitLoop(zx, zy, cx, cy) {
    var o = orbit(zx, zy, cx, cy, 6000);
    if (o.escaped >= 0) return 0;
    var pts = o.pts, last = pts[pts.length - 1];
    for (var p = 1; p <= 64; p++) {
      var a = pts[pts.length - 1 - p];
      if (Math.abs(a[0] - last[0]) < 1e-9 && Math.abs(a[1] - last[1]) < 1e-9) return p;
    }
    return 0;
  }

  // Rung 2 (why squaring spins): z = r at angle a; z² = r² at angle 2a. Angles in degrees, 0 ≤ a < 360.
  function deg(x, y) { var d = Math.atan2(y, x) * 180 / Math.PI; return d < 0 ? d + 360 : d; }
  function spin(x, y) {
    var sx = x * x - y * y, sy = 2 * x * y;
    return { r: Math.hypot(x, y), a: deg(x, y), sx: sx, sy: sy, r2: Math.hypot(sx, sy), a2: deg(sx, sy) };
  }

  // Rung 3 (count the hops): the whole-number hop at which z first passes |z| = 2 (the same hop
  // orbit() calls escaped), or -1 when it stays within 2 for maxIter hops (inside: painted night).
  // Mandelbrot: z0 = 0, c = (cx, cy). Julia: z0 = (zx, zy), c fixed. A start already past 2 is hop 0.
  function escapeHops(cx, cy, maxIter) {
    if (bigBulbs(cx, cy)) return -1;
    return hopsFrom(0, 0, cx, cy, maxIter);
  }
  function escapeHopsJulia(zx, zy, cx, cy, maxIter) { return hopsFrom(zx, zy, cx, cy, maxIter); }
  function hopsFrom(zx, zy, cx, cy, maxIter) {
    var x = zx, y = zy, x2 = x * x, y2 = y * y, sx = x, sy = y, lim = PERIOD_FIRST;
    if (x2 + y2 > ORBIT_R2) return 0;
    for (var i = 1; i <= maxIter; i++) {
      y = 2 * x * y + cy;
      x = x2 - y2 + cx;
      x2 = x * x; y2 = y * y;
      if (x2 + y2 > ORBIT_R2) return i;
      if (x === sx && y === sy) return -1;
      if (i === lim) { sx = x; sy = y; lim += lim; }
    }
    return -1;
  }
  // The legend strip under rung 3: hops 0 .. nMax, one cell each. At least one whole trip round the
  // palette (36 hops), far enough to show the picked band with room after it, never past maxIter.
  function legend(band, maxIter) {
    var nMax = band > 30 ? Math.ceil(band * 1.25 / 10) * 10 : 36;
    nMax = clamp(nMax, Math.min(36, maxIter), maxIter);
    var step = nMax <= 40 ? 5 : nMax <= 100 ? 10 : nMax <= 250 ? 25 : nMax <= 600 ? 50 : 100, ticks = [];
    for (var t = 0; t <= nMax; t += step) ticks.push(t);
    return { nMax: nMax, ticks: ticks };
  }

  // Rung 4 (the night side): inside, the orbit settles into a loop. loopLength is the per-pixel
  // version of orbitLoop, made cheap: Brent's checkpoint (save z at hops 1, 2, 4, 8, …, compare every
  // hop to the saved z) stops as soon as the loop closes, so settled points cost a few dozen hops.
  // Returns the loop length p (1..64), or 0 when z escapes or has not settled within maxIter hops
  // (points near a bulb's edge settle too slowly: they stay night).
  var LOOP_EPS = 1e-9, LOOP_MAX = 64;
  function loopLength(zx, zy, cx, cy, maxIter) {
    var x = zx, y = zy, sx = x, sy = y, lim = 1, lam = 0;
    for (var i = 1; i <= maxIter; i++) {
      var t = x * x - y * y + cx;
      y = 2 * x * y + cy; x = t;
      if (x * x + y * y > ORBIT_R2) return 0;
      lam++;
      if (Math.abs(x - sx) < LOOP_EPS && Math.abs(y - sy) < LOOP_EPS) return lam > LOOP_MAX ? 0 : shortestLoop(x, y, cx, cy, lam);
      if (lam === lim) { sx = x; sy = y; lim *= 2; lam = 0; }
    }
    return 0;
  }
  // The loop closed after lam hops; it may have gone round twice while still settling. The true
  // length is the smallest d dividing lam that comes back near z (a looser check: loop points sit apart).
  function shortestLoop(x0, y0, cx, cy, lam) {
    for (var d = 1; d < lam; d++) {
      if (lam % d) continue;
      var x = x0, y = y0;
      for (var i = 0; i < d; i++) { var t = x * x - y * y + cx; y = 2 * x * y + cy; x = t; }
      if (Math.abs(x - x0) < 1e-6 && Math.abs(y - y0) < 1e-6) return d;
    }
    return lam;
  }
  // Loop detection gets its own hop budget (settled points stop early, so only the edge pays it).
  function loopIterFor(maxIter) { return clamp(maxIter * 4, 500, 6000); }
  // Mandelbrot: z0 = 0, c = pixel. Julia: z0 = pixel, c fixed: every settled point falls into the one
  // attracting loop of that c. No cardioid / bulb shortcut here: near their rims z settles too slowly
  // to see, and those edge points must stay night, as brute force says.
  function sampleLoop(view, re, im, maxIter) {
    var n = loopIterFor(maxIter);
    return view.j ? loopLength(re, im, view.cx, view.cy, n) : loopLength(0, 0, re, im, n);
  }
  // Colour the night: a small categorical palette in the night + amber language, one colour per
  // loop length (9 and up go round again); 0 (unsettled, edge) stays night.
  var NIGHT = [
    [44, 36, 92],    // 1  indigo
    [150, 62, 38],   // 2  rust
    [214, 146, 34],  // 3  amber
    [38, 112, 120],  // 4  teal
    [124, 58, 128],  // 5  plum
    [86, 120, 52],   // 6  moss
    [186, 168, 128], // 7  sand
    [176, 64, 88]    // 8  rose
  ];
  function nightColour(p) { return p > 0 ? NIGHT[(p - 1) % NIGHT.length] : INSIDE; }
  // Where rung 4 starts over the whole set: the centre of the top bulb (loop 3).
  var TOP_BULB = [-0.1226, 0.7449];

  // Rung 5 (spokes): every bulb sitting on the main cardioid is the p/q bulb. It touches the cardioid
  // at c(θ) = e^{iθ}/2 − e^{2iθ}/4 with θ = 2π·p/q (there the fixed point's multiplier is e^{iθ}: it
  // turns p/q of the way round), its inside settles into a loop of q, and its antenna's main junction
  // splits into q arms. All in plain complex arithmetic: [re, im] pairs.
  function cardioidPoint(p, q, r) {
    var t = 2 * Math.PI * p / q, s = r == null ? 1 : r;
    return [s * Math.cos(t) / 2 - s * s * Math.cos(2 * t) / 4, s * Math.sin(t) / 2 - s * s * Math.sin(2 * t) / 4];
  }
  function cdiv(ax, ay, bx, by) { var d = bx * bx + by * by; return [(ax * bx + ay * by) / d, (ay * bx - ax * by) / d]; }
  // The bulb's nucleus (its centre: z = 0 comes back to 0 after exactly q hops), by Newton on
  // f_c^q(0) = 0, started just outside the cardioid point, along the way out of the heart.
  function bulbNucleus(p, q) {
    var R = cardioidPoint(p, q), I = cardioidPoint(p, q, 0.9), dx = R[0] - I[0], dy = R[1] - I[1], l = Math.hypot(dx, dy);
    var rad = Math.sin(Math.PI * p / q) / (q * q), cx = R[0] + dx / l * rad, cy = R[1] + dy / l * rad;
    for (var it = 0; it < 60; it++) {
      var x = 0, y = 0, ex = 0, ey = 0;
      for (var i = 0; i < q; i++) {
        var nx = 2 * (x * ex - y * ey) + 1, ny = 2 * (x * ey + y * ex); ex = nx; ey = ny;
        var t = x * x - y * y + cx; y = 2 * x * y + cy; x = t;
      }
      var s = cdiv(x, y, ex, ey); cx -= s[0]; cy -= s[1];
      if (Math.hypot(s[0], s[1]) < 1e-15) break;
    }
    return [cx, cy];
  }
  // The antenna's main junction: the point where z lands on the fixed point after q + 1 hops, coming
  // from its mirror image (z_q = −z_{q+1}). Newton on z_q + z_{q+1} = 0, started past the bulb on the
  // line from the cardioid point through the nucleus (the junction sits about 2.2 bulb-radii out).
  function antennaJunction(p, q) {
    var R = cardioidPoint(p, q), N = bulbNucleus(p, q), cx = N[0] + 2.2 * (N[0] - R[0]), cy = N[1] + 2.2 * (N[1] - R[1]);
    for (var it = 0; it < 100; it++) {
      var x = 0, y = 0, ex = 0, ey = 0, hx = 0, hy = 0, hex = 0, hey = 0;
      for (var i = 1; i <= q + 1; i++) {
        var nx = 2 * (x * ex - y * ey) + 1, ny = 2 * (x * ey + y * ex); ex = nx; ey = ny;
        var t = x * x - y * y + cx; y = 2 * x * y + cy; x = t;
        if (i === q) { hx = x; hy = y; hex = ex; hey = ey; }
      }
      var s = cdiv(hx + x, hy + y, hex + ex, hey + ey); cx -= s[0]; cy -= s[1];
      if (Math.hypot(s[0], s[1]) < 1e-15) break;
    }
    return [cx, cy];
  }
  // How far c is from the set (distance estimate |z| log|z| / |dz/dc|), 0 when it never escapes.
  function distanceTo(cx, cy, maxIter) {
    var x = 0, y = 0, ex = 0, ey = 0;
    for (var i = 0; i < maxIter; i++) {
      var nx = 2 * (x * ex - y * ey) + 1, ny = 2 * (x * ey + y * ex); ex = nx; ey = ny;
      var t = x * x - y * y + cx; y = 2 * x * y + cy; x = t;
      if (x * x + y * y > 1e6) { var r = Math.hypot(x, y); return r * Math.log(r) / Math.hypot(ex, ey); }
    }
    return 0;
  }
  // Count the arms at a junction: walk a small circle of radius r round it. An arm crosses the circle
  // where the set comes close (distance under 5% of the circle's widest gap); two arms are told apart
  // only when a clear gap (over 40%) lies between them, so one wobbly arm is never counted twice.
  // { n, angles: each arm's direction (radians, complex plane) } ; n = 0 if no gap was found.
  function countArms(jx, jy, r, samples, maxIter) {
    var it = maxIter || 4000;
    return crossings(jx, jy, r, samples, function (x, y) { return distanceTo(x, y, it); });
  }
  // The circle walk itself, for any distance estimate dist(x, y) (0 = in the set).
  function crossings(jx, jy, r, samples, dist) {
    var N = samples || 720, D = [], mx = 0, i;
    for (i = 0; i < N; i++) {
      var a = 2 * Math.PI * i / N, v = dist(jx + r * Math.cos(a), jy + r * Math.sin(a));
      D.push(v); if (v > mx) mx = v;
    }
    var st = -1;
    for (i = 0; i < N; i++) if (D[i] > 0.4 * mx) { st = i; break; }
    if (st < 0) return { n: 0, angles: [] };
    var arms = [], cur = null;
    for (i = 1; i <= N; i++) {
      var j = (st + i) % N, v2 = D[j], a2 = 2 * Math.PI * j / N;
      if (v2 < 0.05 * mx) { if (!cur) { cur = { sx: 0, sy: 0 }; arms.push(cur); } cur.sx += Math.cos(a2); cur.sy += Math.sin(a2); }
      else if (v2 > 0.4 * mx) cur = null;
    }
    return { n: arms.length, angles: arms.map(function (c) { return Math.atan2(c.sy, c.sx); }) };
  }
  // One bulb, worked out once: cardioid point, nucleus, junction, its arms.
  var bulbCache = {};
  function bulb(p, q) {
    var key = p + '/' + q;
    if (bulbCache[key]) return bulbCache[key];
    var root = cardioidPoint(p, q), nuc = bulbNucleus(p, q), J = antennaJunction(p, q);
    var d = Math.hypot(J[0] - nuc[0], J[1] - nuc[1]), A = countArms(J[0], J[1], 0.05 * d);
    return (bulbCache[key] = { p: p, q: q, root: root, nucleus: nuc, junction: J, size: Math.hypot(nuc[0] - root[0], nuc[1] - root[1]), reach: d, arms: A.n, angles: A.angles });
  }
  function gcd(a, b) { return b ? gcd(b, a % b) : a; }
  // Which bulb on the heart holds c? The nearest nucleus with loop q (q = 2..9), if c is inside that
  // bulb's round (bulbs are near-discs of radius |nucleus − cardioid point|). null when c is not in one.
  var SPOKE_MAX_Q = 9;
  function bulbAt(cx, cy) {
    var q = loopLength(0, 0, cx, cy, 6000);
    if (q < 2 || q > SPOKE_MAX_Q) return null;
    var best = null, bd = Infinity;
    for (var p = 1; p < q; p++) {
      if (gcd(p, q) !== 1) continue;
      var N = bulbNucleus(p, q), dd = Math.hypot(cx - N[0], cy - N[1]);
      if (dd < bd) { bd = dd; best = [p, q]; }
    }
    var b = bulb(best[0], best[1]);
    return bd < 1.3 * b.size ? b : null;
  }
  // The "Fly to a bulb" pills: loop 2, 3, 4, 5, 7 (the 2/5 bulb: bigger than 1/5, and p is not always 1).
  var SPOKES = [[1, 2], [1, 3], [1, 4], [2, 5], [1, 7]];
  // The view for a pill: centred inside the bulb, part way from its nucleus towards the junction (so the
  // centre still loops q), zoomed so the bulb, the junction and its arms fill the frame: the junction sits
  // well inside the shorter half-span (≥ 1.3 / z units) at any width.
  function spokeView(q) {
    for (var i = 0; i < SPOKES.length; i++) if (SPOKES[i][1] === q) {
      var b = bulb(SPOKES[i][0], q), N = b.nucleus, J = b.junction, f = 0.5 * b.size / b.reach;
      var z = Number((0.75 / (b.reach - 0.5 * b.size)).toPrecision(3));
      return normalize({ x: N[0] + (J[0] - N[0]) * f, y: N[1] + (J[1] - N[1]) * f, z: z });
    }
    return null;
  }

  // Rung 6 (bulbs in between, Farey addition on the heart). Two heart bulbs p/q and r/s are neighbours
  // when |p·s − q·r| = 1 (1/2 and 1/3, 2/5 and 1/3, …). Between neighbours the biggest bulb is their
  // mediant (p+r)/(q+s): add the tops, add the bottoms. A pair is [p, q, r, s], the larger fraction first.
  // Deepest pair: mediant loop ≤ 55 (Newton finds every nucleus up to there; test.js checks them all).
  // Arms are counted on screen only up to loop 9 (countArms is exact there); past it the rule says q.
  var FAREY_START = [1, 2, 1, 3], FAREY_MAX_Q = 55, ARMS_MAX_Q = 9;
  function fareyPair(f) {
    if (!f || f.length !== 4 || !f.every(function (v) { return v === Math.floor(v) && v >= 1; })) return null;
    var p = f[0], q = f[1], r = f[2], s = f[3];
    if (p >= q || r >= s || Math.abs(p * s - q * r) !== 1 || q + s > FAREY_MAX_Q) return null;
    return p * s > r * q ? [p, q, r, s] : [r, s, p, q];
  }
  function mediant(f) { return [f[0] + f[2], f[1] + f[3]]; }
  // The two ways to go between again: [larger, mediant] and [mediant, smaller] (null past the deepest).
  function fareyNext(f) { var m = mediant(f); return [fareyPair([f[0], f[1], m[0], m[1]]), fareyPair([m[0], m[1], f[2], f[3]])]; }
  // Guess its loop: q + s (right), q·s (multiply?) and the bigger one + 1 (next?) — always three different, small to big.
  function fareyChoices(f) { return [f[1] + f[3], f[1] * f[3], Math.max(f[1], f[3]) + 1].sort(function (a, b) { return a - b; }); }
  // A bulb for rung 6: up to loop 9 the full bulb (junction + counted arms); deeper only where it sits and its size.
  var lightCache = {};
  function fareyBulb(p, q) {
    if (q <= ARMS_MAX_Q) return bulb(p, q);
    var key = p + '/' + q;
    if (lightCache[key]) return lightCache[key];
    var root = cardioidPoint(p, q), nuc = bulbNucleus(p, q);
    return (lightCache[key] = { p: p, q: q, root: root, nucleus: nuc, junction: null, size: Math.hypot(nuc[0] - root[0], nuc[1] - root[1]), arms: 0, angles: [] });
  }
  // The view for a pair: both neighbours' cardioid points plus the whole mediant bulb (and its junction
  // where its arms are counted) inside the shorter half-span (≥ 1.3 / z units) at any width.
  function fareyView(f) {
    f = fareyPair(f); if (!f) return null;
    var m = mediant(f), B = fareyBulb(m[0], m[1]), N = B.nucleus, r = B.size;
    var P = [cardioidPoint(f[0], f[1]), cardioidPoint(f[2], f[3]), B.root, [N[0] - r, N[1] - r], [N[0] + r, N[1] + r]];
    if (B.junction) P.push(B.junction);
    var x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    P.forEach(function (p) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); });
    var e = 1.4 * Math.max(x1 - x0, y1 - y0) / 2;
    return normalize({ x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: Number((1.3 / e).toPrecision(3)) });
  }
  // The pair's URL key: mf=p.q.r.s (only with md=6, once "Find the biggest between" has flown there).
  function parseFarey(search) {
    var s = parseQuery(search).mf;
    if (!/^[1-9]\d?\.[1-9]\d?\.[1-9]\d?\.[1-9]\d?$/.test(s || '')) return null;
    var f = fareyPair(s.split('.').map(Number));
    return f && f.join('.') === s ? f : null;  // one spelling per pair: the larger fraction first
  }

  // Rung 7 (bulbs on bulbs): every bulb wears its own ring of smaller bulbs, and their loops multiply.
  // On the parent p/q (loop q) the child 1/b sits where the parent's q-loop turns 1/b of a full turn
  // each time round (its multiplier is e^{2πi/b}); inside the child, z goes round the parent's loop b
  // times before it repeats: loop q·b. Parents 1/2 and 1/3, children 1/2 .. 1/5 (loops 4 .. 15).
  var BOB_PARENTS = [[1, 2], [1, 3]], BOB_KIDS = [2, 3, 4, 5];
  function cmul(a, b) { return [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]]; }
  function csub(a, b) { return [a[0] - b[0], a[1] - b[1]]; }
  // The point of parent p/q where its loop's multiplier is r·e^{2πi·a/b} (r = 1: on its rim, where
  // child a/b touches it). Newton on (z, c): f_c^q(z) = z and (f_c^q)'(z) = λ, walked out from the
  // parent's nucleus (z = 0, λ = 0) in small steps of r so it never jumps to another bulb.
  function rimPoint(p, q, a, b, r) { return cycleWalk(q, bulbNucleus(p, q), a / b, r).c; }
  // The walk behind rimPoint, from any nucleus c0 of loop n (z = 0 in its loop, multiplier 0): Newton on (z, c)
  // with f_c^n(z) = z and multiplier r·e^{2πi·t}, r stepped out from 0. Returns { c, z }: the parameter and a
  // point of its loop. t = 0, r = 1 is the component's own root (rung 11), where the loop's multiplier is 1.
  function cycleWalk(q, c0, t, r) {
    var c = c0.slice(), z = [0, 0], th = 2 * Math.PI * t, S = 40;
    for (var s = 1; s <= S; s++) {
      var lam = [r * s / S * Math.cos(th), r * s / S * Math.sin(th)];
      for (var it = 0; it < 30; it++) {
        var x = z, A = [1, 0], B = [0, 0], AA = [0, 0], AB = [0, 0];
        for (var i = 0; i < q; i++) {
          var x2 = [2 * x[0], 2 * x[1]], a2 = cmul(A, A), xa = cmul(x2, AA), ba = cmul(B, A), xb = cmul(x2, AB), bb = cmul(x2, B);
          AA = [2 * a2[0] + xa[0], 2 * a2[1] + xa[1]]; AB = [2 * ba[0] + xb[0], 2 * ba[1] + xb[1]];
          A = cmul(x2, A); B = [bb[0] + 1, bb[1]];
          var xx = cmul(x, x); x = [xx[0] + c[0], xx[1] + c[1]];
        }
        var F1 = csub(x, z), F2 = csub(A, lam), j11 = [A[0] - 1, A[1]];
        var det = csub(cmul(j11, AB), cmul(B, AA));
        var dz = cdiv.apply(null, csub(cmul(F1, AB), cmul(B, F2)).concat(det));
        var dc = cdiv.apply(null, csub(cmul(j11, F2), cmul(AA, F1)).concat(det));
        z = csub(z, dz); c = csub(c, dc);
        if (Math.hypot(dz[0], dz[1], dc[0], dc[1]) < 1e-15) break;
      }
    }
    return { c: c, z: z };
  }
  // A nucleus of loop n (z = 0 comes back to 0 after exactly n hops): Newton on f_c^n(0) = 0 from (cx, cy).
  function nucleusNear(n, cx, cy) {
    for (var it = 0; it < 80; it++) {
      var x = 0, y = 0, ex = 0, ey = 0;
      for (var i = 0; i < n; i++) {
        var nx = 2 * (x * ex - y * ey) + 1, ny = 2 * (x * ey + y * ex); ex = nx; ey = ny;
        var t = x * x - y * y + cx; y = 2 * x * y + cy; x = t;
      }
      var s = cdiv(x, y, ex, ey); cx -= s[0]; cy -= s[1];
      if (Math.hypot(s[0], s[1]) < 1e-15) break;
    }
    return [cx, cy];
  }
  // A parent bulb (where it meets the heart, its nucleus, its size) or the child 1/b on parent p/q:
  // where it touches the parent (root), its nucleus (found from just past the root, along the way out of
  // the parent, about size·sin(π/b)/b² out: the heart's own rule, scaled to the parent), size, loop q·b.
  var bobCache = {};
  function bobBulb(p, q, b) {
    var key = p + '/' + q + (b ? ':' + b : '');
    if (bobCache[key]) return bobCache[key];
    var root = cardioidPoint(p, q), PN = bulbNucleus(p, q), ps = Math.hypot(PN[0] - root[0], PN[1] - root[1]);
    if (!b) return (bobCache[key] = { p: p, q: q, root: root, nucleus: PN, size: ps, loop: q });
    var R = rimPoint(p, q, 1, b, 1), I = rimPoint(p, q, 1, b, 0.9), dx = R[0] - I[0], dy = R[1] - I[1], l = Math.hypot(dx, dy);
    var rad = ps * Math.sin(Math.PI / b) / (b * b), N = nucleusNear(q * b, R[0] + dx / l * rad, R[1] + dy / l * rad);
    return (bobCache[key] = { p: p, q: q, b: b, root: R, nucleus: N, size: Math.hypot(N[0] - R[0], N[1] - R[1]), loop: q * b, parent: bobBulb(p, q) });
  }
  // Rung 7's state: { p, q } (a parent picked) or { p, q, b } (flown to its child 1/b); null if not one of ours.
  function bobState(m) {
    if (!m || !BOB_PARENTS.some(function (P) { return P[0] === m.p && P[1] === m.q; })) return null;
    if (m.b == null) return { p: m.p, q: m.q };
    return BOB_KIDS.indexOf(m.b) >= 0 ? { p: m.p, q: m.q, b: m.b } : null;
  }
  var BOB_START = { p: 1, q: 2 };
  // Guess its loop: q·b (right), q + b (add?), b (the child's own, as if on the heart), then fillers — three different, small to big.
  function bobChoices(q, b) {
    var out = [q * b];
    [q + b, b, q + b + 1, q * b + q].forEach(function (n) { if (out.length < 3 && out.indexOf(n) < 0) out.push(n); });
    return out.sort(function (x, y) { return x - y; });
  }
  // URL key: mb=p.q (parent picked) or mb=p.q.1.b (flown to its child 1/b), only with md=7.
  function parseBob(search) {
    var s = parseQuery(search).mb, m = /^([1-9])\.([1-9])(?:\.1\.([1-9]))?$/.exec(s || '');
    return m ? bobState({ p: +m[1], q: +m[2], b: m[3] ? +m[3] : null }) : null;
  }
  function bobKey(m) { m = bobState(m); return m ? m.p + '.' + m.q + (m.b ? '.1.' + m.b : '') : ''; }
  // The view for rung 7: a parent fills the frame with its ring of children (centred on its nucleus:
  // loop q); a child sits in the middle (its nucleus: loop q·b) with the rim of its parent beside it.
  // Everything named sits inside the shorter half-span (≥ 1.3 / z units) at any width.
  function bobView(m) {
    m = bobState(m); if (!m) return null;
    var B = bobBulb(m.p, m.q, m.b), N = B.nucleus, e;
    if (!m.b) e = 1.5 * B.size;
    else {
      var R = B.root, PN = B.parent.nucleus, d = Math.hypot(PN[0] - R[0], PN[1] - R[1]), t = 2.5 * B.size / d;
      e = 1.2 * Math.max(B.size, Math.hypot(R[0] + (PN[0] - R[0]) * t - N[0], R[1] + (PN[1] - R[1]) * t - N[1]));
    }
    return normalize({ x: N[0], y: N[1], z: Number((1.3 / e).toPrecision(3)) });
  }

  // Rung 8 (each bulb's Julia set): hold c still at a bulb's centre (its nucleus) and look at its Julia set.
  // It pinches: pieces of the set touch at single points. For a bulb p/q on the heart the pinch is the
  // alpha fixed point z = (1 − √(1 − 4c))/2: q pieces meet there, one point of the attracting loop in each,
  // and every hop turns z p/q of the way round it (its multiplier turns p/q: exactly e^{2πi·p/q} at the
  // bulb's root, where it touches the heart). For the child 1/b on parent p/q the pinches are the q points
  // of the parent's old loop (now repelling): b pieces meet at each, q pinches × b pieces = loop q·b.
  var JB_LIST = [{ p: 1, q: 2 }, { p: 1, q: 3 }, { p: 1, q: 4 }, { p: 2, q: 5 }, { p: 1, q: 2, b: 3 }, { p: 1, q: 3, b: 2 }];
  var JB_START = { p: 1, q: 3 };  // the Douady rabbit
  function jbState(m) {
    if (!m) return null;
    for (var i = 0; i < JB_LIST.length; i++) {
      var J = JB_LIST[i];
      if (J.p === m.p && J.q === m.q && (J.b || null) === (m.b || null)) return J.b ? { p: J.p, q: J.q, b: J.b } : { p: J.p, q: J.q };
    }
    return null;
  }
  // URL key: mj=p.q (a bulb on the heart) or mj=p.q.1.b (the child 1/b on it), only with md=8.
  function parseJb(search) {
    var s = parseQuery(search).mj, m = /^([1-9])\.([1-9])(?:\.1\.([1-9]))?$/.exec(s || '');
    return m ? jbState({ p: +m[1], q: +m[2], b: m[3] ? +m[3] : null }) : null;
  }
  function jbKey(m) { m = jbState(m); return m ? m.p + '.' + m.q + (m.b ? '.1.' + m.b : '') : ''; }
  // The alpha fixed point of z → z² + c (the one that is not the right-hand end of the set).
  function alphaPoint(c) {
    var x = 1 - 4 * c[0], y = -4 * c[1], r = Math.hypot(x, y), sx = Math.sqrt((r + x) / 2), sy = Math.sqrt(Math.max(0, (r - x) / 2));
    if (y < 0) sy = -sy;
    return [(1 - sx) / 2, -sy / 2];
  }
  // The loop of n points that is z = 0's own loop at c0 (a nucleus), followed as c slides to c1 (Newton on
  // f_c^n(z) = z, small steps so it never jumps to another loop). { pts: n points, lam: its multiplier (f^n)' }.
  function pinchCycle(n, c0, c1) {
    var z = [0, 0], S = 64, s, it, i, x, d, xx;
    for (s = 1; s <= S; s++) {
      var c = [c0[0] + (c1[0] - c0[0]) * s / S, c0[1] + (c1[1] - c0[1]) * s / S];
      for (it = 0; it < 50; it++) {
        x = z; d = [1, 0];
        for (i = 0; i < n; i++) { d = cmul([2 * x[0], 2 * x[1]], d); xx = cmul(x, x); x = [xx[0] + c[0], xx[1] + c[1]]; }
        var st = cdiv(x[0] - z[0], x[1] - z[1], d[0] - 1, d[1]);
        z = csub(z, st);
        if (Math.hypot(st[0], st[1]) < 1e-15) break;
      }
    }
    var pts = [z], lam = [1, 0];
    for (i = 1; i < n; i++) { x = pts[i - 1]; xx = cmul(x, x); pts.push([xx[0] + c1[0], xx[1] + c1[1]]); }
    pts.forEach(function (p) { lam = cmul(lam, [2 * p[0], 2 * p[1]]); });
    return { pts: pts, lam: lam };
  }
  // How far z is from the Julia set of c (distance estimate |z| log|z| / |dz_n/dz_0|), 0 when it never escapes.
  function juliaDistance(zx, zy, cx, cy, maxIter) {
    var x = zx, y = zy, dx = 1, dy = 0;
    for (var i = 0; i < maxIter; i++) {
      var nx = 2 * (x * dx - y * dy), ny = 2 * (x * dy + y * dx); dx = nx; dy = ny;
      var t = x * x - y * y + cx; y = 2 * x * y + cy; x = t;
      if (x * x + y * y > 1e6) { var r = Math.hypot(x, y); return r * Math.log(r) / Math.hypot(dx, dy); }
    }
    return 0;
  }
  // Count the pieces of the filled Julia set that meet at a pinch: rung 5's circle walk (countArms' hysteresis)
  // round (jx, jy), with the Julia distance estimate. { n, angles }.
  function countPieces(jx, jy, cx, cy, r, samples, maxIter) {
    var it = maxIter || 4000;
    return crossings(jx, jy, r, samples, function (x, y) { return juliaDistance(x, y, cx, cy, it); });
  }
  // One bulb's Julia set, worked out once: c (the nucleus), its loop (the attracting loop's points: z = 0
  // comes back after exactly loop hops), the pinches, how many pieces meet at each, the pinch loop's
  // multiplier. Pieces are counted on four small circles round each pinch (5% .. 12.5% of the way to the
  // nearest loop point); a thin hair of the set can add a crossing on one circle, so the count most circles
  // agree on wins.
  var jbCache = {}, jbHeadCache = {}, PIECE_RADII = [0.05, 0.075, 0.1, 0.125];
  // Step 48: the bulb's Julia set but the pieces counted at each pinch (countPieces, 30–90 ms: four circle walks of the
  // Julia distance per pinch): c, the loop, the pinches (where, how near the loop), pieces (b or q), the multiplier. What
  // rung 8's and 9's panels, views and guesses read; juliaBulb's own fields, the same numbers. The counts (each pinch's
  // n and angles, read only to number the pieces once guessed) come from the ladder worker.
  function jbHead(m) {
    m = jbState(m); if (!m) return null;
    var key = jbKey(m);
    if (jbCache[key]) return jbCache[key];
    if (jbHeadCache[key]) return jbHeadCache[key];
    var B = bobBulb(m.p, m.q, m.b), c = B.nucleus, n = B.loop;
    var P = m.b ? pinchCycle(m.q, B.parent.nucleus, c) : pinchCycle(1, [0, 0], c);
    var loopPts = orbit(0, 0, c[0], c[1], n - 1).pts;
    var pinches = P.pts.map(function (pp) {
      var d = Infinity;
      loopPts.forEach(function (l) { d = Math.min(d, Math.hypot(l[0] - pp[0], l[1] - pp[1])); });
      return { at: pp, near: d };
    });
    return (jbHeadCache[key] = { p: m.p, q: m.q, b: m.b || 0, c: c, loop: n, loopPts: loopPts, pinches: pinches,
      pieces: m.b || m.q, lam: P.lam, size: B.size, bulb: B });
  }
  function juliaBulb(m) {
    m = jbState(m); if (!m) return null;
    var key = jbKey(m);
    if (jbCache[key]) return jbCache[key];
    var H = jbHead(m), c = H.c;
    var pieces = H.pinches.map(function (h) {
      var pp = h.at, d = h.near;
      var runs = PIECE_RADII.map(function (f) { return countPieces(pp[0], pp[1], c[0], c[1], f * d); }), best = runs[0], votes = {};
      runs.forEach(function (A) { votes[A.n] = (votes[A.n] || 0) + 1; });
      runs.forEach(function (A) { if (votes[A.n] > votes[best.n] || (votes[A.n] === votes[best.n] && A.n < best.n)) best = A; });
      return { at: pp, n: best.n, angles: best.angles, near: d };
    });
    return (jbCache[key] = { p: H.p, q: H.q, b: H.b, c: c, loop: H.loop, loopPts: H.loopPts, pinches: pieces,
      pieces: H.pieces, lam: H.lam, size: H.size, bulb: H.bulb });
  }
  // Guess the pieces at a pinch: the answer (q, or b on a bulb on a bulb), the loop, the parent's loop, ± 1 — three different, small to big.
  function jbChoices(m) {
    m = jbState(m); if (!m) return [];
    var a = m.b || m.q, out = [];
    [a, m.q * (m.b || 1), m.q, a - 1, a + 1, a + 2].forEach(function (k) { if (out.length < 3 && k >= 2 && out.indexOf(k) < 0) out.push(k); });
    return out.sort(function (x, y) { return x - y; });
  }
  // The Julia view of a bulb: its whole Julia set, c = the bulb's nucleus (kept exact in the URL).
  function jbView(m) { var J = jbHead(m); return J ? homeOf(normalize({ j: 1, cx: J.c[0], cy: J.c[1] })) : null; }
  // Is this view the Julia set of that bulb (c exactly its nucleus)?
  function jbOpen(view, m) { var J = jbHead(m); return !!(J && view.j && view.cx === J.c[0] && view.cy === J.c[1]); }

  // Rung 9 (rays): outside a connected Julia set every point has an angle seen from far away (the external
  // angle: the angle of its Böttcher coordinate φ(z), where φ(z²+c) = φ(z)² and φ(z) ≈ z far out). A ray is
  // all the points with one angle. One hop squares φ, so it doubles the angle: the ray of angle t goes to the
  // ray of angle 2t (mod 1). For the bulb p/q on the heart, q rays land on the pinch (the alpha fixed point);
  // the hop sends them round among themselves, p/q of the way round, like the pieces between them. Their
  // angles are k/(2^q − 1): one block of q binary digits repeating, and doubling rotates the block.
  var RAY_LIST = [{ p: 1, q: 2 }, { p: 1, q: 3 }, { p: 1, q: 4 }, { p: 2, q: 5 }], RAY_START = { p: 1, q: 3 };
  function rayState(m) {
    if (!m || m.b) return null;
    for (var i = 0; i < RAY_LIST.length; i++) if (RAY_LIST[i].p === m.p && RAY_LIST[i].q === m.q) return { p: m.p, q: m.q };
    return null;
  }
  // URL key: mr=p.q (a heart bulb), only with md=9.
  function parseRay(search) {
    var m = /^([1-9])\.([1-9])$/.exec(parseQuery(search).mr || '');
    return m ? rayState({ p: +m[1], q: +m[2] }) : null;
  }
  function rayKey(m) { m = rayState(m); return m ? m.p + '.' + m.q : ''; }
  // The q angles landing on bulb p/q's pinch, as numerators over N = 2^q − 1, smallest first: the one orbit of
  // doubling (k → 2k mod N) with q members whose sorted order it turns p places round (rotation number p/q).
  function rayAngles(p, q) {
    var N = Math.pow(2, q) - 1;
    for (var k = 1; k < N; k++) {
      var orb = [k], x = (2 * k) % N;
      while (x !== k && orb.length <= q) { orb.push(x); x = (2 * x) % N; }
      if (orb.length !== q || orb.some(function (v) { return v < k; })) continue;
      var s = orb.slice().sort(function (a, b) { return a - b; });
      if (s.every(function (v, i) { return (2 * v) % N === s[(i + p) % q]; })) return { N: N, ks: s };
    }
    return null;
  }
  // The binary digits of k/N (N = 2^q − 1): the q-digit block of k, repeating for ever.
  function rayBinary(k, q) { var s = k.toString(2); while (s.length < q) s = '0' + s; return s; }
  // Trace the ray of angle k/N into the Julia set of c (Newton on the Böttcher coordinate): S points per level
  // of potential; the point at depth t (potential log R / 2^t) solves f^n(z) = R^{2^{n−t}}·e^{2πi·2^n·k/N},
  // n = ⌈t⌉, from the last point. Far out (|w| ≥ R = 100) φ(w) ≈ w, so the target is the right Böttcher value.
  // Stops after `levels` levels (bulbRays: 48 per hop of the loop, since the ray closes in on its landing point
  // by the pinch multiplier once per q hops); the last point is next to where the ray lands.
  var RAY_R = 100, RAY_S = 8, RAY_LEVELS = 48;
  function traceRay(k, N, c, levels, S) {
    levels = levels || RAY_LEVELS; S = S || RAY_S;
    var R = RAY_R, a0 = 2 * Math.PI * k / N, z = [R * Math.cos(a0), R * Math.sin(a0)], pts = [z];
    for (var j = 1; j <= levels * S; j++) {
      var t = j / S, n = Math.ceil(t), kn = k, i;
      for (i = 0; i < n; i++) kn = (2 * kn) % N;
      var r = Math.pow(R, Math.pow(2, n - t)), an = 2 * Math.PI * kn / N, w = [r * Math.cos(an), r * Math.sin(an)];
      for (var it = 0; it < 32; it++) {
        var x = z, d = [1, 0];
        for (i = 0; i < n; i++) { d = cmul([2 * x[0], 2 * x[1]], d); var xx = cmul(x, x); x = [xx[0] + c[0], xx[1] + c[1]]; }
        var st = cdiv(x[0] - w[0], x[1] - w[1], d[0], d[1]);
        z = csub(z, st);
        if (Math.hypot(st[0], st[1]) < 1e-14 * Math.max(1, Math.hypot(z[0], z[1]))) break;
      }
      // Past what 64-bit numbers can hold (f^n's slope overflows deep down a ray), stop: the ray so far is kept.
      if (!isFinite(z[0]) || !isFinite(z[1])) break;
      pts.push(z);
    }
    return pts;
  }
  // One bulb's rays, worked out once: c (the nucleus, rung 8's), the pinch (alpha), the angles (k/N, smallest
  // first, with their binary blocks) and each ray traced, in the same order.
  var rayCache = {}, rayHeadCache = {};
  // Step 48: the bulb's rays but the traced ones (traceRay, 6–80 ms) and with jbHead's J: what rung 9's panel, view and
  // questions read. bulbRays' own fields, the same numbers; the traced rays (and J's counts) come from the ladder worker.
  function rayHead(m) {
    m = rayState(m); if (!m) return null;
    var key = rayKey(m);
    if (rayCache[key]) return rayCache[key];
    if (rayHeadCache[key]) return rayHeadCache[key];
    var J = jbHead(m), A = rayAngles(m.p, m.q);
    return (rayHeadCache[key] = { p: m.p, q: m.q, c: J.c, alpha: alphaPoint(J.c), N: A.N, ks: A.ks, J: J,
      bits: A.ks.map(function (k) { return rayBinary(k, m.q); }) });
  }
  function bulbRays(m) {
    m = rayState(m); if (!m) return null;
    var key = rayKey(m);
    if (rayCache[key]) return rayCache[key];
    var H = rayHead(m), J = juliaBulb(m);
    return (rayCache[key] = { p: H.p, q: H.q, c: J.c, alpha: H.alpha, N: H.N, ks: H.ks, J: J, bits: H.bits,
      rays: H.ks.map(function (k) { return traceRay(k, H.N, J.c, RAY_LEVELS * m.q); }) });
  }
  // The two questions: double an angle that stays under a full turn (the biggest such), then double the one
  // that goes past it (the biggest angle: 2t − 1). Each { k: the angle asked, ans: 2k mod N, choices }.
  // Choices are fraction strings 'a/b': the answer, the bottom doubled instead (k/2N), the full turn kept
  // (2k/N, only past a turn), one more on top ((k+1)/N), or no change (k/N): three different, small to big.
  function rayQuiz(m) {
    m = rayState(m); if (!m) return [];
    var A = rayAngles(m.p, m.q), N = A.N, ks = A.ks;
    var under = ks.filter(function (k) { return 2 * k < N; }), k1 = under[under.length - 1], k2 = ks[ks.length - 1];
    return [k1, k2].map(function (k) {
      var ans = (2 * k) % N, out = [[ans, N]];
      [[k, 2 * N], 2 * k > N ? [2 * k, N] : null, k + 1 < N ? [k + 1, N] : null, [k, N]].forEach(function (f) {
        if (f && out.length < 3 && !out.some(function (o) { return o[0] * f[1] === f[0] * o[1]; })) out.push(f);
      });
      out.sort(function (a, b) { return a[0] / a[1] - b[0] / b[1]; });
      return { k: k, ans: ans + '/' + N, choices: out.map(function (f) { return f[0] + '/' + f[1]; }) };
    });
  }
  function rayView(m) { m = rayState(m); return m ? jbView(m) : null; }
  function rayOpen(view, m) { m = rayState(m); return !!m && jbOpen(view, m); }

  // Rung 10 (rays on the Mandelbrot set): every c outside the set has an angle too, the angle of Φ(c) = φ_c(c)
  // (the Böttcher coordinate of c in its own Julia set; Φ(c) ≈ c far out). A parameter ray is all the c with one
  // angle. Of the q rays landing on bulb p/q's pinch in its Julia set (rung 9), exactly two land on the bulb's
  // root on the Mandelbrot set: the two neighbours closest together (the gap between them holds the critical
  // value c). Between those two rays lies the whole bulb, antenna and all: its wake, 1/(2^q − 1) of a turn wide.
  var WAKE_LIST = RAY_LIST, WAKE_START = { p: 1, q: 3 };
  function wakeState(m) { return rayState(m); }
  // URL key: mw=p.q (a heart bulb), only with md=10.
  function parseWake(search) {
    var m = /^([1-9])\.([1-9])$/.exec(parseQuery(search).mw || '');
    return m ? wakeState({ p: +m[1], q: +m[2] }) : null;
  }
  function wakeKey(m) { return rayKey(m); }
  // The two angles landing on the root: the neighbouring pair of rung 9's q angles with the smallest gap
  // (going round from the smaller to the bigger). { N, k1, k2, ks }: the angles k1/N < k2/N, all q of them.
  function wakeAngles(p, q) {
    var A = rayAngles(p, q); if (!A) return null;
    var ks = A.ks, N = A.N, best = -1, gap = Infinity;
    for (var i = 0; i < ks.length; i++) {
      var g = i + 1 < ks.length ? ks[i + 1] - ks[i] : ks[0] + N - ks[i];
      if (g < gap) { gap = g; best = i; }
    }
    var a = ks[best], b = ks[(best + 1) % ks.length];
    return { N: N, k1: Math.min(a, b), k2: Math.max(a, b), ks: ks };
  }
  // Trace the parameter ray of angle k/N into the Mandelbrot set: rung 9's Newton on the Böttcher coordinate,
  // moved to the parameter plane (z_0 = c, z → z² + c, d/dc: dz → 2z·dz + 1). The point at depth t solves
  // z_n(c) = R^{2^{n−t}}·e^{2πi·2^n·k/N}, n = ⌈t⌉, from the last point. A parameter ray lands on its root slowly
  // (the root is parabolic: about 1/t away at depth t), so after depth 16 the steps grow 2% a time (never past
  // one level, so Newton keeps hold of the ray) down to depth `depth` (PRAY_DEPTH: within ~1.5 px at the bulb's view).
  var PRAY_DEPTH = 1600;
  function traceParamRay(k, N, depth, S) {
    depth = depth || PRAY_DEPTH; S = S || RAY_S;
    var R = RAY_R, a0 = 2 * Math.PI * k / N, c = [R * Math.cos(a0), R * Math.sin(a0)], pts = [c], t = 0, kn = k, nk = 0;
    while (t < depth) {
      t = t < 16 ? (Math.round(t * S) + 1) / S : Math.min(t * 1.02, t + 1, depth);
      var n = Math.ceil(t - 1e-12), i;
      for (; nk < n; nk++) kn = (2 * kn) % N;
      var r = Math.pow(R, Math.pow(2, n - t)), an = 2 * Math.PI * kn / N, w = [r * Math.cos(an), r * Math.sin(an)];
      for (var it = 0; it < 64; it++) {
        var cx = c[0], cy = c[1], x = cx, y = cy, dx = 1, dy = 0;
        for (i = 0; i < n; i++) {
          var ndx = 2 * (x * dx - y * dy) + 1; dy = 2 * (x * dy + y * dx); dx = ndx;
          var nx = x * x - y * y + cx; y = 2 * x * y + cy; x = nx;
        }
        var st = cdiv(x - w[0], y - w[1], dx, dy);
        c = csub(c, st);
        if (Math.hypot(st[0], st[1]) < 1e-14 * Math.max(1, Math.hypot(c[0], c[1]))) break;
      }
      // Past what 64-bit numbers can hold (a ray closing in fast on a tip), stop: the ray so far is kept.
      if (!isFinite(c[0]) || !isFinite(c[1])) break;
      pts.push(c);
    }
    return pts;
  }
  // The wake as a closed outline: ray k1 from far out to the root, ray k2 back out, then the far circle
  // (radius RAY_R) from angle k2/N back to k1/N, through the angles between them.
  function wakeOutline(r1, r2, root, a1, a2) {
    var P = r1.slice(), i;
    P.push(root);
    for (i = r2.length - 1; i >= 0; i--) P.push(r2[i]);
    for (i = 1; i < 64; i++) { var a = 2 * Math.PI * (a2 + (a1 - a2) * i / 64); P.push([RAY_R * Math.cos(a), RAY_R * Math.sin(a)]); }
    return P;
  }
  // Is c inside the closed outline P (even-odd)?
  function inOutline(P, c) {
    var inside = false;
    for (var i = 0, j = P.length - 1; i < P.length; j = i++) {
      var a = P[i], b = P[j];
      if ((a[1] > c[1]) !== (b[1] > c[1]) && c[0] < (b[0] - a[0]) * (c[1] - a[1]) / (b[1] - a[1]) + a[0]) inside = !inside;
    }
    return inside;
  }
  // One bulb's wake, worked out once: the bulb (rung 5's: root = cardioidPoint, nucleus, junction), rung 9's q
  // angles, the two landing on the root, both traced, the outline between them and its width (a turn fraction).
  var wakeCache = {}, wakeHeadCache = {};
  // Step 47: the wake's head, everything but the two traced rays and the outline (~140 ms for any bulb: two parameter
  // rays to depth 1600): what rung 10's panel, its view and its guesses read. bulbWake's own fields, the same numbers.
  function wakeHead(m) {
    m = wakeState(m); if (!m) return null;
    var key = wakeKey(m);
    if (wakeCache[key]) return wakeCache[key];
    if (wakeHeadCache[key]) return wakeHeadCache[key];
    var A = wakeAngles(m.p, m.q), B = bulb(m.p, m.q);
    return (wakeHeadCache[key] = { p: m.p, q: m.q, N: A.N, ks: A.ks, k1: A.k1, k2: A.k2, width: (A.k2 - A.k1) / A.N,
      root: B.root, nucleus: B.nucleus, junction: B.junction, size: B.size });
  }
  function bulbWake(m) {
    m = wakeState(m); if (!m) return null;
    var key = wakeKey(m);
    if (wakeCache[key]) return wakeCache[key];
    var H = wakeHead(m), r1 = traceParamRay(H.k1, H.N), r2 = traceParamRay(H.k2, H.N);
    return (wakeCache[key] = { p: H.p, q: H.q, N: H.N, ks: H.ks, k1: H.k1, k2: H.k2, width: H.width,
      root: H.root, nucleus: H.nucleus, junction: H.junction, size: H.size, rays: [r1, r2],
      outline: wakeOutline(r1, r2, H.root, H.k1 / H.N, H.k2 / H.N) });
  }
  function inWake(m, c) { var W = bulbWake(m); return !!W && inOutline(W.outline, c); }
  // The view for a bulb's wake: the root, the whole bulb and its antenna's junction in frame (as rung 6's view).
  function wakeView(m) {
    var W = wakeHead(m); if (!W) return null;
    var N = W.nucleus, r = W.size, P = [W.root, [N[0] - r, N[1] - r], [N[0] + r, N[1] + r], W.junction];
    var x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    P.forEach(function (p) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); });
    var e = 1.4 * Math.max(x1 - x0, y1 - y0) / 2;
    return normalize({ x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: Number((1.3 / e).toPrecision(3)) });
  }

  // Rung 11 (where does a ray land?): every parameter ray k/N lands somewhere on the set. Doubling the angle
  // decides where. An odd bottom: the angle comes back after n doublings (n = how many times 2 must be
  // multiplied by itself to leave 1 over N), and the ray lands on the root of a component of loop n: a bulb, or the
  // cusp of a small copy of the whole set. An even bottom: the angle takes a few doublings (a head) before it
  // starts going round, and the ray lands on a point whose orbit of 0 does the same: a Misiurewicz point, a tip
  // of the antennas or a point where arms meet (1/2 → −2, 1/6 → i, 1/4 → −0.2282 + 1.1151i, 5/12 → −1.5437).
  // Bottoms 2..16 (not 13: its loop-12 components are too thin to trace here); tops in lowest terms.
  var LAND_NS = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 14, 15, 16];
  var LAND_LIST = [[1, 3], [1, 7], [3, 7], [1, 15], [1, 6], [1, 4], [5, 12], [1, 2]].map(function (f) { return { k: f[0], n: f[1] }; });
  var LAND_START = { k: 1, n: 6 }, LAND_PRE_DEPTH = 24;
  function landState(m) {
    if (!m || !(m.k >= 1) || m.k >= m.n || m.k !== Math.floor(m.k) || LAND_NS.indexOf(m.n) < 0 || gcd(m.k, m.n) !== 1) return null;
    return { k: m.k, n: m.n };
  }
  // URL key: ma=k.N (the angle), only with md=11.
  function parseLand(search) {
    var m = /^([1-9]\d?)\.([1-9]\d?)$/.exec(parseQuery(search).ma || '');
    return m ? landState({ k: +m[1], n: +m[2] }) : null;
  }
  function landKey(m) { m = landState(m); return m ? m.k + '.' + m.n : ''; }
  // Step the top (dk = ±1: the next top in lowest terms, stopping at the ends) or the bottom (dn = ±1: the next
  // bottom offered, the top moved to the nearest one in lowest terms at the same place round).
  function landStep(m, dk, dn) {
    m = landState(m) || LAND_START;
    if (dk) {
      for (var k = m.k + dk; k >= 1 && k < m.n; k += dk) if (gcd(k, m.n) === 1) return { k: k, n: m.n };
      return m;
    }
    var i = LAND_NS.indexOf(m.n) + dn, n = LAND_NS[i];
    if (!n) return m;
    var best = null;
    for (var j = 1; j < n; j++) if (gcd(j, n) === 1 && (!best || Math.abs(j / n - m.k / m.n) < Math.abs(best / n - m.k / m.n))) best = j;
    return { k: best, n: n };
  }
  // The doubling chain of k/N: the tops 2^i·k mod N until one comes round again. pre = how many doublings before
  // the angle starts going round (the head), per = how many it takes to come round (the block). bits: one binary
  // digit per doubling (1 when the angle is past a half turn), head then block; chain: each angle in lowest terms.
  function angleOrbit(k, N) {
    var seen = {}, ks = [], x = k;
    while (!(x in seen)) { seen[x] = ks.length; ks.push(x); x = (2 * x) % N; }
    var pre = seen[x], bits = ks.map(function (v) { return 2 * v >= N ? '1' : '0'; }).join('');
    return { pre: pre, per: ks.length - pre, head: bits.slice(0, pre), block: bits.slice(pre),
      chain: ks.concat([x]).map(function (v) { var g = gcd(v, N) || N; return [v / g, N / g]; }) };
  }
  // z_m(c) and its d/dc (z_0 = 0).
  function zAt(c, m) {
    var x = 0, y = 0, dx = 0, dy = 0;
    for (var i = 0; i < m; i++) { var ndx = 2 * (x * dx - y * dy) + 1; dy = 2 * (x * dy + y * dx); dx = ndx; var nx = x * x - y * y + c[0]; y = 2 * x * y + c[1]; x = nx; }
    return [x, y, dx, dy];
  }
  // A Misiurewicz point near c: Newton on z_{pre+1+per}(c) = z_{pre+1}(c) (after pre hops of c, it goes round in per).
  function misiurewicz(pre, per, c) {
    c = c.slice();
    for (var it = 0; it < 100; it++) {
      var a = zAt(c, pre + 1 + per), b = zAt(c, pre + 1), st = cdiv(a[0] - b[0], a[1] - b[1], a[2] - b[2], a[3] - b[3]);
      c = csub(c, st);
      if (!(Math.hypot(st[0], st[1]) >= 1e-15)) break;
    }
    return c;
  }
  // Where the ray k/N lands, worked out once: the traced ray, the doubling chain, and
  //  periodic (odd bottom): kind 'root', loop = per, the component's nucleus (Newton on z_per = 0, started just past
  //    the ray's end, going on the way it came in), its root (cycleWalk out to multiplier 1), its size, and whether it
  //    is a bulb on a bigger loop (at the root its loop folds onto a shorter one) or a small copy's cardioid;
  //  preperiodic (even bottom): kind 'tip', the Misiurewicz point from the ray's end, and how many rays of the same
  //    head and block land on it (1: a tip; more: arms meet there).
  // The root a periodic ray (block of n digits, no head) lands on, from the traced ray's end: the component's nucleus
  // (Newton on z_n = 0, started just past the ray's end, going on the way it came in), its root (cycleWalk out to
  // multiplier 1), its size, and whether it is a bulb on a shorter loop (parent = that loop) or a small copy's cusp.
  function rootAt(n, ray) {
    var e = ray[ray.length - 1], pr = ray[Math.max(0, ray.length - 40)], nuc = null;
    for (var f = 0.5; f <= 16 && !nuc; f *= 2) {
      var cn = nucleusNear(n, e[0] + (e[0] - pr[0]) * f, e[1] + (e[1] - pr[1]) * f);
      if (isFinite(cn[0]) && isFinite(cn[1]) && loopLength(0, 0, cn[0], cn[1], 4000) === n) nuc = cn;
    }
    if (!nuc) return null;
    var W = cycleWalk(n, nuc, 0, 1), z = W.z, sat = 0, size = Math.hypot(W.c[0] - nuc[0], W.c[1] - nuc[1]);
    // A bulb: at its root the loop folds onto a shorter loop (f^d(z) = z for a d dividing n). A copy: it does not.
    for (var d = 1; d < n && !sat; d++) {
      if (n % d) continue;
      var w = z;
      for (var i = 0; i < d; i++) w = [w[0] * w[0] - w[1] * w[1] + W.c[0], 2 * w[0] * w[1] + W.c[1]];
      // Newton is slow at a bulb's root (two loops meet there), so z is only close: within a few % of the
      // component's size for a bulb; a copy's shorter loops stay a whole unit or so away.
      if (Math.hypot(w[0] - z[0], w[1] - z[1]) < 0.2 * size) sat = d;
    }
    return { loop: n, nucleus: nuc, point: W.c, size: size, parent: sat, copy: !sat };
  }
  var landCache = {};
  function landing(m) {
    m = landState(m); if (!m) return null;
    var key = landKey(m);
    if (landCache[key]) return landCache[key];
    var O = angleOrbit(m.k, m.n), ray = traceParamRay(m.k, m.n, O.pre ? LAND_PRE_DEPTH : PRAY_DEPTH), e = ray[ray.length - 1];
    var L = { k: m.k, n: m.n, pre: O.pre, per: O.per, head: O.head, block: O.block, chain: O.chain, ray: ray };
    if (O.pre) {
      L.kind = 'tip'; L.point = misiurewicz(O.pre, O.per, e);
      var D = Math.pow(2, O.pre) * (Math.pow(2, O.per) - 1), rays = [];
      for (var j = 1; j < D; j++) {
        var g = gcd(j, D), Oj = angleOrbit(j / g, D / g);
        if (Oj.pre !== O.pre || Oj.per !== O.per) continue;
        var rj = j / g === m.k && D / g === m.n ? ray : traceParamRay(j / g, D / g, LAND_PRE_DEPTH), cj = misiurewicz(O.pre, O.per, rj[rj.length - 1]);
        if (Math.hypot(cj[0] - L.point[0], cj[1] - L.point[1]) < 1e-9) rays.push([j / g, D / g]);
      }
      L.rays = rays;
    } else {
      var Rt = rootAt(O.per, ray);
      if (!Rt) return (landCache[key] = null);
      L.kind = 'root'; L.loop = Rt.loop; L.nucleus = Rt.nucleus; L.point = Rt.point; L.size = Rt.size; L.parent = Rt.parent; L.copy = Rt.copy;
    }
    return (landCache[key] = L);
  }
  // The view for an angle: its landing point. A root: the whole component and its root in frame (as rung 10's
  // view; a small copy's heart reaches about 3 sizes past its nucleus, away from its cusp, like the big heart's
  // 0.25 → 0 → −0.75); a tip: a fixed window, 0.24 wide, round the point.
  function landView(m) { return landViewOf(landing(m)); }
  // From a landing (or PAIR_HOME's, step 47): only its kind, point, nucleus, size and copy are read.
  function landViewOf(L) {
    if (!L) return null;
    var P = [L.point];
    if (L.kind === 'root') {
      var N = L.nucleus, s = L.size, dx = (N[0] - L.point[0]) / s, dy = (N[1] - L.point[1]) / s, far = L.copy ? 3 : 1, wide = L.copy ? 1.3 : 1;
      P.push([N[0] + far * s * dx, N[1] + far * s * dy], [N[0] - wide * s * dy, N[1] + wide * s * dx], [N[0] + wide * s * dy, N[1] - wide * s * dx]);
    }
    var x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    P.forEach(function (p) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); });
    var e = L.kind === 'root' ? 1.4 * Math.max(x1 - x0, y1 - y0) / 2 : 0.12;
    return normalize({ x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: Number((1.3 / e).toPrecision(3)) });
  }

  // Rung 12 (which ray is its partner?): every root of a loop-n component has exactly two rays landing on it,
  // both of period n (doubling brings each back after n hops), except the heart's cusp 1/4, where only 0 lands.
  // The partner is found without tracing (period 10 has 1022 angles): Lavaurs' algorithm. Put every angle of
  // period 2, 3, … on a circle; for each period in turn, join its angles in order of size, the smallest still
  // free to the next one free that can be reached without crossing any arc drawn before. Each arc joins the two
  // rays of one root. Offered: rung 11's odd bottoms (3, 5, 7, 9, 11, 15), tops in lowest terms.
  var PAIR_NS = LAND_NS.filter(function (n) { return n % 2 === 1; });
  var PAIR_LIST = [[1, 3], [1, 7], [3, 7], [1, 15], [1, 5], [2, 5]].map(function (f) { return { k: f[0], n: f[1] }; });
  var PAIR_START = { k: 1, n: 7 };
  function pairState(m) { m = landState(m); return m && m.n % 2 === 1 ? m : null; }
  // URL key: mp=k.N (the angle), only with md=12.
  function parsePair(search) {
    var m = /^([1-9]\d?)\.([1-9]\d?)$/.exec(parseQuery(search).mp || '');
    return m ? pairState({ k: +m[1], n: +m[2] }) : null;
  }
  function pairKey(m) { m = pairState(m); return m ? m.k + '.' + m.n : ''; }
  // Step the top (in lowest terms) or the bottom (odd bottoms only), as rung 11's landStep.
  function pairStep(m, dk, dn) {
    m = pairState(m) || PAIR_START;
    if (dk) return landStep(m, dk, 0);
    var n = PAIR_NS[PAIR_NS.indexOf(m.n) + dn];
    if (!n) return m;
    var best = null;
    for (var j = 1; j < n; j++) if (gcd(j, n) === 1 && (!best || Math.abs(j / n - m.k / m.n) < Math.abs(best / n - m.k / m.n))) best = j;
    return { k: best, n: n };
  }
  // The period of j/(2^p − 1) under doubling: the fewest doublings that bring it back.
  function periodOf(j, D) { var x = j; for (var d = 1; d <= 64; d++) { x = (2 * x) % D; if (x === j) return d; } return 0; }
  // Do the chords a–b and c–d of the circle cross (all four angles different)?
  function chordsCross(a, b, c, d) {
    var lo = Math.min(a, b), hi = Math.max(a, b);
    return (lo < c && c < hi) !== (lo < d && d < hi);
  }
  // Lavaurs' arcs for every period up to n: lav.arcs (all, as [j1/D, j2/D] turn fractions, period by period) and
  // lav.pair[p] (numerator over 2^p − 1 → its partner's numerator). Built once, period by period, as needed.
  var lav = { upTo: 1, arcs: [], pair: [] };
  function lavaurs(n) {
    for (var p = lav.upTo + 1; p <= n; p++) {
      var D = Math.pow(2, p) - 1, js = [], partner = {}, i, i2;
      for (var j = 1; j < D; j++) if (periodOf(j, D) === p) js.push(j);
      for (i = 0; i < js.length; i++) {
        if (js[i] in partner) continue;
        for (i2 = i + 1; i2 < js.length; i2++) {
          if (js[i2] in partner) continue;
          var a = js[i] / D, b = js[i2] / D, free = true;
          for (var e = 0; e < lav.arcs.length && free; e++) free = !chordsCross(a, b, lav.arcs[e][0], lav.arcs[e][1]);
          if (free) break;
        }
        if (i2 >= js.length) throw new Error('lavaurs: no partner for ' + js[i] + '/' + D);
        partner[js[i]] = js[i2]; partner[js[i2]] = js[i];
        lav.arcs.push([js[i] / D, js[i2] / D]);
      }
      lav.pair[p] = partner; lav.upTo = p;
    }
    return lav;
  }
  // The partner of k/N (odd N, so it goes round with no head): the other ray landing on the same root.
  // { per, D, j, j2 (numerators over D = 2^per − 1), k2, n2 (the partner in lowest terms) }.
  function partnerOf(k, N) {
    if (!(N % 2) || !(k >= 1) || k >= N) return null;
    var per = angleOrbit(k, N).per, D = Math.pow(2, per) - 1, j = k * D / N;
    if (per < 2 || j !== Math.round(j)) return null;
    var j2 = lavaurs(per).pair[per][j], g = gcd(j2, D);
    return { per: per, D: D, j: j, j2: j2, k2: j2 / g, n2: D / g };
  }
  // The guesses offered: the partner, the mirror angle 1 − θ (the root opposite, a common slip), and the angles of
  // the same period next to θ on each side; if a period has too few (period 2: only 1/3 and 2/3), the nearest
  // angles of one period more. At most four, smallest first, each [k, N] in lowest terms.
  function pairChoices(m) {
    m = pairState(m); if (!m) return [];
    var P = partnerOf(m.k, m.n), out = [], th = m.k / m.n;
    function add(j, D) { var g = gcd(j, D), f = [j / g, D / g]; if (out.length < 4 && f[0] * m.n !== m.k * f[1] && !out.some(function (o) { return o[0] * f[1] === f[0] * o[1]; })) out.push(f); }
    add(P.j2, P.D); add(m.n - m.k, m.n);
    for (var per = P.per; out.length < 3 && per <= P.per + 1; per++) {
      var D = Math.pow(2, per) - 1, js = [];
      for (var j = 1; j < D; j++) if (periodOf(j, D) === per) js.push(j);
      js.sort(function (a, b) { return Math.abs(a / D - th) - Math.abs(b / D - th); });
      js.forEach(function (j) { if (out.length < 3 || (per === P.per && out.length < 4)) add(j, D); });
    }
    return out.sort(function (a, b) { return a[0] / a[1] - b[0] / b[1]; });
  }
  // One angle's pair, worked out once: rung 11's landing (the root, the traced ray), the partner, its ray traced,
  // the two in order of size (lo < hi), both blocks in binary, the wake between them and its width (hi − lo).
  // Just the two angles in order (lo < hi), no ray traced: what a table row's label needs (pairing traces two Mandelbrot
  // rays, ~130 ms a copy on the page's main thread the first time; test.js checks lo and hi = pairing's).
  // Step 76: worked out once per angle (a table redraw names its 12 rows on every guess: ~3.5 ms at 4x); callers only read it.
  var pairNames = {};
  function pairName(m) {
    m = pairState(m); if (!m) return null;
    var key = m.k + '.' + m.n; if (key in pairNames) return pairNames[key];
    var P = partnerOf(m.k, m.n); if (!P) return (pairNames[key] = null);
    var first = m.k / m.n < P.k2 / P.n2;
    return (pairNames[key] = { lo: first ? [m.k, m.n] : [P.k2, P.n2], hi: first ? [P.k2, P.n2] : [m.k, m.n] });
  }
  var pairCache = {};
  function pairing(m) {
    m = pairState(m); if (!m) return null;
    var key = pairKey(m);
    if (key in pairCache) return pairCache[key];
    var L = landing(m), P = partnerOf(m.k, m.n);
    if (!L || !P) return (pairCache[key] = null);
    var ray2 = traceParamRay(P.k2, P.n2), first = m.k / m.n < P.k2 / P.n2;
    var lo = first ? [m.k, m.n] : [P.k2, P.n2], hi = first ? [P.k2, P.n2] : [m.k, m.n], rays = first ? [L.ray, ray2] : [ray2, L.ray];
    return (pairCache[key] = { k: m.k, n: m.n, k2: P.k2, n2: P.n2, per: P.per, D: P.D, j: P.j, j2: P.j2, L: L, root: L.point, ray2: ray2,
      lo: lo, hi: hi, rays: rays, block: angleOrbit(m.k, m.n).block, block2: angleOrbit(P.k2, P.n2).block,
      width: Math.abs(P.j2 - P.j) / P.D, widthTop: Math.abs(P.j2 - P.j), outline: wakeOutline(rays[0], rays[1], L.point, lo[0] / lo[1], hi[0] / hi[1]) });
  }
  function inPairWake(m, c) { var W = pairing(m); return !!W && inOutline(W.outline, c); }
  // Step 47: where every rung 12 angle's ray lands (landing(m): point, nucleus, size, loop, parent), so opening the rung,
  // picking or stepping an angle traces no ray on the page's thread (landing ~70 ms, pairing ~140 ms the first time). Every
  // angle pairStep can reach (odd bottoms 3–15, tops in lowest terms); test.js checks each against landing to 1e-12.
  var PAIR_HOME = {
    '1.3': [-0.7500000000039351, 0, -1, -2.2186712959340957e-31, 0.24999999999606493, 2, 1],
    '2.3': [-0.7500000000039351, 0, -1, 2.2186712959340957e-31, 0.24999999999606493, 2, 1],
    '1.5': [-0.15472460551192524, 1.0310472277489522, -0.15652016683375503, 1.0322471089228318, 0.0021595729420146458, 4, 0],
    '2.5': [-1.2500000136196974, 0, -1.310702641336833, -7.888609052210118e-31, 0.06070262771713564, 4, 2],
    '3.5': [-1.2500000136196974, 0, -1.310702641336833, 7.888609052210118e-31, 0.06070262771713564, 4, 2],
    '4.5': [-0.15472460551192524, -1.0310472277489522, -0.15652016683375503, -1.0322471089228318, 0.0021595729420146458, 4, 0],
    '1.7': [-0.12499999999984962, 0.6495190528380685, -0.12256116687665364, 0.7448617666197442, 0.09537390092817495, 3, 1],
    '2.7': [-0.12499999999984962, 0.6495190528380685, -0.12256116687665364, 0.7448617666197442, 0.09537390092817495, 3, 1],
    '3.7': [-1.75, 0, -1.7548776662466927, -5.877471754111438e-39, 0.0048776662466927245, 3, 0],
    '4.7': [-1.75, 0, -1.7548776662466927, 5.877471754111438e-39, 0.0048776662466927245, 3, 0],
    '5.7': [-0.12499999999984962, -0.6495190528380685, -0.12256116687665364, -0.7448617666197442, 0.09537390092817495, 3, 1],
    '6.7': [-0.12499999999984962, -0.6495190528380685, -0.12256116687665364, -0.7448617666197442, 0.09537390092817495, 3, 1],
    '1.9': [0.36002961642884235, 0.6847634976384877, 0.359892739012579, 0.6847620202118129, 0.0001368853895509164, 6, 0],
    '2.9': [-0.16365700367759667, 1.0977739135659088, -0.16359826155202264, 1.0977806428882722, 0.00005912631475429668, 6, 0],
    '4.9': [-1.7685291524581017, 0, -1.7728929033816239, -1.1863728457425373e-31, 0.004363750923522147, 6, 3],
    '5.9': [-1.7685291524581017, 0, -1.7728929033816239, 1.1863728457425373e-31, 0.004363750923522147, 6, 3],
    '7.9': [-0.16365700367759667, -1.0977739135659088, -0.16359826155202264, -1.0977806428882722, 0.00005912631475429668, 6, 0],
    '8.9': [0.36002961642884235, -0.6847634976384877, 0.359892739012579, -0.6847620202118129, 0.0001368853895509164, 6, 0],
    '1.11': [0.41551443684088446, 0.6233579842728734, 0.4155144811530604, 0.6233581126221976, 1.3578334941597824e-7, 10, 0],
    '2.11': [-0.01438955397660151, 1.034983969214038, -0.014389725924617486, 1.0349841536344122, 2.5214478907277934e-7, 10, 0],
    '3.11': [-0.2518128247360022, 0.8861738209646123, -0.2518130438055445, 0.8861731762313052, 6.809350201080812e-7, 10, 0],
    '4.11': [-1.2640475555991921, 0.4183199145756708, -1.2640473112986004, 0.41831955109056024, 4.379545692599715e-7, 10, 0],
    '5.11': [-1.8613650960085455, 0, -1.8615584137537255, 1.323113871794031e-31, 0.00019331774518005496, 10, 5],
    '6.11': [-1.8613650960085455, 0, -1.8615584137537255, -1.323113871794031e-31, 0.00019331774518005496, 10, 5],
    '7.11': [-1.2640475555991921, -0.4183199145756708, -1.2640473112986004, -0.41831955109056024, 4.379545692599715e-7, 10, 0],
    '8.11': [-0.2518128247360022, -0.8861738209646123, -0.2518130438055445, -0.8861731762313052, 6.809350201080812e-7, 10, 0],
    '9.11': [-0.01438955397660151, -1.034983969214038, -0.014389725924617486, -1.0349841536344122, 2.5214478907277934e-7, 10, 0],
    '10.11': [0.41551443684088446, -0.6233579842728734, 0.4155144811530604, -0.6233581126221976, 1.3578334941597824e-7, 10, 0],
    '1.15': [0.24999999999999536, 0.49999999999994205, 0.2822713907669139, 0.5300606175785253, 0.04410309956496234, 4, 1],
    '2.15': [0.24999999999999536, 0.49999999999994205, 0.2822713907669139, 0.5300606175785253, 0.04410309956496234, 4, 1],
    '4.15': [-0.15472460551192524, 1.0310472277489522, -0.15652016683375508, 1.0322471089228318, 0.002159572942014692, 4, 0],
    '7.15': [-1.9405507889761495, 0, -1.9407998065294847, -2.1019476964872256e-45, 0.0002490175533351735, 4, 0],
    '8.15': [-1.9405507889761495, 0, -1.9407998065294847, 2.802596928649634e-45, 0.0002490175533351735, 4, 0],
    '11.15': [-0.15472460551192524, -1.0310472277489522, -0.15652016683375508, -1.0322471089228318, 0.002159572942014692, 4, 0],
    '13.15': [0.24999999999999536, -0.49999999999994205, 0.2822713907669139, -0.5300606175785253, 0.04410309956496234, 4, 1],
    '14.15': [0.24999999999999536, -0.49999999999994205, 0.2822713907669139, -0.5300606175785253, 0.04410309956496234, 4, 1]
  };
  // The pair's head: pairing's fields but the two rays and the outline (L: PAIR_HOME's, no ray). Not in PAIR_HOME: pairing.
  var pairHeadCache = {};
  function pairHead(m) {
    m = pairState(m); if (!m) return null;
    var key = pairKey(m);
    if (key in pairCache) return pairCache[key];
    if (key in pairHeadCache) return pairHeadCache[key];
    var h = PAIR_HOME[key], P = partnerOf(m.k, m.n);
    if (h === undefined) return pairing(m);
    if (!h || !P) return (pairHeadCache[key] = null);
    var L = { k: m.k, n: m.n, kind: 'root', loop: h[5], nucleus: [h[2], h[3]], point: [h[0], h[1]], size: h[4], parent: h[6], copy: !h[6] }, first = m.k / m.n < P.k2 / P.n2;
    return (pairHeadCache[key] = { k: m.k, n: m.n, k2: P.k2, n2: P.n2, per: P.per, D: P.D, j: P.j, j2: P.j2, L: L, root: L.point,
      lo: first ? [m.k, m.n] : [P.k2, P.n2], hi: first ? [P.k2, P.n2] : [m.k, m.n], block: angleOrbit(m.k, m.n).block, block2: angleOrbit(P.k2, P.n2).block,
      width: Math.abs(P.j2 - P.j) / P.D, widthTop: Math.abs(P.j2 - P.j) });
  }
  function pairView(m) { var H = pairHead(m); return H ? landViewOf(H.L) : null; }
  // Step 48: rung 11's head, landing's fields but the traced ray. An odd bottom (a root: landing ~55–80 ms, a ray to depth
  // 1600) reads PAIR_HOME (every odd-bottom angle landStep reaches; test.js pins each to landing within 1e-12); an even
  // bottom (a tip: rays to depth 24, under 2 ms) is landing itself. The ray comes from the ladder worker.
  var landHeadCache = {};
  function landHead(m) {
    m = landState(m); if (!m) return null;
    var key = landKey(m);
    if (landCache[key]) return landCache[key];
    if (landHeadCache[key]) return landHeadCache[key];
    var h = m.n % 2 ? PAIR_HOME[key] : null;
    if (!h) return landing(m);
    var O = angleOrbit(m.k, m.n);
    return (landHeadCache[key] = { k: m.k, n: m.n, pre: O.pre, per: O.per, head: O.head, block: O.block, chain: O.chain,
      kind: 'root', loop: h[5], nucleus: [h[2], h[3]], point: [h[0], h[1]], size: h[4], parent: h[6], copy: !h[6] });
  }

  // Rung 13 (small copies): a root that is no bulb's (rung 11's L.copy) is the cusp of a whole small Mandelbrot
  // set. Its two rays (rung 12's pair, lo < hi) have blocks A and B of p digits (p = the copy's loop). Tuning
  // (Douady–Hubbard): write any angle of the big set in binary and swap each digit for a block, 0 → A, 1 → B; the
  // ray of the new angle lands on the copy just where the old one lands on the big set. Loops multiply: a loop-q
  // component of the big set becomes a loop p·q one of the copy (1/3 → the 1/2 bulb, loop 2 → the copy's, 2p).
  // Copies offered by their smaller angle: 3/7 & 4/7 (−1.75), 1/5 & 4/15, 7/15 & 8/15 (−1.9408), 1/9 & 8/63.
  var COPY_LIST = [[3, 7], [1, 5], [7, 15], [1, 9]].map(function (f) { return { k: f[0], n: f[1] }; });
  // Big-set angles offered (odd bottoms, no head): 1/3 (the 1/2 bulb), 1/7 & 2/7 (the 1/3 bulb), 1/15 (the 1/4
  // bulb), 3/7 (the copy at −1.75: a copy inside the copy).
  var TUNE_LIST = [[1, 3], [1, 7], [2, 7], [1, 15], [3, 7]].map(function (f) { return { k: f[0], n: f[1] }; });
  var COPY_START = COPY_LIST[0], TUNE_START = TUNE_LIST[0];
  function copyKey(m) { return m ? m.k + '.' + m.n : ''; }
  function inList(L, m) { return !!m && L.some(function (o) { return o.k === m.k && o.n === m.n; }); }
  function copyState(m) { return inList(COPY_LIST, m) ? { k: m.k, n: m.n } : null; }
  function tuneState(m) { return inList(TUNE_LIST, m) ? { k: m.k, n: m.n } : null; }
  // URL keys: mc=k.N (the copy, by its smaller angle) and mt=k.N (the big-set angle), only with md=13.
  function parseKN(v) { var m = /^([1-9]\d?)\.([1-9]\d?)$/.exec(v || ''); return m ? { k: +m[1], n: +m[2] } : null; }
  function parseCopy(search) { return copyState(parseKN(parseQuery(search).mc)); }
  function parseTune(search) { return tuneState(parseKN(parseQuery(search).mt)); }
  // Swap each digit of a binary string for a block: 0 → A, 1 → B.
  function tuneBits(bits, A, B) { return bits.split('').map(function (d) { return d === '1' ? B : A; }).join(''); }
  // The repeating binary block of k/N as a fraction j/(2^b − 1) in lowest terms (b ≤ 52 digits: 64-bit exact).
  function blockAngle(block) {
    var D = Math.pow(2, block.length) - 1, j = parseInt(block, 2), g = gcd(j, D) || D;
    return { k: j / g, n: D / g };
  }
  // Tune the angle t (an odd bottom: block only) into the copy c. { A, B (the copy's blocks), p, bits (t's
  // block), q, block (tuned), per (= p·q), k, n (the tuned angle in lowest terms) }.
  function tune(c, t) {
    var C = pairing(c); if (!C || !C.L.copy || !t) return null;
    var O = angleOrbit(t.k, t.n); if (O.pre) return null;
    var A = angleOrbit(C.lo[0], C.lo[1]).block, B = angleOrbit(C.hi[0], C.hi[1]).block, block = tuneBits(O.block, A, B), f = blockAngle(block);
    return { A: A, B: B, p: A.length, bits: O.block, q: O.block.length, block: block, per: angleOrbit(f.k, f.n).per, k: f.k, n: f.n,
      j: parseInt(block, 2), D: Math.pow(2, block.length) - 1 };
  }
  // One copy + one big-set angle, worked out once: the copy (rung 12's pairing: its rays, cusp, wake), the tuned
  // angle, its ray traced in, and the component it lands on (rootAt: nucleus, root, loop, size). Also where the
  // big-set angle itself lands (rung 11), to show the two side by side.
  var tuneCache = {};
  function copyTuning(c, t) {
    c = copyState(c); t = tuneState(t); if (!c || !t) return null;
    var key = copyKey(c) + '|' + copyKey(t);
    if (key in tuneCache) return tuneCache[key];
    var C = pairing(c), T = tune(c, t);
    if (!C || !T) return (tuneCache[key] = null);
    var ray = traceParamRay(T.k, T.n), Rt = rootAt(T.per, ray);
    if (!Rt) return (tuneCache[key] = null);
    var big = landing(t);
    return (tuneCache[key] = { c: c, t: t, C: C, T: T, ray: ray, R: Rt, big: big, loop: Rt.loop, bigLoop: big ? big.loop : T.q,
      choices: tuneChoices(T) });
  }
  // The guesses at the loop where the tuned ray lands: p·q (right), p + q, q (the big set's own), p (the copy's heart).
  function tuneChoices(T) {
    var out = [];
    [T.p * T.q, T.p + T.q, T.q, T.p].forEach(function (v) { if (out.indexOf(v) < 0) out.push(v); });
    return out.sort(function (a, b) { return a - b; });
  }
  // The view for a copy: rung 11's landView of its smaller angle (the whole copy, heart 3 sizes past its nucleus).
  function copyView(c) { c = copyState(c); return c ? landView(c) : null; }
  // The view for a copy with an angle tuned in: the copy's view grown (same centre rule as landView) until the
  // component the tuned ray lands on is in frame too, whole, at any width (a square box, 1.4 × its half-side).
  // From COPY_HOME and TUNE_HOME (step 46: no copyTuning on the page's thread to find the view).
  function tuneView(c, t) {
    var L = copyHome(c), R = tuneHome(c, t); if (!L || !R) return null;
    var N = L.nucleus, s = L.size, dx = (N[0] - L.point[0]) / s, dy = (N[1] - L.point[1]) / s, r = R.size;
    var P = [L.point, [N[0] + 3 * s * dx, N[1] + 3 * s * dy], [N[0] - 1.3 * s * dy, N[1] + 1.3 * s * dx], [N[0] + 1.3 * s * dy, N[1] - 1.3 * s * dx],
      R.point, [R.nucleus[0] - r, R.nucleus[1] - r], [R.nucleus[0] + r, R.nucleus[1] + r]];
    var x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    P.forEach(function (p) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); });
    var e = 1.4 * Math.max(x1 - x0, y1 - y0) / 2;
    return normalize({ x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: Number((1.3 / e).toPrecision(3)) });
  }

  // Rung 14 (tips of a copy): tuning works on angles with a head too (rung 11's even bottoms). Swap the head's
  // digits as well as the block's: 1/2 = .1 0 0 0… → .100 011 011 011… (3/7 & 4/7: 0 → 011, 1 → 100). The head
  // grows to p × its length, the block to p × q, and the ray lands on the copy's own Misiurewicz point: its own −2
  // (the copy's far tip), its own i, its own junction. After p × head hops c starts going round, a loop p times
  // the big point's. Big-set angles offered (even bottoms): 1/2 (−2, the tip), 1/6 (i), 1/4 (a tip on the 1/3
  // bulb's antenna), 5/12 (the 1/2 bulb's junction, −1.5437).
  var TIP_LIST = [[1, 2], [1, 6], [1, 4], [5, 12]].map(function (f) { return { k: f[0], n: f[1] }; });
  var TIP_START = TIP_LIST[0], TIP_DEPTH = 120;
  function tipState(m) { return inList(TIP_LIST, m) ? { k: m.k, n: m.n } : null; }
  // URL key: mt=k.N (the even-bottom angle), only with md=14 (mc is the copy, as rung 13's).
  function parseTip(search) { return tipState(parseKN(parseQuery(search).mt)); }
  // Head + block (binary strings) as a fraction in lowest terms: (H·(2^b − 1) + B) / (2^h·(2^b − 1)).
  function headBlockAngle(head, block) {
    var Db = Math.pow(2, block.length) - 1, num = (head ? parseInt(head, 2) : 0) * Db + parseInt(block, 2), den = Math.pow(2, head.length) * Db, g = gcd(num, den) || den;
    return { k: num / g, n: den / g };
  }
  // Tune the angle t (head + block) into the copy c: rung 13's tune with the head swapped too. { A, B, p, head,
  // bits (t's head and block), a (head length), q (block length), tHead, block (tuned), pre (= p·a), per (= p·q),
  // k, n (the tuned angle in lowest terms) }.
  function tuneHead(c, t) {
    var C = pairing(c); if (!C || !C.L.copy || !t) return null;
    var O = angleOrbit(t.k, t.n), A = angleOrbit(C.lo[0], C.lo[1]).block, B = angleOrbit(C.hi[0], C.hi[1]).block;
    var tHead = tuneBits(O.head, A, B), block = tuneBits(O.block, A, B), f = headBlockAngle(tHead, block), O2 = angleOrbit(f.k, f.n);
    return { A: A, B: B, p: A.length, head: O.head, bits: O.block, a: O.pre, q: O.per, tHead: tHead, block: block,
      pre: O2.pre, per: O2.per, k: f.k, n: f.n };
  }
  // c's orbit (z_1 = c, z_2, …): the fewest hops l before it goes round and its loop d, f^{l+d}(c) = f^l(c), d ≤ maxD.
  function orbitShape(c, maxL, maxD) {
    var z = [0, 0], zs = [z];
    for (var i = 0; i < maxL + maxD + 2; i++) { z = [z[0] * z[0] - z[1] * z[1] + c[0], 2 * z[0] * z[1] + c[1]]; zs.push(z); }
    for (var l = 1; l <= maxL + 1; l++) for (var d = 1; d <= maxD; d++)
      if (Math.hypot(zs[l][0] - zs[l + d][0], zs[l][1] - zs[l + d][1]) < 1e-6) return { hops: l - 1, loop: d };
    return null;
  }
  // One copy + one even-bottom angle, worked out once: the copy (rung 12's pairing), the tuned angle, its ray traced
  // (TIP_DEPTH: a Misiurewicz point is no parabolic root, the ray closes in fast), the Misiurewicz point it lands on
  // (rung 11's misiurewicz from the ray's end), the shape of c's orbit there, and where t itself lands (rung 11).
  var tipCache = {};
  function tipTuning(c, t) {
    c = copyState(c); t = tipState(t); if (!c || !t) return null;
    var key = copyKey(c) + '|' + copyKey(t);
    if (key in tipCache) return tipCache[key];
    var C = pairing(c), T = tuneHead(c, t);
    if (!C || !T) return (tipCache[key] = null);
    var ray = traceParamRay(T.k, T.n, TIP_DEPTH), point = misiurewicz(T.pre, T.per, ray[ray.length - 1]);
    var shape = orbitShape(point, T.pre + 2, T.per), big = landing(t), bigShape = big ? orbitShape(big.point, T.a + 2, T.q) : null;
    if (!shape || !bigShape) return (tipCache[key] = null);
    return (tipCache[key] = { c: c, t: t, C: C, T: T, ray: ray, point: point, hops: shape.hops, loop: shape.loop, big: big,
      bigHops: bigShape.hops, bigLoop: bigShape.loop, choices: tipChoices(T) });
  }
  // The guesses at the hops before c goes round: p·a (right), a (the big set's own), p·a + 1 (counting c itself), p + a.
  function tipChoices(T) {
    var out = [];
    [T.p * T.a, T.a, T.p * T.a + 1, T.p + T.a].forEach(function (v) { if (out.indexOf(v) < 0) out.push(v); });
    return out.sort(function (a, b) { return a - b; });
  }
  // The copy (as rung 13's tuneView: cusp, heart 3 sizes past its nucleus, 1.3 sizes either side) and one more point
  // in frame, at any width (a square box, 1.4 × its half-side).
  function copyFrame(L, pt) {
    var N = L.nucleus, s = L.size, dx = (N[0] - L.point[0]) / s, dy = (N[1] - L.point[1]) / s;
    var P = [L.point, [N[0] + 3 * s * dx, N[1] + 3 * s * dy], [N[0] - 1.3 * s * dy, N[1] + 1.3 * s * dx], [N[0] + 1.3 * s * dy, N[1] - 1.3 * s * dx], pt];
    var x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    P.forEach(function (p) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); });
    var e = 1.4 * Math.max(x1 - x0, y1 - y0) / 2;
    return normalize({ x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: Number((1.3 / e).toPrecision(3)) });
  }
  // The view for a copy with a tip angle tuned in: the copy (as rung 13's tuneView) and the Misiurewicz point.
  function tipView(c, t) { var L = copyHome(c), P = tipHome(c, t); return L && P ? copyFrame(L, P) : null; }

  // Rung 15 (forks of a copy): a fork of the big set is a Misiurewicz point where more than two rays land. The
  // junction of the heart's p/q bulb (rung 5's antennaJunction) is one: q rays, each a head of q digits then a block
  // of q (1/2 bulb: 5/12, 7/12 at −1.5437; 1/3 bulb: 9/56, 11/56, 15/56; 1/4 bulb: 17/240, 19/240, 23/240,
  // 31/240), found by brute force: every angle of that head and block, traced, kept if it lands on the junction.
  // Tune every one into a copy (rung 14's tuneHead): all of them land together on one point of the copy, its own
  // fork, with as many arms as rays; tuning keeps their order round the circle, so the arms keep their order too.
  // Offered: the 1/2, 1/3, 1/4 bulbs' junctions, by their bulb (URL mt=1.q with md=15; mc is the copy).
  var FORK_LIST = [[1, 2], [1, 3], [1, 4]].map(function (f) { return { k: f[0], n: f[1] }; });
  var FORK_START = FORK_LIST[1], FORK_DEPTH = 200;
  function forkState(m) { return inList(FORK_LIST, m) ? { k: m.k, n: m.n } : null; }
  function parseFork(search) { return forkState(parseKN(parseQuery(search).mt)); }
  // The big set's fork at the p/q bulb's junction, worked out once: every angle j/(2^q·(2^q − 1)) in lowest terms
  // with a head of q and a block of q, its ray traced (TIP_DEPTH) and rung 11's misiurewicz from its end; those
  // landing on the junction kept, smallest first. { junction, pre, per, rays: [[k, N]…], traced, point, hops, loop }.
  var bigForkCache = {};
  function bigFork(f) {
    f = forkState(f); if (!f) return null;
    var key = copyKey(f);
    if (key in bigForkCache) return bigForkCache[key];
    var q = f.n, J = bulb(f.k, q).junction, D = Math.pow(2, q) * (Math.pow(2, q) - 1), rays = [], traced = [], pt = null;
    for (var j = 1; j < D; j++) {
      if (gcd(j, D) !== 1) continue;
      var O = angleOrbit(j, D); if (O.pre !== q || O.per !== q) continue;
      var r = traceParamRay(j, D, TIP_DEPTH), cj = misiurewicz(q, q, r[r.length - 1]);
      if (Math.hypot(cj[0] - J[0], cj[1] - J[1]) < 1e-9) { rays.push([j, D]); traced.push(r); pt = pt || cj; }
    }
    var S = pt && orbitShape(pt, q + 2, q);
    return (bigForkCache[key] = rays.length && S ? { f: f, junction: J, pre: q, per: q, rays: rays, traced: traced, point: pt, hops: S.hops, loop: S.loop } : null);
  }
  // One copy + one fork, worked out once: the big fork (above), every ray of it tuned in (rung 14's tuneHead), each
  // tuned ray traced (FORK_DEPTH = 200: up to 24 + 24 digits, it must reach deeper than a tip's 120 to end within
  // 1 px) and rung 11's misiurewicz from its end; null unless all land on one point. The shape of c's orbit there
  // (hops, loop), the count (rays = arms) and the guesses at it.
  var forkCache = {};
  function forkTuning(c, f) {
    c = copyState(c); f = forkState(f); if (!c || !f) return null;
    var key = copyKey(c) + '|' + copyKey(f);
    if (key in forkCache) return forkCache[key];
    var C = pairing(c), B = bigFork(f);
    if (!C || !B) return (forkCache[key] = null);
    var Ts = [], rays = [], point = null, together = true;
    B.rays.forEach(function (a) {
      var T = tuneHead(c, { k: a[0], n: a[1] }), r = traceParamRay(T.k, T.n, FORK_DEPTH), pj = misiurewicz(T.pre, T.per, r[r.length - 1]);
      Ts.push(T); rays.push(r);
      if (!point) point = pj; else if (!(Math.hypot(pj[0] - point[0], pj[1] - point[1]) < 1e-9)) together = false;
    });
    var T0 = Ts[0], shape = together && orbitShape(point, T0.pre + 2, T0.per);
    if (!shape) return (forkCache[key] = null);
    return (forkCache[key] = { c: c, f: f, C: C, B: B, Ts: Ts, rays: rays, point: point, hops: shape.hops, loop: shape.loop,
      count: Ts.length, p: T0.p, choices: forkChoices(Ts.length, T0.p) });
  }
  // The guesses at how many rays land on the copy's fork: n (right: as many as on the big set's), 2 (a copy's cusp
  // has two), n + 1, n × p (if it multiplied, as loops do).
  function forkChoices(n, p) {
    var out = [];
    [n, 2, n + 1, n * p].forEach(function (v) { if (out.indexOf(v) < 0) out.push(v); });
    return out.sort(function (a, b) { return a - b; });
  }
  // The view for a copy with a fork tuned in: the copy and its fork in frame (as rung 14's tipView).
  function forkView(c, f) { var L = copyHome(c), H = forkHome(c, f); return L && H ? copyFrame(L, H.point) : null; }

  // Rung 16 (arms of a copy's fork): zoom in on the copy's fork and count its arms on screen, rung 5's walk round a
  // circle. Near a copy's fork the set is all hair: the walk meets the arms and the hairs on them (6 to 13 crossings
  // for 2 to 4 arms, changing with the radius, measured on every copy × fork offered), so no radius or vote across
  // radii counts arms on its own. The fork's own rays settle it: they land on the fork between the arms, so they cut
  // the circle into as many arcs as rays, and every crossing between two neighbouring rays (an arm and its hairs) is
  // one arm. The circle: radius 0.01 × the copy's size (ARM_R), the rays traced deeper (ARM_DEPTH) so they reach well
  // inside it. The big set's junction is counted the same way, at rung 5's radius (0.05 × the bulb's reach).
  var ARM_R = 0.01, ARM_DEPTH = 400, ARM_SAMPLES = 1440, ARM_ITER = 8000;
  // Where a ray last comes inside the circle of radius r round P (its angle, radians), or null if it never does.
  function rayCut(ray, P, r) {
    var a = null;
    for (var i = 1; i < ray.length; i++) {
      var d0 = Math.hypot(ray[i - 1][0] - P[0], ray[i - 1][1] - P[1]), d1 = Math.hypot(ray[i][0] - P[0], ray[i][1] - P[1]);
      if (d0 >= r && d1 < r) {
        var t = (d0 - r) / (d0 - d1), x = ray[i - 1][0] + t * (ray[i][0] - ray[i - 1][0]), y = ray[i - 1][1] + t * (ray[i][1] - ray[i - 1][1]);
        a = Math.atan2(y - P[1], x - P[0]);
      }
    }
    return a;
  }
  // The arms at P on the circle of radius r, given the rays landing on P: rung 5's walk (countArms) finds where the
  // set crosses the circle; the rays' cuts split the circle into arcs (counter-clockwise, smallest cut first); each arc
  // holding a crossing is one arm, pointing the way of its crossings' mean. null if a ray never reaches inside.
  // { point, r, cuts, walk: { n, angles }, arms: [{ from, to, hits, dir }], n, crossings }. walk: a walk already taken
  // (rung 17 walks the Julia set: countPieces), else rung 5's walk of the Mandelbrot set.
  function armsAt(P, rays, r, walk) {
    walk = walk || countArms(P[0], P[1], r, ARM_SAMPLES, ARM_ITER);
    var cuts = [], TAU = 2 * Math.PI, i;
    for (i = 0; i < rays.length; i++) { var a = rayCut(rays[i], P, r); if (a === null) return null; cuts.push(a); }
    cuts.sort(function (x, y) { return x - y; });
    var arcs = cuts.map(function (a, k) { return { from: a, to: k + 1 < cuts.length ? cuts[k + 1] : cuts[0] + TAU, hits: [] }; });
    walk.angles.forEach(function (a) {
      while (a < cuts[0]) a += TAU;
      while (a >= cuts[0] + TAU) a -= TAU;
      for (var k = arcs.length - 1; k >= 0; k--) if (a >= arcs[k].from) { arcs[k].hits.push(a); break; }
    });
    var arms = arcs.filter(function (A) { return A.hits.length; }).map(function (A) {
      var sx = 0, sy = 0;
      A.hits.forEach(function (h) { sx += Math.cos(h); sy += Math.sin(h); });
      return { from: A.from, to: A.to, hits: A.hits, dir: Math.atan2(sy, sx) };
    });
    return { point: P, r: r, cuts: cuts, walk: walk, arms: arms, n: arms.length, crossings: walk.n };
  }
  // The copy's fork, its arms counted on screen (worked out once): rung 15's forkTuning, its tuned rays traced to
  // ARM_DEPTH, the circle 0.01 × the copy's size. Plus the guesses at the count.
  var armsCache = {};
  function forkArms(c, f) {
    c = copyState(c); f = forkState(f); if (!c || !f) return null;
    var key = copyKey(c) + '|' + copyKey(f);
    if (key in armsCache) return armsCache[key];
    var X = forkTuning(c, f); if (!X) return (armsCache[key] = null);
    var rays = X.Ts.map(function (T) { return traceParamRay(T.k, T.n, ARM_DEPTH); }), A = armsAt(X.point, rays, ARM_R * X.C.L.size);
    if (!A) return (armsCache[key] = null);
    A.X = X; A.rays = rays; A.choices = armChoices(X.count);
    return (armsCache[key] = A);
  }
  // The big set's junction beside it, counted the same way (rung 15's bigFork rays, traced to ARM_DEPTH) on rung 5's
  // circle (0.05 × the bulb's reach): its arms are rung 5's.
  var bigArmsCache = {};
  function bigArms(f) {
    f = forkState(f); if (!f) return null;
    var key = copyKey(f);
    if (key in bigArmsCache) return bigArmsCache[key];
    var B = bigFork(f); if (!B) return (bigArmsCache[key] = null);
    var rays = B.rays.map(function (a) { return traceParamRay(a[0], a[1], ARM_DEPTH); }), A = armsAt(B.point, rays, 0.05 * bulb(f.k, f.n).reach);
    if (A) { A.B = B; A.rays = rays; }
    return (bigArmsCache[key] = A);
  }
  // The guesses at the arms: n (right: as many as rays), 2n (every crossing an arm), n + 1, 2 (just a line through).
  function armChoices(n) {
    var out = [];
    [n, 2 * n, n + 1, 2].forEach(function (v) { if (out.indexOf(v) < 0) out.push(v); });
    return out.sort(function (a, b) { return a - b; });
  }
  // The view on a circle of radius r round P: P in the middle, the circle 0.6 of the shorter half-span (1.3 / z).
  function ringView(P, r) { return normalize({ x: P[0], y: P[1], z: Number((0.78 / r).toPrecision(3)) }); }
  function armsView(c, f) { var H = forkHome(c, f); return H ? ringView(H.point, H.r) : null; }
  function bigArmsView(f) { var A = bigArms(f); return A ? ringView(A.point, A.r) : null; }

  // Rung 17 (the set and its Julia set): near a Misiurewicz point c (the copy's fork) the Mandelbrot set and the
  // Julia set of that same c look alike (Tan Lei), around c in both. Open J_c, the Julia set of the fork's own c, on
  // the same circle (radius 0.01 × the copy's size, the same zoom as rung 16) round z = c, and count its arms the
  // same way: rung 8's walk (countPieces, the Julia distance) meets J_c where an arm or a hair crosses the circle,
  // and the dynamic rays landing on z = c cut it into arcs, one arm each. Those rays have the very angles of the
  // parameter rays landing on c (rung 15's tuned angles): a parameter ray of angle t lands on c exactly when the
  // dynamic ray of angle t of J_c lands on z = c. Traced with rung 9's traceRay to JRAY_LEVELS levels (they close in
  // on z = c fast: c is repelling, every loop hop pulls them in by its multiplier). J_c here is a dendrite (no inside),
  // so all of it is the hairy edge.
  var JRAY_LEVELS = 400;
  var juliaArmsCache = {};
  function juliaArms(c, f) {
    c = copyState(c); f = forkState(f); if (!c || !f) return null;
    var key = copyKey(c) + '|' + copyKey(f);
    if (key in juliaArmsCache) return juliaArmsCache[key];
    var X = forkTuning(c, f); if (!X) return (juliaArmsCache[key] = null);
    var P = X.point, r = ARM_R * X.C.L.size;
    var rays = X.Ts.map(function (T) { return traceRay(T.k, T.n, P, JRAY_LEVELS, RAY_S); });
    var A = armsAt(P, rays, r, countPieces(P[0], P[1], P[0], P[1], r, ARM_SAMPLES, ARM_ITER));
    if (!A) return (juliaArmsCache[key] = null);
    A.X = X; A.rays = rays; A.c = P; A.choices = armChoices(X.count);
    return (juliaArmsCache[key] = A);
  }
  // The Julia view: J_c with c the fork (kept exact in the URL), centred on z = c at rung 16's zoom (ringView), so
  // the circle sits at the same place and size on screen in both pictures.
  function juliaArmsView(c, f) {
    var H = forkHome(c, f); if (!H) return null;
    var v = ringView(H.point, H.r);
    return normalize({ x: v.x, y: v.y, z: v.z, j: 1, cx: H.point[0], cy: H.point[1] });
  }
  // Is this view the Julia set of that copy's fork (c exactly its point)?
  function juliaArmsOpen(view, c, f) { return atFork(view, forkHome(c, f)); }
  // A Julia view whose c is the fork's (within 1e-9 of rung 16's circle: a URL's c, or another engine's chain, may sit
  // a few ulps off the home's point; step 46 reads the point from REACH_HOME, never === across engines).
  function atFork(view, H) { return !!(H && view.j && Math.abs(view.cx - H.point[0]) <= 1e-9 * H.r && Math.abs(view.cy - H.point[1]) <= 1e-9 * H.r); }

  // Rung 18 (the turn and the stretch): Tan Lei's theorem, with its number. Near the copy's fork c (a Misiurewicz
  // point: z_L = w lands on a loop of d hops), M − c ≈ λ · (J_c − c) for one complex λ, closer the deeper you zoom.
  // Why: the hops z_1 = c → … → z_L = w carry J_c round z = c onto J_c round w, stretched by β = (f^{L−1})'(c) =
  // 2z_1 · … · 2z_{L−1}; and moving c moves z_L(c) away from the loop point w(c) at the rate α = d/dc (z_L − w), with
  // w' = (∂f^d/∂c)(w) / (1 − ρ), ρ = (f^d)'(w) the loop's multiplier. c' is in M about when z_L(c') is on J, so
  // α (c' − c) ∈ β (J_c − c): λ = β / α. |λ| is the stretch, arg λ the turn.
  function tanLei(c, hops, loop) {
    var L = hops + 1, z = [0, 0], dz = [0, 0], zs = [z], i;
    for (i = 1; i <= L; i++) { dz = cmul([2 * z[0], 2 * z[1]], dz); dz[0] += 1; z = cmul(z, z); z = [z[0] + c[0], z[1] + c[1]]; zs.push(z); }
    var beta = [1, 0];
    for (i = 1; i < L; i++) beta = cmul(beta, [2 * zs[i][0], 2 * zs[i][1]]);
    var w = zs[L], u = w, du = [0, 0], rho = [1, 0];
    for (i = 0; i < loop; i++) { du = cmul([2 * u[0], 2 * u[1]], du); du[0] += 1; rho = cmul(rho, [2 * u[0], 2 * u[1]]); u = cmul(u, u); u = [u[0] + c[0], u[1] + c[1]]; }
    var wp = cdiv(du[0], du[1], 1 - rho[0], -rho[1]), alpha = [dz[0] - wp[0], dz[1] - wp[1]], lam = cdiv(beta[0], beta[1], alpha[0], alpha[1]);
    return { L: L, w: w, rho: rho, beta: beta, alpha: alpha, lam: lam, stretch: Math.hypot(lam[0], lam[1]), turn: Math.atan2(lam[1], lam[0]) };
  }
  // z in the Julia picture → where λ carries it in the Mandelbrot picture, and back (the renderer paints the Julia
  // set in the Mandelbrot set's frame: pixel p shows J_c at P + (p − P) / λ).
  function turnFwd(P, lam, z) { var d = cmul(lam, [z[0] - P[0], z[1] - P[1]]); return [P[0] + d[0], P[1] + d[1]]; }
  function turnBack(P, lam, re, im) { var d = cdiv(re - P[0], im - P[1], lam[0], lam[1]); return [P[0] + d[0], P[1] + d[1]]; }
  function wrapAngle(a) { return Math.atan2(Math.sin(a), Math.cos(a)); }
  // Three depths: rung 16's circle (0.01 × the copy's size), then 10 and 100 times smaller. At each, the Mandelbrot
  // set's rays (rung 16's) cut its circle of radius r, the Julia set's (rung 17's) cut the circle of radius r / |λ|:
  // turned by arg λ, each Julia cut should sit on the Mandelbrot cut of the same angle. mismatch: the worst gap
  // (radians); read: the turn read off the cuts alone (the mean gap before turning).
  var TURN_DEPTHS = 3;
  var turnCache = {};
  function turnStretch(c, f) {
    c = copyState(c); f = forkState(f); if (!c || !f) return null;
    var key = copyKey(c) + '|' + copyKey(f);
    if (key in turnCache) return turnCache[key];
    var A = forkArms(c, f), J = juliaArms(c, f); if (!A || !J) return (turnCache[key] = null);
    var X = A.X, P = X.point, T = tanLei(P, X.hops, X.loop), depths = [];
    for (var d = 0; d < TURN_DEPTHS; d++) {
      var r = A.r * Math.pow(10, -d), mc = [], jc = [], sx = 0, sy = 0, worst = 0;
      for (var i = 0; i < A.rays.length; i++) {
        var m = rayCut(A.rays[i], P, r), j = rayCut(J.rays[i], P, r / T.stretch);
        if (m === null || j === null) return (turnCache[key] = null);
        mc.push(m); jc.push(j); sx += Math.cos(m - j); sy += Math.sin(m - j);
        worst = Math.max(worst, Math.abs(wrapAngle(m - j - T.turn)));
      }
      depths.push({ r: r, mcuts: mc, jcuts: jc, mismatch: worst, read: Math.atan2(sy, sx) });
    }
    return (turnCache[key] = { c: c, f: f, X: X, A: A, J: J, point: P, lam: T.lam, stretch: T.stretch, turn: T.turn, T: T,
      depths: depths, deg: turnDeg(T.turn), choices: turnChoices(T.turn) });
  }
  // A turn in whole degrees, −179..180 (never −0).
  function turnDeg(a) { var g = Math.round(a * 180 / Math.PI); g = ((g % 360) + 360) % 360; return g > 180 ? g - 360 : g; }
  // The guesses at the turn: arg λ (right), a quarter turn either way, a half turn (upside down).
  function turnChoices(a) {
    return [0, 90, 180, -90].map(function (s) { return turnDeg(a + s * Math.PI / 180); }).sort(function (x, y) { return x - y; });
  }
  // The view at depth d (0, 1, 2): rung 16's ring view on the circle of that depth; side 'julia' paints J_c there
  // (in the Mandelbrot set's frame, through λ), 'mandel' the Mandelbrot set.
  // From the fork's home (forkHome: depth d's r is rung 16's r × 10^−d, as turnStretch draws it).
  function turnView(c, f, d, side) {
    var H = forkHome(c, f); if (!H || !(d >= 0 && d < TURN_DEPTHS) || d !== Math.floor(d)) return null;
    var v = ringView(H.point, H.r * Math.pow(10, -d));
    return side === 'julia' ? normalize({ x: v.x, y: v.y, z: v.z, j: 1, cx: H.point[0], cy: H.point[1] }) : v;
  }
  // Which depth a view is at: the one whose zoom is nearest (in powers of ten).
  function turnDepth(view, c, f) {
    var H = forkHome(c, f); if (!H) return 0;
    var best = 0, bd = Infinity;
    for (var d = 0; d < TURN_DEPTHS; d++) { var g = Math.abs(Math.log(view.z * H.r * Math.pow(10, -d) / 0.78)); if (g < bd) { bd = g; best = d; } }
    return best;
  }
  // Is this view the Julia set of that copy's fork (c exactly its point)? Then the renderer paints it through λ.
  function turnOpen(view, c, f) { return atFork(view, forkHome(c, f)); }

  // Rung 19 (the wiggle in the stretch): the loop repeats the picture. c's hops land on the loop point w, and going
  // once round the loop (f^d, d hops) stretches everything near w by ρ = (f^d)'(w), the loop's multiplier (rung 18's
  // tanLei rho). The hops carry z = c onto w, so the Julia set round z = c repeats when zoomed by ρ: in by |ρ|,
  // turned by arg ρ (the rays come back, permuted: arg ρ is about 1/n of a turn for an n-arm fork, and the bit left
  // over is the rays' spiral). f^d is not quite a zoom (it curves), so the repeat is exact only in the limit, but its
  // gap shrinks as fast as the circle does. The Mandelbrot set round c is λ times the Julia set only in the limit
  // (rung 18), so it repeats under ρ too, with a gap that stays bigger and shrinks more slowly: that leftover is the
  // wiggle, where the two pictures still differ. Measured on rung 16's circle (r0, the copy's 0.01) and the circles
  // |ρ|, |ρ|², |ρ|³ times smaller: after each ρ-zoom, the cuts (turned by arg ρ) against the cuts one zoom before.
  var WIGGLE_ZOOMS = 3;
  // The worst gap (radians) between the cuts b (one zoom before) and the cuts a turned by t: each cut of a to the
  // nearest of b (the loop permutes the rays, so a ray need not land on itself).
  function cutGap(a, b, t) {
    var worst = 0;
    a.forEach(function (x) {
      var best = Infinity;
      b.forEach(function (y) { best = Math.min(best, Math.abs(wrapAngle(x + t - y))); });
      worst = Math.max(worst, best);
    });
    return worst;
  }
  var wiggleCache = {};
  function wiggle(c, f) {
    c = copyState(c); f = forkState(f); if (!c || !f) return null;
    var key = copyKey(c) + '|' + copyKey(f);
    if (key in wiggleCache) return wiggleCache[key];
    var S = turnStretch(c, f); if (!S) return (wiggleCache[key] = null);
    var P = S.point, rho = S.T.rho, size = Math.hypot(rho[0], rho[1]), turn = Math.atan2(rho[1], rho[0]), r0 = S.A.r;
    var zooms = [];
    for (var k = 0; k <= WIGGLE_ZOOMS; k++) {
      var r = r0 / Math.pow(size, k), mc = [], jc = [];
      for (var i = 0; i < S.A.rays.length; i++) {
        var m = rayCut(S.A.rays[i], P, r), j = rayCut(S.J.rays[i], P, r);
        if (m === null || j === null) return (wiggleCache[key] = null);
        mc.push(m); jc.push(j);
      }
      zooms.push({ k: k, r: r, mcuts: mc, jcuts: jc,
        mgap: k ? cutGap(mc, zooms[k - 1].mcuts, turn) : 0, jgap: k ? cutGap(jc, zooms[k - 1].jcuts, turn) : 0 });
    }
    return (wiggleCache[key] = { c: c, f: f, S: S, X: S.X, point: P, rho: rho, size: size, turn: turn, r0: r0, zooms: zooms,
      choices: wiggleChoices(size, S.stretch) });
  }
  // The guesses at "zoom by how much to see the same picture again?": |ρ| (right: the smallest), |λ| (rung 18's
  // stretch: that carries one picture onto the other, not a picture onto itself), 2 (one hop doubles angles), |ρ|²
  // (it repeats there too, but twice over). Smallest first; ids, not values, so two equal values stay apart.
  function wiggleChoices(size, stretch) {
    return [{ id: 'rho', v: size }, { id: 'lam', v: stretch }, { id: 'two', v: 2 }, { id: 'rho2', v: size * size }]
      .sort(function (a, b) { return a.v - b.v; });
  }
  // The view zoomed by ρ^k (k = 0..3) round the copy's fork: rung 16's ring view, in by |ρ|^k (the turn by k · arg ρ
  // is the renderer's: wiggleLam); side 'julia' is J_c round z = c, 'mandel' the Mandelbrot set round c.
  // From the fork's home (zoom k's r is r0 / |ρ|^k, as wiggle draws it).
  function wiggleView(c, f, k, side) {
    var W = forkHome(c, f); if (!W || !(k >= 0 && k <= WIGGLE_ZOOMS) || k !== Math.floor(k)) return null;
    var v = ringView(W.point, W.r / Math.pow(W.size, k));
    return side === 'julia' ? normalize({ x: v.x, y: v.y, z: v.z, j: 1, cx: W.point[0], cy: W.point[1] }) : v;
  }
  // Which zoom k a view is (centred on the fork, at one of the four zooms; Julia only for J_c of this very c), or −1
  // for any other view (panned, pinched, another Julia set): then nothing is turned. The centre is compared to a
  // thousandth of the deepest circle (a URL keeps x / y to 12 digits; c is kept exact).
  function wiggleStep(view, c, f) {
    var W = forkHome(c, f); if (!W) return -1;
    var tol = W.r / Math.pow(W.size, WIGGLE_ZOOMS) * 1e-3;
    if (Math.abs(view.x - W.point[0]) > tol || Math.abs(view.y - W.point[1]) > tol || (view.j && !atFork(view, W))) return -1;
    for (var k = 0; k <= WIGGLE_ZOOMS; k++) if (view.z === ringView(W.point, W.r / Math.pow(W.size, k)).z) return k;
    return -1;
  }
  // The turn the renderer paints zoom k with (a unit complex number, k · arg ρ), so the zoomed picture sits where the
  // one before it sat: pixel p shows the point P + (p − P) / e^{i k arg ρ}. null at k ≤ 0 (nothing to turn).
  function wiggleLam(W, k) { return W && k > 0 ? [Math.cos(k * W.turn), Math.sin(k * W.turn)] : null; }

  // Where rungs 13–19 open (step 46): the numbers their views need, as the chain works them out (test.js checks every
  // entry against pairing / copyTuning / tipTuning / turnStretch / wiggle to 1e-12: engines' Math can differ in the last
  // bit). Opening a rung, or picking a copy, an angle or a fork, flies there from these instead of working pairing (~140 ms
  // for any copy) and the chain (up to ~400 ms more on 1/9 · 8/63's 1/4 fork) out on the page's main thread; the worker
  // works the rung itself out (nearAsk). The fork's point is REACH_HOME's (one owner). A key not here falls back to the chain.
  // COPY_HOME: the copy's cusp, nucleus, size (pairing(c).L). TUNE_HOME: where the tuned ray lands (copyTuning's R:
  // point, nucleus, size). TIP_HOME: the copy's Misiurewicz point (tipTuning's point). NEAR_HOME: λ and ρ (tanLei's, rung 18 / 19).
  var COPY_HOME = {
    '3.7': [-1.75, 0, -1.7548776662466927, -5.877471754111438e-39, 0.0048776662466927245],
    '1.5': [-0.15472460551192524, 1.0310472277489522, -0.15652016683375503, 1.0322471089228318, 0.0021595729420146458],
    '7.15': [-1.9405507889761495, 0, -1.9407998065294847, -2.1019476964872256e-45, 0.0002490175533351735],
    '1.9': [0.36002961642884235, 0.6847634976384877, 0.359892739012579, 0.6847620202118129, 0.0001368853895509164]
  };
  var TUNE_HOME = {
    '3.7|1.3': [-1.7685291524581017, 0, -1.7728929033816239, -1.1863728457425373e-31, 0.004363750923522147],
    '3.7|1.7': [-1.7576996383816366, 0.012048625027095548, -1.7577830600830981, 0.013796143369485103, 0.001749508370160795],
    '3.7|2.7': [-1.7576996383838688, 0.012048625022939075, -1.7577830600830981, 0.013796143369485217, 0.0017495083742062165],
    '3.7|1.15': [-1.7504806115541287, 0.00977578406507496, -1.749909571687884, 0.01039790014066063, 0.0008444613314668688],
    '3.7|3.7': [-1.7857769425128731, 0, -1.7858656464106737, 2.571393892423754e-37, 0.00008870389780057941],
    '1.5|1.3': [-0.161357503717244, 1.03603108485696, -0.16286770706725526, 1.0373132408104249, 0.001981069924911913],
    '1.5|1.7': [-0.15437131911162078, 1.0371085788492038, -0.15394077914942939, 1.0377001964601809, 0.0007316939638003981],
    '1.5|2.7': [-0.15437131911162078, 1.0371085788492038, -0.15394077914942939, 1.0377001964601809, 0.0007316939638003981],
    '1.5|1.15': [-0.15257535678433204, 1.034539329040071, -0.15223587515397555, 1.0346050883185869, 0.0003457919317457001],
    '1.5|3.7': [-0.1673166955793078, 1.0411547246873465, -0.16734920820502147, 1.0411786611329732, 0.00004037355892210535],
    '7.15|1.3': [-1.9415377532554996, 0, -1.9417820903181982, 2.724227906335745e-31, 0.00024433706269855193],
    '7.15|1.7': [-1.9409278156397665, 0.0006411909570800756, -1.9409265663604212, 0.0007351258916767846, 0.00009394324156942106],
    '7.15|2.7': [-1.9409278156406522, 0.0006411909573054173, -1.9409265663604212, 0.0007351258916769172, 0.00009394324135601065],
    '7.15|1.15': [-1.940555235045027, 0.0004981492537620697, -1.9405236321996782, 0.0005284020556618535, 0.00004374896406695705],
    '7.15|3.7': [-1.9425142141326313, 0, -1.9425190463520605, 8.136624959598021e-37, 0.000004832219429262707],
    '1.9|1.3': [0.35947634367470527, 0.6847704800517574, 0.35933660192285877, 0.6847756474158962, 0.00013983725848739994],
    '1.9|1.7': [0.3598306109238996, 0.6851157179018145, 0.35983351862944923, 0.6851669527955012, 0.00005131733705732901],
    '1.9|2.7': [0.3598306109238996, 0.6851157179018145, 0.3598335186294491, 0.6851669527955012, 0.000051317337057322716],
    '1.9|1.15': [0.36002936556848936, 0.6850311266950356, 0.3600467799369143, 0.6850468483846621, 0.000023461281984402186],
    '1.9|3.7': [0.35891711435197265, 0.6847919409649339, 0.3589144322290689, 0.6847919337002061, 0.000002682132742282007]
  };
  var TIP_HOME = {
    '3.7|1.2': [-1.7903274919993457, 7.346839692639297e-40],
    '3.7|1.6': [-1.755919195459605, 0.018599393150347893],
    '3.7|1.4': [-1.7602532381508424, 0.02050671831609412],
    '3.7|5.12': [-1.782233250969636, 6.1509387598867345e-33],
    '1.5|1.2': [-0.1689871149278874, 1.0423702532716135],
    '1.5|1.6': [-0.15206107137134095, 1.0387547227850047],
    '1.5|1.4': [-0.15303004890897046, 1.0405553265400893],
    '1.5|5.12': [-0.16608461342776143, 1.0401032409607596],
    '7.15|1.2': [-1.9427620110482886, 6.291245765600883e-35],
    '7.15|1.6': [-1.9408091659639204, 0.0009874418394910075],
    '7.15|1.4': [-1.9410350696252818, 0.0010997679847264945],
    '7.15|5.12': [-1.9423125659874914, -4.988963328782873e-38],
    '1.9|1.2': [0.35877981081763377, 0.6847914524538772],
    '1.9|1.6': [0.3599045462945345, 0.6853021286946501],
    '1.9|1.4': [0.3597810287137672, 0.6853671827079911],
    '1.9|5.12': [0.3590323117187383, 0.6847879584281841]
  };
  var NEAR_HOME = {
    '3.7|1.2': [2.8234081896403915, -2.222627409626244e-34, -1.6887362402594657, 3.133151640437755e-34],
    '3.7|1.3': [1.8438978975129556, 0.8110003021271078, -0.6531088551718333, 1.157472923153127],
    '3.7|1.4': [1.1526859092073127, 0.7519143454501157, 0.014708565858581359, 1.198601455538286],
    '1.5|1.2': [1.9919834901877957, 0.6068202058507809, -1.687778970406173, -0.012452331805396288],
    '1.5|1.3': [1.0776007546551982, 0.9461068559552622, -0.6557389607723834, 1.1596179038499221],
    '1.5|1.4': [0.6047191560976637, 0.7586117103775616, 0.015401571996652319, 1.2000742755784932],
    '7.15|1.2': [2.7680243920082632, -1.9791804064633975e-30, -1.6808718238615517, 2.77168253432553e-30],
    '7.15|1.3': [1.7785517405395013, 0.7230724217042289, -0.6547053308117525, 1.1559273765433549],
    '7.15|1.4': [1.1010783511726967, 0.67680400525785, 0.013821323183482788, 1.199189327311106],
    '1.9|1.2': [1.344477296415827, 0.6751316456945398, -1.6758698965108376, -0.006263109320656934],
    '1.9|1.3': [0.6770115646727206, 0.7718131462642291, -0.656813588651438, 1.1562883344581159],
    '1.9|1.4': [0.360424388107284, 0.5852394801828364, 0.013767722997442389, 1.20018195242868]
  };

  function copyHome(c) {
    c = copyState(c); if (!c) return null;
    var h = COPY_HOME[copyKey(c)];
    if (h) return { point: [h[0], h[1]], nucleus: [h[2], h[3]], size: h[4] };
    var C = pairing(c); return C ? C.L : null;
  }
  function tuneHome(c, t) {
    c = copyState(c); t = tuneState(t); if (!c || !t) return null;
    var k = copyKey(c) + '|' + copyKey(t), h = TUNE_HOME[k];
    if (h) return { point: [h[0], h[1]], nucleus: [h[2], h[3]], size: h[4] };
    if (h === null) return null;
    var X = copyTuning(c, t); return X ? X.R : null;
  }
  function tipHome(c, t) {
    c = copyState(c); t = tipState(t); if (!c || !t) return null;
    var k = copyKey(c) + '|' + copyKey(t), h = TIP_HOME[k];
    if (h) return [h[0], h[1]];
    if (h === null) return null;
    var X = tipTuning(c, t); return X ? X.point : null;
  }
  // The copy's fork: { point (REACH_HOME), r (rung 16's circle, ARM_R × the copy's size), lam, stretch (rung 18's λ, |λ|),
  // rho, size, turn (rung 19's ρ, |ρ|, arg ρ) }, as turnStretch and wiggle work them out.
  function forkHome(c, f) {
    c = copyState(c); f = forkState(f); if (!c || !f) return null;
    var k = copyKey(c) + '|' + copyKey(f), P = REACH_HOME[k], h = NEAR_HOME[k], L = copyHome(c);
    if (P && h && L) {
      var lam = [h[0], h[1]], rho = [h[2], h[3]];
      return { point: [P[0], P[1]], r: ARM_R * L.size, lam: lam, stretch: Math.hypot(lam[0], lam[1]), rho: rho, size: Math.hypot(rho[0], rho[1]), turn: Math.atan2(rho[1], rho[0]) };
    }
    var W = wiggle(c, f);
    return W ? { point: W.point, r: W.r0, lam: W.S.lam, stretch: W.S.stretch, rho: W.rho, size: W.size, turn: W.turn } : null;
  }

  // Rung 20 (how fast the wiggle dies): rung 19's gap after one ρ-zoom, measured on circles 10, 100, 1000, 10000
  // times smaller, and set against the circle's size on a log scale. Five circles, four decades: from 0.1 × the
  // copy's size (RATE_TOP × rung 16's circle) down to 10⁻⁵ of it. Below that the gaps sink into 64-bit noise (the
  // circle is ~10⁻¹¹ wide round a point near 2). The rays must reach inside the smallest circle (divided by |ρ|
  // once more), so they are traced deeper than rungs 16 / 17 (RATE_DEPTH, both kinds: 1/9 · 8/63's 1/4 fork
  // needs it). log(gap) against log(r) is a line for each picture; its slope says how fast the gap dies: slope 1 means
  // 10× smaller circle, 10× smaller gap. The Julia set: slope 1 (f^d's bend is quadratic, so the gap is ∝ r). The
  // Mandelbrot set: about 0.86, about 7× per decade, and not a clean number: decade by decade the ratio creeps up
  // (about 6.3× → 8.3×), because gap / r grows by about the same step each decade (gap ≈ r · (a + b · log(1/r))):
  // a point c′ near c has its own multiplier ρ(c′), a little off ρ, and zooming down to r goes round the loop about
  // log(1/r) / log|ρ| times, so the drift adds up once per loop.
  var RATE_DECADES = 4, RATE_TOP = 10, RATE_DEPTH = 1000;
  // Least-squares slope of y against x.
  function lineFit(xs, ys) {
    var n = xs.length, mx = 0, my = 0, sxy = 0, sxx = 0, i;
    for (i = 0; i < n; i++) { mx += xs[i] / n; my += ys[i] / n; }
    for (i = 0; i < n; i++) { sxy += (xs[i] - mx) * (ys[i] - my); sxx += (xs[i] - mx) * (xs[i] - mx); }
    var slope = sxy / sxx, fit = { slope: slope, mx: mx, my: my };
    fit.at = lineAt(fit);
    return fit;
  }
  // The fitted line's value at x, read from the fit's own numbers (so a fit that crossed the worker seam gets it back).
  function lineAt(fit) { return function (x) { return fit.my + fit.slope * (x - fit.mx); }; }
  var rateCache = {};
  function wiggleRate(c, f) {
    c = copyState(c); f = forkState(f); if (!c || !f) return null;
    var key = copyKey(c) + '|' + copyKey(f);
    if (key in rateCache) return rateCache[key];
    var W = wiggle(c, f); if (!W) return (rateCache[key] = null);
    var P = W.point, X = W.X;
    var mrays = X.Ts.map(function (T) { return traceParamRay(T.k, T.n, RATE_DEPTH); });
    var jrays = X.Ts.map(function (T) { return traceRay(T.k, T.n, P, RATE_DEPTH, RAY_S); });
    var cuts = function (rays, r) { return rays.map(function (ry) { return rayCut(ry, P, r); }); };
    var top = RATE_TOP * W.r0, decades = [], xs = [], lj = [], lm = [];
    for (var d = 0; d <= RATE_DECADES; d++) {
      var r = top * Math.pow(10, -d), r2 = r / W.size;
      var mc = cuts(mrays, r), mc2 = cuts(mrays, r2), jc = cuts(jrays, r), jc2 = cuts(jrays, r2);
      if (mc.concat(mc2, jc, jc2).some(function (a) { return a === null; })) return (rateCache[key] = null);
      var D = { d: d, r: r, mcuts: mc, mcuts2: mc2, jcuts: jc, jcuts2: jc2, mgap: cutGap(mc2, mc, W.turn), jgap: cutGap(jc2, jc, W.turn) };
      decades.push(D); xs.push(Math.log10(r)); lj.push(Math.log10(D.jgap)); lm.push(Math.log10(D.mgap));
    }
    var fj = lineFit(xs, lj), fm = lineFit(xs, lm);
    var ratios = function (k) { return decades.slice(1).map(function (D, i) { return decades[i][k] / D[k]; }); };
    // gap / r against the decade, as a multiple of the first: flat for the Julia set, a steady climb for the Mandelbrot set.
    var perR = function (k) { return decades.map(function (D) { return (D[k] / D.r) / (decades[0][k] / decades[0].r); }); };
    var mperR = perR('mgap'), climb = lineFit(decades.map(function (D) { return D.d; }), mperR);
    var R = { c: c, f: f, W: W, X: X, point: P, rho: W.rho, size: W.size, turn: W.turn, top: top, mrays: mrays, jrays: jrays,
      decades: decades, jslope: fj.slope, mslope: fm.slope, jfit: fj, mfit: fm, jratios: ratios('jgap'), mratios: ratios('mgap'),
      jperR: perR('jgap'), mperR: mperR, climb: climb.slope, about: Math.round(Math.pow(10, fm.slope)) };
    R.choices = rateChoices(R.about);
    return (rateCache[key] = R);
  }
  // The guesses at "the circle shrinks 10×: how much does the Mandelbrot gap shrink?": 10× (as the Julia set's),
  // about N× (right: 10^slope, rounded), 2×, 100× (as fast as an area). Ids, smallest first.
  function rateChoices(about) {
    return [{ id: 'two', v: 2 }, { id: 'less', v: about }, { id: 'ten', v: 10 }, { id: 'hundred', v: 100 }];
  }
  // The view on decade d's circle round the copy's fork: rung 16's ring view (the Mandelbrot set).
  // Read from REACH_HOME (reachHome below: the fork's point and R.top, d's circle top × 10^−d as wiggleRate draws it), so
  // opening rungs 20–23 or picking a copy or a fork never works rung 20 out on the page's main thread (step 45).
  function rateView(c, f, d) {
    var H = reachHome(c, f); if (!H || !(d >= 0 && d <= RATE_DECADES) || d !== Math.floor(d)) return null;
    return ringView(H.point, H.top * Math.pow(10, -d));
  }
  // Which decade a view is on (centred on the fork, at one of the five zooms, not a Julia set), or −1.
  // From REACH_HOME too; z within 1e-9 (not ===): its numbers may sit one ulp off another engine's own wiggleRate.
  function rateDecade(view, c, f) {
    var H = reachHome(c, f); if (!H || view.j) return -1;
    var tol = H.top * Math.pow(10, -RATE_DECADES) * 1e-3;
    if (Math.abs(view.x - H.point[0]) > tol || Math.abs(view.y - H.point[1]) > tol) return -1;
    for (var d = 0; d <= RATE_DECADES; d++) if (Math.abs(view.z / ringView(H.point, H.top * Math.pow(10, -d)).z - 1) < 1e-9) return d;
    return -1;
  }
  // The log-log plot laid out in a w-px-wide box (height from the width, never stretched): x = decades down from the
  // biggest circle (0 left .. 4 right), y = log10 of the gap in degrees (up = bigger). Points and the fitted lines of
  // both pictures, y ticks at whole powers of ten. { w, h, box: [x0, y0, x1, y1], j: { pts, line }, m: { pts, line },
  // xticks: [{ d, x }], yticks: [{ p, y }] }, every coordinate in px inside the box.
  function ratePlot(R, w) {
    if (!R || !(w > 0)) return null;
    var h = Math.round(Math.max(200, Math.min(340, 0.62 * w))), x0 = 56, x1 = w - 16, y0 = 16, y1 = h - 44;
    var deg = function (a) { return Math.log10(a * 180 / Math.PI); }, all = [], toDeg = Math.log10(180 / Math.PI);
    var fitAt = function (fit, d) { return fit.at(Math.log10(R.top) - d) + toDeg; };
    R.decades.forEach(function (D) { all.push(deg(D.jgap), deg(D.mgap)); });
    [0, RATE_DECADES].forEach(function (d) { all.push(fitAt(R.jfit, d), fitAt(R.mfit, d)); });
    var lo = Math.floor(Math.min.apply(null, all)), hi = Math.ceil(Math.max.apply(null, all));
    if (hi === lo) hi = lo + 1;
    var X = function (d) { return x0 + (x1 - x0) * d / RATE_DECADES; }, Y = function (p) { return y1 - (y1 - y0) * (p - lo) / (hi - lo); };
    var side = function (k, fit) {
      // the fitted line, from the biggest circle (d = 0) to the smallest, in the plot's own log10(degrees) units
      var at = function (d) { return Y(fitAt(fit, d)); };
      return { pts: R.decades.map(function (D) { return [X(D.d), Y(deg(D[k]))]; }), line: [[X(0), at(0)], [X(RATE_DECADES), at(RATE_DECADES)]] };
    };
    var yt = [];
    for (var p = lo; p <= hi; p++) yt.push({ p: p, y: Y(p) });
    var xt = [];
    for (var d = 0; d <= RATE_DECADES; d++) xt.push({ d: d, x: X(d) });
    return { w: w, h: h, box: [x0, y0, x1, y1], j: side('jgap', R.jfit), m: side('mgap', R.mfit), xticks: xt, yticks: yt, lo: lo, hi: hi };
  }

  // Rung 21 (the wiggle's log): predict rung 20's climb from how fast the loop's multiplier drifts with c. Moving c
  // moves the loop point too, w(c), and ρ(c) = (f^d)′(w(c)) = 2u_0 · … · 2u_{d−1} with u_i = f^i(w), so
  // ρ′ / ρ = Σ u_i′ / u_i, u_0′ = w′ (rung 18's), u_{i+1}′ = 2u_i u_i′ + 1. A point c′ = c + ε near c sits on its own
  // Julia set's spiral, turned by arg ρ(c′) per loop instead of arg ρ: after n loops it has drifted
  // n · Im(ρ′/ρ · ε) radians, and getting down to a circle r takes n = log(1/r) / log|ρ| loops. Rung 20's gap
  // compares a cut on r (ε = r e^{iφ}) with the cut on r / |ρ| one loop further in (ε / ρ), so its log part is
  // gap ≈ r · log(1/r) / log|ρ| · |Im(q e^{iφ}) − Im(q e^{i(φ − arg ρ)}) / |ρ||, q = ρ′ / ρ: per decade (log(1/r) up by
  // log 10) gap / r climbs by b = log 10 / log|ρ| · max over the cuts of that bracket. Divided by the first circle's
  // gap / r, b is in rung 20's units (its climb). The cut directions φ turn a little from circle to circle (the rays'
  // spiral), so the bracket is averaged over the five circles. Measured, the prediction holds within 15% for all 12
  // copy × fork (measured / predicted 0.87..1.15): the climb is the drift, counted once per loop.
  function rhoDrift(c, hops, loop) {
    var T = tanLei(c, hops, loop), u = T.w, v = T.w, dz = [0, 0], i;
    for (i = 0; i < loop; i++) { dz = cmul([2 * v[0], 2 * v[1]], dz); dz[0] += 1; v = cmul(v, v); v = [v[0] + c[0], v[1] + c[1]]; }
    var du = cdiv(dz[0], dz[1], 1 - T.rho[0], -T.rho[1]), q = [0, 0];
    for (i = 0; i < loop; i++) {
      var t = cdiv(du[0], du[1], u[0], u[1]); q = [q[0] + t[0], q[1] + t[1]];
      du = cmul([2 * u[0], 2 * u[1]], du); du[0] += 1; u = cmul(u, u); u = [u[0] + c[0], u[1] + c[1]];
    }
    return { T: T, rho: T.rho, q: q, drho: cmul(q, T.rho), drift: Math.hypot(q[0], q[1]) };
  }
  var logCache = {};
  function wiggleLog(c, f) {
    c = copyState(c); f = forkState(f); if (!c || !f) return null;
    var key = copyKey(c) + '|' + copyKey(f);
    if (key in logCache) return logCache[key];
    chainWhole('rate', key);  // step 70: build on the whole entry, never on the view's projection of it
    var R = wiggleRate(c, f); if (!R) return (logCache[key] = null);
    var X = R.X, Dr = rhoDrift(R.point, X.hops, X.loop), q = Dr.q, lr = Math.log(R.size);
    var im = function (phi) { return q[0] * Math.sin(phi) + q[1] * Math.cos(phi); };  // Im(q e^{iφ})
    var bracket = function (cuts) {
      return Math.max.apply(null, cuts.map(function (phi) { return Math.abs(im(phi) - im(phi - R.turn) / R.size); }));
    };
    var B = R.decades.reduce(function (s, D) { return s + bracket(D.mcuts); }, 0) / R.decades.length;
    var b = Math.LN10 / lr * B, first = R.decades[0].mgap / R.decades[0].r;
    var measured = lineFit(R.decades.map(function (D) { return D.d; }), R.decades.map(function (D) { return D.mgap / D.r; })).slope;
    var L = { c: c, f: f, R: R, X: X, point: R.point, rho: Dr.rho, drho: Dr.drho, q: q, drift: Dr.drift, size: R.size, loops: Math.LN10 / lr,
      b: b, measured: measured, predicted: b / first, climb: R.climb, ratio: R.climb / (b / first),
      line: R.decades.map(function (D) { return 1 + b * D.d / first; }) };
    return (logCache[key] = L);
  }
  // The guess: "whose gap / r climbs fastest?" among one copy's forks (ids: the fork's key, or 'same'); right is the
  // fork with the biggest predicted climb.
  function logChoices(c) {
    c = copyState(c); if (!c) return null;
    var Ls = FORK_LIST.map(function (f) { return wiggleLog(c, f); });
    if (Ls.some(function (L) { return !L; })) return null;
    var best = Ls.reduce(function (a, L) { return L.predicted > a.predicted ? L : a; });
    return { forks: Ls, right: copyKey(best.f), ids: FORK_LIST.map(copyKey).concat(['same']) };
  }

  // Rung 22 (the wiggle's start): predict the whole Mandelbrot gap, not just its climb. A parameter ray of angle t at
  // depth s (potential log R / 2^s) is where c′ = c + ε sits on its own Julia set's ray of angle t at that depth, so
  // after the L hops: z_L(c′) − w(c′) = ζ(c′, s), the point L − 1 hops down that dynamic ray, measured from c′'s own
  // loop point. Both sides to first order in ε:
  //   α ε + α₂ ε² = ζ(c, s) · (1 + D(s) ε),   ζ(c, s) = β η + β₂ η²  (η: the Julia ray's own point at depth s, z − c),
  // α, β rung 18's; α₂ = ½ d²/dc² (z_L − w), β₂ = ½ (f^{L−1})″(c) (the hops' bend); D(s) = d/dc log ζ(c, s), how
  // the Julia set's own ray moves with c (the point on it held at its depth, the loop point moved with c). So
  //   ε = λ η · exp((D(s) − α₂/α) λη + (β₂/β) η),  λ = β / α:
  // rung 18's picture of J_c through λ, corrected by the hops' bend and by the drift D. D climbs by −ρ′/ρ (rung 21's q)
  // each trip round the loop (the climb, b) on top of a constant part D₀ (the drift's start); the Julia picture
  // through λ and the bend set the rest of a. Measured on rung 20's five circles for all 12 copy × fork: the four
  // smaller circles within 7% (measured / predicted 0.94..1.04), the biggest (0.1 × the copy's size) 0.99..1.34:
  // there D · ε is no longer small, the first order is not enough (the 1/2 forks hold, the 1/4 forks miss most).
  // The hops' bend: α₂ and β₂ (with w″, the loop point's own second derivative in c).
  function hopBend(c, hops, loop) {
    var L = hops + 1, z = [0, 0], dz = [0, 0], ddz = [0, 0], i, two = function (a) { return [2 * a[0], 2 * a[1]]; }, add = function (a, b) { return [a[0] + b[0], a[1] + b[1]]; };
    for (i = 1; i <= L; i++) { ddz = add(two(cmul(dz, dz)), two(cmul(z, ddz))); dz = add(two(cmul(z, dz)), [1, 0]); z = add(cmul(z, z), c); }
    var w = z, u = w, Fw = [1, 0], Fc = [0, 0], Fww = [0, 0], Fwc = [0, 0], Fcc = [0, 0];
    for (i = 0; i < loop; i++) {
      Fww = add(two(cmul(Fw, Fw)), two(cmul(u, Fww))); Fwc = add(two(cmul(Fw, Fc)), two(cmul(u, Fwc))); Fcc = add(two(cmul(Fc, Fc)), two(cmul(u, Fcc)));
      Fw = two(cmul(u, Fw)); Fc = add(two(cmul(u, Fc)), [1, 0]); u = add(cmul(u, u), c);
    }
    var one = [1 - Fw[0], -Fw[1]], wp = cdiv(Fc[0], Fc[1], one[0], one[1]), top = add(add(cmul(Fww, cmul(wp, wp)), two(cmul(Fwc, wp))), Fcc), wpp = cdiv(top[0], top[1], one[0], one[1]);
    var x = c, dx = [1, 0], ddx = [0, 0];
    for (i = 1; i < L; i++) { ddx = add(two(cmul(dx, dx)), two(cmul(x, ddx))); dx = two(cmul(x, dx)); x = add(cmul(x, x), c); }
    return { L: L, w: w, wp: wp, wpp: wpp, zL2: [ddz[0] / 2, ddz[1] / 2], alpha2: [(ddz[0] - wpp[0]) / 2, (ddz[1] - wpp[1]) / 2], beta2: [ddx[0] / 2, ddx[1] / 2] };
  }
  // D at a point z of J_c's ray (depth s): the ray point solves f^n(z) = its Böttcher target (n = ⌈s⌉), so moving c
  // moves it by z_c = −(∂f^n/∂c) / (∂f^n/∂z) (both scaled together: they overflow deep down); then ζ = f^{L−1}(z) − w
  // and D = (dζ/dc) / ζ, with w′ (rung 18's) the loop point's own move.
  function rayDriftAt(c, z, s, L, wp, w) {
    var n = Math.ceil(s - 1e-12), x = z, dzd = [1, 0], dcd = [0, 0], i;
    for (i = 0; i < n; i++) {
      dcd = cmul([2 * x[0], 2 * x[1]], dcd); dcd[0] += 1; dzd = cmul([2 * x[0], 2 * x[1]], dzd); x = cmul(x, x); x = [x[0] + c[0], x[1] + c[1]];
      var m = Math.hypot(dzd[0], dzd[1]); if (m > 1e100) { dzd = [dzd[0] / m, dzd[1] / m]; dcd = [dcd[0] / m, dcd[1] / m]; }
    }
    var zc = cdiv(-dcd[0], -dcd[1], dzd[0], dzd[1]), y = z, dy = zc;
    for (i = 1; i < L; i++) { dy = cmul([2 * y[0], 2 * y[1]], dy); dy[0] += 1; y = cmul(y, y); y = [y[0] + c[0], y[1] + c[1]]; }
    var zeta = [y[0] - w[0], y[1] - w[1]];
    return { D: cdiv(dy[0] - wp[0], dy[1] - wp[1], zeta[0], zeta[1]), zeta: zeta };
  }
  // The prediction built up in four stages, each a predicted Mandelbrot ray per tuned angle: 'julia' (rung 18's J_c
  // through λ), 'climb' (+ the drift's climb, −q per trip), 'drift' (+ its constant part: the whole D), 'bend' (+ α₂,
  // β₂: the whole first-order prediction). On rung 20's five circles: each stage's gap, the measured gaps (rung 20),
  // measured / predicted; the guess (the Mandelbrot gap against the Julia gap on the biggest circle).
  var START_STAGES = ['julia', 'climb', 'drift', 'bend'];
  var startCache = {};
  function wiggleStart(c, f) {
    c = copyState(c); f = forkState(f); if (!c || !f) return null;
    var key = copyKey(c) + '|' + copyKey(f);
    if (key in startCache) return startCache[key];
    chainWhole('rate', key);  // step 70: build on the whole entry, never on the view's projection of it
    var R = wiggleRate(c, f); if (!R) return (startCache[key] = null);
    var X = R.X, P = R.point, T = tanLei(P, X.hops, X.loop), B = hopBend(P, X.hops, X.loop), q = rhoDrift(P, X.hops, X.loop).q, lam = T.lam;
    var a2a = cdiv(B.alpha2[0], B.alpha2[1], T.alpha[0], T.alpha[1]), b2b = cdiv(B.beta2[0], B.beta2[1], T.beta[0], T.beta[1]);
    var cexp = function (a) { var m = Math.exp(a[0]); return [m * Math.cos(a[1]), m * Math.sin(a[1])]; };
    var rays = { julia: [], climb: [], drift: [], bend: [] }, ts = [], dre = [], dim = [];
    R.jrays.forEach(function (ry, i) {
      var out = { julia: [], climb: [], drift: [], bend: [] }, dead = false, seen = false;
      ry.forEach(function (z, j) {
        if (dead) return;
        var eta = [z[0] - P[0], z[1] - P[1]], le = cmul(lam, eta), at = function (e) { var m = cmul(le, cexp(e)); return [P[0] + m[0], P[1] + m[1]]; };
        if (j === 0) { START_STAGES.forEach(function (k) { out[k].push([P[0] + le[0], P[1] + le[1]]); }); return; }
        var s = j / RAY_S, D = rayDriftAt(P, z, s, T.L, B.wp, T.w).D, trips = s / X.loop, Dc = [-q[0] * trips, -q[1] * trips];
        // Far out (|z| ~ R) f^{L−1} overflows: no D yet, the point is J_c through λ. Deep in, ζ sinks into rounding: stop.
        if (!isFinite(D[0]) || !isFinite(D[1])) { if (seen) { dead = true; return; } D = [0, 0]; Dc = [0, 0]; } else seen = true;
        if (i === 0 && j % RAY_S === 0 && s >= 10 && seen) { ts.push(trips); dre.push(D[0]); dim.push(D[1]); }
        out.julia.push(at([0, 0]));
        out.climb.push(at(cmul(Dc, le)));
        out.drift.push(at(cmul(D, le)));
        var full = cmul([D[0] - a2a[0], D[1] - a2a[1]], le), bb = cmul(b2b, eta);
        out.bend.push(at([full[0] + bb[0], full[1] + bb[1]]));
      });
      START_STAGES.forEach(function (k) { rays[k].push(out[k]); });
    });
    var fr = lineFit(ts, dre), fi = lineFit(ts, dim);
    var circles = R.decades.map(function (Dd) {
      var r = Dd.r, r2 = r / R.size, gaps = {};
      START_STAGES.forEach(function (k) {
        var a = rays[k].map(function (ry) { return rayCut(ry, P, r2); }), b = rays[k].map(function (ry) { return rayCut(ry, P, r); });
        gaps[k] = a.concat(b).some(function (x) { return x === null; }) ? null : cutGap(a, b, R.turn);
      });
      return { d: Dd.d, r: r, mgap: Dd.mgap, jgap: Dd.jgap, gaps: gaps, pgap: gaps.bend, ratio: gaps.bend ? Dd.mgap / gaps.bend : null };
    });
    if (circles.some(function (C) { return C.pgap === null; })) return (startCache[key] = null);
    var unit = circles[0].jgap / circles[0].r, perJ = function (g, C) { return g / C.r / unit; };
    var rest = circles.slice(1).map(function (C) { return C.ratio; }), first = circles[0];
    var G = { c: c, f: f, R: R, X: X, point: P, T: T, B: B, lam: lam, q: q, a2a: a2a, b2b: b2b, rays: rays, circles: circles,
      dslope: [fr.slope, fi.slope], d0: [fr.at(0), fi.at(0)],
      jgap: first.jgap, against: first.mgap / first.jgap, unit: unit,
      mline: circles.map(function (C) { return perJ(C.mgap, C); }), pline: circles.map(function (C) { return perJ(C.pgap, C); }),
      stages: START_STAGES.map(function (k) { return { id: k, line: circles.map(function (C) { return perJ(C.gaps[k], C); }) }; }),
      a: { measured: perJ(first.mgap, first), predicted: perJ(first.pgap, first) }, first: first.ratio,
      rest: [Math.min.apply(null, rest), Math.max.apply(null, rest)] };
    G.choices = startChoices(G.against);
    return (startCache[key] = G);
  }
  // The guess: "the Julia gap on the biggest circle is X: the Mandelbrot gap on the same circle is…" smaller (< 0.7×),
  // about the same (0.7..1.5×), a few times bigger (1.5..6×), ten times or more (> 6×). Right: where it falls.
  function startChoices(against) {
    var right = against < 0.7 ? 'less' : against < 1.5 ? 'same' : against < 6 ? 'few' : 'ten';
    return { ids: ['less', 'same', 'few', 'ten'], right: right };
  }

  // Rung 23 (the wiggle's second order): carry rung 22's prediction to ε². Everything is a power series in ε (or η)
  // to ε³ ("jets": [value, d/dε, ½ d²/dε², ⅙ d³/dε³]), so no chain rule is written by hand:
  //   z_L(c + ε) by iterating z → z² + (c + ε) on jets; w(c + ε), the loop point, by Newton on jets (f^d(W) = W,
  //   each step doubles the orders that are right); f^{L−1}(c + η) in z the same way: α, α₂, α₃ and β, β₂, β₃.
  //   ζ(c + ε, s): the Julia ray point at depth s solves f^n(z) = its Böttcher target T (held fixed, as rung 22's
  //   rayDriftAt), so z(c + ε) is T pulled back n times, z_k = √(z_{k+1} − c − ε) on jets (the branch: the forward
  //   orbit's own point; implicit differentiation, contracting, no overflow), then L − 1 hops forward, minus W.
  //   log ζ = log ζ₀ + D ε + ½ E ε²: D rung 22's drift, E = d²/dc² log ζ its own drift with c.
  // Then log ε = log(λη) + b₂η + (b₃ − b₂²/2)η² + (D − a₂) ε + (½E − a₃ + a₂²/2) ε² (a_k = α_k/α, b_k = β_k/β), and ε
  // put back into its own first-order term: (D − a₂) ε = (D − a₂) λη (1 + E₁), E₁ = b₂η + (D − a₂) λη rung 22's
  // exponent. Built in four stages: 'first' (rung 22's), 'drift' (+ ½E (λη)²: D's own drift), 'hops' (+ α₃, β₃ and
  // the squares of α₂, β₂), 'cross' (+ the cross term (D − a₂) λη · E₁: the whole second order). Measured on the
  // biggest circle for all 12 copy × fork: D's drift and the third derivatives barely move it (2% at most); the cross
  // term closes it (rung 22's 0.99–1.34 becomes 0.98–1.05; the 1/4 forks 1.30–1.34 → 1.03–1.05): the first order had
  // put λη for ε in its own exponent, and where D · ε is big that is most of the miss. All five circles: 0.98–1.05.
  // JET = 4 since rung 25: α₄, β₄ (the ε⁴ terms of the hops) enter the third order; orders 0..3 are unchanged by it.
  // JET = 5 since rung 34: α₅, β₅ and d⁴/dc⁴ log ζ enter δ's fourth order; orders 0..4 are unchanged by it (bit for bit).
  var JET = 5;
  function jc(v) { var r = [v]; for (var i = 1; i <= JET; i++) r.push([0, 0]); return r; }
  function jv(v) { var r = jc(v); r[1] = [1, 0]; return r; }
  function jadd(a, b) { return a.map(function (x, i) { return [x[0] + b[i][0], x[1] + b[i][1]]; }); }
  function jsub(a, b) { return a.map(function (x, i) { return [x[0] - b[i][0], x[1] - b[i][1]]; }); }
  function jmul(a, b) {
    var r = [], n, i, s;
    for (n = 0; n <= JET; n++) { s = [0, 0]; for (i = 0; i <= n; i++) { var p = cmul(a[i], b[n - i]); s = [s[0] + p[0], s[1] + p[1]]; } r.push(s); }
    return r;
  }
  function jdiv(a, b) {
    var r = [], n, i, s;
    for (n = 0; n <= JET; n++) { s = a[n]; for (i = 1; i <= n; i++) { var p = cmul(b[i], r[n - i]); s = [s[0] - p[0], s[1] - p[1]]; } r.push(cdiv(s[0], s[1], b[0][0], b[0][1])); }
    return r;
  }
  // √a on jets, the root r0 given (the branch).
  function jsqrt(a, r0) {
    var r = [r0], n, i, s;
    for (n = 1; n <= JET; n++) { s = a[n]; for (i = 1; i < n; i++) { var p = cmul(r[i], r[n - i]); s = [s[0] - p[0], s[1] - p[1]]; } r.push(cdiv(s[0], s[1], 2 * r0[0], 2 * r0[1])); }
    return r;
  }
  function jetHops(c, hops, loop) {
    var L = hops + 1, C = jv(c), z = jc([0, 0]), i, it;
    for (i = 0; i < L; i++) z = jadd(jmul(z, z), C);
    var W = jc(z[0]);
    for (it = 0; it < 4; it++) {
      var u = W, du = jc([1, 0]);
      for (i = 0; i < loop; i++) { du = jmul(jmul(jc([2, 0]), u), du); u = jadd(jmul(u, u), C); }
      W = jsub(W, jdiv(jsub(u, W), jsub(du, jc([1, 0]))));
    }
    var A = jsub(z, W), y = jv(c);
    for (i = 1; i < L; i++) y = jadd(jmul(y, y), jc(c));
    return { L: L, W: W, A: A, Bt: y, alpha: A[1], alpha2: A[2], alpha3: A[3], alpha4: A[4], alpha5: A[5], beta: y[1], beta2: y[2], beta3: y[3], beta4: y[4], beta5: y[5] };
  }
  // D and E = d/dc D = d²/dc² log ζ at a point z of J_c's ray (depth s), W the loop point's jet.
  function rayBendAt(c, z, s, L, W) {
    var n = Math.ceil(s - 1e-12), xs = [z], x = z, i, C = jv(c);
    for (i = 0; i < n; i++) { x = cmul(x, x); x = [x[0] + c[0], x[1] + c[1]]; xs.push(x); }
    var Z = jc(xs[n]);
    for (i = n - 1; i >= 0; i--) Z = jsqrt(jsub(Z, C), xs[i]);
    for (i = 1; i < L; i++) Z = jadd(jmul(Z, Z), C);
    var zt = jsub(Z, W), D = cdiv(zt[1][0], zt[1][1], zt[0][0], zt[0][1]), l2 = cdiv(zt[2][0], zt[2][1], zt[0][0], zt[0][1]), DD = cmul(D, D);
    // F = d³/dc³ log ζ (rung 25): ⅙F = l₃ − D l₂ + D³/3, l_k = ζ_k / ζ₀.
    var l3 = cdiv(zt[3][0], zt[3][1], zt[0][0], zt[0][1]), Dl2 = cmul(D, l2), D3 = cmul(DD, D);
    // G = d⁴/dc⁴ log ζ (rung 34): G/24 = l₄ − D l₃ − l₂²/2 + D² l₂ − D⁴/4.
    var l4 = cdiv(zt[4][0], zt[4][1], zt[0][0], zt[0][1]), Dl3 = cmul(D, l3), l22 = cmul(l2, l2), DDl2 = cmul(DD, l2), D4 = cmul(DD, DD);
    return { D: D, E: [2 * l2[0] - DD[0], 2 * l2[1] - DD[1]], F: [6 * (l3[0] - Dl2[0] + D3[0] / 3), 6 * (l3[1] - Dl2[1] + D3[1] / 3)],
      G: [24 * (l4[0] - Dl3[0] - l22[0] / 2 + DDl2[0] - D4[0] / 4), 24 * (l4[1] - Dl3[1] - l22[1] / 2 + DDl2[1] - D4[1] / 4)], zeta: zt[0] };
  }
  var SECOND_STAGES = ['first', 'drift', 'hops', 'cross'];
  var secondCache = {};
  function wiggleSecond(c, f) {
    c = copyState(c); f = forkState(f); if (!c || !f) return null;
    var key = copyKey(c) + '|' + copyKey(f);
    if (key in secondCache) return secondCache[key];
    chainWhole('start', key);  // step 70: build on the whole entry, never on the view's projection of it
    var G = wiggleStart(c, f); if (!G) return (secondCache[key] = null);
    var R = G.R, X = G.X, P = G.point, J = jetHops(P, X.hops, X.loop), al = J.alpha, be = J.beta;
    var dv = function (a, b) { return cdiv(a[0], a[1], b[0], b[1]); }, add = function (a, b) { return [a[0] + b[0], a[1] + b[1]]; }, sc = function (a, k) { return [a[0] * k, a[1] * k]; };
    var lam = dv(be, al), a2 = dv(J.alpha2, al), a3 = dv(J.alpha3, al), b2 = dv(J.beta2, be), b3 = dv(J.beta3, be);
    var hb = add(b3, sc(cmul(b2, b2), -0.5)), ha = add(sc(a3, -1), sc(cmul(a2, a2), 0.5));
    var cexp = function (a) { var m = Math.exp(a[0]); return [m * Math.cos(a[1]), m * Math.sin(a[1])]; };
    var rays = { first: G.rays.bend, drift: [], hops: [], cross: [] }, Es = [];
    R.jrays.forEach(function (ry, i) {
      var out = { drift: [], hops: [], cross: [] }, dead = false, seen = false;
      ry.forEach(function (z, j) {
        if (dead) return;
        var eta = [z[0] - P[0], z[1] - P[1]], le = cmul(lam, eta), at = function (e) { var m = cmul(le, cexp(e)); return [P[0] + m[0], P[1] + m[1]]; };
        if (j === 0) { ['drift', 'hops', 'cross'].forEach(function (k) { out[k].push([P[0] + le[0], P[1] + le[1]]); }); return; }
        var B = rayBendAt(P, z, j / RAY_S, J.L, J.W), D = B.D, E = B.E;
        // as rung 22: far out (|z| ~ R) no D yet; deep in, ζ sinks into rounding: stop.
        if (![D[0], D[1], E[0], E[1]].every(isFinite)) { if (seen) { dead = true; return; } D = [0, 0]; E = [0, 0]; } else seen = true;
        if (i === 0 && seen) Es.push({ j: j, s: j / RAY_S, D: D, E: E });
        var Da = [D[0] - a2[0], D[1] - a2[1]], le2 = cmul(le, le), E1 = add(cmul(b2, eta), cmul(Da, le));
        var e1 = add(E1, cmul(sc(E, 0.5), le2)), e2 = add(e1, add(cmul(hb, cmul(eta, eta)), cmul(ha, le2))), e3 = add(e2, cmul(cmul(Da, le), E1));
        out.drift.push(at(e1)); out.hops.push(at(e2)); out.cross.push(at(e3));
      });
      ['drift', 'hops', 'cross'].forEach(function (k) { rays[k].push(out[k]); });
    });
    var circles = R.decades.map(function (Dd, i) {
      var r = Dd.r, r2 = r / R.size, gaps = {};
      SECOND_STAGES.forEach(function (k) {
        if (k === 'first') { gaps[k] = G.circles[i].pgap; return; }
        var a = rays[k].map(function (ry) { return rayCut(ry, P, r2); }), b = rays[k].map(function (ry) { return rayCut(ry, P, r); });
        gaps[k] = a.concat(b).some(function (x) { return x === null; }) ? null : cutGap(a, b, R.turn);
      });
      return { d: Dd.d, r: r, mgap: Dd.mgap, jgap: Dd.jgap, gaps: gaps, pgap: gaps.cross, first: Dd.mgap / gaps.first, ratio: gaps.cross ? Dd.mgap / gaps.cross : null };
    });
    if (circles.some(function (C) { return C.pgap === null; })) return (secondCache[key] = null);
    var unit = G.unit, perJ = function (g, C) { return g / C.r / unit; }, ratios = circles.map(function (C) { return C.ratio; });
    var S = { c: c, f: f, G: G, R: R, X: X, point: P, J: J, lam: lam, a2: a2, a3: a3, b2: b2, b3: b3, rays: rays, circles: circles, bends: Es,
      mline: G.mline, pline: circles.map(function (C) { return perJ(C.pgap, C); }), fline: G.pline,
      stages: SECOND_STAGES.map(function (k) { return { id: k, line: circles.map(function (C) { return perJ(C.gaps[k], C); }), big: circles[0].mgap / circles[0].gaps[k] }; }),
      firstBig: circles[0].first, big: circles[0].ratio, range: [Math.min.apply(null, ratios), Math.max.apply(null, ratios)] };
    S.choices = secondChoices(S.firstBig, S.big);
    return (secondCache[key] = S);
  }
  // The guess: "first order's measured / predicted on the biggest circle is X: with the ε² terms it…" barely moves
  // (less than a third of the way to 1), comes closer but still misses, closes the gap (within 5% of 1), overshoots
  // (below 0.95). Right: where the second order lands.
  function secondChoices(first, second) {
    var right = Math.abs(second - 1) < 0.05 ? 'close' : second < 0.95 ? 'over' : (first - second) < (first - 1) / 3 ? 'barely' : 'part';
    return { ids: ['barely', 'part', 'close', 'over'], right: right };
  }

  // Rung 24 (the series' reach): rung 23's second order held within 5% on all of rung 20's circles, the biggest a tenth
  // of the copy. How far out does it hold? Circles from a hundredth of the copy's size up to the whole copy (REACH_LIST,
  // × the copy's size, rung 16's ARM_R circle / ARM_R), each measured as rung 20 measures (the Mandelbrot rays' cuts on
  // r and r / |ρ|, turned by arg ρ, nearest cut: cutGap) and set against rung 22's first order and rung 23's second
  // order (the same, on their predicted rays). The measurement has its own edge: cutGap pairs each cut with the nearest
  // one, so once the gap reaches half the narrowest spacing between neighbouring cuts it can no longer tell a cut's own
  // ray from its neighbour's (the wiggle is as big as the arms' own spacing). Circles from there on are past the edge:
  // drawn, not counted. An order leaves 5% where it misses on two circles in a row (one stray miss is the rays' own
  // rounding: rung 22's first order wobbles ±6% on the small circles of the 1/4 forks), or misses on the last circle
  // before the edge; its reach is where |measured / predicted − 1| crosses 5%, read off the log-scale line between the
  // last circle that held and the first that missed. An order that never leaves holds to the edge (a lower bound).
  // Measured on all 12 copy × fork: the second order leaves 5% at 0.18–0.20 of the copy on the 1/3 forks and 0.24–0.29
  // on the 1/2 forks; on the 1/4 forks it holds to the edge (0.1 of the copy; the edge is at 0.15: four arms, the
  // narrowest spacing). The first order leaves at 0.013–0.024 on the 1/3 and 1/4 forks (10× nearer), but at 0.36–0.50 on
  // the 1/2 forks: there the second order does not reach further, it leaves first (D · ε is small there, and the ε²
  // terms kept are no bigger than the ε³ ones left out). How the reach scales: within one fork, with the copy's size (the
  // four copies, 36× apart in size, agree within 1.25× in copy units); across forks neither cleanly: |D| at a tenth of the
  // copy is 1.8× bigger on the 1/3 forks than on the 1/2 forks, the reach only 1.4× smaller. What stays nearly put is
  // |D| · ε at the reach itself (D where the ray meets that circle): 0.09–0.12 on all 12.
  var REACH_LIST = [0.01, 0.015, 0.02, 0.03, 0.05, 0.07, 0.1, 0.15, 0.2, 0.3, 0.5, 0.7, 1], REACH_TOL = 0.05, REACH_START = 6;  // REACH_START: 0.1, rung 20's biggest circle
  // The smallest angle between neighbouring cuts (radians), going round once.
  function cutSpacing(cuts) {
    var s = cuts.slice().sort(function (a, b) { return a - b; }), m = Infinity;
    s.forEach(function (x, i) { m = Math.min(m, (i + 1 < s.length ? s[i + 1] : s[0] + 2 * Math.PI) - x); });
    return m;
  }
  // Where an order leaves 5%, given its measured / predicted on the circles before the edge (null = no prediction
  // there: a miss): { out: index of the first miss of the run, or −1 (holds to the edge), reach: × the copy's size
  // (log-scale crossing; the edge's last circle if it holds; null if it misses from the first circle on), toEdge }.
  function reachOf(ratios, sizes) {
    var n = ratios.length, miss = function (q) { return q === null || !(Math.abs(q - 1) < REACH_TOL); }, k;
    for (k = 0; k < n; k++) if (miss(ratios[k]) && (k + 1 >= n || miss(ratios[k + 1]))) break;
    if (k >= n) return { out: -1, reach: n ? sizes[n - 1] : null, toEdge: true };
    if (k === 0) return { out: 0, reach: null, toEdge: false };
    var e0 = Math.abs(ratios[k - 1] - 1), e1 = ratios[k] === null ? Infinity : Math.abs(ratios[k] - 1);
    var t = isFinite(e1) && e1 > e0 ? (REACH_TOL - e0) / (e1 - e0) : 0.5;
    return { out: k, reach: sizes[k - 1] * Math.pow(sizes[k] / sizes[k - 1], Math.max(0, Math.min(1, t))), toEdge: false };
  }
  var reachCache = {};
  // D (rung 22's drift) at the Julia ray point whose first-order image λη lies nearest the circle: the drift's own size
  // there. Read from X's own numbers (rung 23's bends, rung 20's first Julia ray, λ, the point), so X.dAt comes back
  // whole when X crosses the worker seam.
  function reachDAt(X) {
    var S = X.S, P = X.point, jr = X.R.jrays[0], lamAbs = Math.hypot(S.lam[0], S.lam[1]);
    return function (r) {
      var best = null;
      S.bends.forEach(function (B) { var z = jr[B.j], d = Math.abs(Math.log(lamAbs * Math.hypot(z[0] - P[0], z[1] - P[1]) / r)); if (!best || d < best.d) best = { d: d, D: Math.hypot(B.D[0], B.D[1]) }; });
      return best ? best.D : null;
    };
  }
  function wiggleReach(c, f) {
    c = copyState(c); f = forkState(f); if (!c || !f) return null;
    var key = copyKey(c) + '|' + copyKey(f);
    if (key in reachCache) return reachCache[key];
    chainWhole('second', key);  // step 70: build on the whole entry, never on the view's projection of it
    var S = wiggleSecond(c, f); if (!S) return (reachCache[key] = null);
    // r = R.top × s / 0.1: the 0.1 circle is rung 20's biggest to the bit (R.top = RATE_TOP × rung 16's circle).
    var R = S.R, P = S.point, copy = R.top / REACH_LIST[REACH_START];
    var cuts = function (rays, r) { return rays.map(function (ry) { return rayCut(ry, P, r); }); };
    // A predicted ray far out can overflow (exp of a big exponent: NaN points); a cut there is no cut, the gap null, not NaN.
    var gapOn = function (rays, r) { var a = cuts(rays, r / R.size), b = cuts(rays, r); return a.concat(b).some(function (x) { return x === null || !isFinite(x); }) ? null : cutGap(a, b, R.turn); };
    var edge = -1;
    var circles = REACH_LIST.map(function (s, i) {
      var r = R.top * (s / REACH_LIST[REACH_START]), mc = cuts(R.mrays, r), mc2 = cuts(R.mrays, r / R.size), ok = mc.concat(mc2).every(function (x) { return x !== null; });
      var mgap = ok ? cutGap(mc2, mc, R.turn) : null, spacing = ok ? Math.min(cutSpacing(mc), cutSpacing(mc2)) : null;
      if (edge < 0 && !(ok && mgap < spacing / 2)) edge = i;
      var g1 = gapOn(S.rays.first, r), g2 = gapOn(S.rays.cross, r);
      return { i: i, s: s, r: r, mcuts: mc, mcuts2: mc2, mgap: mgap, spacing: spacing, past: edge >= 0, first: g1, second: g2,
        r1: mgap && g1 ? mgap / g1 : null, r2: mgap && g2 ? mgap / g2 : null };
    });
    if (edge < 0) edge = circles.length;
    if (edge < 2) return (reachCache[key] = null);
    var held = circles.slice(0, edge), sizes = held.map(function (C) { return C.s; });
    var first = reachOf(held.map(function (C) { return C.r1; }), sizes), second = reachOf(held.map(function (C) { return C.r2; }), sizes);
    var big = REACH_START;
    var X = { c: c, f: f, S: S, R: R, point: P, copy: copy, circles: circles, edge: edge, edgeSize: edge < circles.length ? circles[edge].s : null,
      lastSize: circles[edge - 1].s, big: big, first: first, second: second, dReach: null, dCopy: null };
    var dAt = reachDAt(X);
    X.dReach = second.reach ? dAt(second.reach * copy) * second.reach * copy : null; X.dCopy = dAt(REACH_LIST[big] * copy) * copy;
    X.dAt = dAt;
    X.choices = reachChoices(second, REACH_LIST[big]);
    return (reachCache[key] = X);
  }
  // The guess: "the second order holds within 5% out to a tenth of the copy: how much further does it reach?" — barely
  // (less than 1.5× further), about 2× (1.5–3×), 3× or more (but it still leaves before the edge), all the way to the
  // edge (it never leaves while the gap can be measured). Right: where it leaves.
  function reachChoices(second, from) {
    var k = second.reach / from, right = second.toEdge ? 'edge' : k < 1.5 ? 'barely' : k < 3 ? 'two' : 'more';
    return { ids: ['barely', 'two', 'more', 'edge'], right: right };
  }
  // The view on circle i of REACH_LIST round the copy's fork (the Mandelbrot set), and which circle a view is on (−1: none).
  // Where rungs 24–39 open (step 44): each copy × fork's point and rung 20's top circle (R.top), as wiggleReach works them
  // out (test.js checks every entry against wiggleReach to 1e-12: engines' Math can differ in the last bit, so
  // reachCircle reads a circle's zoom within 1e-9, not to the bit). Opening a rung, or picking a copy or a fork, flies
  // there from this table instead of working the chain up to rung 24 out on the page's main thread (~3 s on 1/9 · 8/63).
  // [x, y, R.top]; a copy × fork not here falls back to wiggleReach.
  var REACH_HOME = {
    '3.7|1.2': [-1.782233250969636, -1.0270881890309737e-36, 0.0004877666246692724],
    '3.7|1.3': [-1.7576944921030517, 0.01768034411750332, 0.0004877666246692724],
    '3.7|1.4': [-1.7484021321123493, 0.011698601225746412, 0.0004877666246692724],
    '1.5|1.2': [-0.1660846134277615, 1.0401032409607598, 0.0002159572942014646],
    '1.5|1.3': [-0.15288857870789643, 1.0389353303273414, 0.0002159572942014646],
    '1.5|1.4': [-0.15142391432572458, 1.034662413293091, 0.0002159572942014646],
    '7.15|1.2': [-1.9423125659874918, -5.348969493981737e-34, 0.00002490175533351735],
    '7.15|1.3': [-1.9409080630491942, 0.0009434993507625896, 0.00002490175533351735],
    '7.15|1.4': [-1.9404411201961485, 0.0005904912643804867, 0.00002490175533351735],
    '1.9|1.2': [0.35903231171873834, 0.684787958428184, 0.00001368853895509164],
    '1.9|1.3': [0.35984880988134643, 0.6852803066372898, 0.00001368853895509164],
    '1.9|1.4': [0.36009210159382476, 0.6850787718048262, 0.00001368853895509164]
  };
  function reachHome(c, f) {
    c = copyState(c); f = forkState(f); if (!c || !f) return null;
    var h = REACH_HOME[copyKey(c) + '|' + copyKey(f)];
    if (h) return { point: [h[0], h[1]], top: h[2] };
    var X = wiggleReach(c, f);
    return X ? { point: X.point, top: X.R.top } : null;
  }
  function reachView(c, f, i) {
    var H = reachHome(c, f); if (!H || !(i >= 0 && i < REACH_LIST.length) || i !== Math.floor(i)) return null;
    return ringView(H.point, H.top * (REACH_LIST[i] / REACH_LIST[REACH_START]));
  }
  // From REACH_HOME as reachView (step 45: rung 39 and rungs 24–27 read their circle with no chain on this thread);
  // circle i's r is R.top × s / 0.1 as wiggleReach draws it.
  function reachCircle(view, c, f) {
    var H = reachHome(c, f); if (!H || view.j) return -1;
    var rOf = function (i) { return H.top * (REACH_LIST[i] / REACH_LIST[REACH_START]); }, tol = rOf(0) * 1e-3;
    if (Math.abs(view.x - H.point[0]) > tol || Math.abs(view.y - H.point[1]) > tol) return -1;
    // z within 1e-9 (not ===): REACH_HOME's views come from numbers another engine's Math may round one ulp apart.
    for (var i = 0; i < REACH_LIST.length; i++) if (Math.abs(view.z / ringView(H.point, rOf(i)).z - 1) < 1e-9) return i;
    return -1;
  }

  // Rung 25 (the third order): carry rung 23's series one order further, to ε³. With a_k = α_k/α, b_k = β_k/β and
  // log ζ(c + ε) = log ζ₀ + D ε + ½E ε² + ⅙F ε³ (F = d³/dc³ log ζ, rayBendAt), the equation log A(ε) = log ζ(c + ε) reads
  //   log ε = log(λη) + Bη(η) + g(ε),  Bη = b₂η + h₂η² + h₃η³,  g = (D − a₂) ε + H ε² + K ε³,
  //   h₂ = b₃ − b₂²/2, h₃ = b₄ − b₂b₃ + b₂³/3, H = ½E − a₃ + a₂²/2, K = ⅙F − (a₄ − a₂a₃ + a₂³/3)
  // (log of 1 + x to x³). Put ε = λη e^X (u = λη) and solve for X order by order: X₁ = b₂η + (D − a₂)u (rung 22's
  // exponent), X₂ = rung 23's, and
  //   X₃ = Bη + (D − a₂)u (1 + X₂ + ½X₁²) + H u² (1 + 2X₁) + K u³.
  // Built in four stages on top of the second order: 'second' (rung 23's), 'drift3' (+ ⅙F u³: D's second drift),
  // 'hops3' (+ h₃η³ − (a₄ − a₂a₃ + a₂³/3)u³: α₄, β₄), 'cross3' (+ the cross terms: the whole third order). Each measured
  // on rung 24's circles (the same cuts, the same edge) and set against the first and second orders. And one line more,
  // 'solved': rung 22's own first-order equation, ε = λη exp(b₂η + (D − a₂) ε), solved for ε (fixed point) instead of
  // expanded in powers of λη: no new term, only no expansion.
  // Measured on all 12 copy × fork: the third order closes the 1/2 forks' overshoot (it leaves 5% at 0.43–0.53 of the
  // copy, the second order at 0.24–0.29, the first at 0.36–0.50), but does not move the 1/3 forks' 0.2 (0.16–0.18, the
  // second order 0.18–0.20: a little nearer); on the 1/4 forks it holds to the edge as the second order did, tighter on
  // the small circles. |D| · ε at the third order's reach: 0.10–0.12. What runs out is not the ε³ terms: E and F are
  // tiny there (½|E|ε² ≤ 0.005, ⅙|F|ε³ ≤ 0.0005 at the second order's reach). It is the series itself: ε = u e^{(D − a₂)ε}
  // (the rest is small) is Lambert's W, ε = −W(−(D − a₂)u) / (D − a₂), and W's power series converges only for
  // |(D − a₂)u| < 1/e ≈ 0.37. Where the third order leaves on the 1/2 and 1/3 forks, |(D − a₂)λη| is 0.35–0.40; the
  // 1/3 forks' second order had already reached it (0.38–0.39), so no further order moves their 0.2; on the 1/4 forks
  // the edge comes first (0.40–0.43 at 0.1). 'solved' meets no such wall: within 3.1% out to the whole copy on the 1/2
  // forks and within 1.5% to the edge on the 1/3 and 1/4 forks.
  var THIRD_STAGES = ['second', 'drift3', 'hops3', 'cross3'];
  // The exponent X, order by order, at one ray point: co = { b2, h2, h3, a2, ha, k3 } (ha = −a₃ + a₂²/2, k3 =
  // a₄ − a₂a₃ + a₂³/3), η, u = λη and D, E, F there. X1, X2 (rung 23's) and the third order's three stages d3, o3, c3.
  function thirdExponent(co, eta, u, D, E, F) {
    var add = function (a, b) { return [a[0] + b[0], a[1] + b[1]]; }, sc = function (a, k) { return [a[0] * k, a[1] * k]; };
    var Da = [D[0] - co.a2[0], D[1] - co.a2[1]], H = add(sc(E, 0.5), co.ha), u2 = cmul(u, u), u3 = cmul(u2, u), e2 = cmul(eta, eta), Du = cmul(Da, u);
    var X1 = add(cmul(co.b2, eta), Du), X2 = add(add(X1, cmul(H, u2)), add(cmul(co.h2, e2), cmul(Du, X1)));
    var d3 = add(X2, cmul(sc(F, 1 / 6), u3)), o3 = add(d3, add(cmul(co.h3, cmul(e2, eta)), sc(cmul(co.k3, u3), -1)));
    var c3 = add(o3, add(cmul(Du, add(add(X2, sc(X1, -1)), sc(cmul(X1, X1), 0.5))), sc(cmul(H, cmul(u2, X1)), 2)));
    return { X1: X1, X2: X2, d3: d3, o3: o3, c3: c3, Du: Du };
  }
  var thirdCache = {};
  // |(D − a₂)λη| (the Lambert-W variable) on the first ray where it meets circle sz (× the copy), read from T's own bends.
  function thirdDuAt(T) {
    return function (sz) { var t = sz * T.X.copy, q = T.bends.reduce(function (b, p) { return !b || Math.abs(Math.log(p.u / t)) < Math.abs(Math.log(b.u / t)) ? p : b; }, null); return q ? q.du : null; };
  }
  function wiggleThird(c, f) {
    c = copyState(c); f = forkState(f); if (!c || !f) return null;
    var key = copyKey(c) + '|' + copyKey(f);
    if (key in thirdCache) return thirdCache[key];
    chainWhole('reach', key);  // step 70: build on the whole entry, never on the view's projection of it
    var X = wiggleReach(c, f); if (!X) return (thirdCache[key] = null);
    var S = X.S, R = X.R, P = X.point, J = S.J, al = J.alpha, be = J.beta;
    var dv = function (a, b) { return cdiv(a[0], a[1], b[0], b[1]); }, add = function (a, b) { return [a[0] + b[0], a[1] + b[1]]; }, sc = function (a, k) { return [a[0] * k, a[1] * k]; };
    var lam = S.lam, a2 = S.a2, a3 = S.a3, a4 = dv(J.alpha4, al), b2 = S.b2, b3 = S.b3, b4 = dv(J.beta4, be);
    var h2 = add(b3, sc(cmul(b2, b2), -0.5)), ha = add(sc(a3, -1), sc(cmul(a2, a2), 0.5));
    var h3 = add(add(b4, sc(cmul(b2, b3), -1)), sc(cmul(b2, cmul(b2, b2)), 1 / 3)), k3 = add(add(a4, sc(cmul(a2, a3), -1)), sc(cmul(a2, cmul(a2, a2)), 1 / 3));
    // δ's fourth order (rung 34): h₄ = b₅ − b₂b₄ − b₃²/2 + b₂²b₃ − b₂⁴/4, k₄ = a₅ − a₂a₄ − a₃²/2 + a₂²a₃ − a₂⁴/4 (log of 1 + x to x⁴).
    var a5 = dv(J.alpha5, al), b5 = dv(J.beta5, be), b22 = cmul(b2, b2), a22 = cmul(a2, a2);
    var h4 = add(add(add(b5, sc(cmul(b2, b4), -1)), sc(cmul(b3, b3), -0.5)), add(cmul(b22, b3), sc(cmul(b22, b22), -0.25)));
    var k4 = add(add(add(a5, sc(cmul(a2, a4), -1)), sc(cmul(a3, a3), -0.5)), add(cmul(a22, a3), sc(cmul(a22, a22), -0.25)));
    var co = { b2: b2, h2: h2, h3: h3, a2: a2, ha: ha, k3: k3, h4: h4, k4: k4 };
    var cexp = function (a) { var m = Math.exp(a[0]); return [m * Math.cos(a[1]), m * Math.sin(a[1])]; };
    var rays = { second: S.rays.cross, drift3: [], hops3: [], cross3: [], solved: [] }, Fs = [];
    // rung 22's equation solved: X = b₂η + (D − a₂) λη e^X by Newton from x0 (the ray's previous point: the root followed
    // along the ray); null if it will not settle.
    var solve = function (b, du, x0) {
      var x = x0, dx = Infinity;
      for (var it = 0; it < 60 && dx > 1e-14; it++) {
        var e = cmul(du, cexp(x)), g = [x[0] - b[0] - e[0], x[1] - b[1] - e[1]], st = cdiv(g[0], g[1], 1 - e[0], -e[1]);
        if (!isFinite(st[0]) || !isFinite(st[1])) return null;
        x = [x[0] - st[0], x[1] - st[1]]; dx = Math.hypot(st[0], st[1]);
      }
      return dx < 1e-10 ? x : null;
    };
    R.jrays.forEach(function (ry, i) {
      var out = { drift3: [], hops3: [], cross3: [], solved: [] }, dead = false, seen = false, sx = [0, 0];
      ry.forEach(function (z, j) {
        if (dead) return;
        var eta = [z[0] - P[0], z[1] - P[1]], u = cmul(lam, eta), at = function (e) { var m = cmul(u, cexp(e)); return [P[0] + m[0], P[1] + m[1]]; };
        if (j === 0) { ['drift3', 'hops3', 'cross3'].forEach(function (k) { out[k].push([P[0] + u[0], P[1] + u[1]]); }); return; }
        var B = rayBendAt(P, z, j / RAY_S, J.L, J.W), D = B.D, E = B.E, F = B.F;
        // as rungs 22, 23: far out (|z| ~ R) no D yet; deep in, ζ sinks into rounding: stop.
        if (![D[0], D[1], E[0], E[1], F[0], F[1]].every(isFinite)) { if (seen) { dead = true; return; } D = [0, 0]; E = [0, 0]; F = [0, 0]; } else seen = true;
        var Q = thirdExponent(co, eta, u, D, E, F), Du = Q.Du, uu = Math.hypot(u[0], u[1]);
        if (i === 0 && seen) Fs.push({ j: j, s: j / RAY_S, u: uu, D: D, E: E, F: F, du: Math.hypot(Du[0], Du[1]), x1: Math.hypot(Q.X1[0], Q.X1[1]), e2: Math.hypot(E[0], E[1]) * uu * uu / 2, f3: Math.hypot(F[0], F[1]) * uu * uu * uu / 6 });
        out.drift3.push(at(Q.d3)); out.hops3.push(at(Q.o3)); out.cross3.push(at(Q.c3));
        // A point where Newton will not settle (far out, λη big) is left out of the ray.
        var xs = solve(cmul(b2, eta), Du, sx);
        if (xs) { out.solved.push(at(xs)); sx = xs; }
      });
      ['drift3', 'hops3', 'cross3', 'solved'].forEach(function (k) { rays[k].push(out[k]); });
    });
    var gapOn = function (rs, r) {
      var a = rs.map(function (ry) { return rayCut(ry, P, r / R.size); }), b = rs.map(function (ry) { return rayCut(ry, P, r); });
      return a.concat(b).some(function (x) { return x === null || !isFinite(x); }) ? null : cutGap(a, b, R.turn);
    };
    var circles = X.circles.map(function (C) {
      var gaps = {};
      THIRD_STAGES.forEach(function (k) { gaps[k] = k === 'second' ? C.second : gapOn(rays[k], C.r); });
      var sv = gapOn(rays.solved, C.r);
      return { i: C.i, s: C.s, r: C.r, past: C.past, mgap: C.mgap, mcuts: C.mcuts, mcuts2: C.mcuts2, gaps: gaps, first: C.first, second: C.second, third: gaps.cross3, solved: sv,
        r1: C.r1, r2: C.r2, r3: C.mgap && gaps.cross3 ? C.mgap / gaps.cross3 : null, rs: C.mgap && sv ? C.mgap / sv : null };
    });
    var held = circles.slice(0, X.edge), sizes = held.map(function (C) { return C.s; }), third = reachOf(held.map(function (C) { return C.r3; }), sizes);
    var solved = reachOf(held.map(function (C) { return C.rs; }), sizes), worst = Math.max.apply(null, held.map(function (C) { return C.rs === null ? Infinity : Math.abs(C.rs - 1); }));
    // At the second order's reach (a tenth of the copy where it holds to the edge), on the first ray: |X₁|, ½|E|ε², ⅙|F|ε³.
    var at2 = (X.second.reach || REACH_LIST[REACH_START]) * X.copy, near2 = Fs.reduce(function (b, q) { return !b || Math.abs(Math.log(q.u / at2)) < Math.abs(Math.log(b.u / at2)) ? q : b; }, null);
    var first0 = function (o) { return o.reach && !o.toEdge ? T.duAt(o.reach) : null; };
    var T = { c: c, f: f, X: X, S: S, R: R, point: P, co: co, a4: a4, b4: b4, h3: h3, k3: k3, rays: rays, atReach: near2, circles: circles, bends: Fs, edge: X.edge,
      first: X.first, second: X.second, third: third, solved: solved, worst: worst, lastSize: X.lastSize, edgeSize: X.edgeSize,
      dReach: third.reach ? X.dAt(third.reach * X.copy) * third.reach * X.copy : null };
    // |(D − a₂)λη| (the Lambert-W variable) on the first ray where it meets circle sz (× the copy): the wall is 1/e.
    T.duAt = thirdDuAt(T);
    T.wall = { first: first0(X.first), second: first0(X.second), third: first0(third) };
    T.choices = thirdChoices(X.second, third);
    return (thirdCache[key] = T);
  }
  // The guess: "the second order leaves 5% at X of the copy: with the ε³ terms it leaves…" nearer (under 0.8× as far),
  // about the same place (0.8–1.25×, or both hold to the edge), further out (1.25× or more, or to the edge where the
  // second order left). Right: where the third order leaves.
  function thirdChoices(second, third) {
    var k = second.toEdge ? (third.toEdge ? 1 : third.reach / second.reach) : third.toEdge ? Infinity : third.reach / second.reach;
    return { ids: ['nearer', 'same', 'further'], right: k < 0.8 ? 'nearer' : k < 1.25 ? 'same' : 'further' };
  }

  // Rung 26 (past the edge): rung 24's gap reader (cutGap) pairs each cut on r / |ρ|, turned by arg ρ, with the nearest
  // cut on r, so once the wiggle reaches half the narrowest spacing between cuts it can no longer tell a ray's own cut
  // from its neighbour's: the edge (0.3 of the copy on the 1/3 forks, 0.1 on the 1/4 forks). This reader knows which ray
  // is which. The ρ-zoom about the fork c is f^d at the loop point w carried back through f^l (l = the rays' head, d =
  // the loop): it takes the ray at angle θ to the ray at angle θ′ with 2^l θ′ = 2^{l+d} θ (mod 1), the rays' own angles
  // doubled through the loop (rayPartners). So each ray's cut on r / |ρ|, turned by arg ρ, is set against its partner's
  // cut on r, not the nearest cut; the offset is followed outwards circle by circle (each one unwrapped against the one
  // before), so even an offset past half a turn stays the ray's own. Before the edge it equals cutGap on every circle
  // (to rounding); past the edge it keeps reading. Was the edge real? On the 1/3 forks the nearest cut stays the ray's
  // own out to the whole copy (the edge was a caution there); on the 1/4 forks it does too out to 0.3 of the copy, then
  // the ray's own offset passes 90° (106–168°) and nearest-cut pairing reads 92–101° instead. The same reader measures the predicted rays (first, second, third
  // order, rung 22's equation solved), now on all thirteen circles out to the whole copy.
  // Measured on all 12 copy × fork: the solved equation holds within 5% out to the whole copy on the 1/2 forks (worst
  // 3.0%) and the 1/3 forks (worst 2.8%); on the 1/4 forks it leaves 5% at 0.6–0.9 of the copy (worst 7.5% at the whole
  // copy). Is that the equation? The terms it drops (h₂η² + h₃η³ from the hops, Hε² + Kε³ from D's drift and the hops'
  // bend) are, on every circle, at least as big as its miss there (the measured cut against the solved cut, ray by ray):
  // past the edge on the 1/4 forks the miss is 5–8°, the dropped terms 14–32°. So nothing else (other copies' rays, the
  // copy's own edge) is needed: it is the equation's own truncation. Put the dropped terms back as their power series
  // and it is worse, not better (they diverge out there, as rung 25's series did): the next step needs them in closed form.
  // The doubling of k/n (an exact fraction) m times, mod 1: k · 2^m mod n, one doubling at a time (2k < 2^53: exact).
  function doubleMod(k, n, m) { for (var i = 0; i < m; i++) k = (2 * k) % n; return k; }
  // For each ray (a tuned angle T: k/n, head T.pre) the index of the ray the ρ-zoom carries it to: 2^l θ′ = 2^{l+d} θ;
  // −1 if none of them is (never, for a fork offered).
  function rayPartners(Ts, d) {
    var red = function (k, n) { var g = gcd(k, n) || 1; return (k / g) + '/' + (n / g); };
    var own = Ts.map(function (T) { return red(doubleMod(T.k, T.n, T.pre), T.n); });
    return Ts.map(function (T) { return own.indexOf(red(doubleMod(T.k, T.n, T.pre + d), T.n)); });
  }
  // The ray-by-ray gap: a = cuts on r / |ρ|, b = cuts on r, t = arg ρ, pair = rayPartners; prev = the offsets on the
  // circle before (or null): each offset is unwrapped against it. { offs, gap: the worst |offset| }, or null if a cut is missing.
  function rayGap(a, b, t, pair, prev) {
    if (a.concat(b).some(function (x) { return x === null || !isFinite(x); }) || pair.some(function (j) { return j < 0; })) return null;
    var offs = a.map(function (x, i) { var v = wrapAngle(x + t - b[pair[i]]); return prev ? prev[i] + wrapAngle(v - prev[i]) : v; });
    return { offs: offs, gap: Math.max.apply(null, offs.map(Math.abs)) };
  }
  var PAST_ORDERS = ['first', 'second', 'third', 'solved'];
  var pastCache = {};
  function wigglePast(c, f) {
    c = copyState(c); f = forkState(f); if (!c || !f) return null;
    var key = copyKey(c) + '|' + copyKey(f);
    if (key in pastCache) return pastCache[key];
    chainWhole('third', key);  // step 70: build on the whole entry, never on the view's projection of it
    var T = wiggleThird(c, f); if (!T) return (pastCache[key] = null);
    var X = T.X, S = T.S, R = T.R, P = T.point, J = S.J, lam = S.lam, co = T.co, pair = rayPartners(R.X.Ts, R.X.loop);
    if (pair.some(function (j) { return j < 0; })) return (pastCache[key] = null);
    var sets = { m: R.mrays, first: S.rays.first, second: S.rays.cross, third: T.rays.cross3, solved: T.rays.solved }, read = {};
    Object.keys(sets).forEach(function (k) {
      var prev = null;
      read[k] = X.circles.map(function (C) {
        var rs = sets[k], g = rayGap(rs.map(function (ry) { return rayCut(ry, P, C.r / R.size); }), rs.map(function (ry) { return rayCut(ry, P, C.r); }), R.turn, pair, prev);
        prev = g ? g.offs : null;
        return g;
      });
    });
    var add = function (a, b) { return [a[0] + b[0], a[1] + b[1]]; }, sc = function (a, k) { return [a[0] * k, a[1] * k]; };
    // The solved equation's miss on circle r: the measured cut against the solved cut, ray by ray (worst, radians); and the
    // size of what it drops there, |h₂η² + h₃η³ + Hε² + Kε³| at the Julia ray point whose λη lies nearest the circle (worst over the rays).
    var missOn = function (r) {
      var cut = 0, drop = 0;
      R.jrays.forEach(function (ry, i) {
        var cm = rayCut(R.mrays[i], P, r), cs = rayCut(T.rays.solved[i], P, r);
        if (cm !== null && cs !== null) cut = Math.max(cut, Math.abs(wrapAngle(cm - cs)));
        var best = null;
        ry.forEach(function (z, j) { if (!j) return; var eta = [z[0] - P[0], z[1] - P[1]], u = cmul(lam, eta), d = Math.abs(Math.log(Math.hypot(u[0], u[1]) / r)); if (!best || d < best.d) best = { d: d, j: j, eta: eta, u: u }; });
        if (!best) return;
        var B = rayBendAt(P, ry[best.j], best.j / RAY_S, J.L, J.W);
        if (![B.E[0], B.E[1], B.F[0], B.F[1]].every(isFinite)) return;
        var e = best.u, e2 = cmul(e, e), n2 = cmul(best.eta, best.eta), H = add(sc(B.E, 0.5), co.ha), K = add(sc(B.F, 1 / 6), sc(co.k3, -1));
        var dr = add(add(cmul(co.h2, n2), cmul(co.h3, cmul(n2, best.eta))), add(cmul(H, e2), cmul(K, cmul(e2, e))));
        drop = Math.max(drop, Math.hypot(dr[0], dr[1]));
      });
      return { cut: cut, drop: drop };
    };
    var circles = X.circles.map(function (C, i) {
      var m = read.m[i], g = function (k) { return read[k][i] ? read[k][i].gap : null; }, mg = m ? m.gap : null;
      var o = { i: i, s: C.s, r: C.r, past: C.past, cutGap: C.mgap, mgap: mg, offs: m ? m.offs : null, mcuts: C.mcuts, mcuts2: C.mcuts2, miss: missOn(C.r) };
      PAST_ORDERS.forEach(function (k) { var v = g(k); o[k] = v; o['q' + k] = mg && v ? mg / v : null; });
      return o;
    });
    var sizes = circles.map(function (C) { return C.s; }), reach = {};
    PAST_ORDERS.forEach(function (k) { reach[k] = reachOf(circles.map(function (C) { return C['q' + k]; }), sizes); });
    var worstOf = function (cs) { return cs.length ? Math.max.apply(null, cs.map(function (C) { return C.qsolved === null ? Infinity : Math.abs(C.qsolved - 1); })) : 0; };
    var V = { c: c, f: f, T: T, X: X, S: S, R: R, point: P, pair: pair, circles: circles, edge: X.edge, edgeSize: X.edgeSize, lastSize: X.lastSize,
      reach: reach, solved: reach.solved, worst: worstOf(circles), worstBefore: worstOf(circles.slice(0, X.edge)), worstPast: worstOf(circles.slice(X.edge)),
      // the solved equation's miss stays within what it drops, on every circle (0.3° of slack for the rays' rounding)
      within: circles.every(function (C) { return C.miss.cut <= 1.5 * C.miss.drop + 0.3 * Math.PI / 180; }) };
    var at = reach.solved.toEdge ? circles[circles.length - 1] : circles[reach.solved.out];
    V.leave = { s: at.s, cut: at.miss.cut, drop: at.miss.drop };
    V.choices = pastChoices(reach.solved);
    return (pastCache[key] = V);
  }
  // The guess: "solved, rung 22's equation holds within 1.5% up to the edge; past it, does it still hold within 5%?" — all
  // the way to the whole copy, most of the way (leaves 5% at half the copy or further out), or soon past the edge (before half).
  function pastChoices(solved) {
    return { ids: ['whole', 'most', 'soon'], right: solved.toEdge ? 'whole' : solved.reach >= 0.5 ? 'most' : 'soon' };
  }

  // Rung 27 (the whole equation): rung 22's equation is log A(ε) = log ζ(c + ε), A(ε) = z_L(c + ε) − w(c + ε) (c + ε's
  // hops to its own loop point) and ζ(c + ε) the Julia ray point at its depth, pulled back from the same Böttcher target
  // at c + ε and sent L − 1 hops on, minus w(c + ε). Rungs 22–26 expanded both sides as power series (a₂, a₃, a₄ and
  // b₂, D, E, F); read ray by ray (rung 26), the solved first-order equation leaves 5% at 0.6–0.8 of the copy on the 1/4
  // forks. Here neither side is expanded: A from c + ε's own hops (its own α, β), ζ from the ray point retraced at c + ε
  // (√ on the branch of the point's orbit at c), and the equation solved for ε by Newton from rung 22's solved root, one
  // Julia ray point at a time. Three lines: 'hops' (A whole, ζ as rung 22's βη e^{b₂η + Dε}), 'ray' (A as rung 22's
  // αε e^{a₂ε}, ζ whole) and 'whole' (both), each read by rung 26's ray-by-ray reader on rung 24's thirteen circles.
  // What the whole equation is: A(ε) = ζ(c + ε) says f^{L−1} of c + ε equals f^{L−1} of the ray point at c + ε, and the
  // root followed from rung 22's is c + ε = that ray point itself: c + ε at depth s on its own Julia ray, the parameter
  // ray's own definition (rung 10's traceParamRay solves the same target). So worked out whole it is no longer a
  // prediction from J_c alone, it is the measurement: it lands on it (to the cuts' rounding) out to the whole copy on all
  // 12 copy × fork. Nothing in Tan Lei's link breaks at the copy's size: what ran out was the expansion. The lines in
  // between say which side carried rung 26's miss.
  var WHOLE_ORDERS = ['solved', 'hops', 'ray', 'whole'];
  // c′'s loop point (Newton from W0, the loop point nearby) and its move with c: { w, wp }.
  function loopAt(cp, loop, W0) {
    var W = W0, i, it;
    for (it = 0; it < 60; it++) {
      var u = W, du = [1, 0];
      for (i = 0; i < loop; i++) { du = cmul([2 * u[0], 2 * u[1]], du); u = cmul(u, u); u = [u[0] + cp[0], u[1] + cp[1]]; }
      var st = cdiv(u[0] - W[0], u[1] - W[1], du[0] - 1, du[1]);
      W = csub(W, st);
      if (!(Math.hypot(st[0], st[1]) > 1e-16 * Math.max(1, Math.hypot(W[0], W[1])))) break;
    }
    var v = W, Fw = [1, 0], Fc = [0, 0];
    for (i = 0; i < loop; i++) { Fc = cmul([2 * v[0], 2 * v[1]], Fc); Fc[0] += 1; Fw = cmul([2 * v[0], 2 * v[1]], Fw); v = cmul(v, v); v = [v[0] + cp[0], v[1] + cp[1]]; }
    return { w: W, wp: cdiv(Fc[0], Fc[1], 1 - Fw[0], -Fw[1]) };
  }
  // The left side whole at c′: A = z_L(c′) − w(c′) and dA/dc′ (c′'s own α), Lw = loopAt at c′.
  function hopsWhole(cp, L, Lw) {
    var z = [0, 0], dz = [0, 0], i;
    for (i = 0; i < L; i++) { dz = cmul([2 * z[0], 2 * z[1]], dz); dz[0] += 1; z = cmul(z, z); z = [z[0] + cp[0], z[1] + cp[1]]; }
    return { A: csub(z, Lw.w), dA: csub(dz, Lw.wp), zL: z };
  }
  // c′'s own β: the product of the slopes 2z along c′'s first L − 1 hops (rung 18's β, at c′).
  function betaAt(cp, L) {
    var z = cp, b = [1, 0];
    for (var i = 1; i < L; i++) { b = cmul(b, [2 * z[0], 2 * z[1]]); z = cmul(z, z); z = [z[0] + cp[0], z[1] + cp[1]]; }
    return b;
  }
  // The right side whole at c′: the ray point at c′ (xs: the point's forward orbit at c, xs[n] its target, held fixed),
  // pulled back n times by √(x − c′) on the branch of xs[i], then L − 1 hops on, minus w(c′); dζ/dc′; z the ray point.
  function rayWhole(cp, xs, L, w, wp) {
    var n = xs.length - 1, Z = xs[n], dZ = [0, 0], i;
    for (i = n - 1; i >= 0; i--) {
      var a = [Z[0] - cp[0], Z[1] - cp[1]], m = Math.hypot(a[0], a[1]), r = Math.sqrt((m + Math.abs(a[0])) / 2);
      var q = !r ? [0, 0] : a[0] >= 0 ? [r, a[1] / (2 * r)] : [Math.abs(a[1]) / (2 * r), a[1] >= 0 ? r : -r];
      if (q[0] * xs[i][0] + q[1] * xs[i][1] < 0) q = [-q[0], -q[1]];
      dZ = cdiv(dZ[0] - 1, dZ[1], 2 * q[0], 2 * q[1]); Z = q;
    }
    var y = Z, dy = dZ;
    for (i = 1; i < L; i++) { dy = cmul([2 * y[0], 2 * y[1]], dy); dy[0] += 1; y = cmul(y, y); y = [y[0] + cp[0], y[1] + cp[1]]; }
    return { zeta: csub(y, w), dzeta: csub(dy, wp), z: Z };
  }
  function clog(a) { return [Math.log(Math.hypot(a[0], a[1])), Math.atan2(a[1], a[0])]; }
  function cexpo(a) { var m = Math.exp(a[0]); return [m * Math.cos(a[1]), m * Math.sin(a[1])]; }
  // One Julia ray point z (depth s, η = z − c, u = λη) solved four ways for ε, Newton in x = log(ε / u) from x0 (the
  // ray's previous root), W0 the loop point nearby. K: the fork's { P, L, loop, lam, alpha, beta, a2, b2, W, wp }.
  // { u, eta, D, xs (rung 22's root x), solved, hops, ray, whole (each ε, or null if Newton will not settle), w, sides }.
  function wholePoint(K, z, s, x0, W0) {
    var P = K.P, n = Math.ceil(s - 1e-12), xs = [z], x = z, i;
    for (i = 0; i < n; i++) { x = cmul(x, x); x = [x[0] + P[0], x[1] + P[1]]; xs.push(x); }
    var eta = csub(z, P), u = cmul(K.lam, eta), be = cmul(K.beta, eta), b2e = cmul(K.b2, eta);
    var Z0 = rayWhole(P, xs, K.L, K.W, K.wp), D = cdiv(Z0.dzeta[0], Z0.dzeta[1], Z0.zeta[0], Z0.zeta[1]);
    if (![D[0], D[1]].every(isFinite)) return null;
    // log A − log ζ (both over βη) and its slope in ε, each side whole or rung 22's; the log's turn wrapped to (−π, π].
    var sides = function (k, e) {
      var cp = [P[0] + e[0], P[1] + e[1]], wholeA = k === 'hops' || k === 'whole', wholeZ = k === 'ray' || k === 'whole';
      var Lw = loopAt(cp, K.loop, W0), lA, dlA, lZ, dlZ;
      if (wholeA) { var H = hopsWhole(cp, K.L, Lw); lA = clog(cdiv(H.A[0], H.A[1], be[0], be[1])); dlA = cdiv(H.dA[0], H.dA[1], H.A[0], H.A[1]); }
      else { var ae = cmul(K.alpha, e), la = clog(cdiv(ae[0], ae[1], be[0], be[1])), a2e = cmul(K.a2, e), ie = cdiv(1, 0, e[0], e[1]); lA = [la[0] + a2e[0], la[1] + a2e[1]]; dlA = [ie[0] + K.a2[0], ie[1] + K.a2[1]]; }
      if (wholeZ) { var Y = rayWhole(cp, xs, K.L, Lw.w, Lw.wp); lZ = clog(cdiv(Y.zeta[0], Y.zeta[1], be[0], be[1])); dlZ = cdiv(Y.dzeta[0], Y.dzeta[1], Y.zeta[0], Y.zeta[1]); }
      else { var de = cmul(D, e); lZ = [b2e[0] + de[0], b2e[1] + de[1]]; dlZ = D; }
      var g = csub(lA, lZ);
      return { g: [g[0], wrapAngle(g[1])], dg: csub(dlA, dlZ), w: Lw.w };
    };
    var solveK = function (k, xa) {
      var xx = xa, st = [Infinity, 0];
      for (var it = 0; it < 40; it++) {
        var e = cmul(u, cexpo(xx)), S = sides(k, e);
        if (![S.g[0], S.g[1], S.dg[0], S.dg[1]].every(isFinite)) return null;
        var d = cmul(S.dg, e); st = cdiv(S.g[0], S.g[1], d[0], d[1]);
        if (!(Math.hypot(st[0], st[1]) < 2)) return null;
        xx = csub(xx, st);
        if (Math.hypot(st[0], st[1]) < 1e-13) break;
      }
      return Math.hypot(st[0], st[1]) < 1e-9 ? xx : null;
    };
    // rung 22's solved equation (rung 25's fixed point X = b₂η + (D − a₂) u e^X): the start for the whole lines.
    var Du = cmul(csub(D, K.a2), u), x22 = x0, dx = Infinity, it;
    for (it = 0; it < 60 && dx > 1e-14; it++) {
      var ee = cmul(Du, cexpo(x22)), gg = [x22[0] - b2e[0] - ee[0], x22[1] - b2e[1] - ee[1]], st = cdiv(gg[0], gg[1], 1 - ee[0], -ee[1]);
      if (!isFinite(st[0]) || !isFinite(st[1])) { dx = Infinity; break; }
      x22 = csub(x22, st); dx = Math.hypot(st[0], st[1]);
    }
    if (!(dx < 1e-10)) x22 = null;
    var out = { u: u, eta: eta, D: D, xs: x22, solved: x22 ? cmul(u, cexpo(x22)) : null, w: W0, sides: sides };
    ['hops', 'ray', 'whole'].forEach(function (k) { var r = solveK(k, x22 || x0); out['x' + k] = r; out[k] = r ? cmul(u, cexpo(r)) : null; });
    // The whole root's own ray point at c + ε: c + ε itself on the root followed from rung 22's (the parameter ray's
    // definition). f^{L−1} has other preimages: far out (u ≈ 3× the copy, the 1/5 · 4/15 copy's 1/4 fork) Newton can
    // land on one; such a root (its ray point not c + ε) is no root of this ray and is left out.
    if (out.whole) {
      var cp = [P[0] + out.whole[0], P[1] + out.whole[1]], Lw = loopAt(cp, K.loop, W0), me = rayWhole(cp, xs, K.L, Lw.w, Lw.wp).z;
      out.self = Math.hypot(me[0] - cp[0], me[1] - cp[1]) / Math.hypot(out.whole[0], out.whole[1]);
      if (out.self < 1e-6) out.w = Lw.w; else { out.stray = out.whole; out.whole = null; out.xwhole = null; }
    }
    return out;
  }
  var wholeCache = {};
  function wiggleWhole(c, f) {
    c = copyState(c); f = forkState(f); if (!c || !f) return null;
    var key = copyKey(c) + '|' + copyKey(f);
    if (key in wholeCache) return wholeCache[key];
    chainWhole('past', key);  // step 70: build on the whole entry, never on the view's projection of it
    var V = wigglePast(c, f); if (!V) return (wholeCache[key] = null);
    var T = V.T, S = V.S, R = V.R, X = V.X, P = V.point, J = S.J;
    var K = { P: P, L: J.L, loop: R.X.loop, lam: S.lam, alpha: J.alpha, beta: J.beta, a2: S.a2, b2: S.b2, W: J.W[0], wp: J.W[1] };
    // Only the stretch the circles need: from 3× the copy (far out c + ε's hops overflow) in to a third of the smallest
    // circle / |ρ|.
    var rOut = 3 * X.copy, rIn = X.circles[0].r / R.size / 3, rays = { hops: [], ray: [], whole: [] }, pts = [], self = 0, strays = 0;
    R.jrays.forEach(function (ry, i) {
      var out = { hops: [], ray: [], whole: [] }, x0 = [0, 0], W0 = K.W, dead = { hops: false, ray: false, whole: false };
      for (var j = 1; j < ry.length; j++) {
        var z = ry[j], uu = Math.hypot(K.lam[0] * (z[0] - P[0]) - K.lam[1] * (z[1] - P[1]), K.lam[0] * (z[1] - P[1]) + K.lam[1] * (z[0] - P[0]));
        if (uu > rOut) continue;
        if (uu < rIn) break;
        var Q = wholePoint(K, z, j / RAY_S, x0, W0); if (!Q) break;
        if (Q.xs) x0 = Q.xs;
        if (Q.whole) W0 = Q.w;
        ['hops', 'ray', 'whole'].forEach(function (k) {
          // a line starts at its first settled point and stops at the next point Newton will not settle (on the 12: only in the margin past the smallest circle / |ρ|)
          if (dead[k]) return;
          if (!Q[k]) { if (out[k].length) dead[k] = true; return; }
          out[k].push([P[0] + Q[k][0], P[1] + Q[k][1]]);
        });
        if (Q.stray) strays++;
        if (Q.whole) self = Math.max(self, Q.self);
        if (i === 0) pts.push({ j: j, s: j / RAY_S, u: uu, Q: Q });
      }
      ['hops', 'ray', 'whole'].forEach(function (k) { rays[k].push(out[k]); });
    });
    var sets = { m: R.mrays, solved: T.rays.solved, hops: rays.hops, ray: rays.ray, whole: rays.whole }, read = {};
    Object.keys(sets).forEach(function (k) {
      var prev = null;
      read[k] = X.circles.map(function (C) {
        var rs = sets[k], g = rayGap(rs.map(function (ry) { return rayCut(ry, P, C.r / R.size); }), rs.map(function (ry) { return rayCut(ry, P, C.r); }), R.turn, V.pair, prev);
        prev = g ? g.offs : null;
        return g;
      });
    });
    var circles = X.circles.map(function (C, i) {
      var m = read.m[i], mg = m ? m.gap : null, o = { i: i, s: C.s, r: C.r, past: C.past, mgap: mg, offs: m ? m.offs : null, mcuts: V.circles[i].mcuts, mcuts2: V.circles[i].mcuts2 };
      WHOLE_ORDERS.forEach(function (k) { var g = read[k][i]; o[k] = g ? g.gap : null; o['q' + k] = mg && o[k] ? mg / o[k] : null; o['o' + k] = g ? g.offs : null; });
      // the whole line's offsets against the measured ones, ray by ray (radians): how close it lands
      o.land = m && read.whole[i] ? Math.max.apply(null, m.offs.map(function (v, j) { return Math.abs(v - read.whole[i].offs[j]); })) : null;
      return o;
    });
    var sizes = circles.map(function (C) { return C.s; }), reach = {}, worst = {};
    WHOLE_ORDERS.forEach(function (k) {
      reach[k] = reachOf(circles.map(function (C) { return C['q' + k]; }), sizes);
      worst[k] = Math.max.apply(null, circles.map(function (C) { return C['q' + k] === null ? Infinity : Math.abs(C['q' + k] - 1); }));
    });
    var W = { c: c, f: f, V: V, T: T, S: S, R: R, X: X, point: P, K: K, rays: rays, points: pts, circles: circles, reach: reach, worst: worst, self: self, strays: strays,
      land: Math.max.apply(null, circles.map(function (C) { return C.land === null ? Infinity : C.land; })), edge: X.edge, lastSize: X.lastSize };
    // c + ε's own λ = β(c + ε) / α(c + ε) where the first ray's whole root is nearest the whole copy: how far the
    // stretch and the turn have moved from rung 18's λ at c by then.
    var far = pts.filter(function (p) { return p.Q.whole; }).reduce(function (b, p) { var d = Math.abs(Math.log(Math.hypot(p.Q.whole[0], p.Q.whole[1]) / X.copy)); return !b || d < b.d ? { d: d, p: p } : b; }, null);
    if (far) {
      var cpf = [P[0] + far.p.Q.whole[0], P[1] + far.p.Q.whole[1]], Hf = hopsWhole(cpf, K.L, loopAt(cpf, K.loop, far.p.Q.w)), lf = cdiv.apply(null, betaAt(cpf, K.L).concat(Hf.dA));
      W.far = { c: cpf, e: Math.hypot(far.p.Q.whole[0], far.p.Q.whole[1]) / X.copy, lam: lf, stretch: Math.hypot(lf[0], lf[1]) / Math.hypot(K.lam[0], K.lam[1]), turn: wrapAngle(Math.atan2(lf[1], lf[0]) - Math.atan2(K.lam[1], K.lam[0])) };
    } else W.far = null;
    W.choices = wholeChoices(reach.solved, reach.whole);
    return (wholeCache[key] = W);
  }
  // The guess: "solved with the series pieces, rung 22's equation leaves 5% at X of the copy (or holds): worked out
  // whole, it…" holds to the whole copy, leaves further out than the series pieces did, or leaves at about the same
  // place or nearer. Right: where the whole equation leaves.
  function wholeChoices(solved, whole) {
    var right = whole.toEdge ? 'whole' : !solved.toEdge && whole.reach >= 1.25 * solved.reach ? 'further' : 'same';
    return { ids: ['whole', 'further', 'same'], right: right };
  }

  // Rung 28 (a finer ruler): rungs 20–27 read the Mandelbrot set's rays as rung 10's traceParamRay traces them: 8 points
  // a level down to depth 16, then steps 2% of the depth apart (one point a level, at most). Each cut on a circle is
  // read off the chord between two points, so a sparse ray bends away from its chord and the cut moves: rung 27 found
  // the measured gaps differ by 0.1–2.4% from rays traced 8 points a level all the way. Here every ray is traced 8
  // points a level (no 2% steps) down to a third of rung 20's smallest circle / |ρ| (that covers rung 24's thirteen
  // too), and every number rungs 20–27 read off the measured gaps is read again off the fine ones: rung 20's slope,
  // rung 21's climb, rung 24's first and second orders before the edge (nearest-cut reader), and rung 26's ray-by-ray
  // reader on rung 24's thirteen circles for the first, second, third orders, rung 22's equation solved with its series
  // pieces, A whole, ζ whole and both whole (rung 27's lines).
  // Measured on all 12 copy × fork: the ruler's own noise (coarse / fine − 1) is 0.1–2.4% at worst, largest on the small
  // circles; it moves no reach by 0.05 of the copy (the biggest move: 1/9 · 8/63's 1/2 fork's first order, 0.46 → 0.50),
  // the 1/4 forks' solved equation still leaves at 0.60–0.79, the worst misses move by under 0.4 points; rung 20's slopes
  // move by under 0.002 and rung 21's climb by under 0.015 (its measured / predicted by under 0.02). The noise hid no
  // trend and invented none: what it did hide is that the whole equation is exact (0.00% on the fine ruler). The fine
  // ruler itself: within 0.13% of rays traced 32 points a level (0.01–0.05% on 11 of the 12), 20× under the coarse noise.
  var FINE_ORDERS = ['first', 'second', 'third', 'solved', 'hops', 'ray', 'whole'], FINE_LEVELS = 4000;
  // The parameter ray of angle k/N traced S points a level all the way (traceParamRay without its 2% steps), until it
  // comes within rIn of P (or FINE_LEVELS levels).
  function traceFineRay(k, N, P, rIn, S) {
    S = S || RAY_S;
    var R = RAY_R, a0 = 2 * Math.PI * k / N, c = [R * Math.cos(a0), R * Math.sin(a0)], pts = [c], kn = k, nk = 0;
    for (var j = 1; j <= S * FINE_LEVELS; j++) {
      var t = j / S, n = Math.ceil(t - 1e-12), i;
      for (; nk < n; nk++) kn = (2 * kn) % N;
      var r = Math.pow(R, Math.pow(2, n - t)), an = 2 * Math.PI * kn / N, w = [r * Math.cos(an), r * Math.sin(an)];
      for (var it = 0; it < 64; it++) {
        var cx = c[0], cy = c[1], x = cx, y = cy, dx = 1, dy = 0;
        for (i = 0; i < n; i++) {
          var ndx = 2 * (x * dx - y * dy) + 1; dy = 2 * (x * dy + y * dx); dx = ndx;
          var nx = x * x - y * y + cx; y = 2 * x * y + cy; x = nx;
        }
        var st = cdiv(x - w[0], y - w[1], dx, dy);
        c = csub(c, st);
        if (Math.hypot(st[0], st[1]) < 1e-15 * Math.max(1, Math.hypot(c[0], c[1]))) break;
      }
      if (!isFinite(c[0]) || !isFinite(c[1])) break;
      pts.push(c);
      if (Math.hypot(c[0] - P[0], c[1] - P[1]) < rIn) break;
    }
    return pts;
  }
  // A reach as a number (× the copy): to the whole copy reads 1 (the last circle), from the first circle on 0.
  function reachNum(r) { return r.toEdge ? REACH_LIST[REACH_LIST.length - 1] : r.reach === null ? 0 : r.reach; }
  var fineCache = {};
  // Is this copy × fork worked out yet? (The page shows a skeleton until it is, and works it out off the click.)
  function fineReady(c, f) { c = copyState(c); f = forkState(f); return !!c && !!f && (copyKey(c) + '|' + copyKey(f)) in fineCache; }
  function wiggleFine(c, f) {
    c = copyState(c); f = forkState(f); if (!c || !f) return null;
    var key = copyKey(c) + '|' + copyKey(f);
    if (key in fineCache) return fineCache[key];
    chainWhole('whole', key);  // step 70: build on the whole entry, never on the view's projection of it
    var W = wiggleWhole(c, f); if (!W) return (fineCache[key] = null);
    chainWhole('log', key);  // step 70: rung 21's entry too
    var V = W.V, X = V.X, R = V.R, P = V.point, pair = V.pair, Lg = wiggleLog(c, f);
    var rIn = Math.min(R.decades[RATE_DECADES].r, X.circles[0].r) / R.size / 3;
    var rays = R.X.Ts.map(function (T) { return traceFineRay(T.k, T.n, P, rIn); });
    var cuts = function (rs, r) { return rs.map(function (ry) { return rayCut(ry, P, r); }); };
    // Rung 26's reader on rung 24's thirteen circles, the fine rays.
    var prev = null;
    var fread = X.circles.map(function (C) { var g = rayGap(cuts(rays, C.r / R.size), cuts(rays, C.r), R.turn, pair, prev); prev = g ? g.offs : null; return g; });
    var gapOf = function (k, i) { return k === 'hops' || k === 'ray' || k === 'whole' ? W.circles[i][k] : V.circles[i][k]; };
    var circles = X.circles.map(function (C, i) {
      var mg = V.circles[i].mgap, fg = fread[i] ? fread[i].gap : null;
      var o = { i: i, s: C.s, r: C.r, past: C.past, mgap: mg, fgap: fg, ruler: mg && fg ? mg / fg : null, mcuts: C.mcuts, mcuts2: C.mcuts2, fcuts: cuts(rays, C.r), fcuts2: cuts(rays, C.r / R.size) };
      FINE_ORDERS.forEach(function (k) { var g = gapOf(k, i); o[k] = g; o['q' + k] = mg && g ? mg / g : null; o['f' + k] = fg && g ? fg / g : null; });
      return o;
    });
    var sizes = circles.map(function (C) { return C.s; }), coarse = {}, fine = {}, worst = { coarse: {}, fine: {} }, move = {};
    var worstOf = function (qs) { return Math.max.apply(null, qs.map(function (q) { return q === null ? Infinity : Math.abs(q - 1); })); };
    FINE_ORDERS.forEach(function (k) {
      coarse[k] = k === 'hops' || k === 'ray' || k === 'whole' ? W.reach[k] : V.reach[k];
      fine[k] = reachOf(circles.map(function (C) { return C['f' + k]; }), sizes);
      worst.coarse[k] = worstOf(circles.map(function (C) { return C['q' + k]; }));
      worst.fine[k] = worstOf(circles.map(function (C) { return C['f' + k]; }));
      move[k] = reachNum(fine[k]) - reachNum(coarse[k]);
    });
    // Rung 24's own reader (nearest cut, the circles before its edge) for the first and second orders.
    var held = X.circles.slice(0, X.edge), hs = held.map(function (C) { return C.s; }), r24 = { coarse: { first: X.first, second: X.second }, fine: {} };
    ['first', 'second'].forEach(function (k) {
      r24.fine[k] = reachOf(held.map(function (C, i) { var g = C[k], fg = cutGap(circles[i].fcuts2, circles[i].fcuts, R.turn); return g ? fg / g : null; }), hs);
    });
    // Rung 20's five circles (nearest cut, as rung 20 reads them): the slope, the climb; rung 21's measured / predicted.
    var dec = R.decades.map(function (D) { return cutGap(cuts(rays, D.r / R.size), cuts(rays, D.r), R.turn); });
    var slope = lineFit(R.decades.map(function (D) { return Math.log10(D.r); }), dec.map(Math.log10)).slope;
    var perR = dec.map(function (g, i) { return (g / R.decades[i].r) / (dec[0] / R.decades[0].r); }), climb = lineFit(R.decades.map(function (D) { return D.d; }), perR).slope;
    var rate = { gaps: dec, slope: { coarse: R.mslope, fine: slope }, climb: { coarse: R.climb, fine: climb },
      ratio: { coarse: Lg.ratio, fine: climb / (Lg.b / (dec[0] / R.decades[0].r)) },
      noise: Math.max.apply(null, R.decades.map(function (D, i) { return Math.abs(D.mgap / dec[i] - 1); })) };
    var F = { c: c, f: f, W: W, V: V, T: V.T, S: V.S, R: R, X: X, point: P, pair: pair, rays: rays, rIn: rIn, circles: circles, coarse: coarse, fine: fine, worst: worst, move: move, r24: r24, rate: rate,
      noise: Math.max.apply(null, circles.map(function (C) { return C.ruler === null ? Infinity : Math.abs(C.ruler - 1); })) };
    F.choices = fineChoices(coarse.solved, fine.solved);
    return (fineCache[key] = F);
  }
  // The guess: "the coarse ruler reads rung 22's solved equation leaving 5% at X of the copy (or holding to the whole
  // copy): with the fine ruler, does that move by more than 0.05 of the copy?" — further out, about the same (within
  // 0.05), nearer in. Right: the fine ruler's reach against the coarse one's.
  function fineChoices(coarse, fine) {
    var d = reachNum(fine) - reachNum(coarse);
    return { ids: ['out', 'stays', 'in'], right: Math.abs(d) <= 0.05 ? 'stays' : d > 0 ? 'out' : 'in', move: d };
  }

  // Rung 29 (where the series leaves, predicted): rung 26 showed the solved equation's miss stays within what it drops,
  // δ = h₂η² + h₃η³ + Hu² + Ku³ (u = λη; H = ½E − a₃ + a₂²/2, K = ⅙F − (a₄ − a₂a₃ + a₂³/3)), but |δ| on a circle is 2–4×
  // the miss there. Why: a gap is not one cut, it is a ray's cut on r / |ρ| (turned by arg ρ) against its partner's cut on
  // r. δ is a log-correction of ε (a turn and a stretch); what moves the gap is how much δ differs between the two
  // circles, and δ grows like u², so on the 1/4 forks (|ρ| = 1.2) most of it is the same on both and cancels. So, from
  // J_c alone (the first Julia ray, its points mapped through λ, no Mandelbrot ray traced): the predicted miss on circle r
  // is |δ(r) − δ(r / |ρ|)| over the solved gap there (rung 22's equation solved: also J_c through λ), δ read at the ray
  // point whose |λη| is nearest each circle; the predicted reach is where that crosses 5% (rung 24's reachOf). Set
  // against the fine ruler's measured reach (rung 28's wiggleFine(…).fine.solved).
  // Measured on all 12 copy × fork: it says "holds" on all eight 1/2 and 1/3 forks, and they do (predicted worst
  // 2.1–2.4% on the 1/2 forks, measured 2.3–3.1%; 3.4–4.5% on the 1/3 forks, measured 1.1–2.9%). On the 1/4 forks it
  // says the equation leaves at 0.62–0.82 of the copy; measured 0.60–0.79 (1/9 · 8/63's holds): the right band, but per
  // copy only 3/7 · 4/7's is within 0.1 (0.80 against 0.70); 1/5 · 4/15's 0.62 against 0.79, 7/15 · 8/15's 0.82
  // against 0.60, 1/9 · 8/63's 0.75 against the whole copy. A size has no sign: the measured miss swings through zero
  // between 0.3 and 0.5 of the copy (+2.8% → −3.2% on 7/15 · 8/15), so where it crosses 5% hangs on which way the
  // dropped terms push the worst ray, and the prediction only knows how far.
  var leaveCache = {};
  // The dropped terms δ at every point of Julia ray ry (index 0, the tip, left out): [{ u: |λη|, d: δ }].
  function dropAlong(V, ry) {
    var T = V.T, S = V.S, P = V.point, J = S.J, lam = S.lam, co = T.co, out = [];
    var add = function (a, b) { return [a[0] + b[0], a[1] + b[1]]; }, sc = function (a, k) { return [a[0] * k, a[1] * k]; };
    ry.forEach(function (z, j) {
      if (!j) return;
      var eta = [z[0] - P[0], z[1] - P[1]], u = cmul(lam, eta), B = rayBendAt(P, z, j / RAY_S, J.L, J.W);
      if (![B.E[0], B.E[1], B.F[0], B.F[1]].every(isFinite)) return;
      var u2 = cmul(u, u), n2 = cmul(eta, eta), H = add(sc(B.E, 0.5), co.ha), K = add(sc(B.F, 1 / 6), sc(co.k3, -1));
      out.push({ u: Math.hypot(u[0], u[1]), d: add(add(cmul(co.h2, n2), cmul(co.h3, cmul(n2, eta))), add(cmul(H, u2), cmul(K, cmul(u2, u)))) });
    });
    return out;
  }
  // δ at the point of a dropAlong list whose |λη| is nearest r (log distance; the first of equals).
  function dropAt(list, r) {
    var best = null;
    list.forEach(function (p) { var d = Math.abs(Math.log(p.u / r)); if (!best || d < best.k) best = { k: d, d: p.d }; });
    return best ? best.d : null;
  }
  function wiggleLeave(c, f) {
    c = copyState(c); f = forkState(f); if (!c || !f) return null;
    var key = copyKey(c) + '|' + copyKey(f);
    if (key in leaveCache) return leaveCache[key];
    chainWhole('fine', key);  // step 69: build on the whole entry, never on the view's projection of it
    var F = wiggleFine(c, f); if (!F) return (leaveCache[key] = null);
    var V = F.V, R = F.R, drops = dropAlong(V, R.jrays[0]);
    var circles = F.circles.map(function (C, i) {
      var dO = dropAt(drops, C.r), dI = dropAt(drops, C.r / R.size), dd = dO && dI ? Math.hypot(dO[0] - dI[0], dO[1] - dI[1]) : null;
      return { i: i, s: C.s, r: C.r, past: C.past, solved: C.solved, fgap: C.fgap, mcuts: C.mcuts, mcuts2: C.mcuts2,
        dOut: dO ? Math.hypot(dO[0], dO[1]) : null, dIn: dI ? Math.hypot(dI[0], dI[1]) : null, dd: dd,
        pred: dd !== null && C.solved ? dd / C.solved : null, meas: C.fsolved === null ? null : Math.abs(C.fsolved - 1), q: C.fsolved };
    });
    var sizes = circles.map(function (C) { return C.s; }), worstOf = function (k) { return Math.max.apply(null, circles.map(function (C) { return C[k] === null ? Infinity : C[k]; })); };
    var predicted = reachOf(circles.map(function (C) { return C.pred === null ? null : 1 + C.pred; }), sizes), measured = F.fine.solved;
    var L = { c: c, f: f, F: F, V: V, T: F.T, S: F.S, R: R, X: F.X, point: F.point, drops: drops, circles: circles, predicted: predicted, measured: measured,
      off: reachNum(measured) - reachNum(predicted), worst: { pred: worstOf('pred'), meas: worstOf('meas') },
      // |δ(r)| over the solved gap, what rung 26 set the miss against: the same circle's single-circle size, 2–4× too big.
      naive: reachOf(circles.map(function (C) { return C.dOut === null || !C.solved ? null : 1 + C.dOut / C.solved; }), sizes) };
    L.choices = leaveChoices(predicted, measured);
    return (leaveCache[key] = L);
  }
  // The guess: "from J_c alone, the dropped terms say the solved equation leaves 5% at X of the copy (or holds): on the
  // fine ruler it…" leaves further out (by more than 0.1 of the copy, or holds where predicted to leave), within 0.1 of
  // it (or both hold), nearer in (by more than 0.1). Right: the measured reach against the predicted one.
  function leaveChoices(predicted, measured) {
    var d = reachNum(measured) - reachNum(predicted);
    return { ids: ['further', 'close', 'nearer'], right: Math.abs(d) <= 0.1 ? 'close' : d > 0 ? 'further' : 'nearer', off: d };
  }

  // Rung 30 (which way the series leaves): rung 29 read the dropped terms δ as a size, |δ(r) − δ(r / |ρ|)|, and got the
  // 1/4 forks' band right but not each fork's place (1 of 4 within 0.1): the measured miss swings through zero between
  // 0.3 and 0.5 of the copy, and a size has no sign. Here δ keeps its sign, ray by ray. Put back into rung 22's solved
  // equation X = b₂η + (D − a₂)ε (X = log(ε / λη)), δ moves the root by δ̃ = δ / (1 − (D − a₂)ε) (the equation's own
  // slope; near the Lambert wall it is far from 1), with the dropped terms read at the solved ε itself, not at λη.
  // log ε moves by δ̃: Im δ̃ turns the ray's point, Re δ̃ stretches it outwards, and a stretch moves the cut on a circle by
  // the ray's own winding there, so the cut moves by Im δ̃ − Re δ̃ · dθ/d log r. Each gap is a ray's cut on r / |ρ| (turned
  // by arg ρ) against its partner's cut on r (rung 26), so its offset moves by the ray's shift on r / |ρ| minus its
  // partner's on r: the signed gap change. From J_c alone (the Julia rays through λ, no Mandelbrot ray traced).
  var signCache = {};
  function signReady(c, f) { c = copyState(c); f = forkState(f); return !!c && !!f && (copyKey(c) + '|' + copyKey(f)) in signCache; }
  // Julia ray ry (traced `per` points a level, RAY_S unless given) — its solved points with the dropped terms there:
  // [{ j: the ray point's index, p: P + ε, e: ε, d: δ̃, raw: δ }] (rung 22's root
  // followed along the ray as wiggleThird does; points before D is finite, or where Newton will not settle, left out).
  function signAlong(T, ry, per) {
    per = per || RAY_S;
    var S = T.S, P = T.point, J = S.J, lam = S.lam, co = T.co, out = [], sx = [0, 0], seen = false, dead = false;
    var add = function (a, b) { return [a[0] + b[0], a[1] + b[1]]; }, sc = function (a, k) { return [a[0] * k, a[1] * k]; };
    ry.forEach(function (z, j) {
      if (dead || !j) return;
      var B = rayBendAt(P, z, j / per, J.L, J.W), D = B.D, E = B.E, F = B.F, G4 = B.G;
      if (![D[0], D[1], E[0], E[1], F[0], F[1]].every(isFinite)) { if (seen) dead = true; return; }
      seen = true;
      var eta = [z[0] - P[0], z[1] - P[1]], u = cmul(lam, eta), Du = cmul(csub(D, co.a2), u), b = cmul(co.b2, eta), x = sx, dx = Infinity, it;
      for (it = 0; it < 60 && dx > 1e-14; it++) {
        var ee = cmul(Du, cexpo(x)), g = [x[0] - b[0] - ee[0], x[1] - b[1] - ee[1]], st = cdiv(g[0], g[1], 1 - ee[0], -ee[1]);
        if (!isFinite(st[0]) || !isFinite(st[1])) { dx = Infinity; break; }
        x = csub(x, st); dx = Math.hypot(st[0], st[1]);
      }
      if (!(dx < 1e-10)) return;
      sx = x;
      var e = cmul(u, cexpo(x)), e2 = cmul(e, e), n2 = cmul(eta, eta), H = add(sc(E, 0.5), co.ha), K = add(sc(F, 1 / 6), sc(co.k3, -1));
      var raw = add(add(cmul(co.h2, n2), cmul(co.h3, cmul(n2, eta))), add(cmul(H, e2), cmul(K, cmul(e2, e)))), sl = cmul(Du, cexpo(x));
      // (x, u, b, Dm, h, H, K kept so rung 33 can solve the whole equation, δ inside it, from this root; h4 = h₄η⁴ and
      // Q = G/24 − k₄, δ's fourth order, so rung 34 can carry it one order further; eta = η, so rung 35
      // can read the η side whole)
      out.push({ j: j, p: [P[0] + e[0], P[1] + e[1]], e: e, raw: raw, d: cdiv(raw[0], raw[1], 1 - sl[0], -sl[1]),
        x: x, u: u, b: b, Dm: csub(D, co.a2), h: add(cmul(co.h2, n2), cmul(co.h3, cmul(n2, eta))), H: H, K: K,
        h2: cmul(co.h2, n2), h3: cmul(co.h3, cmul(n2, eta)), h4: cmul(co.h4, cmul(n2, n2)), Q: csub(sc(G4, 1 / 24), co.k4),
        eta: eta });
    });
    return out;
  }
  // The cut shift on circle r of a signAlong list: where the solved ray last comes inside r (as rayCut), δ̃ there
  // (linear between the two points) and the ray's winding dθ/d log r off the same chord: { shift: Im δ̃ − Re δ̃ · wind, d, wind }.
  function signShift(list, P, r) {
    var a = null;
    for (var i = 1; i < list.length; i++) {
      var p0 = list[i - 1].p, p1 = list[i].p, d0 = Math.hypot(p0[0] - P[0], p0[1] - P[1]), d1 = Math.hypot(p1[0] - P[0], p1[1] - P[1]);
      if (d0 >= r && d1 < r) {
        var t = (d0 - r) / (d0 - d1), q0 = list[i - 1].d, q1 = list[i].d, d = [q0[0] + t * (q1[0] - q0[0]), q0[1] + t * (q1[1] - q0[1])];
        var wind = wrapAngle(Math.atan2(p1[1] - P[1], p1[0] - P[0]) - Math.atan2(p0[1] - P[1], p0[0] - P[0])) / Math.log(d1 / d0);
        a = { shift: d[1] - d[0] * wind, d: d, wind: wind };
      }
    }
    return a;
  }
  var SIGN_PAST = 0.2;  // the sign is checked on the circles past 0.2 of the copy (0.3, 0.5, 0.7, 1)
  function wiggleSign(c, f) {
    c = copyState(c); f = forkState(f); if (!c || !f) return null;
    var key = copyKey(c) + '|' + copyKey(f);
    if (key in signCache) return signCache[key];
    chainWhole('leave', key);  // step 69: build on the whole entry, never on the view's projection of it
    var L = wiggleLeave(c, f); if (!L) return (signCache[key] = null);
    var F = L.F, T = L.T, R = L.R, X = L.X, P = L.point, pair = L.V.pair;
    var lists = R.jrays.map(function (ry) { return signAlong(T, ry); }), rays = lists.map(function (l) { return l.map(function (q) { return q.p; }); });
    // the solved rays moved by δ̃ (each point's ε times e^δ̃): what the signed shift reads off, drawn on the picture
    var moved = lists.map(function (l) { return l.map(function (q) { var m = cmul(q.e, cexpo(q.d)); return [P[0] + m[0], P[1] + m[1]]; }).filter(function (p) { return isFinite(p[0]) && isFinite(p[1]); }); });  // far out (|ε| past the copy, δ̃ huge) e^δ̃ overflows: left out
    var cuts = function (r) { return rays.map(function (ry) { return rayCut(ry, P, r); }); }, prev = null;
    var circles = X.circles.map(function (C, i) {
      var g = rayGap(cuts(C.r / R.size), cuts(C.r), R.turn, pair, prev), Fc = F.circles[i];
      prev = g ? g.offs : null;
      var inn = lists.map(function (l) { return signShift(l, P, C.r / R.size); }), out = lists.map(function (l) { return signShift(l, P, C.r); });
      var moves = g && inn.concat(out).every(function (s) { return s; }) ? g.offs.map(function (o, k) { return inn[k].shift - out[pair[k]].shift; }) : null;
      var offs = moves ? g.offs.map(function (o, k) { return o + moves[k]; }) : null, gap = offs ? Math.max.apply(null, offs.map(Math.abs)) : null;
      var pred = gap !== null && g.gap ? gap / g.gap : null, meas = Fc.fsolved;
      return { i: i, s: C.s, r: C.r, past: C.past, solved: g ? g.gap : null, soffs: g ? g.offs : null, moves: moves, offs: offs, gap: gap, pred: pred, meas: meas, fgap: Fc.fgap,
        mcuts: C.mcuts, mcuts2: C.mcuts2, size: L.circles[i].pred, sign: pred !== null && meas !== null ? (pred - 1) * (meas - 1) > 0 : null };
    });
    var sizes = circles.map(function (C) { return C.s; }), past = circles.filter(function (C) { return C.s > SIGN_PAST; });
    var predicted = reachOf(circles.map(function (C) { return C.pred; }), sizes), measured = F.fine.solved;
    var Sg = { c: c, f: f, L: L, F: F, V: L.V, T: T, S: L.S, R: R, X: X, point: P, lists: lists, rays: rays, moved: moved, circles: circles, predicted: predicted, measured: measured,
      off: reachNum(measured) - reachNum(predicted), was: L.predicted, wasOff: L.off,
      signs: past.filter(function (C) { return C.sign; }).length, of: past.length,
      worst: Math.max.apply(null, circles.map(function (C) { return C.pred === null || C.meas === null ? Infinity : Math.abs(C.pred - C.meas); })) };
    Sg.choices = signChoices(L.off, Sg.off);
    return (signCache[key] = Sg);
  }
  // The guess: "rung 29 said X (off by d from the fine ruler): with the sign, the prediction…" lands within 0.1 of the
  // measured reach, gets closer but stays more than 0.1 off, or is no closer. Right: the signed prediction's off.
  function signChoices(wasOff, off) {
    return { ids: ['close', 'better', 'worse'], right: Math.abs(off) <= 0.1 ? 'close' : Math.abs(off) < Math.abs(wasOff) ? 'better' : 'worse', off: off };
  }

  // Rung 31 (the cut's own curvature): rung 30's cut shift Im δ̃ − Re δ̃ · dθ/d log r is first order, read off one chord.
  // On 3/7 · 4/7 and 1/5 · 4/15 it runs 0.07–0.09 long where moving the solved points themselves by e^δ̃ lands 0.04 and
  // 0.00 off. Along a ray, with ℓ = log r, the ray is θ(ℓ) and every point moves to (ℓ + a, θ + b), a = Re δ̃(ℓ),
  // b = Im δ̃(ℓ). The moved ray's cut on circle L comes from the point ℓ* with ℓ* + a(ℓ*) = L, so the cut moves by
  // θ(ℓ*) + b(ℓ*) − θ(L). To second order (Lagrange inversion): b − θ'a, the first order, plus θ'aa' (the stretch
  // changes along the move), ½θ''a² (the winding changes along the move: the cut's own curvature) and − b'a (the turn
  // read where the stretched point came from: turn and stretch together). Derivatives off the parabola in ℓ through the
  // crossing chord and the next point in (the one before at the ray's inner end). `whole` solves ℓ* + a(ℓ*) = L itself
  // on the same parabola (Newton): all orders, what the points moved by e^δ̃ read.
  var curveCache = {};
  function curveReady(c, f) { c = copyState(c); f = forkState(f); return !!c && !!f && (copyKey(c) + '|' + copyKey(f)) in curveCache; }
  // The parabola through three (x, y): value, slope and curvature at x.
  function parab(xs, ys, x) {
    var x0 = xs[0], x1 = xs[1], x2 = xs[2], d01 = (ys[1] - ys[0]) / (x1 - x0), d12 = (ys[2] - ys[1]) / (x2 - x1), c2 = (d12 - d01) / (x2 - x0);
    return [ys[0] + d01 * (x - x0) + c2 * (x - x0) * (x - x1), d01 + c2 * (2 * x - x0 - x1), 2 * c2];
  }
  // The second-order cut shift on circle r of a signAlong list (its last inward crossing, as rayCut):
  // { shift, first: b − θ'a, wind: θ', curve: θ'', a, b, da: a', db: b', whole } — null where the ray does not cross r.
  function curveShift(list, P, r) {
    var k = -1, L = Math.log(r), ls = list.map(function (q) { return Math.log(Math.hypot(q.p[0] - P[0], q.p[1] - P[1])); });
    for (var i = 1; i < list.length; i++) if (ls[i - 1] >= L && ls[i] < L) k = i;
    if (k < 0 || list.length < 3) return null;
    var ids = k + 1 < list.length ? [k - 1, k, k + 1] : [k - 2, k - 1, k], th = [], t0 = null;
    ids.forEach(function (j) { var p = list[j].p, t = Math.atan2(p[1] - P[1], p[0] - P[0]); if (t0 !== null) t = t0 + wrapAngle(t - t0); th.push(t); t0 = t; });
    var xs = ids.map(function (j) { return ls[j]; }), T = parab(xs, th, L), A = parab(xs, ids.map(function (j) { return list[j].d[0]; }), L), B = parab(xs, ids.map(function (j) { return list[j].d[1]; }), L);
    var a = A[0], b = B[0], first = b - T[1] * a, x = L - a, it, Ax;
    for (it = 0; it < 40; it++) { Ax = parab(xs, ids.map(function (j) { return list[j].d[0]; }), x); var st = (x + Ax[0] - L) / (1 + Ax[1]); x -= st; if (Math.abs(st) < 1e-14) break; }
    return { shift: first + T[1] * a * A[1] + 0.5 * T[2] * a * a - B[1] * a, first: first, wind: T[1], curve: T[2], a: a, b: b, da: A[1], db: B[1],
      whole: parab(xs, th, x)[0] + parab(xs, ids.map(function (j) { return list[j].d[1]; }), x)[0] - T[0] };
  }
  function wiggleCurve(c, f) {
    c = copyState(c); f = forkState(f); if (!c || !f) return null;
    var key = copyKey(c) + '|' + copyKey(f);
    if (key in curveCache) return curveCache[key];
    chainWhole('sign', key);  // step 69: build on the whole entry, never on the view's projection of it
    var G = wiggleSign(c, f); if (!G) return (curveCache[key] = null);
    var F = G.F, R = G.R, X = G.X, P = G.point, pair = G.V.pair, lists = G.lists;
    var read = function (k) {
      return G.circles.map(function (Cs, i) {
        var C = X.circles[i]; if (!Cs.soffs) return null;
        var inn = lists.map(function (l) { return curveShift(l, P, C.r / R.size); }), out = lists.map(function (l) { return curveShift(l, P, C.r); });
        if (!inn.concat(out).every(function (s) { return s; })) return null;
        var moves = Cs.soffs.map(function (o, j) { return inn[j][k] - out[pair[j]][k]; }), offs = Cs.soffs.map(function (o, j) { return o + moves[j]; });
        return { moves: moves, offs: offs, gap: Math.max.apply(null, offs.map(Math.abs)) };
      });
    };
    var two = read('shift'), all = read('whole');
    var circles = G.circles.map(function (Cs, i) {
      var g = two[i], w = all[i], pred = g && Cs.solved ? g.gap / Cs.solved : null;
      return { i: i, s: Cs.s, r: Cs.r, past: Cs.past, solved: Cs.solved, soffs: Cs.soffs, moves: g ? g.moves : null, offs: g ? g.offs : null, gap: g ? g.gap : null,
        pred: pred, first: Cs.pred, whole: w && Cs.solved ? w.gap / Cs.solved : null, meas: Cs.meas, fgap: Cs.fgap, mcuts: Cs.mcuts, mcuts2: Cs.mcuts2,
        sign: pred !== null && Cs.meas !== null ? (pred - 1) * (Cs.meas - 1) > 0 : null };
    });
    var sizes = circles.map(function (C) { return C.s; }), past = circles.filter(function (C) { return C.s > SIGN_PAST; });
    var predicted = reachOf(circles.map(function (C) { return C.pred; }), sizes), whole = reachOf(circles.map(function (C) { return C.whole; }), sizes), measured = F.fine.solved;
    var Cv = { c: c, f: f, G: G, L: G.L, F: F, V: G.V, T: G.T, S: G.S, R: R, X: X, point: P, lists: lists, rays: G.rays, moved: G.moved, circles: circles,
      predicted: predicted, whole: whole, measured: measured, was: G.predicted, wasOff: G.off, off: reachNum(measured) - reachNum(predicted), wholeOff: reachNum(measured) - reachNum(whole),
      signs: past.filter(function (C) { return C.sign; }).length, of: past.length,
      worst: Math.max.apply(null, circles.map(function (C) { return C.pred === null || C.meas === null ? Infinity : Math.abs(C.pred - C.meas); })) };
    Cv.choices = curveChoices(G.off, Cv.off);
    return (curveCache[key] = Cv);
  }
  // The guess: "rung 30 said X (off by d from the fine ruler): with the curvature, the prediction…" lands within 0.05
  // of the measured reach, gets closer but stays more than 0.05 off, or is no closer. Right: the second-order off.
  function curveChoices(wasOff, off) {
    return { ids: ['close', 'better', 'worse'], right: Math.abs(off) <= 0.05 ? 'close' : Math.abs(off) < Math.abs(wasOff) ? 'better' : 'worse', off: off };
  }

  // Rung 32 (a finer solved ray): rung 31's solved rays were read between 8 points a level, and on 1/9 · 8/63's 1/4 fork
  // the second order said −6.1% at the copy's edge where the fine ruler measured −4.97% (holding by 0.03 points); its
  // all-orders shift, solved on the parabola, still sat up to 0.5 points off the points moved by e^δ̃ (a chord). Is that
  // the prediction or the ruler? Here the Julia rays are traced 16 points a level (as rung 28 did for the Mandelbrot
  // rays), rung 22's root re-solved on every point (signAlong), and everything re-read: the solved gaps (so the measured
  // miss, the fine Mandelbrot gap over the solved one), rung 31's second order and all orders, the moved points.
  // Only as deep as the circles need: each ray to FINER_PAST levels past where its 8-a-level trace first comes inside
  // half the smallest circle (the deeper points are never read; the trace is the same point for point up to there).
  // Measured on all 12 copy × fork (0.03–1.2 s each): the ruler holds still. The solved gaps move by under 0.1%, every
  // measured miss by under 0.1 points (1/9 · 8/63's edge −4.97% → −4.97%), no reach by 0.002 of the copy; rung 31's
  // second order is −6.10% there still (1/4 forks 0.65, 0.77, 0.57, 0.94 against 0.70, 0.79, 0.60, holds: 3 of 4 within
  // 0.05; sign 48 of 48). The edge is the prediction's, not the ruler's. Nor do parabola and chord come together on the
  // finer ray (up to 0.55 points, 7/15 · 8/15's 1/4 fork; 0.46 on the coarse one): the stretch Re δ̃ carries the cut
  // 10–30 points along the ray, far outside the parabola's three, so rung 31's all orders was an extrapolation. Walked
  // along the ray to where the moved ray itself crosses the circle (walkShift), all orders lands within 0.01 points of the
  // chord on every circle of all 12: −5.61% at 1/9 · 8/63's edge. Of the second order's 1.13 points past the measured
  // −4.97%, 0.49 are the higher orders and 0.64 the moved points' own (rung 30's δ̃ itself).
  var FINER_S = 16, FINER_PAST = 8;
  var finerCache = {};
  function finerReady(c, f) { c = copyState(c); f = forkState(f); return !!c && !!f && (copyKey(c) + '|' + copyKey(f)) in finerCache; }
  // How many levels a ray needs: FINER_PAST past where its 8-a-level trace first comes within rIn of P (all if never).
  function finerLevels(ry, P, rIn) {
    for (var j = 1; j < ry.length; j++) if (Math.hypot(ry[j][0] - P[0], ry[j][1] - P[1]) < rIn) return Math.min(RATE_DEPTH, Math.ceil(j / RAY_S) + FINER_PAST);
    return RATE_DEPTH;
  }
  // The three indices round crossing k of a list n long (the crossing chord and the next point in; the one before at the end).
  function threeAt(k, n) { return k + 1 < n ? [k - 1, k, k + 1] : [k - 2, k - 1, k]; }
  // All orders on the ray itself, circle r of a signAlong list: where the moved ray (ℓ + Re δ̃, θ + Im δ̃) last comes inside
  // r (as rayCut on the moved points), ℓ* solved on the parabola through the three points there; the moved angle there
  // against the unmoved cut (rung 31's parabola at log r). { shift, at: ℓ*, from: the unmoved crossing's index, to: the
  // moved one's (how far along the ray the stretch carries the cut) } — null where either ray does not cross r.
  function walkShift(list, P, r) {
    var L = Math.log(r), n = list.length, ls = [], th = [], t0 = null, k = -1, m = -1, i;
    if (n < 3) return null;
    for (i = 0; i < n; i++) {
      var p = list[i].p, t = Math.atan2(p[1] - P[1], p[0] - P[0]);
      if (t0 !== null) t = t0 + wrapAngle(t - t0);
      th.push(t); t0 = t; ls.push(Math.log(Math.hypot(p[0] - P[0], p[1] - P[1])));
    }
    var g = function (j) { return ls[j] + list[j].d[0] - L; };
    for (i = 1; i < n; i++) {
      if (ls[i - 1] >= L && ls[i] < L) k = i;
      var g0 = g(i - 1), g1 = g(i);
      if (isFinite(g0) && isFinite(g1) && g0 >= 0 && g1 < 0) m = i;
    }
    if (k < 0 || m < 0) return null;
    var i0 = threeAt(k, n), x0 = i0.map(function (j) { return ls[j]; }), base = parab(x0, i0.map(function (j) { return th[j]; }), L)[0];
    var ids = threeAt(m, n), xs = ids.map(function (j) { return ls[j]; }), ga = ids.map(function (j) { return list[j].d[0]; });
    var x = ls[m - 1] + (ls[m] - ls[m - 1]) * g(m - 1) / (g(m - 1) - g(m)), it, A;
    for (it = 0; it < 40; it++) { A = parab(xs, ga, x); var st = (x + A[0] - L) / (1 + A[1]); x -= st; if (Math.abs(st) < 1e-14) break; }
    var moved = parab(xs, ids.map(function (j) { return th[j] + list[j].d[1]; }), x)[0];
    return { shift: wrapAngle(moved - base), at: x, from: k, to: m };
  }
  function wiggleFiner(c, f) {
    c = copyState(c); f = forkState(f); if (!c || !f) return null;
    var key = copyKey(c) + '|' + copyKey(f);
    if (key in finerCache) return finerCache[key];
    chainWhole('curve', key);  // step 69: build on the whole entry, never on the view's projection of it
    var Cv = wiggleCurve(c, f); if (!Cv) return (finerCache[key] = null);
    var G = Cv.G, F = Cv.F, T = Cv.T, R = Cv.R, X = Cv.X, P = Cv.point, pair = Cv.V.pair;
    var rIn = Math.min.apply(null, X.circles.map(function (C) { return C.r / R.size; })) / 2;
    var levels = R.jrays.map(function (ry) { return finerLevels(ry, P, rIn); });
    var jrays = R.X.Ts.map(function (Tk, i) { return traceRay(Tk.k, Tk.n, P, levels[i], FINER_S); });
    var lists = jrays.map(function (ry) { return signAlong(T, ry, FINER_S); }), rays = lists.map(function (l) { return l.map(function (q) { return q.p; }); });
    var moved = lists.map(function (l) { return l.map(function (q) { var mm = cmul(q.e, cexpo(q.d)); return [P[0] + mm[0], P[1] + mm[1]]; }).filter(function (p) { return isFinite(p[0]) && isFinite(p[1]); }); });
    var gaps = function (rs) { var prev = null; return X.circles.map(function (C) { var gg = rayGap(rs.map(function (ry) { return rayCut(ry, P, C.r / R.size); }), rs.map(function (ry) { return rayCut(ry, P, C.r); }), R.turn, pair, prev); prev = gg ? gg.offs : null; return gg; }); };
    var sv = gaps(rays), mv = gaps(moved);
    // a shift read ray by ray on r / |ρ| and its partner's on r, put on the solved offsets: the predicted gap over the solved one
    var read = function (fn, k) {
      return X.circles.map(function (C, i) {
        if (!sv[i]) return null;
        var inn = lists.map(function (l) { return fn(l, P, C.r / R.size); }), out = lists.map(function (l) { return fn(l, P, C.r); });
        if (!inn.concat(out).every(function (s) { return s; })) return null;
        return Math.max.apply(null, sv[i].offs.map(function (o, j) { return Math.abs(o + inn[j][k] - out[pair[j]][k]); })) / sv[i].gap;
      });
    };
    var two = read(curveShift, 'shift'), whole = read(curveShift, 'whole'), walk = read(walkShift, 'shift');
    var circles = X.circles.map(function (C, i) {
      var Cc = Cv.circles[i], gap = sv[i] ? sv[i].gap : null, meas = gap ? F.circles[i].fgap / gap : null;
      return { i: i, s: C.s, r: C.r, past: C.past, solved: gap, offs: sv[i] ? sv[i].offs : null, ruler: gap && Cc.solved ? gap / Cc.solved : null, meas: meas, pred: two[i], whole: whole[i], walk: walk[i],
        moved: mv[i] && gap ? mv[i].gap / gap : null, was: { meas: Cc.meas, pred: Cc.pred, whole: Cc.whole }, fgap: F.circles[i].fgap, mcuts: C.mcuts, mcuts2: C.mcuts2,
        sign: two[i] !== null && meas !== null ? (two[i] - 1) * (meas - 1) > 0 : null };
    });
    var sizes = circles.map(function (C) { return C.s; }), past = circles.filter(function (C) { return C.s > SIGN_PAST; });
    var reach = function (k) { return reachOf(circles.map(function (C) { return C[k]; }), sizes); };
    var dev = function (k) { return Math.max.apply(null, circles.map(function (C) { return C[k] === null || C.moved === null ? Infinity : Math.abs(C[k] - C.moved); })); };
    var worst = function (fn) { return Math.max.apply(null, circles.map(function (C) { var v = fn(C); return v === null ? Infinity : v; })); };
    var edge = circles[circles.length - 1];
    var Fr = { c: c, f: f, Cv: Cv, G: G, F: F, T: T, S: Cv.S, V: Cv.V, R: R, X: X, point: P, levels: levels, jrays: jrays, lists: lists, rays: rays, moved: moved, circles: circles,
      measured: reach('meas'), predicted: reach('pred'), whole: reach('whole'), walk: reach('walk'), movedReach: reach('moved'),
      was: { measured: Cv.measured, predicted: Cv.predicted, whole: Cv.whole },
      ruler: worst(function (C) { return C.ruler === null ? null : Math.abs(C.ruler - 1); }),
      measMove: worst(function (C) { return C.meas === null || C.was.meas === null ? null : Math.abs(C.meas - C.was.meas); }),
      chord: { whole: dev('whole'), walk: dev('walk') },
      edge: { meas: edge.meas, pred: edge.pred, whole: edge.whole, walk: edge.walk, moved: edge.moved, was: edge.was },
      signs: past.filter(function (C) { return C.sign; }).length, of: past.length };
    Fr.off = reachNum(Fr.measured) - reachNum(Fr.predicted);
    Fr.choices = finerChoices(edge.was.pred - edge.was.meas, edge.pred - edge.meas);
    return (finerCache[key] = Fr);
  }
  // The guess, at the copy's edge: "rung 31's second order says P%, the fine ruler measured M% (a difference of d points):
  // on rays traced twice as fine, that difference…" shrinks by more than 0.1 points (it was the ruler), stays within 0.1
  // points (it is the prediction's), grows by more than 0.1. Right: the finer difference against rung 31's.
  var FINER_TOL = 0.001;
  function finerChoices(was, now) {
    var d = Math.abs(now) - Math.abs(was);
    return { ids: ['shrinks', 'stays', 'grows'], right: Math.abs(d) <= FINER_TOL ? 'stays' : d < 0 ? 'shrinks' : 'grows', move: d };
  }

  // Rung 33 (the dropped terms solved in): rung 30 put the dropped terms δ back by moving rung 22's root by
  // δ̃ = δ / (1 − (D − a₂)ε), the root's shift to first order in δ; rung 32 found 1/9 · 8/63's 1/4 fork at the copy's edge
  // −5.61% that way (the points moved by e^δ̃), measured −4.97%. Here nothing is linearised: rung 22's equation is solved
  // with δ inside it, X = b₂η + (D − a₂)ε + δ(ε, η), X = log(ε / λη), δ = h₂η² + h₃η³ + Hε² + Kε³ read at the root
  // itself (Newton in X from rung 22's root, point by point along rung 32's finer rays); the cuts read as rung 26 does
  // (rayCut, rayGap), the gaps set against the fine ruler (rung 28's fgap).
  var SOLVED_TOL = 0.005;  // within 0.5 points of the measured gap at the copy's edge
  var solvedCache = {};
  function solvedReady(c, f) { c = copyState(c); f = forkState(f); return !!c && !!f && (copyKey(c) + '|' + copyKey(f)) in solvedCache; }
  // The whole equation at one signAlong point q: G(X) = X − b₂η − (D − a₂)ε − δ(ε, η), ε = λη e^X. Returns { g, dg, e }.
  function solvedResidual(q, x) {
    var e = cmul(q.u, cexpo(x)), e2 = cmul(e, e), e3 = cmul(e2, e), De = cmul(q.Dm, e), He = cmul(q.H, e2), Ke = cmul(q.K, e3);
    return { e: e, g: [x[0] - q.b[0] - De[0] - q.h[0] - He[0] - Ke[0], x[1] - q.b[1] - De[1] - q.h[1] - He[1] - Ke[1]],
      dg: [1 - De[0] - 2 * He[0] - 3 * Ke[0], -De[1] - 2 * He[1] - 3 * Ke[1]] };
  }
  // Newton from rung 22's root q.x; { x, e, it } or null where it will not settle (left out, as signAlong does).
  function solveIn(q) {
    var x = q.x, it, st = [Infinity, 0];
    for (it = 0; it < 60; it++) {
      var Rr = solvedResidual(q, x); st = cdiv(Rr.g[0], Rr.g[1], Rr.dg[0], Rr.dg[1]);
      if (!isFinite(st[0]) || !isFinite(st[1])) return null;
      x = csub(x, st); if (Math.hypot(st[0], st[1]) < 1e-14) break;
    }
    if (!(Math.hypot(st[0], st[1]) < 1e-10)) return null;
    return { x: x, e: cmul(q.u, cexpo(x)), it: it };
  }
  function wiggleSolved(c, f) {
    c = copyState(c); f = forkState(f); if (!c || !f) return null;
    var key = copyKey(c) + '|' + copyKey(f);
    if (key in solvedCache) return solvedCache[key];
    chainWhole('finer', key);  // step 69: build on the whole entry, never on the view's projection of it
    var Fr = wiggleFiner(c, f); if (!Fr) return (solvedCache[key] = null);
    var F = Fr.F, R = Fr.R, X = Fr.X, P = Fr.point, pair = Fr.V.pair;
    var roots = Fr.lists.map(function (l) { return l.map(solveIn); });
    var rays = roots.map(function (l) { return l.filter(function (s) { return s && isFinite(s.e[0]) && isFinite(s.e[1]); }).map(function (s) { return [P[0] + s.e[0], P[1] + s.e[1]]; }); });
    var prev = null, ins = X.circles.map(function (C) { var gg = rayGap(rays.map(function (ry) { return rayCut(ry, P, C.r / R.size); }), rays.map(function (ry) { return rayCut(ry, P, C.r); }), R.turn, pair, prev); prev = gg ? gg.offs : null; return gg; });
    var circles = Fr.circles.map(function (Cf, i) {
      var g = ins[i], pred = g && Cf.solved ? g.gap / Cf.solved : null;
      return { i: i, s: Cf.s, r: Cf.r, past: Cf.past, solved: Cf.solved, gap: g ? g.gap : null, offs: g ? g.offs : null, pred: pred, meas: Cf.meas, moved: Cf.moved, two: Cf.pred, walk: Cf.walk,
        fgap: Cf.fgap, mcuts: Cf.mcuts, mcuts2: Cf.mcuts2, sign: pred !== null && Cf.meas !== null ? (pred - 1) * (Cf.meas - 1) > 0 : null };
    });
    var sizes = circles.map(function (C) { return C.s; }), past = circles.filter(function (C) { return C.s > SIGN_PAST; });
    var reach = function (k) { return reachOf(circles.map(function (C) { return C[k]; }), sizes); }, edge = circles[circles.length - 1];
    var all = [].concat.apply([], roots), kept = all.filter(function (s) { return s; });
    var Sv = { c: c, f: f, Fr: Fr, F: F, T: Fr.T, S: Fr.S, V: Fr.V, R: R, X: X, point: P, lists: Fr.lists, roots: roots, rays: rays, circles: circles,
      measured: Fr.measured, predicted: reach('pred'), moved: Fr.movedReach, two: Fr.predicted,
      edge: { meas: edge.meas, pred: edge.pred, moved: edge.moved, two: edge.two },
      left: all.length - kept.length, of: all.length, its: Math.max.apply(null, kept.map(function (s) { return s.it; }).concat([0])),
      signs: past.filter(function (C) { return C.sign; }).length, ofSign: past.length,
      worst: Math.max.apply(null, circles.map(function (C) { return C.pred === null || C.meas === null ? Infinity : Math.abs(C.pred - C.meas); })) };
    Sv.off = reachNum(Sv.measured) - reachNum(Sv.predicted);
    // at the edge, does solving δ in land nearer the measured miss than adding δ̃ to the root did?
    Sv.closer = edge.pred !== null && edge.moved !== null && edge.meas !== null ? Math.abs(edge.pred - edge.meas) < Math.abs(edge.moved - edge.meas) : null;
    Sv.choices = solvedChoices(edge.moved === null ? null : edge.moved - edge.meas, edge.pred === null ? null : edge.pred - edge.meas);
    return (solvedCache[key] = Sv);
  }
  // The guess, at the copy's edge: "δ̃ added to the root says P%, measured M%: with δ solved in, the edge…" lands within
  // 0.5 points of the measured, moves closer but stays more than 0.5 points off, or is no closer. Right: solved-in vs measured.
  function solvedChoices(was, now) {
    return { ids: ['close', 'better', 'worse'], right: now === null ? 'worse' : Math.abs(now) <= SOLVED_TOL ? 'close' : was !== null && Math.abs(now) < Math.abs(was) ? 'better' : 'worse', off: now, was: was };
  }

  // Rung 34 (the dropped terms' own next order): rung 33 solved rung 22's equation with δ inside it and found 1/9 · 8/63's
  // 1/4 fork at the copy's edge −5.84%, measured −4.97%: not the linearisation, so δ's own truncation? δ came from two
  // logs cut at the cube, log(1 + b₂η + b₃η² + b₄η³ + …) and log(1 + a₂ε + a₃ε² + a₄ε³ + …), and log ζ(c + ε) cut at ⅙Fε³.
  // One order further: δ₄ = h₄η⁴ + Qε⁴, h₄ = b₅ − b₂b₄ − b₃²/2 + b₂²b₃ − b₂⁴/4, Q = G/24 − k₄, G = d⁴/dc⁴ log ζ (rayBendAt),
  // k₄ = a₅ − a₂a₄ − a₃²/2 + a₂²a₃ − a₂⁴/4. No mixed εη term is dropped: D, E, F, G are read at the ray point itself, so all
  // of η's pull on the c-derivatives is already exact; the equation splits into a series in η plus a series in ε.
  // Solved as rung 33 (Newton from rung 33's root, point by point), the cuts read as rung 26, against rung 28's fgap.
  var FOURTH_TOL = 0.005;  // within 0.5 points of the measured gap at the copy's edge
  var fourthCache = {};
  function fourthReady(c, f) { c = copyState(c); f = forkState(f); return !!c && !!f && (copyKey(c) + '|' + copyKey(f)) in fourthCache; }
  // The whole equation with δ to fourth order at one signAlong point q: X − b₂η − (D − a₂)ε − δ₃ − h₄η⁴ − Qε⁴. { g, dg, e }.
  function fourthResidual(q, x) {
    var e = cmul(q.u, cexpo(x)), e2 = cmul(e, e), e3 = cmul(e2, e), e4 = cmul(e2, e2), De = cmul(q.Dm, e), He = cmul(q.H, e2), Ke = cmul(q.K, e3), Qe = cmul(q.Q, e4);
    return { e: e, g: [x[0] - q.b[0] - De[0] - q.h[0] - q.h4[0] - He[0] - Ke[0] - Qe[0], x[1] - q.b[1] - De[1] - q.h[1] - q.h4[1] - He[1] - Ke[1] - Qe[1]],
      dg: [1 - De[0] - 2 * He[0] - 3 * Ke[0] - 4 * Qe[0], -De[1] - 2 * He[1] - 3 * Ke[1] - 4 * Qe[1]] };
  }
  // Newton from x0 (rung 33's root where it has one, else rung 22's); { x, e, it } or null where it will not settle.
  function solveFourth(q, x0) {
    if (![q.Q[0], q.Q[1], q.h4[0], q.h4[1]].every(isFinite)) return null;
    var x = x0 || q.x, it, st = [Infinity, 0];
    for (it = 0; it < 60; it++) {
      var Rr = fourthResidual(q, x); st = cdiv(Rr.g[0], Rr.g[1], Rr.dg[0], Rr.dg[1]);
      if (!isFinite(st[0]) || !isFinite(st[1])) return null;
      x = csub(x, st); if (Math.hypot(st[0], st[1]) < 1e-14) break;
    }
    if (!(Math.hypot(st[0], st[1]) < 1e-10)) return null;
    return { x: x, e: cmul(q.u, cexpo(x)), it: it };
  }
  // δ's terms one by one at the point of a signAlong list whose solved |ε| is nearest r (log distance; the first of equals):
  // |h₂η²|, |h₃η³|, |h₄η⁴| and |Hε²|, |Kε³|, |Qε⁴| (ε rung 33's solved-in root, or rung 22's), and fourth-over-third ratios.
  function fourthTerms(list, roots, r) {
    var best = null;
    list.forEach(function (q, n) {
      var s = roots[n], e = s ? s.e : q.e, d = Math.abs(Math.log(Math.hypot(e[0], e[1]) / r));
      if (isFinite(d) && (!best || d < best.k)) best = { k: d, q: q, e: e };
    });
    if (!best) return null;
    var q = best.q, e = best.e, e2 = cmul(e, e), m = function (a) { return Math.hypot(a[0], a[1]); };
    var t = { eta: [m(q.h2), m(q.h3), m(q.h4)], eps: [m(cmul(q.H, e2)), m(cmul(q.K, cmul(e2, e))), m(cmul(q.Q, cmul(e2, e2)))] };
    t.etaRatio = t.eta[2] / t.eta[1]; t.epsRatio = t.eps[2] / t.eps[1];
    return t;
  }
  function wiggleFourth(c, f) {
    c = copyState(c); f = forkState(f); if (!c || !f) return null;
    var key = copyKey(c) + '|' + copyKey(f);
    if (key in fourthCache) return fourthCache[key];
    chainWhole('solved', key);  // step 69: build on the whole entry, never on the view's projection of it
    var Sv = wiggleSolved(c, f); if (!Sv) return (fourthCache[key] = null);
    var R = Sv.R, X = Sv.X, P = Sv.point, pair = Sv.V.pair;
    var roots = Sv.lists.map(function (l, i) { return l.map(function (q, n) { var s = Sv.roots[i][n]; return solveFourth(q, s ? s.x : q.x); }); });
    var rays = roots.map(function (l) { return l.filter(function (s) { return s && isFinite(s.e[0]) && isFinite(s.e[1]); }).map(function (s) { return [P[0] + s.e[0], P[1] + s.e[1]]; }); });
    var prev = null, ins = X.circles.map(function (C) { var gg = rayGap(rays.map(function (ry) { return rayCut(ry, P, C.r / R.size); }), rays.map(function (ry) { return rayCut(ry, P, C.r); }), R.turn, pair, prev); prev = gg ? gg.offs : null; return gg; });
    var circles = Sv.circles.map(function (Cs, i) {
      var g = ins[i], pred = g && Cs.solved ? g.gap / Cs.solved : null;
      return { i: i, s: Cs.s, r: Cs.r, past: Cs.past, solved: Cs.solved, gap: g ? g.gap : null, offs: g ? g.offs : null, pred: pred, meas: Cs.meas, third: Cs.pred, moved: Cs.moved,
        fgap: Cs.fgap, mcuts: Cs.mcuts, mcuts2: Cs.mcuts2, sign: pred !== null && Cs.meas !== null ? (pred - 1) * (Cs.meas - 1) > 0 : null };
    });
    var sizes = circles.map(function (C) { return C.s; }), past = circles.filter(function (C) { return C.s > SIGN_PAST; });
    var reach = function (k) { return reachOf(circles.map(function (C) { return C[k]; }), sizes); }, edge = circles[circles.length - 1];
    var all = [].concat.apply([], roots), kept = all.filter(function (s) { return s; });
    // δ's terms at the copy's edge, ray by ray: does the series still shrink order by order there?
    var terms = Sv.lists.map(function (l, i) { return fourthTerms(l, Sv.roots[i], edge.r); }).filter(function (t) { return t; });
    var worstRatio = function (k) { return Math.max.apply(null, terms.map(function (t) { return t[k]; })); };
    var Fo = { c: c, f: f, Sv: Sv, Fr: Sv.Fr, F: Sv.F, T: Sv.T, S: Sv.S, V: Sv.V, R: R, X: X, point: P, lists: Sv.lists, roots: roots, rays: rays, circles: circles,
      measured: Sv.measured, predicted: reach('pred'), third: Sv.predicted,
      edge: { meas: edge.meas, pred: edge.pred, third: edge.third, moved: edge.moved },
      left: all.length - kept.length, of: all.length, its: Math.max.apply(null, kept.map(function (s) { return s.it; }).concat([0])),
      signs: past.filter(function (C) { return C.sign; }).length, ofSign: past.length, terms: terms, etaRatio: worstRatio('etaRatio'), epsRatio: worstRatio('epsRatio'),
      worst: Math.max.apply(null, circles.map(function (C) { return C.pred === null || C.meas === null ? Infinity : Math.abs(C.pred - C.meas); })) };
    Fo.shrinks = terms.length > 0 && Fo.etaRatio < 1 && Fo.epsRatio < 1;
    Fo.off = reachNum(Fo.measured) - reachNum(Fo.predicted);
    // at the edge, does the fourth order land nearer the measured miss than rung 33's third order did?
    Fo.closer = edge.pred !== null && edge.third !== null && edge.meas !== null ? Math.abs(edge.pred - edge.meas) < Math.abs(edge.third - edge.meas) : null;
    Fo.choices = fourthChoices(edge.third === null ? null : edge.third - edge.meas, edge.pred === null ? null : edge.pred - edge.meas);
    return (fourthCache[key] = Fo);
  }
  // The guess, at the copy's edge: "δ cut at third order says P%, measured M%: one order more, the edge…" lands within
  // 0.5 points of the measured, moves closer but stays more than 0.5 points off, or is no closer. Right: fourth order vs measured.
  function fourthChoices(was, now) {
    return { ids: ['close', 'better', 'worse'], right: now === null ? 'worse' : Math.abs(now) <= FOURTH_TOL ? 'close' : was !== null && Math.abs(now) < Math.abs(was) ? 'better' : 'worse', off: now, was: was };
  }

  // Rung 35 (the η side whole): rung 34 carried δ to fourth order and found the η half of it, h₂η² + h₃η³ + h₄η⁴, no longer
  // shrinking at the copy's edge (|h₄η⁴| / |h₃η³| 1.14–2.02 on the four 1/4 forks) while the ε half still does. That half is
  // the series of log(ζ₀ / βη) − b₂η, ζ₀ = f_c^{L−1}(c + η) − w, and ζ₀ can be had exactly at every ray point: as an offset
  // from c's own orbit (delta-orbit arithmetic, δ → 2x δ + δ² from δ = η), so a ray point a thousandth of a deep copy from c
  // keeps its digits (rayBendAt's zeta, f^{L−1}(z) − w taken whole, loses them to cancellation there: ~1e-9 at 0.002 of
  // 1/9's copy). So read it whole: log(ζ₀ / βη), the branch followed continuously along the ray from
  // its tip (the point nearest c, where ζ₀ / βη → 1), and keep the ε half at fourth order (Hε² + Kε³ + Qε⁴). Solved as
  // rung 34 (Newton from rung 34's root, point by point), the cuts read as rung 26, against rung 28's fgap.
  var ETA_TOL = 0.005;  // within 0.5 points of the measured gap at the copy's edge
  var etaCache = {};
  function etaReady(c, f) { c = copyState(c); f = forkState(f); return !!c && !!f && (copyKey(c) + '|' + copyKey(f)) in etaCache; }
  // ζ₀(η) = f_c^{L−1}(c + η) − w as an offset from c's orbit: (f_c^{L−1}(c) − w) + δ_{L−1}, δ₀ = η, δ → 2x δ + δ².
  function zetaOf(c, L, w) {
    var xs = [c], x = c, i;
    for (i = 1; i < L - 1; i++) { x = cmul(x, x); x = [x[0] + c[0], x[1] + c[1]]; xs.push(x); }
    var y = cmul(x, x), top = L > 1 ? csub([y[0] + c[0], y[1] + c[1]], w) : csub(c, w);
    if (L === 1) xs = [];
    return function (eta) {
      var dd = eta;
      for (var k = 0; k < xs.length; k++) { var t = cmul([2 * xs[k][0] + dd[0], 2 * xs[k][1] + dd[1]], dd); dd = t; }
      return [top[0] + dd[0], top[1] + dd[1]];
    };
  }
  // log(ζ₀ / βη) at every point of one signAlong list (ζ₀ from zetaOf), the branch anchored at the tip (smallest |η|,
  // principal there) and followed point to point outwards both ways (each Im within π of its neighbour's). null where not finite.
  function etaWhole(list, beta, zeta) {
    var raw = list.map(function (q) {
      var be = cmul(beta, q.eta), z0 = zeta(q.eta), v = cdiv(z0[0], z0[1], be[0], be[1]);
      return isFinite(v[0]) && isFinite(v[1]) && (v[0] || v[1]) ? clog(v) : null;
    });
    var out = raw.map(function () { return null; }), tip = -1, best = Infinity;
    list.forEach(function (q, n) { var m = Math.hypot(q.eta[0], q.eta[1]); if (raw[n] && m < best) { best = m; tip = n; } });
    if (tip < 0) return out;
    out[tip] = raw[tip];
    [-1, 1].forEach(function (dir) {
      var last = raw[tip];
      for (var n = tip + dir; n >= 0 && n < list.length; n += dir) {
        if (!raw[n]) continue;
        out[n] = [raw[n][0], raw[n][1] + 2 * Math.PI * Math.round((last[1] - raw[n][1]) / (2 * Math.PI))]; last = out[n];
      }
    });
    return out;
  }
  // The whole equation with the η side whole at one signAlong point q, w = log(ζ₀ / βη) there:
  // X − w − (D − a₂)ε − Hε² − Kε³ − Qε⁴ (w carries b₂η and every power of η). { g, dg, e }.
  function etaResidual(q, w, x) {
    var e = cmul(q.u, cexpo(x)), e2 = cmul(e, e), e3 = cmul(e2, e), e4 = cmul(e2, e2), De = cmul(q.Dm, e), He = cmul(q.H, e2), Ke = cmul(q.K, e3), Qe = cmul(q.Q, e4);
    return { e: e, g: [x[0] - w[0] - De[0] - He[0] - Ke[0] - Qe[0], x[1] - w[1] - De[1] - He[1] - Ke[1] - Qe[1]],
      dg: [1 - De[0] - 2 * He[0] - 3 * Ke[0] - 4 * Qe[0], -De[1] - 2 * He[1] - 3 * Ke[1] - 4 * Qe[1]] };
  }
  // Newton from x0 (rung 34's root where it has one, else rung 22's); { x, e, it } or null where it will not settle.
  function solveEta(q, w, x0) {
    if (!w || ![q.Q[0], q.Q[1]].every(isFinite)) return null;
    var x = x0 || q.x, it, st = [Infinity, 0];
    for (it = 0; it < 60; it++) {
      var Rr = etaResidual(q, w, x); st = cdiv(Rr.g[0], Rr.g[1], Rr.dg[0], Rr.dg[1]);
      if (!isFinite(st[0]) || !isFinite(st[1])) return null;
      x = csub(x, st); if (Math.hypot(st[0], st[1]) < 1e-14) break;
    }
    if (!(Math.hypot(st[0], st[1]) < 1e-10)) return null;
    return { x: x, e: cmul(q.u, cexpo(x)), it: it };
  }
  // At the point of a list whose solved |ε| is nearest r (as fourthTerms): the η side whole (w − b₂η) against rung 34's
  // series h₂η² + h₃η³ + h₄η⁴ — |whole|, |series|, |whole − series| / |whole| — and the ε half's |Qε⁴| / |Kε³| at rung 35's root.
  function etaTerms(list, ws, roots, r) {
    var best = null;
    list.forEach(function (q, n) {
      var s = roots[n]; if (!s || !ws[n]) return;
      var d = Math.abs(Math.log(Math.hypot(s.e[0], s.e[1]) / r));
      if (isFinite(d) && (!best || d < best.k)) best = { k: d, q: q, w: ws[n], e: s.e };
    });
    if (!best) return null;
    var q = best.q, e = best.e, e2 = cmul(e, e), m = function (a) { return Math.hypot(a[0], a[1]); };
    var whole = csub(best.w, q.b), series = [q.h2[0] + q.h3[0] + q.h4[0], q.h2[1] + q.h3[1] + q.h4[1]];
    return { whole: m(whole), series: m(series), miss: m(csub(whole, series)) / m(whole), epsRatio: m(cmul(q.Q, cmul(e2, e2))) / m(cmul(q.K, cmul(e2, e))) };
  }
  function wiggleEta(c, f) {
    c = copyState(c); f = forkState(f); if (!c || !f) return null;
    var key = copyKey(c) + '|' + copyKey(f);
    if (key in etaCache) return etaCache[key];
    chainWhole('fourth', key);  // step 69: build on the whole entry, never on the view's projection of it
    var Fo = wiggleFourth(c, f); if (!Fo) return (etaCache[key] = null);
    var R = Fo.R, X = Fo.X, P = Fo.point, pair = Fo.V.pair, beta = Fo.S.J.beta;
    var zeta = zetaOf(P, Fo.S.J.L, Fo.S.J.W[0]), ws = Fo.lists.map(function (l) { return etaWhole(l, beta, zeta); });
    var roots = Fo.lists.map(function (l, i) { return l.map(function (q, n) { var s = Fo.roots[i][n] || Fo.Sv.roots[i][n]; return solveEta(q, ws[i][n], s ? s.x : q.x); }); });
    var rays = roots.map(function (l) { return l.filter(function (s) { return s && isFinite(s.e[0]) && isFinite(s.e[1]); }).map(function (s) { return [P[0] + s.e[0], P[1] + s.e[1]]; }); });
    var prev = null, ins = X.circles.map(function (C) { var gg = rayGap(rays.map(function (ry) { return rayCut(ry, P, C.r / R.size); }), rays.map(function (ry) { return rayCut(ry, P, C.r); }), R.turn, pair, prev); prev = gg ? gg.offs : null; return gg; });
    var circles = Fo.circles.map(function (Cf, i) {
      var g = ins[i], pred = g && Cf.solved ? g.gap / Cf.solved : null;
      return { i: i, s: Cf.s, r: Cf.r, past: Cf.past, solved: Cf.solved, gap: g ? g.gap : null, offs: g ? g.offs : null, pred: pred, meas: Cf.meas, fourth: Cf.pred, third: Cf.third,
        fgap: Cf.fgap, mcuts: Cf.mcuts, mcuts2: Cf.mcuts2, sign: pred !== null && Cf.meas !== null ? (pred - 1) * (Cf.meas - 1) > 0 : null };
    });
    var sizes = circles.map(function (C) { return C.s; }), past = circles.filter(function (C) { return C.s > SIGN_PAST; });
    var reach = function (k) { return reachOf(circles.map(function (C) { return C[k]; }), sizes); }, edge = circles[circles.length - 1];
    var all = [].concat.apply([], roots), kept = all.filter(function (s) { return s; });
    // the η side whole against rung 34's η series, and the ε half's own last ratio, at the copy's edge, ray by ray
    var terms = Fo.lists.map(function (l, i) { return etaTerms(l, ws[i], roots[i], edge.r); }).filter(function (t) { return t; });
    var worst = function (k) { return Math.max.apply(null, terms.map(function (t) { return t[k]; })); };
    var Et = { c: c, f: f, Fo: Fo, Sv: Fo.Sv, Fr: Fo.Fr, F: Fo.F, T: Fo.T, S: Fo.S, V: Fo.V, R: R, X: X, point: P, lists: Fo.lists, ws: ws, roots: roots, rays: rays, circles: circles,
      measured: Fo.measured, predicted: reach('pred'), fourth: Fo.predicted,
      edge: { meas: edge.meas, pred: edge.pred, fourth: edge.fourth, third: edge.third },
      left: all.length - kept.length, of: all.length, its: Math.max.apply(null, kept.map(function (s) { return s.it; }).concat([0])),
      signs: past.filter(function (C) { return C.sign; }).length, ofSign: past.length, terms: terms, seriesMiss: worst('miss'), epsRatio: worst('epsRatio'),
      worst: Math.max.apply(null, circles.map(function (C) { return C.pred === null || C.meas === null ? Infinity : Math.abs(C.pred - C.meas); })) };
    Et.shrinks = terms.length > 0 && Et.epsRatio < 1;
    Et.off = reachNum(Et.measured) - reachNum(Et.predicted);
    // at the edge, does the η side whole land nearer the measured miss than rung 34's fourth order did?
    Et.closer = edge.pred !== null && edge.fourth !== null && edge.meas !== null ? Math.abs(edge.pred - edge.meas) < Math.abs(edge.fourth - edge.meas) : null;
    Et.choices = etaChoices(edge.fourth === null ? null : edge.fourth - edge.meas, edge.pred === null ? null : edge.pred - edge.meas);
    return (etaCache[key] = Et);
  }
  // The guess, at the copy's edge: "the η series cut at fourth order says P%, measured M%: with the η side whole, the edge…"
  // lands within 0.5 points of the measured, moves closer but stays more than 0.5 off, or is no closer. Right: whole vs measured.
  function etaChoices(was, now) {
    return { ids: ['close', 'better', 'worse'], right: now === null ? 'worse' : Math.abs(now) <= ETA_TOL ? 'close' : was !== null && Math.abs(now) < Math.abs(was) ? 'better' : 'worse', off: now, was: was };
  }

  // Rung 36 (the ε side whole): rung 35 read the η half of the equation whole and left every circle of all 12 copy × fork
  // within 0.11 points of the fine ruler, with the ε half still a series, (D − a₂)ε + Hε² + Kε³ + Qε⁴. That half is the
  // series of log(ζ(c + ε) / ζ(c)) − log(A(ε) / αε) about the ray point (rung 27's whole equation: A = f^{L−1}(c + ε) − w(c + ε)
  // from c + ε's own hops, ζ(c + ε) the ray point retraced at c + ε, L − 1 hops on, minus w(c + ε)). Here both logs are
  // read exactly at the root, as offsets from c's own orbits (delta-orbit arithmetic, so a deep copy's small ε keeps its
  // digits): c + ε's loop point by its own Newton (δw → the loop's offset orbit), A's offset orbit from 0, the ray point's
  // pull-back offset step by step (δZ = (δZ′ − ε) / (Z + √(Z² + δZ′ − ε)), on Z's branch) and its L − 1 hops on. The η
  // side kept whole (rung 35's log(ζ₀ / βη)); solved by Newton from rung 35's root on rung 32's finer rays; the cuts read as
  // rung 26 against rung 28's fgap. With nothing expanded, the equation is rung 27's whole one, whose root is the parameter
  // ray's own point: what is left is no series at all but the two rulers, the Julia rays 16 points a level against the
  // Mandelbrot rays 8 a level.
  var EPS_TOL = 0.0005;  // the worst circle within 0.05 points of the measured
  var epsCache = {};
  function epsReady(c, f) { c = copyState(c); f = forkState(f); return !!c && !!f && (copyKey(c) + '|' + copyKey(f)) in epsCache; }
  // √a on the branch nearest r0.
  function csqrtNear(a, r0) {
    var m = Math.hypot(a[0], a[1]), r = Math.sqrt((m + Math.abs(a[0])) / 2);
    var q = !r ? [0, 0] : a[0] >= 0 ? [r, a[1] / (2 * r)] : [Math.abs(a[1]) / (2 * r), a[1] >= 0 ? r : -r];
    return q[0] * r0[0] + q[1] * r0[1] < 0 ? [-q[0], -q[1]] : q;
  }
  // c + ε's loop point as an offset from w (c's, `loop` hops): Newton on δw, the offset orbit d → (2v + d) d + ε from d = δw.
  // { dw: δw, dwp: dδw/dε } or null. vs: w's orbit at c (v₀ = w … v_{loop−1}), dw0 the start.
  function loopDelta(vs, e, dw0) {
    var dw = dw0, it, st = [Infinity, 0], de = [0, 0], dd = [1, 0];
    for (it = 0; it < 40; it++) {
      var d = dw; dd = [1, 0]; de = [0, 0];
      for (var k = 0; k < vs.length; k++) {
        var t = [2 * vs[k][0] + d[0], 2 * vs[k][1] + d[1]];
        var t2 = [2 * (vs[k][0] + d[0]), 2 * (vs[k][1] + d[1])];
        de = cmul(t2, de); de[0] += 1; dd = cmul(t2, dd); d = cmul(t, d); d = [d[0] + e[0], d[1] + e[1]];
      }
      st = cdiv(d[0] - dw[0], d[1] - dw[1], dd[0] - 1, dd[1]);
      if (!isFinite(st[0]) || !isFinite(st[1])) return null;
      dw = csub(dw, st);
      if (!(Math.hypot(st[0], st[1]) > 1e-16 * Math.max(Math.hypot(dw[0], dw[1]), 1e-300))) break;
    }
    if (!(Math.hypot(st[0], st[1]) <= 1e-12 * Math.max(Math.hypot(dw[0], dw[1]), 1e-300))) return null;
    return { dw: dw, dwp: cdiv(de[0], de[1], 1 - dd[0], -dd[1]) };
  }
  // The ε side whole for one fork (P = c, L, loop, W = w, wp = dw/dc, alpha): at(z, s, zeta0) for the ray point z at depth s
  // (ζ₀ = ζ(c) there) gives side(ε, ref) = { v: log(ζ(c + ε) / ζ₀) − log(A(ε) / αε), dv: its ε-slope, A, dz: ζ(c + ε) − ζ₀ },
  // v's branch the one nearest ref (the fourth-order series there). A(c) = 0 is the copy's own definition, so A's offset
  // orbit starts at 0 (z_L(c) − w kept out: rounding, which would swamp A / αε at a deep copy's small ε).
  function epsSideOf(P, L, loop, W, wp, alpha) {
    var zs = [[0, 0]], vs = [W], i;
    for (i = 1; i < L; i++) { var z0 = cmul(zs[i - 1], zs[i - 1]); zs.push([z0[0] + P[0], z0[1] + P[1]]); }
    for (i = 1; i < loop; i++) { var v0 = cmul(vs[i - 1], vs[i - 1]); vs.push([v0[0] + P[0], v0[1] + P[1]]); }
    return function (z, s, zeta0) {
      var n = Math.ceil(s - 1e-12), xs = [z], ys = [z], x = z, y = z, j;
      for (j = 0; j < n; j++) { x = cmul(x, x); x = [x[0] + P[0], x[1] + P[1]]; xs.push(x); }
      for (j = 1; j < L - 1; j++) { y = cmul(y, y); y = [y[0] + P[0], y[1] + P[1]]; ys.push(y); }
      if (L < 2) ys = [];
      var dwLast = null;
      return function (e, ref) {
        var Lw = loopDelta(vs, e, dwLast || cmul(wp, e)); if (!Lw) return null;
        dwLast = Lw.dw;
        var a = [0, 0], da = [0, 0], k, t;
        for (k = 0; k < L; k++) { t = [2 * zs[k][0] + a[0], 2 * zs[k][1] + a[1]]; da = cmul([2 * (zs[k][0] + a[0]), 2 * (zs[k][1] + a[1])], da); da[0] += 1; a = cmul(t, a); a = [a[0] + e[0], a[1] + e[1]]; }
        var A = csub(a, Lw.dw), dA = csub(da, Lw.dwp);
        // the ray point pulled back at c + ε: offsets from xs (the target xs[n] held fixed), then L − 1 hops on
        var dZ = [0, 0], dZp = [0, 0];
        for (k = n - 1; k >= 0; k--) {
          var tt = csub(dZ, e), Zk = xs[k], r = csqrtNear([Zk[0] * Zk[0] - Zk[1] * Zk[1] + tt[0], 2 * Zk[0] * Zk[1] + tt[1]], Zk);
          dZ = cdiv(tt[0], tt[1], Zk[0] + r[0], Zk[1] + r[1]); dZp = cdiv(dZp[0] - 1, dZp[1], 2 * r[0], 2 * r[1]);
        }
        var g = dZ, dg = dZp;
        for (k = 0; k < ys.length; k++) { t = [2 * ys[k][0] + g[0], 2 * ys[k][1] + g[1]]; dg = cmul([2 * (ys[k][0] + g[0]), 2 * (ys[k][1] + g[1])], dg); dg[0] += 1; g = cmul(t, g); g = [g[0] + e[0], g[1] + e[1]]; }
        var dz = csub(g, Lw.dw), zr = [zeta0[0] + dz[0], zeta0[1] + dz[1]], dzr = csub(dg, Lw.dwp), ae = cmul(alpha, e);
        var lz = clog(cdiv(zr[0], zr[1], zeta0[0], zeta0[1])), la = clog(cdiv(A[0], A[1], ae[0], ae[1]));
        var v = csub(lz, la);
        if (ref) v = [v[0], v[1] + 2 * Math.PI * Math.round((ref[1] - v[1]) / (2 * Math.PI))];
        var ie = cdiv(1, 0, e[0], e[1]), q1 = cdiv(dzr[0], dzr[1], zr[0], zr[1]), q2 = cdiv(dA[0], dA[1], A[0], A[1]);
        if (![v[0], v[1], q1[0], q1[1], q2[0], q2[1]].every(isFinite)) return null;
        return { v: v, dv: [q1[0] - q2[0] + ie[0], q1[1] - q2[1] + ie[1]], A: A, dz: dz };
      };
    };
  }
  // Rung 35's ε series at one signAlong point: (D − a₂)ε + Hε² + Kε³ + Qε⁴.
  function epsSeries(q, e) {
    var e2 = cmul(e, e), a = cmul(q.Dm, e), b = cmul(q.H, e2), c3 = cmul(q.K, cmul(e2, e)), d = cmul(q.Q, cmul(e2, e2));
    return [a[0] + b[0] + c3[0] + d[0], a[1] + b[1] + c3[1] + d[1]];
  }
  // Both sides whole at one point: X − w − Ew(ε), ε = u e^X; Newton from x0 (rung 35's root). { x, e, it, v } or null.
  function solveEps(q, w, side, x0) {
    if (!w || !side) return null;
    var x = x0 || q.x, it, st = [Infinity, 0], S = null;
    for (it = 0; it < 60; it++) {
      var e = cmul(q.u, cexpo(x)); S = side(e, epsSeries(q, e)); if (!S) return null;
      var de = cmul(S.dv, e), g = [x[0] - w[0] - S.v[0], x[1] - w[1] - S.v[1]];
      st = cdiv(g[0], g[1], 1 - de[0], -de[1]);
      if (!isFinite(st[0]) || !isFinite(st[1]) || !(Math.hypot(st[0], st[1]) < 2)) return null;
      x = csub(x, st); if (Math.hypot(st[0], st[1]) < 1e-14) break;
    }
    if (!(Math.hypot(st[0], st[1]) < 1e-10)) return null;
    var ef = cmul(q.u, cexpo(x)), Sf = side(ef, epsSeries(q, ef));
    return Sf ? { x: x, e: ef, it: it, v: Sf.v } : null;
  }
  // At the point of a list whose solved |ε| is nearest r: the ε side whole against rung 35's series there,
  // |whole|, |series|, |whole − series| / |whole|.
  function epsTerms(list, roots, r) {
    var best = null;
    list.forEach(function (q, n) {
      var s = roots[n]; if (!s) return;
      var d = Math.abs(Math.log(Math.hypot(s.e[0], s.e[1]) / r));
      if (isFinite(d) && (!best || d < best.k)) best = { k: d, q: q, s: s };
    });
    if (!best) return null;
    var m = function (a) { return Math.hypot(a[0], a[1]); }, ser = epsSeries(best.q, best.s.e);
    return { whole: m(best.s.v), series: m(ser), miss: m(csub(best.s.v, ser)) / m(best.s.v) };
  }
  function wiggleEps(c, f) {
    c = copyState(c); f = forkState(f); if (!c || !f) return null;
    var key = copyKey(c) + '|' + copyKey(f);
    if (key in epsCache) return epsCache[key];
    chainWhole('eta', key);  // step 69: build on the whole entry, never on the view's projection of it
    var Et = wiggleEta(c, f); if (!Et) return (epsCache[key] = null);
    var R = Et.R, X = Et.X, P = Et.point, pair = Et.V.pair, J = Et.S.J, F = Et.F;
    var sideAt = epsSideOf(P, J.L, R.X.loop, J.W[0], J.W[1], J.alpha);
    var roots = Et.lists.map(function (l, i) {
      return l.map(function (q, n) {
        var w = Et.ws[i][n]; if (!w) return null;
        var z0 = cmul(cmul(J.beta, q.eta), cexpo(w)), s0 = Et.roots[i][n] || Et.Fo.roots[i][n];
        return solveEps(q, w, sideAt([P[0] + q.eta[0], P[1] + q.eta[1]], q.j / FINER_S, z0), s0 ? s0.x : q.x);
      });
    });
    var rays = roots.map(function (l) { return l.filter(function (s) { return s && isFinite(s.e[0]) && isFinite(s.e[1]); }).map(function (s) { return [P[0] + s.e[0], P[1] + s.e[1]]; }); });
    var prev = null, ins = X.circles.map(function (C) { var gg = rayGap(rays.map(function (ry) { return rayCut(ry, P, C.r / R.size); }), rays.map(function (ry) { return rayCut(ry, P, C.r); }), R.turn, pair, prev); prev = gg ? gg.offs : null; return gg; });
    var circles = Et.circles.map(function (Ce, i) {
      var g = ins[i], pred = g && Ce.solved ? g.gap / Ce.solved : null;
      return { i: i, s: Ce.s, r: Ce.r, past: Ce.past, solved: Ce.solved, gap: g ? g.gap : null, offs: g ? g.offs : null, pred: pred, meas: Ce.meas, eta: Ce.pred, fourth: Ce.fourth,
        fgap: Ce.fgap, mcuts: Ce.mcuts, mcuts2: Ce.mcuts2, sign: pred !== null && Ce.meas !== null ? (pred - 1) * (Ce.meas - 1) > 0 : null };
    });
    var sizes = circles.map(function (C) { return C.s; }), past = circles.filter(function (C) { return C.s > SIGN_PAST; });
    var reach = function (k) { return reachOf(circles.map(function (C) { return C[k]; }), sizes); }, edge = circles[circles.length - 1];
    var all = [].concat.apply([], roots), kept = all.filter(function (s) { return s; });
    var miss = function (k) { return Math.max.apply(null, circles.map(function (C) { return C[k] === null || C.meas === null ? Infinity : Math.abs(C[k] - C.meas); })); };
    // the ε side whole against rung 35's ε series at the copy's edge, ray by ray
    var terms = Et.lists.map(function (l, i) { return epsTerms(l, roots[i], edge.r); }).filter(function (t) { return t; });
    var Ep = { c: c, f: f, Et: Et, Fo: Et.Fo, Sv: Et.Sv, Fr: Et.Fr, F: F, T: Et.T, S: Et.S, V: Et.V, R: R, X: X, point: P, lists: Et.lists, ws: Et.ws, roots: roots, rays: rays, circles: circles,
      measured: Et.measured, predicted: reach('pred'), eta: Et.predicted,
      edge: { meas: edge.meas, pred: edge.pred, eta: edge.eta, fourth: edge.fourth },
      left: all.length - kept.length, of: all.length, its: Math.max.apply(null, kept.map(function (s) { return s.it; }).concat([0])),
      signs: past.filter(function (C) { return C.sign; }).length, ofSign: past.length, terms: terms,
      seriesMiss: terms.length ? Math.max.apply(null, terms.map(function (t) { return t.miss; })) : null,
      worst: miss('pred'), was: miss('eta') };
    Ep.off = reachNum(Ep.measured) - reachNum(Ep.predicted);
    Ep.choices = epsChoices(Ep.was, Ep.worst);
    return (epsCache[key] = Ep);
  }
  // The guess, over every circle: "with the η side whole the worst circle is W points off: with the ε side whole too, it…"
  // drops under 0.05 points, stays over 0.05 (no bigger), or grows. Right: the worst circle with both sides whole.
  function epsChoices(was, now) {
    return { ids: ['under', 'stays', 'grows'], right: now <= EPS_TOL ? 'under' : now <= was ? 'stays' : 'grows', off: now, was: was };
  }

  // Rung 37 (the ruler checked): rung 36 read rung 27's whole equation with nothing expanded, so its root is the parameter
  // ray's own point and each circle's miss is two rulers disagreeing: the predicted rays are rung 32's Julia rays at 16
  // points a level (FINER_S) solved through, the measured are rung 28's Mandelbrot rays at 8 a level (traceFineRay). Here
  // the Mandelbrot rays are traced again at 16 and 32 points a level (the same rIn), and rung 36's gaps re-read against
  // each with the same reader (rayCut chord, rayGap ray by ray). If the miss shrinks with the ruler it was the ruler.
  // Measured on all 12 copy × fork: at 16 a level the measured rays are the predicted ones point for point (the root at
  // potential level j / 16 is the parameter ray's own point there), and every circle's miss drops from up to 0.094 points
  // to under 0.000003 (Newton's own digits). At 32 a level the predicted rays' own 16-a-level chord shows instead: up to
  // 0.031 points (1/5 · 4/15's 1/2 fork at 0.01× again), a third of the 8-a-level miss, and no reach moves. What was
  // left was the ruler — the measuring chord on both sides — not the equation, the cut reader, nor the Julia trace.
  var RULER_SS = [8, 16, 32], RULER_TOL = 0.0003;  // the guess: under 0.03 points
  var rulerCache = {};
  function rulerReady(c, f) { c = copyState(c); f = forkState(f); return !!c && !!f && (copyKey(c) + '|' + copyKey(f)) in rulerCache; }
  // Rung 26's reader on rung 24's thirteen circles for one set of rays (the offsets carried circle to circle).
  function rulerGaps(rays, P, X, R, pair) {
    var prev = null;
    return X.circles.map(function (C) { var g = rayGap(rays.map(function (ry) { return rayCut(ry, P, C.r / R.size); }), rays.map(function (ry) { return rayCut(ry, P, C.r); }), R.turn, pair, prev); prev = g ? g.offs : null; return g; });
  }
  function wiggleRuler(c, f) {
    c = copyState(c); f = forkState(f); if (!c || !f) return null;
    var key = copyKey(c) + '|' + copyKey(f);
    if (key in rulerCache) return rulerCache[key];
    chainWhole('eps', key);  // step 69: build on the whole entry, never on the view's projection of it
    var Q = wiggleEps(c, f); if (!Q) return (rulerCache[key] = null);
    var F = Q.F, R = Q.R, X = Q.X, P = Q.point, pair = Q.V.pair, ms = {}, rays = {}, gaps = {};
    RULER_SS.forEach(function (S) {
      var t0 = Date.now();
      rays[S] = S === RAY_S ? F.rays : R.X.Ts.map(function (T) { return traceFineRay(T.k, T.n, P, F.rIn, S); });
      gaps[S] = rulerGaps(rays[S], P, X, R, pair);
      ms[S] = Date.now() - t0;
    });
    var circles = Q.circles.map(function (Ce, i) {
      var o = { i: i, s: Ce.s, r: Ce.r, past: Ce.past, solved: Ce.solved, pred: Ce.pred, gap: Ce.gap, mcuts: Ce.mcuts, mcuts2: Ce.mcuts2, fgap: Ce.fgap };
      RULER_SS.forEach(function (S) {
        var g = gaps[S][i], m = g && Ce.solved ? g.gap / Ce.solved : null;
        o['g' + S] = g ? g.gap : null; o['m' + S] = m; o['d' + S] = m === null || Ce.pred === null ? null : Ce.pred - m;
      });
      return o;
    });
    var sizes = circles.map(function (C) { return C.s; }), worst = {}, at = {}, measured = {};
    RULER_SS.forEach(function (S) {
      var ds = circles.map(function (C) { return C['d' + S] === null ? Infinity : Math.abs(C['d' + S]); });
      worst[S] = Math.max.apply(null, ds); at[S] = circles[ds.indexOf(worst[S])].s;
      measured[S] = reachOf(circles.map(function (C) { return C['m' + S]; }), sizes);
    });
    var Ru = { c: c, f: f, Q: Q, Ep: Q, Et: Q.Et, F: F, T: Q.T, S: Q.S, V: Q.V, R: R, X: X, point: P, rays: rays, rays32: rays[32], circles: circles, worst: worst, at: at, measured: measured, predicted: Q.predicted, ms: ms,
      pts: RULER_SS.map(function (S) { return rays[S].reduce(function (a, ry) { return a + ry.length; }, 0); }),
      move: Math.max.apply(null, RULER_SS.map(function (S) { return Math.abs(reachNum(measured[S]) - reachNum(measured[RAY_S])); })) };
    Ru.choices = rulerChoices(worst[8], worst[16]);
    return (rulerCache[key] = Ru);
  }
  // The guess: "rung 36's worst circle is W points off the 8-a-level ruler: measured 16 a level instead, does it…" drop
  // under 0.03 points, stay over 0.03 (no bigger), or grow? Right: the worst circle against the 16-a-level ruler.
  function rulerChoices(was, now) {
    return { ids: ['under', 'stays', 'grows'], right: now <= RULER_TOL ? 'under' : now <= was ? 'stays' : 'grows', off: now, was: was };
  }

  // Rung 38 (the ruler's limit): rung 37 showed every rung 28–36 read its measured gaps off a chord ruler, the Mandelbrot
  // rays traced 8 points a level (rung 28's traceFineRay) and cut between points on a straight chord (rayCut). Here each
  // circle's measured gap is read at 8, 16, 32 and 64 points a level, the order it converges at measured (not assumed),
  // and the gap carried to a ruler with no chord (S → ∞, Richardson on that circle's own order). Then every rung 28–36's
  // headline verdict (choices.right) and worst circle is re-read with its measured gaps put on the limit ruler: the measured
  // ratio of each circle scales by g∞ / g₈ (every measured ratio there is a fine gap over a predicted one). Only the
  // measured side moves: each rung's predicted rays keep their own ruler (8 or 16 a level).
  var LIMIT_SS = [8, 16, 32, 64], LIMIT_RUNGS = [28, 29, 30, 31, 32, 33, 34, 35, 36];
  var limitCache = {};
  function limitReady(c, f) { c = copyState(c); f = forkState(f); return !!c && !!f && (copyKey(c) + '|' + copyKey(f)) in limitCache; }
  // One circle's four gaps [g8, g16, g32, g64] → its own order and limit. The tail (16 → 32 → 64) is monotone when the
  // last two differences keep their sign and shrink by more than √2 (p ≥ 0.5, so Richardson never multiplies the last step by more than 2.4): then p = log2(|g16 − g32| / |g32 − g64|) and g∞ = g64 − (g32 − g64) /
  // (2^p − 1). Otherwise the chord's error swings with where the points fall against the circle (no
  // single order): g∞ = g64. Either way the bound is the larger of that step and the last swing |g32 − g64| (a 128-a-level ruler lands inside the largest of them).
  function limitOrder(g) {
    if (!g || g.some(function (x) { return x === null || !isFinite(x); })) return null;
    var d1 = g[0] - g[1], d2 = g[1] - g[2], d3 = g[2] - g[3], mono = d2 * d3 > 0 && Math.abs(d3) < Math.abs(d2) / Math.SQRT2;
    var p = d2 && d3 ? Math.log2(Math.abs(d2 / d3)) : null, p0 = d1 && d2 ? Math.log2(Math.abs(d1 / d2)) : null;
    var lim = mono ? g[3] - d3 / (Math.pow(2, p) - 1) : g[3];
    return { p: p, p0: p0, mono: mono, lim: lim, bound: Math.max(Math.abs(lim - g[3]), Math.abs(d3)), d: [d1, d2, d3] };
  }
  // Rungs 28–36 re-read with each circle's measured ratio scaled by k[i] (= g_S / g₈; all ones = the rungs as shipped):
  // { md: { right, worst, at } }, worst = the rung's worst circle (|predicted − measured|, rung 28 |measured − 1|, rung 29
  // |predicted size − |measured − 1||; circles with no reading left out), at = its size × the copy.
  function limitReread(Ep, k) {
    var Et = Ep.Et, Fo = Et.Fo, Sv = Et.Sv, Fr = Et.Fr, Cv = Fr.Cv, Sg = Cv.G, L = Cv.L, F = Ep.F;
    var last = F.circles.length - 1, sizes = F.circles.map(function (C) { return C.s; });
    var sc = function (q, i) { return q === null || q === undefined ? null : q * k[i]; };
    var m8 = F.circles.map(function (C, i) { return sc(C.fsolved, i); }), m16 = Fr.circles.map(function (C, i) { return sc(C.meas, i); });
    var meas = reachOf(m8, sizes), mn = reachNum(meas), at = function (v) { return v === null || v === undefined ? null : v; };
    var worst = function (fn) {
      var w = -1, s = null;
      F.circles.forEach(function (C, i) { var v = fn(i); if (v !== null && isFinite(v) && v > w) { w = v; s = C.s; } });
      return { worst: w < 0 ? null : w, at: s };
    };
    var dif = function (circles, key, m) { return function (i) { var p = circles[i][key]; return p === null || m[i] === null ? null : Math.abs(p - m[i]); }; };
    var edge = function (v) { return v === null || m16[last] === null ? null : v - m16[last]; };
    var out = {}, put = function (md, ch, w) { out[md] = { right: ch.right, worst: w.worst, at: w.at }; };
    put(28, fineChoices(F.coarse.solved, meas), worst(function (i) { return m8[i] === null ? null : Math.abs(m8[i] - 1); }));
    put(29, leaveChoices(L.predicted, meas), worst(function (i) { var p = L.circles[i].pred; return p === null || m8[i] === null ? null : Math.abs(p - Math.abs(m8[i] - 1)); }));
    put(30, signChoices(mn - reachNum(L.predicted), mn - reachNum(Sg.predicted)), worst(dif(Sg.circles, 'pred', m8)));
    put(31, curveChoices(mn - reachNum(Sg.predicted), mn - reachNum(Cv.predicted)), worst(dif(Cv.circles, 'pred', m8)));
    var e32 = Fr.circles[last];
    put(32, finerChoices(e32.was.pred - sc(e32.was.meas, last), e32.pred - m16[last]), worst(dif(Fr.circles, 'pred', m16)));
    put(33, solvedChoices(edge(at(Sv.circles[last].moved)), edge(at(Sv.circles[last].pred))), worst(dif(Sv.circles, 'pred', m16)));
    put(34, fourthChoices(edge(at(Fo.circles[last].third)), edge(at(Fo.circles[last].pred))), worst(dif(Fo.circles, 'pred', m16)));
    put(35, etaChoices(edge(at(Et.circles[last].fourth)), edge(at(Et.circles[last].pred))), worst(dif(Et.circles, 'pred', m16)));
    var w36 = worst(dif(Ep.circles, 'pred', m16)), was36 = worst(dif(Ep.circles, 'eta', m16));
    put(36, epsChoices(was36.worst, w36.worst), w36);
    return out;
  }
  function wiggleLimit(c, f) {
    c = copyState(c); f = forkState(f); if (!c || !f) return null;
    var key = copyKey(c) + '|' + copyKey(f);
    if (key in limitCache) return limitCache[key];
    chainWhole('ruler', key);  // step 69: build on the whole entry, never on the view's projection of it
    var Ru = wiggleRuler(c, f); if (!Ru) return (limitCache[key] = null);
    var R = Ru.R, X = Ru.X, P = Ru.point, F = Ru.F, t0 = Date.now();
    var rays64 = R.X.Ts.map(function (T) { return traceFineRay(T.k, T.n, P, F.rIn, 64); }), g64 = rulerGaps(rays64, P, X, R, Ru.V.pair), ms = Date.now() - t0;
    var circles = Ru.circles.map(function (C, i) {
      var g = [C.g8, C.g16, C.g32, g64[i] ? g64[i].gap : null], o = limitOrder(g);
      return { i: i, s: C.s, r: C.r, past: C.past, g: g, order: o, lim: o ? o.lim : null, bound: o ? o.bound : null,
        k: LIMIT_SS.map(function (S, j) { return o ? g[j] / g[0] : 1; }).concat([o ? o.lim / g[0] : 1]),
        pts: o ? (o.lim / g[0] - 1) : null, mcuts: C.mcuts, mcuts2: C.mcuts2 };
    });
    // each ruler's re-read (8, 16, 32, 64, ∞): the 8-a-level one is every rung as shipped
    var reads = {}, names = LIMIT_SS.concat(['lim']);
    names.forEach(function (S, j) { reads[S] = limitReread(Ru.Q, circles.map(function (C) { return C.k[j]; })); });
    var changed = LIMIT_RUNGS.filter(function (md) { return reads.lim[md].right !== reads[8][md].right; });
    var steady = LIMIT_RUNGS.filter(function (md) { return names.every(function (S) { return reads[S][md].right === reads[8][md].right; }); });
    var os = circles.map(function (C) { return C.order; }).filter(function (o) { return o; }), sum = function (j) { return os.reduce(function (a, o) { return a + Math.abs(o.d[j]); }, 0); };
    var Li = { c: c, f: f, Ru: Ru, Q: Ru.Q, Ep: Ru.Q, Et: Ru.Et, F: F, T: Ru.T, S: Ru.S, V: Ru.V, R: R, X: X, point: P, rays64: rays64, circles: circles, reads: reads, changed: changed, steady: steady, ms: ms,
      pts64: rays64.reduce(function (a, ry) { return a + ry.length; }, 0),
      // the order measured over all thirteen circles: the summed chord change halves 2^p times per doubling
      order: { early: Math.log2(sum(0) / sum(1)), late: Math.log2(sum(1) / sum(2)), mono: os.filter(function (o) { return o.mono; }).length, of: os.length,
        lo: Math.min.apply(null, os.filter(function (o) { return o.mono; }).map(function (o) { return o.p; })), hi: Math.max.apply(null, os.filter(function (o) { return o.mono; }).map(function (o) { return o.p; })) },
      move: Math.max.apply(null, circles.map(function (C) { return C.pts === null ? 0 : Math.abs(C.pts); })),
      bound: Math.max.apply(null, circles.map(function (C) { return C.bound === null ? 0 : C.bound / C.g[0]; })) };
    Li.choices = limitChoices(changed.length);
    return (limitCache[key] = Li);
  }
  // The guess: "against a ruler with no chord, do rungs 28–36's answers…" all stand, does one change, or do two or more?
  // Right: how many verdicts differ between the 8-a-level ruler and the limit.
  function limitChoices(n) {
    return { ids: ['stand', 'one', 'more'], right: n === 0 ? 'stand' : n === 1 ? 'one' : 'more', n: n };
  }

  // Rung 39 (both rulers' limit): rung 38 carried only the measured side to a ruler with no chord; rung 36's predicted rays
  // kept their own, rung 32's Julia rays traced 16 points a level (FINER_S) and solved through. Here the predicted side is
  // traced 8, 16, 32 and 64 points a level too (the same levels per ray, traceRay(…, S) → signAlong(T, ry, S) → rung 33–36's
  // Newton chain point by point, the ε side's depth j / S), its gaps read on rung 24's thirteen circles (rulerGaps), its
  // order measured and each circle carried to S → ∞ by limitOrder, as rung 38 did the measured side. Then predicted∞ −
  // measured∞ per circle: is rung 36's worst circle on the limit ruler Newton's digits, or a real miss of the whole equation?
  var BOTH_TOL = 0.00005;  // the guess: under 0.005 points
  var bothCache = {};
  function bothReady(c, f) { c = copyState(c); f = forkState(f); return !!c && !!f && (copyKey(c) + '|' + copyKey(f)) in bothCache; }
  // Rung 36's predicted rays for one copy × fork (its Ep) with the Julia rays traced S points a level:
  // { rays, lists, roots, ms } — at S = 16 these are rung 36's own rays.
  function predictedAt(Ep, S) {
    var t0 = Date.now(), Fr = Ep.Fr, T = Ep.T, P = Ep.point, J = Ep.S.J, R = Ep.R;
    var jrays = R.X.Ts.map(function (Tk, i) { return traceRay(Tk.k, Tk.n, P, Fr.levels[i], S); });
    var lists = jrays.map(function (ry) { return signAlong(T, ry, S); });
    var zeta = zetaOf(P, J.L, J.W[0]), ws = lists.map(function (l) { return etaWhole(l, J.beta, zeta); });
    var sideAt = epsSideOf(P, J.L, R.X.loop, J.W[0], J.W[1], J.alpha);
    var roots = lists.map(function (l, i) {
      return l.map(function (q, n) {
        var w = ws[i][n]; if (!w) return null;
        var s33 = solveIn(q), s34 = solveFourth(q, s33 ? s33.x : q.x), s35 = solveEta(q, w, s34 ? s34.x : s33 ? s33.x : q.x);
        var z0 = cmul(cmul(J.beta, q.eta), cexpo(w)), s0 = s35 || s34;
        return solveEps(q, w, sideAt([P[0] + q.eta[0], P[1] + q.eta[1]], q.j / S, z0), s0 ? s0.x : q.x);
      });
    });
    var rays = roots.map(function (l) { return l.filter(function (s) { return s && isFinite(s.e[0]) && isFinite(s.e[1]); }).map(function (s) { return [P[0] + s.e[0], P[1] + s.e[1]]; }); });
    return { jrays: jrays, lists: lists, roots: roots, rays: rays, ms: Date.now() - t0 };
  }
  function wiggleBoth(c, f) {
    c = copyState(c); f = forkState(f); if (!c || !f) return null;
    var key = copyKey(c) + '|' + copyKey(f);
    if (key in bothCache) return bothCache[key];
    // Step 68: a rung-38 reply holds the view's projection of the limit entry (viewKeep), not the entry: work the whole one
    // out here (only with no worker left; the worker's own cache is always whole) rather than read past what it kept.
    chainWhole('limit', key);
    var Li = wiggleLimit(c, f); if (!Li) return (bothCache[key] = null);
    var Ep = Li.Ep, R = Li.R, X = Li.X, P = Li.point, pair = Li.V.pair, pred = {}, gaps = {}, ms = {};
    LIMIT_SS.forEach(function (S) { pred[S] = predictedAt(Ep, S); gaps[S] = rulerGaps(pred[S].rays, P, X, R, pair); ms[S] = pred[S].ms; });
    var circles = Li.circles.map(function (Cm, i) {
      var Ce = Ep.circles[i], sv = Ce.solved, g = LIMIT_SS.map(function (S) { return gaps[S][i] ? gaps[S][i].gap : null; }), o = limitOrder(g);
      var lim = o ? o.lim : null, m = Cm.lim, ok = lim !== null && m !== null && sv;
      return { i: i, s: Cm.s, r: Cm.r, past: Cm.past, solved: sv, g: g, order: o, lim: lim, bound: o ? o.bound : null, mlim: m, mbound: Cm.bound, mg: Cm.g,
        // per ruler S: predicted at S − measured at S; then the limit, and rung 38's (16-a-level predicted against measured∞)
        ds: LIMIT_SS.map(function (S, j) { return g[j] === null || Cm.g[j] === null || !sv ? null : (g[j] - Cm.g[j]) / sv; }),
        d: ok ? (lim - m) / sv : null, was: m !== null && g[1] !== null && sv ? (g[1] - m) / sv : null,
        err: ok ? (o.bound + Cm.bound) / sv : null, pts: o && g[1] ? lim / g[1] - 1 : null, mcuts: Cm.mcuts, mcuts2: Cm.mcuts2 };
    });
    var os = circles.map(function (C) { return C.order; }).filter(function (o) { return o; }), sum = function (j) { return os.reduce(function (a, o) { return a + Math.abs(o.d[j]); }, 0); };
    var worstOf = function (k) { var w = -1, s = null; circles.forEach(function (C) { if (C[k] !== null && Math.abs(C[k]) > w) { w = Math.abs(C[k]); s = C.s; } }); return { worst: w < 0 ? null : w, at: s }; };
    var now = worstOf('d'), was = worstOf('was');
    var Bo = { c: c, f: f, Li: Li, Ep: Ep, Et: Li.Et, F: Li.F, T: Li.T, S: Li.S, V: Li.V, R: R, X: X, point: P, pred: pred, rays64: pred[64].rays, circles: circles, ms: ms,
      pts: LIMIT_SS.map(function (S) { return pred[S].rays.reduce(function (a, ry) { return a + ry.length; }, 0); }),
      left: LIMIT_SS.map(function (S) { var all = [].concat.apply([], pred[S].roots); return all.filter(function (s) { return !s; }).length; }),
      order: { early: Math.log2(sum(0) / sum(1)), late: Math.log2(sum(1) / sum(2)), mono: os.filter(function (o) { return o.mono; }).length, of: os.length },
      worst: now.worst, at: now.at, was: was.worst, wasAt: was.at, rung38: Li.reads.lim[36].worst,
      perRuler: LIMIT_SS.map(function (S, j) { return Math.max.apply(null, circles.map(function (C) { return C.ds[j] === null ? 0 : Math.abs(C.ds[j]); })); }),
      move: Math.max.apply(null, circles.map(function (C) { return C.pts === null ? 0 : Math.abs(C.pts); })),
      err: Math.max.apply(null, circles.map(function (C) { return C.err === null ? 0 : C.err; })) };
    Bo.choices = bothChoices(Bo.rung38, Bo.worst);
    return (bothCache[key] = Bo);
  }
  // The guess: "rung 38 left rung 36's worst circle W points off with the predicted side still 16 a level: with both rulers at
  // their limit, does it…" drop under 0.005 points, stay over 0.005 (no bigger), or grow? Right: the worst predicted∞ − measured∞.
  function bothChoices(was, now) {
    return { ids: ['under', 'stays', 'grows'], right: now === null ? 'grows' : now <= BOTH_TOL ? 'under' : now <= was ? 'stays' : 'grows', off: now, was: was };
  }
  // The page works rung 39 out in a Web Worker (both-worker.js): the whole chain (rungs 24–38) plus four predicted traces
  // and solves runs up to ~25 s on 1/9 · 8/63's 1/4 fork. The worker posts bothSlim(B), numbers and rays only (no
  // closures), which bothPut files where wiggleBoth looks, so the page reads the slim result as wiggleBoth's own.
  function bothSlim(B) {
    if (!B || B.slim) return B || null;
    return { slim: true, c: B.c, f: B.f, point: B.point, worst: B.worst, at: B.at, was: B.was, wasAt: B.wasAt, rung38: B.rung38, perRuler: B.perRuler, move: B.move, err: B.err,
      order: B.order, pts: B.pts, left: B.left, ms: B.ms, choices: B.choices, C: { lo: B.S.X.C.lo, hi: B.S.X.C.hi }, rays16: rayFlats(B.pred[16].rays), rays64: rayFlats(B.rays64),
      circles: B.circles.map(function (C) { return { i: C.i, s: C.s, r: C.r, solved: C.solved, g: C.g, mg: C.mg, lim: C.lim, mlim: C.mlim, bound: C.bound, mbound: C.mbound,
        p: C.order ? C.order.p : null, mono: C.order ? C.order.mono : null, ds: C.ds, d: C.d, was: C.was, err: C.err, pts: C.pts }; }) };
  }
  // Step 72: a ray crosses the seam as one Float64Array, x0, y0, x1, y1, … (structure of arrays, as a WebGL vertex buffer), not
  // a list of [x, y] arrays. Measured (open 38,39 --heap --snapshot, step 71's page): rung 38 open 7.0 MB, its 64-a-level rays
  // 4.68 (137,950 small arrays, ~42 bytes a point); rung 39 4.9 MB, its rays64 2.84 (each pair's two numbers boxed after the
  // structured clone, ~60 bytes a point). Two float64s take 16. The worker's own rays stay [x, y] pairs (wiggleBoth and the
  // chain compute on them); rayFlat makes a flat copy, reading each pair with .at() (step 45 / 70: no keyed load that turns
  // the pairs' double elements). rayTrace reads either form, so the picture draws the same points from both.
  function rayFlat(ry) {
    if (!ry || ArrayBuffer.isView(ry) || typeof ry.at(0) === 'number') return ry;
    var n = ry.length, a = new Float64Array(2 * n);
    for (var i = 0; i < n; i++) { var z = ry.at(i); a[2 * i] = z.at(0); a[2 * i + 1] = z.at(1); }
    return a;
  }
  function rayFlats(rays) { return Array.isArray(rays) ? rays.map(rayFlat) : rays; }
  // Step 73: how many points ray ry holds, either form (a flat ray's length is twice that).
  function rayPts(ry) { return typeof ry[0] === 'number' ? ry.length >> 1 : ry.length; }
  // Every point the picture draws of ray ry, inward: from the last point farther than far from P (the 4×-canvas cut,
  // far20) to the ray's end, to(x, y, n) with n counted from 0. A flat ray is told by its first element being a number
  // (true through ladder-longtasks record's Proxy as well); either form gives the same calls.
  function rayTrace(ry, P, far, to) {
    var fl = typeof ry[0] === 'number', n = fl ? ry.length >> 1 : ry.length, s0 = 0, i, x, y;
    for (i = n - 1; i >= 0; i--) {
      if (fl) { x = ry[2 * i]; y = ry[2 * i + 1]; } else { x = ry[i][0]; y = ry[i][1]; }
      if (Math.hypot(x - P[0], y - P[1]) > far) { s0 = i; break; }
    }
    for (i = s0; i < n; i++) { if (fl) to(ry[2 * i], ry[2 * i + 1], i - s0); else to(ry[i][0], ry[i][1], i - s0); }
  }
  // The buffers a bothSlim result hands over without a copy: its flat rays (fresh copies, never the worker's own).
  function bothTransfer(S) { var t = []; if (S) [S.rays16, S.rays64].forEach(function (rs) { (rs || []).forEach(function (ry) { if (ArrayBuffer.isView(ry)) t.push(ry.buffer); }); }); return t; }
  function bothPut(c, f, S) { c = copyState(c); f = forkState(f); if (c && f) bothCache[copyKey(c) + '|' + copyKey(f)] = S; }
  // Step 67: a rung-39 reply from the worker. Live (rung 39, a copy picked after its table filled) the page held all 13 bothSlim
  // results (15.7 MB of 54) while the view read one: bothCache sat outside the chain drop. Landing it names its copy × fork
  // as held (chainKeep), so rowKeep / chainShow / chainFlush let it go once no reader holds it, never on landing. With no
  // worker nothing lands here (bothPut is called on this thread) and nothing is dropped.
  function bothLand(c, f, S) { bothPut(c, f, S); chainKeep(c, f); }
  // Rungs 28–38 (step 44): the chain in the worker too. Each rung's copy × fork is the chain wiggle → … → that rung
  // (wiggleFine … wiggleLimit), up to ~12 s on 1/9 · 8/63's 1/4 fork. The worker works it out and posts chainSlim: every
  // chain cache entry it holds for that copy × fork (wiggle … limit), packed (packGraph below) with shared parts kept
  // shared and no closures (no closure crosses a worker). The four closures the chain keeps (a fit's at, rung 24's dAt, rung 25's
  // duAt, rung 27's sides) are listed with the object that held them; chainPut gives at, dAt and duAt back from the
  // object's own numbers (lineAt, reachDAt, thirdDuAt) and files every entry where its wiggle* looks, so the page reads
  // the worker's result as the chain's own and nothing below it is worked out again on the page's thread.
  var CHAIN = ['wiggle', 'rate', 'log', 'start', 'second', 'reach', 'third', 'past', 'whole', 'fine', 'leave', 'sign', 'curve', 'finer', 'solved', 'fourth', 'eta', 'eps', 'ruler', 'limit'];
  var CHAIN_RUNGS = { 20: 'rate', 21: 'log', 22: 'start', 23: 'second', 24: 'reach', 25: 'third', 26: 'past', 27: 'whole', 28: 'fine', 29: 'leave', 30: 'sign', 31: 'curve', 32: 'finer', 33: 'solved', 34: 'fourth', 35: 'eta', 36: 'eps', 37: 'ruler', 38: 'limit' };
  var chainCaches = { wiggle: wiggleCache, rate: rateCache, log: logCache, start: startCache, second: secondCache, reach: reachCache, third: thirdCache, past: pastCache,
    whole: wholeCache, fine: fineCache, leave: leaveCache, sign: signCache, curve: curveCache, finer: finerCache, solved: solvedCache, fourth: fourthCache, eta: etaCache,
    eps: epsCache, ruler: rulerCache, limit: limitCache };
  var chainFns = { rate: wiggleRate, log: wiggleLog, start: wiggleStart, second: wiggleSecond, reach: wiggleReach, third: wiggleThird, past: wigglePast,
    whole: wiggleWhole, fine: wiggleFine, leave: wiggleLeave, sign: wiggleSign, curve: wiggleCurve, finer: wiggleFiner, solved: wiggleSolved, fourth: wiggleFourth, eta: wiggleEta,
    eps: wiggleEps, ruler: wiggleRuler, limit: wiggleLimit };
  // A closure the seam cannot give back (rung 27's sides needs the Newton state it closed over): calling it says so, never a silent wrong answer.
  function chainLost(k) { return function () { throw new Error('mandel.js: ' + k + '() did not cross the worker seam; work this copy × fork out on this thread to call it'); }; }
  var CHAIN_MEND = { at: lineAt, dAt: reachDAt, duAt: thirdDuAt };
  function chainKey(c, f) { c = copyState(c); f = forkState(f); return c && f ? copyKey(c) + '|' + copyKey(f) : null; }
  // Step 69: a rung whose view reads a projection of its own entry (VIEW_KEEP) holds that projection, marked view: true, in
  // its cache. A builder one rung up (wiggleLeave on rung 28's, … wiggleLimit on rung 37's, wiggleBoth on rung 38's) works
  // on this thread only with no worker left; it drops the projection first and works the whole entry out, never reading
  // past what the view kept. chainCaches is declared above this line, so the guard reaches every rung by name.
  function chainWhole(n, key) { var C = chainCaches[n]; if (C && C[key] && C[key].view) delete C[key]; }
  // Step 71: rung 39 reads rung 24's entry through a narrower projection (VIEW_KEEP.reach39, marked view: 39): it serves rung 39
  // alone, so rung 24's own view, guess and table (chainReady(24)) ask for theirs, which replaces it (chainPut); bothReachReady
  // is rung 39's check (any reach entry: its own or rung 24's, a superset).
  function chainReady(md, c, f) { var k = chainKey(c, f), n = CHAIN_RUNGS[md]; return !!k && !!n && k in chainCaches[n] && !(chainCaches[n][k] && chainCaches[n][k].view === 39); }
  function bothReachReady(c, f) { var k = chainKey(c, f); return !!k && k in reachCache; }
  function leaveReady(c, f) { return chainReady(29, c, f); }
  // Work rung md out for one copy × fork (in the worker, or here when there is none). The rung's own result.
  // Step 71: on this thread (no worker left) a rung-39 projection filed under rung md is dropped first and the entry worked out whole.
  function chainWork(md, c, f) { var n = CHAIN_RUNGS[md], k = chainKey(c, f); if (n && k && chainCaches[n][k] && chainCaches[n][k].view === 39) delete chainCaches[n][k]; return n ? chainFns[n](c, f) : null; }
  // The seam's codec. Rung 38's chain for 1/9 · 8/63's 1/4 fork is ~1.5 million objects, 1.4 million of them [x, y]
  // pairs: structured clone took ~365 ms on the page's thread to read that back. packGraph writes the graph as three
  // flat lists instead: ops (Int32Array: what comes next), nums (Float64Array: every number, -0 / NaN / ±Infinity kept)
  // and strs/shapes (each string and each object's key list once). Both buffers are transferred (no copy) and
  // unpackGraph rebuilds the graph in plain JS: every object and pair once, shared parts kept shared (a back-reference
  // by creation order), holes kept, key order kept. A closure is written as an empty slot and listed (object id, key).
  var PK = { num: 0, pair: 1, arr: 2, obj: 3, ref: 4, str: 5, nul: 6, undef: 7, yes: 8, no: 9, fn: 10, hole: 11, f64: 12 };
  function packGraph(root) {
    var ops = [], nums = [], strs = [], strAt = new Map(), shapes = [], shapeAt = new Map(), seen = new Map(), fns = [], next = 0;
    var str = function (x) { var i = strAt.get(x); if (i === undefined) { i = strs.length; strs.push(x); strAt.set(x, i); } return i; };
    var put = function (v) {
      var t = typeof v;
      if (t === 'number') { ops.push(PK.num); nums.push(v); return; }
      if (v === null) { ops.push(PK.nul); return; }
      if (t === 'undefined') { ops.push(PK.undef); return; }
      if (t === 'boolean') { ops.push(v ? PK.yes : PK.no); return; }
      if (t === 'string') { ops.push(PK.str, str(v)); return; }
      if (t !== 'object') throw new Error('packGraph: cannot carry a ' + t);
      var id = seen.get(v);
      if (id !== undefined) { ops.push(PK.ref, id); return; }
      seen.set(v, id = next++);
      var i, n;
      // Step 72: a flat ray (Float64Array) goes in as its length and its numbers; unpack gives it back as its own Float64Array.
      if (v instanceof Float64Array) { ops.push(PK.f64, v.length); for (i = 0; i < v.length; i++) nums.push(v.at(i)); return; }
      if (ArrayBuffer.isView(v)) throw new Error('packGraph: cannot carry a ' + Object.prototype.toString.call(v));
      if (Array.isArray(v)) {
        if (Object.keys(v).length > v.length) throw new Error('packGraph: an array with named keys');
        // Elements are read with .at(), never v[i] (step 45): a keyed load here sees every array the chain holds, and V8
        // turns a [x, y] pair's double elements into object elements to keep that load's map list short. Every pair the
        // worker packed then made its own later work (cmul …) slow: wiggleBoth after rung 24's reply took 44 s, not 19 s.
        var a0 = v.length === 2 ? v.at(0) : null, a1 = v.length === 2 ? v.at(1) : null;
        if (typeof a0 === 'number' && typeof a1 === 'number') { ops.push(PK.pair); nums.push(a0, a1); return; }
        ops.push(PK.arr, v.length);
        for (i = 0; i < v.length; i++) {
          if (!(i in v)) ops.push(PK.hole);
          else { var x = v.at(i); if (typeof x === 'function') { ops.push(PK.fn); fns.push(id, str(String(i))); } else put(x); }
        }
        return;
      }
      var keys = Object.keys(v), sk = keys.join('\u0000'), sh = shapeAt.get(sk);
      if (sh === undefined) { sh = shapes.length; shapes.push(keys); shapeAt.set(sk, sh); }
      ops.push(PK.obj, sh);
      for (i = 0, n = keys.length; i < n; i++) {
        var x = v[keys[i]];
        if (typeof x === 'function') { ops.push(PK.fn); fns.push(id, str(keys[i])); } else put(x);
      }
    };
    put(root);
    return { ops: Int32Array.from(ops), nums: Float64Array.from(nums), strs: strs, shapes: shapes, fns: fns };
  }
  // { root, objs (every object by creation order), fns: [[object, key], …] }
  // Step 49: the walk is a loop over an explicit stack, not recursion, so it can stop and go on: unpackStep runs until
  // a time (performance.now) and says whether it is done. On a big reply (rung 38's chain on 1/9 · 8/63's 1/4 fork) one
  // whole unpack held the page's thread 30–76 ms; ladderDrain now unpacks a reply a slice at a time. Objects are made,
  // numbered and filled in the same order as before (each linked to its parent when made, then filled): same ids, same
  // key order, same pairs. unpackGraph is the same walk with no stop.
  function unpackStart(P) { return { P: P, oi: 0, ni: 0, objs: [], st: [], root: undefined, done: false }; }
  var unpackNow = typeof performance !== 'undefined' && performance.now ? function () { return performance.now(); } : Date.now;
  function unpackStep(U, until) {
    if (U.done) return true;
    var P = U.P, ops = P.ops, nums = P.nums, strs = P.strs, shapes = P.shapes, objs = U.objs, st = U.st, oi = U.oi, ni = U.ni, k = 0;
    for (;;) {
      var top = st.length ? st[st.length - 1] : null;
      if (top) {
        if (top.i === top.n) { st.pop(); if (!st.length) break; continue; }
        var c = ops[oi];
        if (c === 11 && top.a) { oi++; top.i++; continue; }
        if (c === 10) { oi++; top.o[top.a ? top.i : top.keys[top.i]] = undefined; top.i++; continue; }
      } else if (U.started) break;
      var op = ops[oi++], v, fr = null, n;
      switch (op) {
        case 0: v = nums[ni++]; break;
        case 1: v = [nums[ni], nums[ni + 1]]; ni += 2; objs.push(v); break;
        case 2: n = ops[oi++]; v = new Array(n); objs.push(v); fr = { o: v, a: true, keys: null, i: 0, n: n }; break;
        case 3: var keys = shapes[ops[oi++]]; v = {}; objs.push(v); fr = { o: v, a: false, keys: keys, i: 0, n: keys.length }; break;
        case 4: v = objs[ops[oi++]]; break;
        case 5: v = strs[ops[oi++]]; break;
        case 6: v = null; break;
        case 7: v = undefined; break;
        case 8: v = true; break;
        case 9: v = false; break;
        case 12: n = ops[oi++]; v = nums.slice(ni, ni + n); ni += n; objs.push(v); break;
        default: throw new Error('unpackGraph: bad op ' + op + ' at ' + (oi - 1));
      }
      if (top) { top.o[top.a ? top.i : top.keys[top.i]] = v; top.i++; } else { U.root = v; U.started = true; }
      if (fr) { if (fr.n) st.push(fr); }
      if (!st.length) { if (!top) break; continue; }
      if ((++k & 1023) === 0 && unpackNow() >= until) { U.oi = oi; U.ni = ni; return false; }
    }
    U.oi = oi; U.ni = ni; U.done = true;
    return true;
  }
  function unpackEnd(U) {
    var P = U.P, fl = [];
    if (U.oi !== P.ops.length || U.ni !== P.nums.length) throw new Error('unpackGraph: ' + (P.ops.length - U.oi) + ' ops and ' + (P.nums.length - U.ni) + ' numbers left over');
    for (var k = 0; k < P.fns.length; k += 2) fl.push([U.objs[P.fns[k]], P.strs[P.fns[k + 1]]]);
    return { root: U.root, objs: U.objs, fns: fl };
  }
  function unpackGraph(P) { var U = unpackStart(P); unpackStep(U, Infinity); return unpackEnd(U); }
  // Every chain entry the worker holds for c × f, packed: { slim, c, f, names, pack }. chainPut unpacks it.
  // Step 67: asked for rung md, only the entries up to md's own (CHAIN_RUNGS[md]) cross: what that rung reads. Live, rung 39's
  // view (it reads rung 24's entry) picked a copy its table had worked out to the limit, and the reply carried rungs 25–38
  // too: 23 MB of a 38 MB heap nothing read. A higher rung asks for its own entry and gets the rest then. No md: every entry.
  // Step 68: a rung whose view reads a projection of its own entry (VIEW_KEEP: rung 38) gets that projection alone, copied by
  // value: rung 38's chain on 1/9 · 8/63's 1/4 fork is 1.54 million objects, its panel, guess, picks and table read 123,033.
  // Step 69: rungs 28–37 too (VIEW_KEEP fine … ruler). Step 70: rungs 20–27 too (VIEW_KEEP rate … whole); no md still gets every entry.
  // Step 71: asked by rung 39 (by: 39) for rung 24's entry, the narrower projection rung 39's view reads of it (VIEW_KEEP.reach39).
  function chainSlim(c, f, md, by) {
    var key = chainKey(c, f); if (!key) return null;
    var caches = {}, top = md !== undefined && CHAIN_RUNGS[md] ? CHAIN.indexOf(CHAIN_RUNGS[md]) : CHAIN.length - 1, own = CHAIN_RUNGS[md];
    if (by === 39 && own === 'reach' && key in reachCache) caches.reach = viewKeep('reach39', reachCache[key]);
    else if (own && VIEW_KEEP[own] && key in chainCaches[own]) caches[own] = viewKeep(own, chainCaches[own][key]);
    else CHAIN.forEach(function (n, i) { if (i <= top && key in chainCaches[n]) caches[n] = chainCaches[n][key]; });
    return { slim: true, c: copyState(c), f: forkState(f), names: Object.keys(caches), pack: packGraph(caches) };
  }
  // The buffers a chainSlim result can hand over without a copy (postMessage's transfer list).
  function chainTransfer(S) { return S && S.pack ? [S.pack.ops.buffer, S.pack.nums.buffer] : []; }
  function chainPut(c, f, S) {
    var key = chainKey(c, f); if (!key || !S || !(S.pack || S.caches)) return;
    if (!S.caches) {
      var G = S.G || unpackGraph(S.pack); S.G = null;
      G.fns.forEach(function (p) { p[0][p[1]] = CHAIN_MEND[p[1]] ? CHAIN_MEND[p[1]](p[0]) : chainLost(p[1]); });
      S.caches = G.root; S.pack = null;
    }
    CHAIN.forEach(function (n) { if (n in S.caches && (!(key in chainCaches[n]) || chainNarrower(chainCaches[n][key], S.caches[n]))) chainCaches[n][key] = S.caches[n]; });
    chainKeep(c, f);
  }
  // Step 63: the page drops the copy × fork chains the worker sent once the view has moved past them, not keeps every one
  // seen. Rung 38's chain is 1–1.5 million objects (its [x, y] pairs); after 18 picks the page held 240 MB of them, and V8's
  // last marking pass over that heap ran ~42 ms of the page's thread in one task (it grows with the live heap). The ladder
  // names the chain on show on every render (chainShow); only when that changes (a new copy or fork picked) is every chain
  // dropped but the new one on show and the one shown before it (still drawn until the new one lands). A chain landing
  // (chainPut → chainKeep) never drops anything: a rung reading several chains at once (rung 21: every fork of its copy) or a
  // table filling its 12 rows keeps them all while the view stays, so a render can never drop what it asks for and loop.
  // A dropped chain's asks are forgotten (ladderAsked, unless one still waits on it), so asking again re-sends; the worker
  // keeps every chain. With no worker nothing is dropped: chainWork fills the caches on this thread and nothing calls chainPut.
  // Step 65: the view's readers are named too. chainShow(c, f, forks) is told the other forks the render reads beside its
  // own (rung 21: every fork of its copy); chainReads() is that reader set: the chain on show, the one shown before it and
  // those forks. A table is the only other reader, and it reads a chain only until that row is kept: rowKeep(name, Q, c, f)
  // then lets the row's chain go unless the view reads it (reference counting: a chain is dropped when no reader holds
  // it). The drop waits for the landing's callbacks to finish (chainFlush, a task of its own): never inside a landing
  // (step 63's lesson), so no reply's callback runs after its chain was dropped and no ask is left marked as sent.
  // Step 66: the one shown before goes too, once the new chain on show has landed and been drawn (double buffering: the old
  // frame is released only once the new one is on screen). Measured live: after a copy pick no render, guess handler or
  // table reads it (every rung reads copyNow() × forkNow(); rung 21 its copy's forks; rung 39 rung 24's entry of the same
  // copy × fork), yet it stayed held (rung 38 101 MB against 66 with one). chainShow, on the render that finds the chain on
  // show landed (chainUsed holds it), schedules chainFlush, which forgets chainWas and drops it unless the view still reads
  // it: in a task of its own after that render, never on landing.
  var chainUsed = [], chainShown = null, chainWas = null, chainAlso = [], chainSpent = [], chainFlushing = false;
  // Step 71: a filed rung-39 projection (view: 39) gives way to any wider reply for the same entry; nothing else is replaced.
  function chainNarrower(had, got) { return !!had && had.view === 39 && !(got && got.view === 39); }
  function chainKeep(c, f) { var key = chainKey(c, f); if (key && chainUsed.indexOf(key) < 0) chainUsed.push(key); }
  // Step 67: rung 39's own result (bothCache, the worker's bothSlim) is keyed by the same copy × fork and goes with it: a
  // reply lands through bothLand (chainKeep), so a kept row, a view moved on and the flush drop it the way they drop a chain.
  function chainDrop(k) {
    CHAIN.forEach(function (n) { delete chainCaches[n][k]; });
    delete bothCache[k];
    Object.keys(ladderAsked).forEach(function (a) { if (a.slice(-k.length - 1) === '|' + k && !ladderThen[a]) delete ladderAsked[a]; });
  }
  function chainShow(c, f, forks) {
    var key = chainKey(c, f); if (!key) return;
    chainAlso = (forks || []).map(function (g) { return chainKey(c, g); }).filter(function (k) { return k && k !== key; });
    if (key !== chainShown) {
      var was = chainShown; chainShown = key; chainWas = was;
      chainUsed = chainUsed.filter(function (k) {
        if (k === key || k === was || chainAlso.indexOf(k) >= 0) return true;
        chainDrop(k);
        return false;
      });
    }
    if (chainWas && chainUsed.indexOf(key) >= 0) chainLater();  // step 66: the new one is here and being drawn
  }
  function chainLater() { if (!chainFlushing) { chainFlushing = true; setTimeout(chainFlush, 0); } }
  function chainReads() { return [chainShown, chainWas].concat(chainAlso).filter(function (k, i, a) { return k && a.indexOf(k) === i; }); }
  function chainFlush() {
    chainFlushing = false;
    if (chainWas && chainUsed.indexOf(chainShown) >= 0) { if (chainWas !== chainShown && chainAlso.indexOf(chainWas) < 0) chainSpent.push(chainWas); chainWas = null; }
    var reads = chainReads(), spent = chainSpent; chainSpent = [];
    spent.forEach(function (k) { var i = chainUsed.indexOf(k); if (i < 0 || reads.indexOf(k) >= 0) return; chainUsed.splice(i, 1); chainDrop(k); });
  }
  function rowDone(c, f) {
    var key = chainKey(c, f); if (!key || chainUsed.indexOf(key) < 0 || chainSpent.indexOf(key) >= 0) return;
    chainSpent.push(key);
    if (!chainFlushing) { chainFlushing = true; setTimeout(chainFlush, 0); }
  }
  function chainHeld() { return chainUsed.slice(); }
  // Step 64: the ladder's 12-row tables keep only what they print. Each row used to be the rung's whole result (rung 38's
  // wiggleLimit(c, f) holds its ruler, rays and the chain under them), so a full table pinned 12 chains whatever chainShow
  // dropped: rung 38's heap stayed 337 MB after the view moved on, 237 MB of it limitRows. A row is now the projection its
  // <tr> and the table's summary line read (the "keep the projection, not the source" pattern): ROW_KEEP names, per table,
  // the leaf paths read (a '*' is every key or index), measured by running each table on all 12 rows behind a recording
  // Proxy; test.js renders every table both ways and checks the text is the same. rowKeep copies each leaf by value (a leaf
  // over ROW_LEAF_MAX values throws: a path that names a chain fails loudly instead of pinning it again).
  var ROW_KEEP = {
    log: 'climb drift predicted ratio',
    start: 'a.measured a.predicted first rest.*',
    second: 'big firstBig range.*',
    reach: 'dReach edgeSize f.n first.reach first.toEdge second.reach second.toEdge',
    third: 'dReach f.n second.reach second.toEdge third.reach third.toEdge wall.third worst',
    past: 'circles.length edge edgeSize f.n solved.reach solved.toEdge within worst worstBefore worstPast',
    whole: 'f.n far.stretch far.turn reach.hops.reach reach.hops.toEdge reach.ray.reach reach.ray.toEdge reach.solved.reach reach.solved.toEdge reach.whole.toEdge self worst.hops worst.whole',
    fine: 'c.k c.n choices.right coarse.first.reach coarse.first.toEdge coarse.solved.reach coarse.solved.toEdge f.n fine.first.reach fine.first.toEdge fine.solved.reach fine.solved.toEdge move.first move.hops move.ray move.second move.solved move.third move.whole noise rate.climb.coarse rate.climb.fine rate.ratio.coarse rate.ratio.fine rate.slope.coarse rate.slope.fine worst.coarse.whole worst.fine.whole',
    leave: 'f.n measured.reach measured.toEdge off predicted.reach predicted.toEdge worst.meas worst.pred',
    sign: 'f.n measured.reach measured.toEdge of off predicted.reach predicted.toEdge signs was.reach was.toEdge wasOff',
    curve: 'f.n measured.reach measured.toEdge of off predicted.reach predicted.toEdge signs was.reach was.toEdge wasOff',
    finer: 'chord.walk chord.whole f.n measured.reach measured.toEdge of off predicted.reach predicted.toEdge ruler signs walk.reach walk.toEdge',
    solved: 'closer f.n left measured.reach measured.toEdge moved.reach moved.toEdge of ofSign off predicted.reach predicted.toEdge signs',
    fourth: 'choices.right closer epsRatio etaRatio f.n left measured.reach measured.toEdge of ofSign off predicted.reach predicted.toEdge shrinks signs third.reach third.toEdge',
    eta: 'choices.right closer epsRatio f.n fourth.reach fourth.toEdge left measured.reach measured.toEdge of ofSign off predicted.reach predicted.toEdge seriesMiss shrinks signs',
    eps: 'choices.right f.n left measured.reach measured.toEdge of ofSign off predicted.reach predicted.toEdge seriesMiss signs was worst',
    ruler: 'choices.right measured.*.reach measured.*.toEdge move predicted.reach predicted.toEdge worst.*',
    limit: 'c.k c.n changed.* changed.length f.n move order.early order.late order.mono order.of reads.*.*.right',
    both: 'at choices.right ms.* order.early order.late rung38 worst'
  };
  var ROW_LEAF_MAX = 256;
  // Step 70: an array's elements are read with .at(), never v[i], as packGraph does (step 45). In the worker, rung 24's
  // projection is copied before rung 39 is worked out (chainAsk(24) is asked first); a keyed load here on every [x, y] pair
  // of rung 24's rays made wiggleBoth's own later work slow (rung 39 answered in 41–45 s, not 18–20 s; its 64-a-level
  // predicted rays 11.8 s, not 3.5–4.1). Holes stay holes.
  function rowCopy(v, n) {
    if (v === null || typeof v !== 'object') return v;
    var max = n.max || ROW_LEAF_MAX, i;
    if (Array.isArray(v)) {
      var a0 = v.length === 2 ? v.at(0) : null, a1 = v.length === 2 ? v.at(1) : null;
      if (typeof a0 === 'number' && typeof a1 === 'number') { if ((n.k += 2) > max) throw new Error('rowKeep: a leaf of ' + n.name + ' holds over ' + ROW_LEAF_MAX + ' values'); return [a0, a1]; }
      var o = new Array(v.length), m = 0;
      for (i = 0; i < v.length; i++) if (i in v) m++;
      if ((n.k += m) > max) throw new Error('rowKeep: a leaf of ' + n.name + ' holds over ' + ROW_LEAF_MAX + ' values');
      for (i = 0; i < v.length; i++) if (i in v) o[i] = rowCopy(v.at(i), n);
      return o;
    }
    var d = {}, ks = Object.keys(v);
    if ((n.k += ks.length) > max) throw new Error('rowKeep: a leaf of ' + n.name + ' holds over ' + ROW_LEAF_MAX + ' values');
    ks.forEach(function (k) { d[k] = rowCopy(v[k], n); });
    return d;
  }
  function rowPath(s, d, segs, i, n, max) {
    var k = segs[i], keys = k === '*' ? Object.keys(s) : (k in s ? [k] : []);
    var at = k === '*' && Array.isArray(s);  // step 70: an element by .at() (see rowCopy); a named key ('length') as is
    keys.forEach(function (key) {
      var v = at ? s.at(+key) : s[key];
      if (i === segs.length - 1 || v === null || typeof v !== 'object') { d[key] = rowCopy(v, { k: 0, name: n + ' ' + segs.join('.'), max: max }); return; }
      if (!d.hasOwnProperty(key) || d[key] === null || typeof d[key] !== 'object') d[key] = Array.isArray(v) ? new Array(v.length) : {};
      rowPath(v, d[key], segs, i + 1, n, max);
    });
  }
  // Step 68: the view's own projection of a rung's entry, the same pattern for the chain on show. Live, rung 38 open held
  // 65.4 MB with the one chain it reads: the worker sent every entry from wiggle to limit (1,542,409 objects), and the page
  // kept them whole. Measured with a recording Proxy over the reply (open, guess, its table, every side, depth, zoom and
  // circle pick), the panel, guess handler, picture and table read 123,033 of them: the paths below (the 64-a-level rays,
  // rung 36's rays, rung 20's rays and turn, the copy's rays, the circles and the re-reads). Its leaves are rays, so no
  // leaf cap. The projection is marked view: true; wiggleBoth never builds on it.
  // Step 69: rungs 28–37 the same way. Measured with ladder-longtasks record (a recording Proxy over each landed entry, mandel.js
  // patched in flight, nothing shipped for it): open, guess, the 12-row table and every copy, fork, side, depth, zoom and circle
  // pick, a guess on each. Each rung's view read its own entry alone (no other entry, none written), and of it the paths below:
  // 2.1–9.7% of the objects on 1/9 · 8/63's 1/4 fork (rung 37: 71,223 of 1,430,697). A bare alias the ladder hands on but never
  // reads into (L.wruler.Et, .F, .T) is not kept.
  // Step 70: rungs 20–27 the same way (the reach line serves rung 39 too: its view reads rung 24's entry, chainAsk(24)). Measured
  // with ladder-longtasks record over rungs 20–27 and 39: each view read its own entry alone (rung 21: the log entry of every
  // fork of its copy, rung 39: the reach entry), none written; of it the paths below. L.wsecond.G (rung 22's entry) is a bare
  // alias the ladder hands on and the panel never reads into, so it is not kept.
  var VIEW_KEEP = {
    rate: 'X.C.hi X.C.lo X.point about choices.*.id choices.*.v decades.*.d decades.*.jgap decades.*.mcuts decades.*.mcuts2 decades.*.mgap decades.*.r jfit jperR jslope mfit mperR mratios mrays mslope point size top turn',
    log: 'R.decades.*.mcuts R.decades.*.mcuts2 R.decades.*.r R.mperR R.mrays R.point R.size R.turn X.C.hi X.C.lo X.point climb drho drift f.k f.n line loops predicted ratio size',
    start: 'R.decades.*.mcuts R.decades.*.mcuts2 R.decades.*.r R.mrays R.point R.size R.turn X.C.hi X.C.lo X.point a.measured a.predicted a2a against b2b choices.right circles.*.jgap circles.*.mgap circles.*.pgap circles.*.ratio d0 first mline pline rays.bend rest stages.*.line',
    second: 'R.decades.*.mcuts R.decades.*.mcuts2 R.decades.*.r R.mrays R.point R.size R.turn X.C.hi X.C.lo X.point a3 b3 big choices.right circles.*.first circles.*.gaps.first circles.*.mgap circles.*.pgap circles.*.ratio firstBig fline mline pline range rays.cross rays.first stages.*.big',
    reach: 'R.mrays R.point R.size R.turn S.X.C.hi S.X.C.lo S.rays.cross S.rays.first choices.right circles.*.first circles.*.mcuts circles.*.mcuts2 circles.*.mgap circles.*.past circles.*.r circles.*.r1 circles.*.r2 circles.*.s circles.*.second dReach edge edgeSize f.n first.reach first.toEdge lastSize point second.reach second.toEdge',
    third: 'R.mrays R.point R.size R.turn S.X.C.hi S.X.C.lo S.rays.cross choices.right circles.*.mcuts circles.*.mcuts2 circles.*.mgap circles.*.past circles.*.r circles.*.r2 circles.*.r3 circles.*.rs circles.*.s circles.*.second circles.*.solved circles.*.third dReach edge edgeSize f.n lastSize point rays.cross3 second.reach second.toEdge solved.reach solved.toEdge third.reach third.toEdge wall.third worst',
    past: 'R.mrays R.point R.size R.turn S.X.C.hi S.X.C.lo T.rays.cross3 T.rays.solved choices.right circles.*.cutGap circles.*.mcuts circles.*.mcuts2 circles.*.mgap circles.*.past circles.*.qsolved circles.*.qthird circles.*.r circles.*.s circles.*.solved circles.*.third edge edgeSize f.n lastSize leave.cut leave.drop pair point reach.solved.reach reach.solved.toEdge reach.third.reach reach.third.toEdge solved.reach solved.toEdge within worst worstBefore worstPast',
    whole: 'R.mrays R.point R.size R.turn S.X.C.hi S.X.C.lo T.rays.solved choices.right circles.*.hops circles.*.mcuts circles.*.mcuts2 circles.*.mgap circles.*.qhops circles.*.qray circles.*.qsolved circles.*.qwhole circles.*.r circles.*.ray circles.*.s circles.*.solved circles.*.whole f.n far.stretch far.turn point rays.whole reach.hops.reach reach.hops.toEdge reach.ray.reach reach.ray.toEdge reach.solved.reach reach.solved.toEdge reach.whole.reach reach.whole.toEdge self worst.hops worst.ray worst.solved worst.whole',
    fine: 'R.mrays R.point R.size R.turn S.X.C.hi S.X.C.lo c.k c.n choices.right circles coarse.first.reach coarse.first.toEdge coarse.hops.reach coarse.hops.toEdge coarse.ray.reach coarse.ray.toEdge coarse.second.reach coarse.second.toEdge coarse.solved.reach coarse.solved.toEdge coarse.third.reach coarse.third.toEdge coarse.whole.toEdge f.n fine.first.reach fine.first.toEdge fine.hops.reach fine.hops.toEdge fine.ray.reach fine.ray.toEdge fine.second.reach fine.second.toEdge fine.solved.reach fine.solved.toEdge fine.third.reach fine.third.toEdge fine.whole.toEdge move.first move.hops move.ray move.second move.solved move.third move.whole noise point rate.climb.coarse rate.climb.fine rate.ratio.coarse rate.ratio.fine rate.slope.coarse rate.slope.fine rays worst.coarse.solved worst.coarse.whole worst.fine.solved worst.fine.whole',
    leave: 'F.rays R.mrays R.point R.size R.turn S.X.C.hi S.X.C.lo T.rays.solved choices.right circles f.n measured.reach measured.toEdge naive.reach naive.toEdge off point predicted.reach predicted.toEdge worst.meas worst.pred',
    sign: 'R.mrays R.point R.size R.turn S.X.C.hi S.X.C.lo choices.right circles f.n measured.reach measured.toEdge moved of off point predicted.reach predicted.toEdge rays signs was.reach was.toEdge wasOff worst',
    curve: 'G.circles.*.moves G.moved G.rays R.mrays R.point R.size R.turn S.X.C.hi S.X.C.lo choices.right circles f.n measured.reach measured.toEdge of off point predicted.reach predicted.toEdge signs was.reach was.toEdge wasOff whole.reach whole.toEdge worst',
    finer: 'Cv.circles.*.solved R.mrays R.point R.size R.turn S.X.C.hi S.X.C.lo choices.move choices.right chord.walk chord.whole circles edge.meas edge.moved edge.pred edge.walk edge.was.meas edge.was.pred f.n levels measured.reach measured.toEdge moved of off point predicted.reach predicted.toEdge rays ruler signs walk.reach walk.toEdge',
    solved: 'Fr.rays R.mrays R.point R.size R.turn S.X.C.hi S.X.C.lo choices.right circles closer edge.meas edge.moved edge.pred f.n left measured.reach measured.toEdge moved.reach moved.toEdge of ofSign off point predicted.reach predicted.toEdge rays signs',
    fourth: 'R.mrays R.point R.size R.turn S.X.C.hi S.X.C.lo Sv.rays choices.right circles closer edge.meas edge.pred edge.third epsRatio etaRatio f.n left measured.reach measured.toEdge of ofSign off point predicted.reach predicted.toEdge rays shrinks signs terms third.reach third.toEdge',
    eta: 'Fo.rays R.mrays R.point R.size R.turn S.X.C.hi S.X.C.lo choices.right circles closer edge.fourth edge.meas edge.pred epsRatio f.n fourth.reach fourth.toEdge left measured.reach measured.toEdge of ofSign off point predicted.reach predicted.toEdge rays seriesMiss shrinks signs terms',
    eps: 'Et.rays R.mrays R.point R.size R.turn S.X.C.hi S.X.C.lo choices.right circles edge.eta edge.meas edge.pred f.n left measured.reach measured.toEdge of ofSign off point predicted.reach predicted.toEdge rays seriesMiss signs terms was worst',
    ruler: 'Ep.rays R.mrays R.point R.size R.turn S.X.C.hi S.X.C.lo at.8 at.32 choices.right circles measured move ms.16 ms.32 point predicted.reach predicted.toEdge rays32 worst',
    limit: 'c f choices changed steady reads order move bound ms pts64 point circles rays64 Ep.rays R.mrays R.point R.size R.turn R.decades S.X.C',
    // Step 71: rung 39's view of rung 24's entry (ladder-longtasks record 39: its panel, guess, picture and table read these and
    // the bare alias S, never into it). Rung 24's own line keeps S.rays.cross and .first too: 2.12 MB of rung 39's 7.0 MB open.
    reach39: 'R.mrays R.point R.size R.turn circles.*.mcuts circles.*.mcuts2 circles.*.r'
  };
  // Step 72: the ray lists a view's projection carries flat (rayFlat): rung 38's 64-a-level rays and rung 36's rays under it.
  // Step 73: every rung's too. Measured (open 20,…,37 --heap --snapshot, step 72's page): the ray lists were the largest part
  // of most rungs' open heap (rungs 23, 24, 26: 2.12 MB of 3.4; 30, 31: 2.06 of 3.4; 37: rays32 2.34 of 4.2). Every path the
  // picture draws (R.mrays and each predicted set) crosses flat; the one other reader, rung 28's panel, counts a ray's points
  // with rayPts (a flat ray's length is twice its points).
  var VIEW_FLAT = {
    rate: 'mrays', log: 'R.mrays', start: 'R.mrays rays.bend', second: 'R.mrays rays.cross rays.first',
    reach: 'R.mrays S.rays.cross S.rays.first', third: 'R.mrays S.rays.cross rays.cross3', past: 'R.mrays T.rays.cross3 T.rays.solved',
    whole: 'R.mrays T.rays.solved rays.whole', fine: 'R.mrays rays', leave: 'F.rays R.mrays T.rays.solved', sign: 'R.mrays moved rays',
    curve: 'G.moved G.rays R.mrays', finer: 'R.mrays moved rays', solved: 'Fr.rays R.mrays rays', fourth: 'R.mrays Sv.rays rays',
    eta: 'Fo.rays R.mrays rays', eps: 'Et.rays R.mrays rays', ruler: 'Ep.rays R.mrays rays32', limit: 'rays64 Ep.rays R.mrays', reach39: 'R.mrays'
  };
  function viewKeep(name, Q) {
    if (!Q || typeof Q !== 'object') return Q;
    var P = VIEW_KEEP[name]; if (!P) throw new Error('viewKeep: no view ' + name);
    var d = {};
    P.split(' ').forEach(function (p) { rowPath(Q, d, p.split('.'), 0, name, Infinity); });
    if (VIEW_FLAT[name]) VIEW_FLAT[name].split(' ').forEach(function (p) {
      var segs = p.split('.'), o = d, k = segs.pop();
      segs.forEach(function (s) { o = o && typeof o === 'object' ? o[s] : null; });
      if (o && Array.isArray(o[k])) o[k] = rayFlats(o[k]);
    });
    d.view = name === 'reach39' ? 39 : true;
    return d;
  }
  function rowKeep(name, Q, c, f) {
    if (!Q || typeof Q !== 'object') return Q;
    if (c && f) rowDone(c, f);  // step 65: the table no longer reads this row's chain
    var P = ROW_KEEP[name]; if (!P) throw new Error('rowKeep: no table ' + name);
    var d = {};
    P.split(' ').forEach(function (p) { rowPath(Q, d, p.split('.'), 0, name); });
    return d;
  }
  // Rungs 13–19 (step 46): each rung's own work in the worker too. Opening one worked pairing (~140 ms for any copy) and its
  // stretch of the chain out on the page's thread (0.14–0.53 s on 1/9 · 8/63's 1/4 fork). Each rung names the caches its
  // panel reads (rung 16 its copy's fork and the big set's junction beside it, rung 17 the Julia set's arms and rung 16's);
  // the worker works them out and posts nearSlim (packGraph, as chainSlim); nearPut files each entry where its function
  // looks. Rungs 13 and 14 pair the copy with a big-set angle (tuneState / tipState), rungs 15–19 with a fork.
  var NEAR_RUNGS = { 13: ['tune'], 14: ['tip'], 15: ['fork'], 16: ['arms', 'bigArms'], 17: ['julia', 'arms'], 18: ['turn'], 19: ['wiggle'] };
  var nearCaches = { tune: tuneCache, tip: tipCache, fork: forkCache, arms: armsCache, bigArms: bigArmsCache, julia: juliaArmsCache, turn: turnCache, wiggle: wiggleCache };
  var nearFns = { tune: copyTuning, tip: tipTuning, fork: forkTuning, arms: forkArms, bigArms: function (c, f) { return bigArms(f); }, julia: juliaArms, turn: turnStretch, wiggle: wiggle };
  function nearState(md, t) { return md === 13 ? tuneState(t) : md === 14 ? tipState(t) : forkState(t); }
  // Where entry n of rung md's copy × angle (or fork) sits in its cache (bigArms: by the fork alone), or null.
  function nearKey(md, n, c, t) {
    c = copyState(c); t = nearState(md, t); if (!c || !t || !NEAR_RUNGS[md]) return null;
    return n === 'bigArms' ? copyKey(t) : copyKey(c) + '|' + copyKey(t);
  }
  function nearReady(md, c, t) {
    var N = NEAR_RUNGS[md]; if (!N) return false;
    return N.every(function (n) { var k = nearKey(md, n, c, t); return k !== null && k in nearCaches[n]; });
  }
  // Work rung md out for one copy × angle (or fork): every entry it names (in the worker, or here when there is none).
  function nearWork(md, c, t) { var N = NEAR_RUNGS[md]; if (N) N.forEach(function (n) { nearFns[n](c, t); }); }
  // Rung md's entries for c × t, packed: { slim, near, c, t, names, pack }. A null entry (no such fork) crosses as null.
  function nearSlim(md, c, t) {
    var N = NEAR_RUNGS[md]; if (!N || nearKey(md, N[0], c, t) === null) return null;
    var caches = {};
    N.forEach(function (n) { var k = nearKey(md, n, c, t); if (k in nearCaches[n]) caches[n] = nearCaches[n][k]; });
    return { slim: true, near: md, c: copyState(c), t: nearState(md, t), names: Object.keys(caches), pack: packGraph(caches) };
  }
  function nearPut(S) {
    if (!S || !NEAR_RUNGS[S.near] || !(S.pack || S.caches)) return;
    if (!S.caches) {
      var G = S.G || unpackGraph(S.pack); S.G = null;
      G.fns.forEach(function (p) { p[0][p[1]] = chainLost(p[1]); });  // none today (test.js): a closure never crosses silently
      S.caches = G.root; S.pack = null;
    }
    Object.keys(S.caches).forEach(function (n) { var k = nearKey(S.near, n, S.c, S.t); if (k !== null && nearCaches[n] && !(k in nearCaches[n])) nearCaches[n][k] = S.caches[n]; });
  }
  // Ask for one piece of ladder work (once): in the worker where there is one, else worked out here off the click. then()
  // runs once when it lands. Requests queue in the worker in the order asked. Callbacks are kept per request and each
  // function once (callers pass a stable function): a table re-asking its pending rows on every reply must not pile up
  // callbacks (it did: they multiplied with each reply until the page froze). One worker for rung 39 and rungs 28–38.
  var ladderWorker = null, ladderAsked = {}, ladderHave = {}, ladderThen = {};
  // Step 49: replies are filed in the order they came, a slice at a time: a packed reply is unpacked LADDER_SLICE_MS at
  // a go (unpackStep), the thread let go between slices (setTimeout), then filed (wakePut / nearPut / chainPut /
  // bothPut) and its callbacks run (ladderDone). A reply that came meanwhile waits in the inbox behind it.
  var ladderInbox = [], LADDER_SLICE_MS = 8;
  function ladderPack(d) { var S = d.wake ? d.W : d.near ? d.N : d.S ? d.S : null; return S && S.pack && !S.caches ? S : null; }
  function ladderDrain() {
    var until = unpackNow() + LADDER_SLICE_MS;
    while (ladderInbox.length) {
      var d = ladderInbox[0], S = ladderPack(d);
      if (S && !S.G) {
        var U = S.U || (S.U = unpackStart(S.pack));
        if (!unpackStep(U, until)) { setTimeout(ladderDrain, 0); return; }
        S.G = unpackEnd(U); S.U = null;
      }
      ladderInbox.shift();
      if (d.wake) wakePut(d.W); else if (d.near) nearPut(d.N); else if (d.S) chainPut(d.c, d.f, d.S); else bothLand(d.c, d.f, d.B);
      ladderDone();
      if (ladderInbox.length && unpackNow() >= until) { setTimeout(ladderDrain, 0); return; }
    }
  }
  function ladderDone() { Object.keys(ladderThen).forEach(function (k) { if (!ladderHave[k]()) return; var t = ladderThen[k]; delete ladderThen[k]; t.forEach(function (fn) { fn(); }); }); }
  function ladderAsk(key, msg, have, here, then, url) {
    if (have()) return;
    if (then) { var list = ladderThen[key] || (ladderThen[key] = []); if (list.indexOf(then) < 0) list.push(then); }
    ladderHave[key] = have;
    if (ladderAsked[key]) return;
    ladderAsked[key] = here;
    if (!ladderWorker && typeof Worker !== 'undefined') {
      try {
        ladderWorker = new Worker(url || '/both-worker.js');
        ladderWorker.onmessage = function (e) { ladderInbox.push(e.data); if (ladderInbox.length === 1) ladderDrain(); };
        // no silent stall: a worker that fails hands every request still out back to this thread
        ladderWorker.onerror = function (e) {
          if (typeof console !== 'undefined') console.warn('ladder: the worker failed (' + (e && e.message) + '); working on the main thread');
          ladderWorker = false;
          setTimeout(function () { Object.keys(ladderAsked).forEach(function (k) { if (!ladderHave[k]()) ladderAsked[k](); }); ladderDone(); }, 30);
        };
      } catch (err) { ladderWorker = false; }
    }
    if (ladderWorker) ladderWorker.postMessage(msg);
    else setTimeout(function () { here(); ladderDone(); }, 30);
  }
  // Rung 39: one copy × fork, posted as { c, f }; the worker answers bothSlim(wiggleBoth).
  function bothAsk(c, f, then, url) {
    c = copyState(c); f = forkState(f); if (!c || !f) return;
    ladderAsk('39|' + chainKey(c, f), { c: c, f: f }, function () { return bothReady(c, f); }, function () { bothPut(c, f, bothSlim(wiggleBoth(c, f))); }, then, url);
  }
  // Rungs 28–38: one rung × copy × fork, posted as { md, c, f }; the worker answers chainSlim after chainWork. With no
  // worker the same chainWork runs here (no copy: the caches fill as they always did).
  // Step 71: rung 39 asks for rung 24's entry as { md: 24, by: 39 }: the worker sends the narrower projection its view reads.
  function bothReachAsk(c, f, then, url) {
    c = copyState(c); f = forkState(f); if (!c || !f) return;
    ladderAsk('24b|' + chainKey(c, f), { md: 24, by: 39, c: c, f: f }, function () { return bothReachReady(c, f); }, function () { chainWork(24, c, f); }, then, url);
  }
  function chainAsk(md, c, f, then, url) {
    c = copyState(c); f = forkState(f); if (!c || !f || !CHAIN_RUNGS[md]) return;
    ladderAsk(md + '|' + chainKey(c, f), { md: md, c: c, f: f }, function () { return chainReady(md, c, f); }, function () { chainWork(md, c, f); }, then, url);
  }
  // Rungs 13–19: one rung × copy × angle (or fork), posted as { near, c, t }; the worker answers nearSlim after nearWork.
  function nearAsk(md, c, t, then, url) {
    c = copyState(c); t = nearState(md, t); if (!c || !t || !NEAR_RUNGS[md]) return;
    ladderAsk('n' + md + '|' + copyKey(c) + '|' + copyKey(t), { near: md, c: c, t: t }, function () { return nearReady(md, c, t); }, function () { nearWork(md, c, t); }, then, url);
  }
  // Rungs 10 and 12 (step 47): their two traced parameter rays and the wake's outline (bulbWake ~140 ms for any bulb,
  // pairing ~140 ms for an angle: landing's ray and the partner's) in the worker too. The panel, view and guesses read
  // the head (wakeHead / pairHead: angles, bulb, PAIR_HOME) at once; the rays and the shading come when the worker answers.
  // Posted as { wake, m }; the worker answers { wake, m, W: wakeSlim } after wakeWork; wakePut files it where bulbWake /
  // pairing look (and rung 12's landing where landing looks).
  // Step 48: rungs 8, 9 and 11 the same way: juliaBulb's pieces counted at each pinch, bulbRays' traced Julia rays,
  // landing's traced ray (jbHead / rayHead / landHead at once).
  var WAKE_RUNGS = { 8: { state: jbState, key: jbKey, cache: jbCache, fn: juliaBulb }, 9: { state: rayState, key: rayKey, cache: rayCache, fn: bulbRays },
    10: { state: wakeState, key: wakeKey, cache: wakeCache, fn: bulbWake }, 11: { state: landState, key: landKey, cache: landCache, fn: landing },
    12: { state: pairState, key: pairKey, cache: pairCache, fn: pairing } };
  function wakeReady(md, m) { var R = WAKE_RUNGS[md], s = R && R.state(m); return !!s && R.key(s) in R.cache; }
  function wakeWork(md, m) { var R = WAKE_RUNGS[md]; return R ? R.fn(m) : null; }
  // Rung md's entry for m, packed: { slim, wake, m, pack } (pack of { e: the entry }, null when pairing has none).
  function wakeSlim(md, m) {
    var R = WAKE_RUNGS[md], s = R && R.state(m); if (!s || !(R.key(s) in R.cache)) return null;
    return { slim: true, wake: md, m: s, pack: packGraph({ e: R.cache[R.key(s)] }) };
  }
  function wakePut(S) {
    var R = S && WAKE_RUNGS[S.wake], s = R && R.state(S.m); if (!s || !(S.pack || 'e' in (S.caches || {}))) return;
    if (!S.caches) {
      var G = S.G || unpackGraph(S.pack); S.G = null;
      G.fns.forEach(function (p) { p[0][p[1]] = chainLost(p[1]); });  // none today (test.js): a closure never crosses silently
      S.caches = G.root; S.pack = null;
    }
    var k = R.key(s), E = S.caches.e;
    if (!(k in R.cache)) R.cache[k] = E;
    if (S.wake === 12 && E && E.L && !landCache[landKey(s)]) landCache[landKey(s)] = E.L;
    if (S.wake === 9 && E && E.J && !jbCache[jbKey(s)]) jbCache[jbKey(s)] = E.J;
  }
  function wakeAsk(md, m, then, url) {
    var R = WAKE_RUNGS[md], s = R && R.state(m); if (!s) return;
    ladderAsk('w' + md + '|' + R.key(s), { wake: md, m: s }, function () { return wakeReady(md, s); }, function () { wakeWork(md, s); }, then, url);
  }

  // The view a URL names. A rung 6 link that names a pair but no view (?md=6&mf=2.5.3.8) opens on that
  // pair's view, not the whole set; a rung 7 link likewise opens on its bulb. Any view the URL names wins.
  function viewFor(search) {
    var v = parseState(search), md = parseLadder(search), f = md === 6 && parseFarey(search), m = md === 7 && parseBob(search);
    var w = md === 10 && parseWake(search), a = md === 11 && parseLand(search), pr = md === 12 && parsePair(search), cp = md === 13 && parseCopy(search), tp = md === 14 && parseCopy(search), fk = md === 15 && parseCopy(search), am = md === 16 && parseCopy(search), jt = md === 17 && parseCopy(search), ts = md === 18 && parseCopy(search), wg = md === 19 && parseCopy(search), rt = md >= 20 && md <= 23 && parseCopy(search), rc = md >= 24 && md <= 39 && parseCopy(search);
    if (v.j || !isHome(v)) return v;
    return f ? fareyView(f) : m ? bobView(m) : w ? wakeView(w) : a ? landViewOf(landHead(a)) : pr ? pairView(pr) : cp ? tuneView(cp, parseTune(search) || TUNE_START) : tp ? tipView(tp, parseTip(search) || TIP_START) : fk ? forkView(fk, parseFork(search) || FORK_START) : am ? armsView(am, parseFork(search) || FORK_START) : jt ? juliaArmsView(jt, parseFork(search) || FORK_START) : ts ? turnView(ts, parseFork(search) || FORK_START, 0, 'mandel') : wg ? wiggleView(wg, parseFork(search) || FORK_START, 0, 'mandel') : rt ? rateView(rt, parseFork(search) || FORK_START, 0) : rc ? reachView(rc, parseFork(search) || FORK_START, REACH_START) : v;
  }

  // The ladder's URL key: md=1..39 (rung open), absent when closed. Not d (rule.js owns d). Plain digits only,
  // no leading zero (md=01, md=1x, md=10.0 close it).
  var RUNGS = 39;
  function parseLadder(search) { var md = parseQuery(search).md; return /^[1-9]\d?$/.test(md || '') && +md <= RUNGS ? +md : 0; }
  // The explorer's whole own query: view (absent at the whole Mandelbrot set) + ladder rung (+ rung 6's pair,
  // rung 7's bulb on a bulb, rung 8's bulb, rung 9's bulb, rung 10's bulb, rung 11's angle, rung 12's angle,
  // rung 13's copy and big-set angle, rung 14's copy and even-bottom angle, rung 15's, 16's, 17's, 18's, 19's, 20's, 21's, 22's, 23's, 24's, 25's, 26's, 27's, 28's, 29's, 30's, 31's, 32's, 33's, 34's, 35's, 36's, 37's, 38's and 39's copy and fork).
  function ownQuery(view, md, farey, bob, jb, ray, wake, land, pair, copy, tuned) {
    var q = !view.j && isHome(view) ? '' : serializeState(view);
    if (md >= 1 && md <= RUNGS && md === Math.floor(md)) q = (q ? q + '&' : '?') + 'md=' + md;
    var f = md === 6 && fareyPair(farey), b = md === 7 && bobKey(bob), jk = md === 8 && jbKey(jb);
    if (f) q += '&mf=' + f.join('.');
    if (b) q += '&mb=' + b;
    if (jk) q += '&mj=' + jk;
    var rk = md === 9 && rayKey(ray);
    if (rk) q += '&mr=' + rk;
    var wk = md === 10 && wakeKey(wake);
    if (wk) q += '&mw=' + wk;
    var ak = md === 11 && landKey(land);
    if (ak) q += '&ma=' + ak;
    var pk = md === 12 && pairKey(pair);
    if (pk) q += '&mp=' + pk;
    var ck = md >= 13 && md <= 39 && copyKey(copyState(copy)),
      tk = md === 13 ? copyKey(tuneState(tuned)) : md === 14 ? copyKey(tipState(tuned)) : md >= 15 && md <= 39 && copyKey(forkState(tuned));
    if (ck) q += '&mc=' + ck;
    if (tk) q += '&mt=' + tk;
    return q;
  }

  // One sampler for the renderer: the view's mode picks the formula's free variable.
  function sample(view, re, im, maxIter) {
    return view.j ? escapeJulia(re, im, view.cx, view.cy, maxIter) : escape(re, im, maxIter);
  }
  // Banded sampler (rung 3, Colour by hops): the whole hop count, no smoothing.
  function sampleHops(view, re, im, maxIter) {
    return view.j ? escapeHopsJulia(re, im, view.cx, view.cy, maxIter) : escapeHops(re, im, maxIter);
  }
  // The colour the renderer paints at (re, im): smooth count, or flat bands of whole hops.
  // night (rung 4, Colour the night): inside points take the colour of their loop length instead of
  // night; outside points are untouched (the loop is only looked for where z never passed 2).
  function pixelColour(view, re, im, maxIter, banded, night) {
    var n = banded ? sampleHops(view, re, im, maxIter) : sample(view, re, im, maxIter);
    return n < 0 && night ? nightColour(sampleLoop(view, re, im, maxIter)) : colour(n);
  }

  // Step 83: the explorer's picture drawn off the main thread (draw-worker.js). A pick's longest frame at 4x was render's
  // `step`, and its 12–14 ms was the escape loop itself (step 82), so the worker draws and the page only puts what it posts.
  // p is a render's whole input, plain numbers: { v: { j, cx, cy }, cw, ch, u, re0, im0, maxIter, flat, lit, tl, tP }.
  // drawBand(p, block, y, h): rows y … y + h − 1 of the pass with that block (8: the coarse pass, 1: full resolution) as RGBA,
  // cw × h × 4 bytes; each block filled with the colour at its centre, cut at the canvas edge, the same sums as render's own
  // loop (cy = im0 − (row + block / 2)·u, re = re0 + (col + block / 2)·u, turnBack on rungs 18–19), so the same bytes as
  // its fillRect / putImageData.
  // Step 87: with the wasm loop (wasmEscape()), each row's smooth counts come from wasmRow first, the colours from them as
  // pixelColour has it; banded hops (rung 3's flat colouring) keep the JS loop.
  // Step 88: the colours too come from wasm (wasmPaint(), paintBytes below): wasmRow writes the row's smooth counts straight
  // into the palette module's memory, paint() turns them into RGBA there, and a sharp pass's row is copied out whole; a coarse
  // block reads its colour from those bytes. The night colour (p.lit, sampleLoop) stays JS. No palette module: colour() per pixel.
  function drawBand(p, block, y, h) {
    var cw = p.cw, out = new Uint8ClampedArray(cw * h * 4), v = p.v, tl = p.tl, tP = p.tP, ns = !p.flat && wasmEscape() && new Float64Array(Math.ceil(cw / block));
    var pm = ns && wasmPaint() && paintViews(ns.length), px = pm && pm.px, sa = ns && block === 1 && seriesFor(p);
    if (pm) ns = pm.ns;
    for (var r = 0; r < h; r += block) {
      var row = y + r, cy = p.im0 - (row + block / 2) * p.u, bh = Math.min(block, h - r), nc = 0;
      if (ns) nc = block === 1 && sa ? seriesRow(p, sa, cy, ns) : wasmRow(p, cy, block, ns);
      if (pm) { wasmPt.paint(nc, pm.off); if (block === 1) out.set(px.subarray(0, nc * 4), r * cw * 4); }
      for (var col = 0, ci = 0; col < cw; col += block, ci++) {
        var c, bw = Math.min(block, cw - col);
        if (ns) {
          if (ns[ci] < 0 && p.lit) c = nightColour(sampleLoop(v, wv.re[ci], wv.im[ci], p.maxIter));
          else if (!pm) c = colour(ns[ci]);
          else if (block === 1) continue;  // already copied with its row
          else c = [px[4 * ci], px[4 * ci + 1], px[4 * ci + 2]];
        } else {
          var pre = p.re0 + (col + block / 2) * p.u, pim = cy;
          if (tl) { var tz = turnBack(tP, tl, pre, pim); pre = tz[0]; pim = tz[1]; }
          c = pixelColour(v, pre, pim, p.maxIter, p.flat, p.lit);
        }
        for (var yy = 0; yy < bh; yy++) {
          for (var xx = 0, o = ((r + yy) * cw + col) * 4; xx < bw; xx++, o += 4) { out[o] = c[0]; out[o + 1] = c[1]; out[o + 2] = c[2]; out[o + 3] = 255; }
        }
      }
    }
    return out;
  }
  // Step 87: the escape loop as WebAssembly SIMD, four pixels' orbits at once: two 128-bit vectors of two f64 lanes, run side by
  // side (as the vectorised CPU paths of deep-zoom renderers like Kalles Fraktaler and FractalShark run several pixels a loop).
  // One orbit is a chain of dependent sums (x² waits for x, x for x²), so one vector alone waits on its own sums as a scalar loop
  // does; two vectors fill those waits. Each lane keeps its own z, c, hop count, Brent's saved point and next save (step 86);
  // the moment a lane escapes, hits maxIter or comes back exactly to its saved point, its count is written out and the lane
  // takes the row's next pixel, so every lane stays busy until the row runs out (a lane with none left idles: its hop count −∞,
  // its saved point NaN, z = c = 0, so it never stops the loop). Every sum is the one escape / escapeJulia does, in the same
  // order: y = (2·x)·y + cy, x = (x² − y²) + cx, x² = x·x, y² = y·y, plain IEEE-754 f64x2 add / sub / mul (wasm has no FMA
  // contraction and JS none either; no relaxed-simd), the same tests (x² + y² ≤ 256, i < maxIter, x === sx && y === sy,
  // i === lim → save and double), so every lane ends on the hop and the x² + y² the JS loop ends on, and JS takes the smooth
  // count's log-log from them. The fast loop runs while no lane does anything but hop: one branch a hop for four pixels.
  // Hand-written: the module's bytes are assembled below from named opcodes (WebAssembly 1.0 + fixed-width SIMD, standard
  // since 2021), no toolchain. One function, run(n, s, maxIter), on the module's own memory: six f64 arrays s bytes apart
  // (zx, zy, cx, cy of the n pixels in; their hop count i and x² + y² out). Out i = −1: back on its saved point (inside).
  var WASM_VECTORS = 2;
  // Step 108 (branch only, waiting on Hector's yes): wasmBytes(true) is the same loop with a lane's start hop and next save read
  // per pixel (arrays 6 and 7) and its saved point z0 at hop 0 but NaN past it, as scripts/sa-wasm.cjs measured (its SWAPS):
  // the series start's module (seriesRow below). wasmBytes() is the page's module byte for byte.
  function wasmBytes(series) {  // assembled when a drawing worker first draws (the page itself never runs it: no cost at load)
    function uleb(v) { var b = []; do { var x = v & 127; v >>>= 7; b.push(v ? x | 128 : x); } while (v); return b; }
    function sleb(v) { var b = []; for (;;) { var x = v & 127; v >>= 7; if ((v === 0 && !(x & 64)) || (v === -1 && (x & 64))) { b.push(x); return b; } b.push(x | 128); } }
    function f64(v) { return Array.prototype.slice.call(new Uint8Array(new Float64Array([v]).buffer)); }
    function str(s) { return uleb(s.length).concat(s.split('').map(function (ch) { return ch.charCodeAt(0); })); }
    function sec(id, body) { return [id].concat(uleb(body.length), body); }
    function cat() { return [].concat.apply([], arguments); }
    // G vectors (2: four lanes). Locals: 0 n, 1 s (i32), 2 maxIter (f64); i32 3 nx, 4 m, 5 mh, 6 mc, 7 k, then the pixel in each
    // lane (−1: none); f64 zx, zy; v128 per vector g: X, Y, X2, Y2, CX, CY, SX, SY, I, LIM, P, H, C; then MI, ONE, TWO, R256
    var G = WASM_VECTORS, N = 0, S = 1, MAXI = 2, NX = 3, MSK = 4, MH = 5, MC = 6, K = 7, KL = [], VG = 13;
    for (var q = 0; q < 2 * G; q++) KL.push(8 + q);
    var ZX = 8 + 2 * G, ZY = ZX + 1, VB = ZX + 2, MI = VB + G * VG, ONE = MI + 1, TWO = MI + 2, R256 = MI + 3;
    function vg(g, name) { return VB + g * VG + ['X', 'Y', 'X2', 'Y2', 'CX', 'CY', 'SX', 'SY', 'I', 'LIM', 'P', 'H', 'C'].indexOf(name); }
    function each(fn) { var o = []; for (var g = 0; g < G; g++) o = o.concat(fn(g)); return o; }
    function get(l) { return [0x20, l]; } function set(l) { return [0x21, l]; }
    function i32(v) { return [0x41].concat(sleb(v)); } function f(v) { return [0x44].concat(f64(v)); }
    function v(op, ln) { return [0xfd].concat(uleb(op), ln === undefined ? [] : [ln]); }
    var ADD = 0x6a, MUL = 0x6c, SHL = 0x74, LT_S = 0x48, GE_S = 0x4e, AND = 0x71, EQZ = 0x45, F_ADD = 0xa0, F_MUL = 0xa2,
      LOAD = [0x2b, 3, 0], STORE = [0x39, 3, 0], IF = [0x04, 0x40], ELSE = 0x05, END = 0x0b, BR = 0x0c, BR_IF = 0x0d,
      V_SPLAT = 0x14, V_EXTRACT = 0x21, V_REPLACE = 0x22, V_EQ = 0x47, V_LT = 0x49, V_LE = 0x4b, V_NOT = 0x4d, V_AND = 0x4e,
      V_ANDNOT = 0x4f, V_SELECT = 0x52, V_ALL = 0xc3, V_MASK = 0xc4, V_ADD = 0xf0, V_SUB = 0xf1, V_MUL = 0xf2;
    function at(arr, kl) { return cat(get(S), i32(arr), [MUL], get(kl), i32(3), [SHL], [ADD]); }  // byte address of array arr, pixel kl
    function lane(vec, ln, val) { return cat(get(vec), val, v(V_REPLACE, ln), set(vec)); }
    function load(g, ln, kl) {  // lane ln of vector g takes pixel k: its z0, c, hop 0, saved point z0, next save at hop PERIOD_FIRST
      return cat(get(K), set(kl), get(K), i32(1), [ADD], set(NX), at(0, K), LOAD, set(ZX), at(1, K), LOAD, set(ZY),
        lane(vg(g, 'X'), ln, get(ZX)), lane(vg(g, 'Y'), ln, get(ZY)), lane(vg(g, 'X2'), ln, cat(get(ZX), get(ZX), [F_MUL])),
        lane(vg(g, 'Y2'), ln, cat(get(ZY), get(ZY), [F_MUL])), saved(g, ln),
        lane(vg(g, 'CX'), ln, cat(at(2, K), LOAD)), lane(vg(g, 'CY'), ln, cat(at(3, K), LOAD)),
        start(g, ln));
    }
    function saved(g, ln) {  // the saved point: z0 (series: z0 at hop 0, else NaN, Brent's first save past the start)
      if (series) return cat(lane(vg(g, 'SX'), ln, cat(get(ZX), f(NaN), at(6, K), LOAD, f(0), [0x61], [0x1b])), lane(vg(g, 'SY'), ln, cat(get(ZY), f(NaN), at(6, K), LOAD, f(0), [0x61], [0x1b])));
      return cat(lane(vg(g, 'SX'), ln, get(ZX)), lane(vg(g, 'SY'), ln, get(ZY)));
    }
    function start(g, ln) {  // the start hop and next save: 0 and PERIOD_FIRST (series: read per pixel)
      if (series) return cat(lane(vg(g, 'I'), ln, cat(at(6, K), LOAD)), lane(vg(g, 'LIM'), ln, cat(at(7, K), LOAD)));
      return cat(lane(vg(g, 'I'), ln, f(0)), lane(vg(g, 'LIM'), ln, f(PERIOD_FIRST)));
    }
    function idle(g, ln, kl) {  // no pixel left: the lane hops z = 0 forever, never escapes (i = −∞ < maxIter), never matches (NaN)
      return cat(i32(-1), set(kl), lane(vg(g, 'X'), ln, f(0)), lane(vg(g, 'Y'), ln, f(0)), lane(vg(g, 'X2'), ln, f(0)), lane(vg(g, 'Y2'), ln, f(0)),
        lane(vg(g, 'CX'), ln, f(0)), lane(vg(g, 'CY'), ln, f(0)), lane(vg(g, 'SX'), ln, f(NaN)), lane(vg(g, 'SY'), ln, f(NaN)),
        lane(vg(g, 'I'), ln, f(-Infinity)), lane(vg(g, 'LIM'), ln, f(NaN)));
    }
    function refill(g, ln, kl) { return cat(get(NX), get(N), [LT_S], IF, get(NX), set(K), load(g, ln, kl), [ELSE], idle(g, ln, kl), [END]); }
    function done(g, ln, kl, out) {  // lane ln's pixel kl: out (its count) to i, x² + y² to the second array
      return cat(at(4, kl), out, STORE, at(5, kl), get(vg(g, 'X2')), v(V_EXTRACT, ln), get(vg(g, 'Y2')), v(V_EXTRACT, ln), [F_ADD], STORE);
    }
    function count(g, ln) { return cat(get(vg(g, 'I')), v(V_EXTRACT, ln)); }
    function test(g) {  // the loop's test, per lane: i < maxIter && x² + y² ≤ 256
      return cat(get(vg(g, 'I')), get(MI), v(V_LT), get(vg(g, 'X2')), get(vg(g, 'Y2')), v(V_ADD), get(R256), v(V_LE), v(V_AND));
    }
    function hop(g) {  // y = (2·x)·y + cy, x = (x² − y²) + cx, x² = x·x, y² = y·y, i + 1; then P (back on its saved point), H (i === lim), C (the test)
      var X = vg(g, 'X'), Y = vg(g, 'Y'), X2 = vg(g, 'X2'), Y2 = vg(g, 'Y2'), I = vg(g, 'I');
      return cat(get(TWO), get(X), v(V_MUL), get(Y), v(V_MUL), get(vg(g, 'CY')), v(V_ADD), set(Y),
        get(X2), get(Y2), v(V_SUB), get(vg(g, 'CX')), v(V_ADD), set(X),
        get(X), get(X), v(V_MUL), set(X2), get(Y), get(Y), v(V_MUL), set(Y2), get(I), get(ONE), v(V_ADD), set(I),
        get(X), get(vg(g, 'SX')), v(V_EQ), get(Y), get(vg(g, 'SY')), v(V_EQ), v(V_AND), set(vg(g, 'P')),
        get(I), get(vg(g, 'LIM')), v(V_EQ), set(vg(g, 'H')),  // i === lim: z saved there, the next save twice as far (after P read the old one)
        get(X), get(vg(g, 'SX')), get(vg(g, 'H')), v(V_SELECT), set(vg(g, 'SX')), get(Y), get(vg(g, 'SY')), get(vg(g, 'H')), v(V_SELECT), set(vg(g, 'SY')),
        get(vg(g, 'LIM')), get(vg(g, 'LIM')), v(V_ADD), get(vg(g, 'LIM')), get(vg(g, 'H')), v(V_SELECT), set(vg(g, 'LIM')),
        test(g), set(vg(g, 'C')));
    }
    function goOn(g) { return cat(get(vg(g, 'C')), get(vg(g, 'P')), v(V_ANDNOT)); }  // the lanes that go on hopping
    function slow(g, ln) {  // one lane after a hop that stopped the fast loop, in escape's order
      var kl = KL[2 * g + ln], bit = 1 << ln;
      return cat(get(MSK), i32(bit), [AND], IF, done(g, ln, kl, f(-1)), refill(g, ln, kl), [ELSE],  // back on its saved point: −1
        get(MC), i32(bit), [AND], [EQZ], IF, done(g, ln, kl, count(g, ln)), refill(g, ln, kl), [END],  // the loop's test fails: its count
        [END]);
    }
    function top(g) {  // the loop's test before a lane's first hop: a start already past it ends at once
      return cat(test(g), v(V_NOT), v(V_MASK), set(MSK), get(MH), get(MSK), [0x72], set(MH),  // mh: some lane took a new pixel
        [0, 1].map(function (ln) { return cat(get(MSK), i32(1 << ln), [AND], IF, done(g, ln, KL[2 * g + ln], count(g, ln)), refill(g, ln, KL[2 * g + ln]), [END]); }).reduce(cat2, []));
    }
    function cat2(a, b) { return a.concat(b); }
    function allIdle() {  // every lane k = −1
      return cat(get(KL[0]), KL.slice(1).map(function (kl) { return cat(get(kl), [AND]); }).reduce(cat2, []), i32(0), [LT_S]);
    }
    function masks(g) { return cat(get(vg(g, 'P')), v(V_MASK), set(MSK), get(vg(g, 'C')), v(V_MASK), set(MC), slow(g, 0), slow(g, 1)); }
    var g, ln, body = cat(get(MAXI), v(V_SPLAT), set(MI), f(1), v(V_SPLAT), set(ONE), f(2), v(V_SPLAT), set(TWO), f(256), v(V_SPLAT), set(R256));
    for (g = 0; g < G; g++) for (ln = 0; ln < 2; ln++) body = body.concat(refill(g, ln, KL[2 * g + ln]));
    body = cat(body,
      [0x02, 0x40, 0x03, 0x40],  // block $out { loop $top {
      allIdle(), [BR_IF, 1],     // every lane idle: the row is done
      i32(0), set(MH), each(top), get(MH), [BR_IF, 0],  // a lane took a new pixel: test it before its first hop (br $top)
      [0x03, 0x40], each(hop), goOn(0), each(function (g) { return g ? cat(goOn(g), v(V_AND)) : []; }), v(V_ALL), [BR_IF, 0], [END],  // loop $hop while every lane only hops
      each(masks),
      [BR, 0], [END, END]);      // br $top } }
    var locals = [3].concat(uleb(5 + 2 * G), [0x7f], uleb(2), [0x7c], uleb(G * VG + 4), [0x7b]), code = locals.concat(body, [END]);
    return new Uint8Array(cat([0, 0x61, 0x73, 0x6d, 1, 0, 0, 0],
      sec(1, [1, 0x60, 3, 0x7f, 0x7f, 0x7c, 0]),          // type: (i32, i32, f64) → ()
      sec(3, [1, 0]),                                     // function 0 has type 0
      sec(5, [1, 0, 1]),                                  // memory 0: min 1 page
      sec(7, cat([2], str('run'), [0, 0], str('mem'), [2, 0])),
      sec(10, cat([1], uleb(code.length), code))));
  }
  var wasmEsc, wasmOn = true, wv = null;
  // wasmEscape(): whether drawBand runs the wasm loop, the module compiled on the first ask; wasmEscape(false) switches it off
  // (tests, scripts/band-bench.cjs --js). No wasm, or no SIMD (validate refuses the module): drawBand keeps step 86's JS loop.
  function wasmEscape(on) {
    if (wasmEsc === undefined) {
      wasmEsc = null;
      try {
        var bytes = wasmBytes();
        if (typeof WebAssembly === 'object' && WebAssembly.validate(bytes)) {
          var wInst = new WebAssembly.Instance(new WebAssembly.Module(bytes), {});
          wasmEsc = { run: wInst.exports.run, mem: wInst.exports.mem };
        }
      } catch (e) { wasmEsc = null; }
    }
    if (arguments.length) wasmOn = !!on;
    return !!(wasmEsc && wasmOn);
  }
  function wasmViews(n) {  // the module's memory as six f64 arrays of n pixels (grown when a row is wider than any before)
    if (wv && wv.n >= n && wv.buf === wasmEsc.mem.buffer) return wv;
    var need = Math.ceil(n * 48 / 65536) - wasmEsc.mem.buffer.byteLength / 65536;
    if (need > 0) wasmEsc.mem.grow(need);
    var b = wasmEsc.mem.buffer, a = function (k) { return new Float64Array(b, k * n * 8, n); };
    wv = { n: n, buf: b, s: n * 8, zx: a(0), zy: a(1), cx: a(2), cy: a(3), oi: a(4), or: a(5), idx: new Int32Array(n), re: new Float64Array(n), im: new Float64Array(n) };
    return wv;
  }
  // The smooth counts of one row of drawBand (block columns from col 0, the block's centre, turnBack on rungs 18–19) into ns:
  // the cardioid and period-2 bulb skipped as escape skips them, the rest through the wasm loop, the log-log here as escape
  // has it. w.re / w.im keep each column's point for the night colour.
  function wasmRow(p, cy, block, ns) {
    var cw = p.cw, v = p.v, mi = p.maxIter, w = wasmViews(Math.ceil(cw / block)), m = 0, ci = 0;
    for (var col = 0; col < cw; col += block, ci++) {
      var re = p.re0 + (col + block / 2) * p.u, im = cy;
      if (p.tl) { var tz = turnBack(p.tP, p.tl, re, im); re = tz[0]; im = tz[1]; }
      w.re[ci] = re; w.im[ci] = im;
      if (v.j) { w.zx[m] = re; w.zy[m] = im; w.cx[m] = v.cx; w.cy[m] = v.cy; }
      else if (bigBulbs(re, im)) { ns[ci] = -1; continue; }
      else { w.zx[m] = 0; w.zy[m] = 0; w.cx[m] = re; w.cy[m] = im; }
      w.idx[m++] = ci;
    }
    wasmEsc.run(m, w.s, mi);
    for (var k = 0; k < m; k++) {
      var i = w.oi[k], c = w.idx[k];
      ns[c] = i < 0 || i >= mi ? -1 : i + 1 - Math.log(Math.log(Math.sqrt(w.or[k]))) / Math.LN2;
    }
    return ci;
  }
  // Step 108 (branch only: nothing past the line reaches main without Hector's yes): the series start. Past the joint line
  // z ≥ 1e7 AND N ≥ 41 (steps 105–107: tested out of sample on 55 views + step 108's holdout, every view let through within
  // the larger one-ulp floor by moved count and FLIP at 2x and 1x), a Mandelbrot view's sharp pass starts every pixel at hop N
  // from the cubic series z = Z + Aδ + Bδ² + Cδ³ about the view's centre (Kalles Fraktaler / FractalShark's series
  // approximation; scripts/sa-bench.cjs coeffs, test ca: |C|r² ≤ tol·|A|, tol 1e-6, r the centre to the farthest corner)
  // through wasmBytes(true). Same to the eye, not byte for byte: that is what Hector's yes gives up, and only past the line.
  // Under the line (z < 1e7, or N < 41, or a Julia set, banded or turned view, the coarse pass, no wasm) nothing changes:
  // drawBand is the page's bytes. A row where a pixel ends at or before its start hop (the series' blind spot: it escaped
  // before N) is drawn again from hop 0.
  var SA_Z = 1e7, SA_N = 41, SA_TOL = 1e-6, saOn = true, wasmSa, sv = null;
  function seriesStart(on) { if (arguments.length) saOn = !!on; return saOn; }
  // seriesCoeffs: the reference orbit from the centre and the series up to its last valid hop (sa-bench's coeffs, ca test).
  function seriesCoeffs(kx, ky, r, maxIter, tol) {
    var zx = 0, zy = 0, ax = 0, ay = 0, bx = 0, by = 0, Cx = 0, Cy = 0, n = 0, best = { n: 0, zx: 0, zy: 0, ax: 0, ay: 0, bx: 0, by: 0, Cx: 0, Cy: 0 };
    while (n < maxIter) {
      var nCx = 2 * (zx * Cx - zy * Cy) + 2 * (ax * bx - ay * by), nCy = 2 * (zx * Cy + zy * Cx) + 2 * (ax * by + ay * bx);
      var nBx = 2 * (zx * bx - zy * by) + ax * ax - ay * ay, nBy = 2 * (zx * by + zy * bx) + 2 * ax * ay;
      var nAx = 2 * (zx * ax - zy * ay) + 1, nAy = 2 * (zx * ay + zy * ax);
      var t = zx * zx - zy * zy + kx; zy = 2 * zx * zy + ky; zx = t;
      ax = nAx; ay = nAy; bx = nBx; by = nBy; Cx = nCx; Cy = nCy; n++;
      if (zx * zx + zy * zy > 256) break;
      if (Math.hypot(Cx, Cy) * r * r > tol * Math.hypot(ax, ay)) break;
      best = { n: n, zx: zx, zy: zy, ax: ax, ay: ay, bx: bx, by: by, Cx: Cx, Cy: Cy };
    }
    return best;
  }
  // seriesFor(p): the view's series when it is past the joint line, else null (kept on p: one reference orbit a picture).
  function seriesFor(p) {
    if (p.sa !== undefined) return p.sa;
    p.sa = null;
    if (!saOn || !(p.z >= SA_Z) || p.v.j || p.flat || p.tl || !wasmSeries()) return null;
    var kx = p.re0 + (p.cw / 2) * p.u, ky = p.im0 - (p.ch / 2) * p.u, r = Math.hypot(p.cw, p.ch) / 2 * p.u;
    var s = seriesCoeffs(kx, ky, r, p.maxIter, SA_TOL);
    if (s.n < SA_N) return null;
    s.kx = kx; s.ky = ky; s.lim = PERIOD_FIRST; while (s.lim <= s.n) s.lim += s.lim; s.rows = 0; s.back = 0;  // step 109: rows drawn, rows drawn again
    return (p.sa = s);
  }
  function wasmSeries() {
    if (wasmSa === undefined) {
      wasmSa = null;
      try {
        var bytes = wasmBytes(true);
        if (typeof WebAssembly === 'object' && WebAssembly.validate(bytes)) {
          var sInst = new WebAssembly.Instance(new WebAssembly.Module(bytes), {});
          wasmSa = { run: sInst.exports.run, mem: sInst.exports.mem };
        }
      } catch (e) { wasmSa = null; }
    }
    return !!wasmSa;
  }
  function seriesViews(n) {  // the series module's memory as eight f64 arrays: wasmViews' six, the start hop and next save
    if (sv && sv.n >= n && sv.buf === wasmSa.mem.buffer) return sv;
    var need = Math.ceil(n * 64 / 65536) - wasmSa.mem.buffer.byteLength / 65536;
    if (need > 0) wasmSa.mem.grow(need);
    var b = wasmSa.mem.buffer, a = function (k) { return new Float64Array(b, k * n * 8, n); };
    sv = { n: n, buf: b, s: n * 8, zx: a(0), zy: a(1), cx: a(2), cy: a(3), oi: a(4), or: a(5), i0: a(6), lim: a(7), idx: new Int32Array(n) };
    return sv;
  }
  // One sharp row from the series (sa-wasm's draw sums, in its order); wasmRow's ns, and its re / im for the night colour.
  function seriesRow(p, s, cy, ns) {
    var cw = p.cw, mi = p.maxIter, w = seriesViews(cw), w0 = wasmViews(cw), m = 0, col, k;
    var dy = cy - s.ky;
    for (col = 0; col < cw; col++) {
      var x = p.re0 + (col + 0.5) * p.u;
      w0.re[col] = x; w0.im[col] = cy;
      if (bigBulbs(x, cy)) { ns[col] = -1; continue; }
      var dx = x - s.kx, d2x = dx * dx - dy * dy, d2y = 2 * dx * dy, d3x = d2x * dx - d2y * dy, d3y = d2x * dy + d2y * dx;
      w.zx[m] = s.zx + (s.ax * dx - s.ay * dy) + (s.bx * d2x - s.by * d2y) + (s.Cx * d3x - s.Cy * d3y);
      w.zy[m] = s.zy + (s.ax * dy + s.ay * dx) + (s.bx * d2y + s.by * d2x) + (s.Cx * d3y + s.Cy * d3x);
      w.i0[m] = s.n; w.lim[m] = s.lim; w.cx[m] = x; w.cy[m] = cy; w.idx[m++] = col;
    }
    wasmSa.run(m, w.s, mi); s.rows++;
    for (k = 0; k < m; k++) if (w.oi[k] >= 0 && w.oi[k] <= s.n) { s.back++; return wasmRow(p, cy, 1, ns); }  // escaped before N: from hop 0
    for (k = 0; k < m; k++) {
      var i = w.oi[k];
      ns[w.idx[k]] = i < 0 || i >= mi ? -1 : i + 1 - Math.log(Math.log(Math.sqrt(w.or[k]))) / Math.LN2;
    }
    return cw;
  }
  // Step 88: the palette as WebAssembly too (scalar, no SIMD), so the sharp pass's colours are no longer worked out in JS per
  // pixel. One function, paint(n, out), on the module's own memory: the smooth counts of a row's n columns as f64 at 0 in, their
  // RGBA (one u32 a column, alpha 255) at byte `out` out. Every sum is colour()'s, in its order, on the same doubles: n < 0 →
  // INSIDE; t = sqrt(max(0, n)) / 6, then t − trunc(t) (exact for t ≥ 0, so JS's t % 1); the STOPS walk as nested ifs on
  // t ≤ stop; f = (t − a) / (b − a) with b − a the double JS gets; each channel a + (b − a)·f, rounded as floor(x + 0.5). That is
  // Math.round on the palette's range: x lies between two stops' channels (14 ≤ x ≤ 255), and for 1 ≤ x < 2^52 the sum x + 0.5
  // can round only just past a power of two, never up onto an integer, so its floor is Math.round's round-half-up (the test walks
  // ±4096 ulps around every k and k + 0.5 from 14 to 255). f64.nearest (round half to even) differs on a tie (16.5 → 16 against
  // 17), which some smooth counts reach (the test pins them). The log-log stays in JS: measured, Math.log in Node 24 and 26 on an
  // arm64 Mac differs from a plain IEEE-754 port of fdlibm's __ieee754_log (V8's base/ieee754.cc) on 0.04% of inputs, so a wasm
  // log could not promise the host's bits on every machine.
  function paintBytes(round) {
    function uleb(v) { var b = []; do { var x = v & 127; v >>>= 7; b.push(v ? x | 128 : x); } while (v); return b; }
    function sleb(v) { var b = []; for (;;) { var x = v & 127; v >>= 7; if ((v === 0 && !(x & 64)) || (v === -1 && (x & 64))) { b.push(x); return b; } b.push(x | 128); } }
    function str(s) { return uleb(s.length).concat(s.split('').map(function (ch) { return ch.charCodeAt(0); })); }
    function sec(id, body) { return [id].concat(uleb(body.length), body); }
    function cat() { return [].concat.apply([], arguments); }
    function get(l) { return [0x20, l]; } function set(l) { return [0x21, l]; } function tee(l) { return [0x22, l]; }
    function i32(v) { return [0x41].concat(sleb(v)); }
    function f(v) { return [0x44].concat(Array.prototype.slice.call(new Uint8Array(new Float64Array([v]).buffer))); }
    // params 0 n, 1 out (i32); locals 2 k (i32), 3 v, 4 t, 5 fr (f64), 6 px (i32)
    var N = 0, OUT = 1, K = 2, V = 3, T = 4, FR = 5, PX = 6, IF = [0x04, 0x40], ELSE = 0x05, END = 0x0b,
      F_LT = 0x63, F_LE = 0x65, F_ADD = 0xa0, F_SUB = 0xa1, F_MUL = 0xa2, F_DIV = 0xa3, F_MAX = 0xa5, F_SQRT = 0x9f,
      F_FLOOR = 0x9c, F_TRUNC = 0x9d, F_NEAREST = 0x9e, I_TRUNC = 0xaa, I_ADD = 0x6a, I_SHL = 0x74, I_OR = 0x72, I_GE_U = 0x4f;
    function rounded(x) { return round === 'nearest' ? cat(x, [F_NEAREST]) : cat(x, f(0.5), [F_ADD], [F_FLOOR]); }
    function channel(a, d) { return cat(rounded(cat(f(a), f(d), get(FR), [F_MUL], [F_ADD])), [I_TRUNC]); }  // Math.round(a + d·f)
    function rgba(r, g, b) { return cat(r, g, i32(8), [I_SHL], [I_OR], b, i32(16), [I_SHL], [I_OR], i32(-16777216), [I_OR], set(PX)); }
    function rgbaOf(c) { return cat(i32((255 << 24) | (c[2] << 16) | (c[1] << 8) | c[0]), set(PX)); }
    function walk(k) {  // colour()'s loop: the first stop t is at or below
      if (k >= STOPS.length) return rgbaOf(STOPS[STOPS.length - 1][1]);
      var a = STOPS[k - 1], b = STOPS[k];
      return cat(get(T), f(b[0]), [F_LE], IF, get(T), f(a[0]), [F_SUB], f(b[0] - a[0]), [F_DIV], set(FR),
        rgba(channel(a[1][0], b[1][0] - a[1][0]), channel(a[1][1], b[1][1] - a[1][1]), channel(a[1][2], b[1][2] - a[1][2])), [ELSE], walk(k + 1), [END]);
    }
    var body = cat(i32(0), set(K), [0x02, 0x40, 0x03, 0x40], get(K), get(N), [I_GE_U], [0x0d, 1],  // block { loop { k ≥ n: out
      get(K), i32(3), [I_SHL], [0x2b, 3, 0], tee(V), f(0), [F_LT], IF, rgbaOf(INSIDE), [ELSE],
      f(0), get(V), [F_MAX], [F_SQRT], f(6), [F_DIV], tee(T), get(T), [F_TRUNC], [F_SUB], set(T), walk(1), [END],
      get(OUT), get(K), i32(2), [I_SHL], [I_ADD], get(PX), [0x36, 2, 0],  // i32.store at out + 4k
      get(K), i32(1), [I_ADD], set(K), [0x0c, 0], [END, END]);
    var code = cat([3, 1, 0x7f, 3, 0x7c, 1, 0x7f], body, [END]);
    return new Uint8Array(cat([0, 0x61, 0x73, 0x6d, 1, 0, 0, 0], sec(1, [1, 0x60, 2, 0x7f, 0x7f, 0]), sec(3, [1, 0]), sec(5, [1, 0, 1]),
      sec(7, cat([2], str('paint'), [0, 0], str('mem'), [2, 0])), sec(10, cat([1], uleb(code.length), code))));
  }
  var wasmPt, wasmPtOn = true, pv = null;
  // wasmPaint(): whether drawBand colours with the palette module (compiled on the first ask); wasmPaint(false) switches it off
  // (tests, scripts/band-bench.cjs --js-colour), leaving step 87's colour() per pixel.
  function wasmPaint(on) {
    if (wasmPt === undefined) {
      wasmPt = null;
      try {
        if (typeof WebAssembly === 'object') { var pi = new WebAssembly.Instance(new WebAssembly.Module(paintBytes()), {}); wasmPt = { paint: pi.exports.paint, mem: pi.exports.mem }; }
      } catch (e) { wasmPt = null; }
    }
    if (arguments.length) wasmPtOn = !!on;
    return !!(wasmPt && wasmPtOn);
  }
  function paintViews(n) {  // the palette module's memory: n smooth counts (f64) at 0, their RGBA at 8n (grown for a wider row)
    if (pv && pv.n >= n && pv.buf === wasmPt.mem.buffer) return pv;
    var need = Math.ceil(n * 12 / 65536) - wasmPt.mem.buffer.byteLength / 65536;
    if (need > 0) wasmPt.mem.grow(need);
    var b = wasmPt.mem.buffer;
    pv = { n: n, buf: b, off: n * 8, ns: new Float64Array(b, 0, n), px: new Uint8Array(b, n * 8, n * 4) };
    return pv;
  }
  // drawSlices(p, post, now, slice[, k, n]): the worker's loop for one picture. Each call of the function it returns draws whole
  // rows (a coarse pass's row is 8 pixels tall) for `slice` ms of now(), at least one row, and posts them as bands
  // { pass, y, h, buf } (buf: cw × h RGBA). It answers false once its last band is posted.
  // Between calls the worker yields, so a new picture (a new job id) stops this one within one slice.
  // Step 84: n workers share a picture, worker k (0 … n − 1) drawing the interleaved row bands b with b mod n = k (BANDS: 8
  // rows in the coarse pass, one block row, and 32 in the sharp one), so the set's costly interior rows fall to every worker
  // alike. A slice posts one band per run of contiguous rows it drew (a run ends where the next own band is not adjacent), so
  // with n = 1 every band is contiguous and the posts are step 83's.
  var BANDS = [8, 32];
  function drawSlices(p, post, now, slice, k, n) {
    k = k || 0; n = n || 1;
    var passes = [8, 1], pass = 0, row = 0;
    function skip(ps) {  // start pass ps at this worker's first band, past any pass it has no band in
      for (pass = ps; pass < passes.length; pass++) if ((row = k * BANDS[pass]) < p.ch) return;
    }
    skip(0);
    function after(ps, r) {  // the next row this worker draws after row r − 1 in pass ps (p.ch: none)
      var bh = BANDS[ps], b = Math.floor(r / bh);
      if (r % bh && b % n === k) return r;
      if (r % bh) b++;
      while (b % n !== k) b++;
      return Math.min(p.ch, b * bh);
    }
    return function () {
      if (pass >= passes.length) return false;
      var t0 = now(), y = row, parts = [];
      function flush() {
        if (!parts.length) return;
        var buf = parts[0];
        if (parts.length > 1) {
          var len = 0, i, o = 0;
          for (i = 0; i < parts.length; i++) len += parts[i].length;
          buf = new Uint8ClampedArray(len);
          for (i = 0; i < parts.length; i++) { buf.set(parts[i], o); o += parts[i].length; }
        }
        post({ pass: pass, y: y, h: row - y, buf: buf }); parts = [];
      }
      do {
        var block = passes[pass], h = Math.min(block, p.ch - row);
        parts.push(drawBand(p, block, row, h)); row += h;
        var nx = after(pass, row);
        if (nx !== row) { flush(); row = y = nx; }  // the next own band is not adjacent: this run is one band
      } while (row < p.ch && now() - t0 < slice);
      flush();
      if (row >= p.ch) skip(pass + 1);
      return pass < passes.length;
    };
  }

  // Palette on the page's own night + amber: inside is the page background.
  var INSIDE = [11, 11, 16];
  var STOPS = [
    [0.00, [16, 14, 34]],
    [0.18, [58, 32, 92]],
    [0.42, [196, 88, 40]],
    [0.62, [245, 166, 35]],
    [0.80, [255, 236, 190]],
    [1.00, [16, 14, 34]]
  ];

  function colour(n) {
    if (n < 0) return INSIDE;
    var t = (Math.sqrt(Math.max(0, n)) / 6) % 1;
    for (var k = 1; k < STOPS.length; k++) {
      if (t <= STOPS[k][0]) {
        var a = STOPS[k - 1], b = STOPS[k], f = (t - a[0]) / (b[0] - a[0]);
        return [
          Math.round(a[1][0] + (b[1][0] - a[1][0]) * f),
          Math.round(a[1][1] + (b[1][1] - a[1][1]) * f),
          Math.round(a[1][2] + (b[1][2] - a[1][2]) * f)
        ];
      }
    }
    return STOPS[STOPS.length - 1][1];
  }

  // --- URL = state -------------------------------------------------------------
  function num(s) {
    if (typeof s !== 'string' || !/^-?\d+(\.\d+)?(e[-+]?\d+)?$/i.test(s)) return NaN;
    return Number(s);
  }

  function pairs(search) {
    var out = [];
    String(search || '').replace(/^\?/, '').split('&').forEach(function (kv) {
      if (!kv) return;
      var i = kv.indexOf('=');
      try {
        out.push([decodeURIComponent(i < 0 ? kv : kv.slice(0, i)), i < 0 ? '' : decodeURIComponent(kv.slice(i + 1))]);
      } catch (e) { /* malformed escape: ignore that pair */ }
    });
    return out;
  }

  function parseQuery(search) {
    var q = {};
    pairs(search).forEach(function (p) { q[p[0]] = p[1]; });
    return q;
  }

  // Several exhibits share one URL: each owns its keys and rewrites only those.
  // own is the exhibit's own query ('' or '?a=1&b=2'); other exhibits' pairs are kept as they are.
  function mergeSearch(search, ownedKeys, own) {
    var keep = pairs(search).filter(function (p) { return ownedKeys.indexOf(p[0]) < 0; })
      .map(function (p) { return encodeURIComponent(p[0]) + '=' + encodeURIComponent(p[1]); });
    var mine = String(own || '').replace(/^\?/, '');
    var all = (mine ? [mine] : []).concat(keep);
    return all.length ? '?' + all.join('&') : '';
  }

  var KEYS = ['x', 'y', 'z', 'j', 'cx', 'cy', 'md', 'mf', 'mb', 'mj', 'mr', 'mw', 'ma', 'mp', 'mc', 'mt'];

  function parseState(search) {
    var q = parseQuery(search);
    var x = num(q.x), y = num(q.y), z = num(q.z);
    var xyzOk = isFinite(x) && isFinite(y) && isFinite(z) && z > 0;
    if (q.j === '1') {
      var cx = num(q.cx), cy = num(q.cy);
      if (!isFinite(cx) || !isFinite(cy)) return { x: HOME.x, y: HOME.y, z: HOME.z };
      var jv = { j: 1, cx: cx, cy: cy };
      return xyzOk ? normalize({ x: x, y: y, z: z, j: 1, cx: cx, cy: cy }) : homeOf(normalize(jv));
    }
    if (!xyzOk) return { x: HOME.x, y: HOME.y, z: HOME.z };
    return normalize({ x: x, y: y, z: z });
  }

  // Enough digits that a shared link lands on the same pixels at this depth.
  function serializeState(view) {
    var digits = cDigits(view.z);
    var xyz = 'x=' + Number(view.x.toPrecision(digits)) +
      '&y=' + Number(view.y.toPrecision(digits)) +
      '&z=' + Number(view.z.toPrecision(4));
    if (!view.j) return '?' + xyz;
    var jq = '?j=1&cx=' + view.cx + '&cy=' + view.cy;  // c kept exact: it is the picture's identity
    return isHome(view) ? jq : jq + '&' + xyz;
  }

  // At its mode's home framing (whole Mandelbrot set, or whole Julia set of its c).
  function isHome(view) {
    var h = view.j ? JULIA_HOME : HOME;
    return Math.abs(view.x - h.x) < 1e-12 && Math.abs(view.y - h.y) < 1e-12 && Math.abs(view.z - h.z) < 1e-9;
  }

  // Step 50: an integer with thousands commas, = Math.round(n).toLocaleString('en') to the character, without Intl: the
  // first toLocaleString call loads ICU's locale data, ~5 ms on desktop and ~20 ms on a slow phone, inside the boot task.
  function group(n) {
    if (!(Math.abs(n) < 1e21)) return Math.round(n).toLocaleString('en');  // ∞, NaN, 1e21+: String() would not spell them out
    var r = Math.round(n), s = String(Math.abs(r)), out = '';
    while (s.length > 3) { out = ',' + s.slice(-3) + out; s = s.slice(0, -3); }
    return (r < 0 || 1 / r < 0 ? '-' : '') + s + out;  // −0 too, as toLocaleString spells it
  }

  // Step 50: run fn in a task of its own once the page has painted a frame (the frame's rAF, then a timer). The page's
  // boot scripts read the stage's size, which lays out the whole page; run during parsing, that first layout and the
  // boot landed in one task, 80–105 ms on a 4× slower CPU. A hidden tab paints no frame: there fn runs on a timer.
  function afterPaint(fn) {
    var go = function () { setTimeout(fn, 0); };
    if (typeof requestAnimationFrame !== 'function' || (typeof document !== 'undefined' && document.hidden)) go();
    else requestAnimationFrame(go);
  }

  var api = {
    group: group, afterPaint: afterPaint,
    HOME: HOME, JULIA_HOME: JULIA_HOME, MIN_ZOOM: MIN_ZOOM, MAX_ZOOM: MAX_ZOOM,
    unitsPerPx: unitsPerPx, pxToComplex: pxToComplex, complexToPx: complexToPx,
    zoomAt: zoomAt, pan: pan, normalize: normalize, homeOf: homeOf, juliaAt: juliaAt,
    maxIterFor: maxIterFor, escape: escape, escapeJulia: escapeJulia, sample: sample, colour: colour,
    parseState: parseState, serializeState: serializeState, isHome: isHome,
    viewMaths: viewMaths, clamp: clamp, num: num, parseQuery: parseQuery, mergeSearch: mergeSearch, KEYS: KEYS,
    bindGestures: bindGestures,
    orbit: orbit, orbitLoop: orbitLoop, spin: spin, parseLadder: parseLadder, ownQuery: ownQuery,
    escapeHops: escapeHops, escapeHopsJulia: escapeHopsJulia, sampleHops: sampleHops, pixelColour: pixelColour, drawBand: drawBand, drawSlices: drawSlices, wasmEscape: wasmEscape, wasmBytes: wasmBytes, wasmPaint: wasmPaint, paintBytes: paintBytes, wasmRow: wasmRow, seriesStart: seriesStart, seriesFor: seriesFor, seriesCoeffs: seriesCoeffs, SERIES_LINE: { z: SA_Z, n: SA_N, tol: SA_TOL }, legend: legend,
    loopLength: loopLength, sampleLoop: sampleLoop, loopIterFor: loopIterFor, nightColour: nightColour, NIGHT: NIGHT, TOP_BULB: TOP_BULB,
    cardioidPoint: cardioidPoint, bulbNucleus: bulbNucleus, antennaJunction: antennaJunction, countArms: countArms,
    distanceTo: distanceTo, bulb: bulb, bulbAt: bulbAt, SPOKES: SPOKES, spokeView: spokeView, RUNGS: RUNGS,
    FAREY_START: FAREY_START, FAREY_MAX_Q: FAREY_MAX_Q, ARMS_MAX_Q: ARMS_MAX_Q, fareyPair: fareyPair, mediant: mediant,
    fareyNext: fareyNext, fareyChoices: fareyChoices, fareyBulb: fareyBulb, fareyView: fareyView, parseFarey: parseFarey, viewFor: viewFor,
    BOB_PARENTS: BOB_PARENTS, BOB_KIDS: BOB_KIDS, BOB_START: BOB_START, rimPoint: rimPoint, nucleusNear: nucleusNear, bobBulb: bobBulb,
    bobState: bobState, bobChoices: bobChoices, parseBob: parseBob, bobKey: bobKey, bobView: bobView,
    JB_LIST: JB_LIST, JB_START: JB_START, jbState: jbState, parseJb: parseJb, jbKey: jbKey, alphaPoint: alphaPoint,
    pinchCycle: pinchCycle, juliaDistance: juliaDistance, countPieces: countPieces, juliaBulb: juliaBulb,
    jbChoices: jbChoices, jbView: jbView, jbOpen: jbOpen,
    RAY_LIST: RAY_LIST, RAY_START: RAY_START, rayState: rayState, parseRay: parseRay, rayKey: rayKey, rayAngles: rayAngles,
    rayBinary: rayBinary, traceRay: traceRay, bulbRays: bulbRays, rayQuiz: rayQuiz, rayView: rayView, rayOpen: rayOpen,
    WAKE_LIST: WAKE_LIST, WAKE_START: WAKE_START, wakeState: wakeState, parseWake: parseWake, wakeKey: wakeKey, wakeAngles: wakeAngles,
    traceParamRay: traceParamRay, PRAY_DEPTH: PRAY_DEPTH, wakeOutline: wakeOutline, inOutline: inOutline, bulbWake: bulbWake,
    inWake: inWake, wakeView: wakeView, cycleWalk: cycleWalk,
    LAND_NS: LAND_NS, LAND_LIST: LAND_LIST, LAND_START: LAND_START, landState: landState, parseLand: parseLand, landKey: landKey,
    landStep: landStep, angleOrbit: angleOrbit, misiurewicz: misiurewicz, landing: landing, landView: landView,
    PAIR_NS: PAIR_NS, PAIR_LIST: PAIR_LIST, PAIR_START: PAIR_START, pairState: pairState, parsePair: parsePair, pairKey: pairKey,
    pairStep: pairStep, periodOf: periodOf, chordsCross: chordsCross, lavaurs: lavaurs, partnerOf: partnerOf, pairChoices: pairChoices,
    pairing: pairing, pairName: pairName, inPairWake: inPairWake, pairView: pairView, rootAt: rootAt,
    TIP_LIST: TIP_LIST, TIP_START: TIP_START, TIP_DEPTH: TIP_DEPTH, tipState: tipState, parseTip: parseTip, headBlockAngle: headBlockAngle, tuneHead: tuneHead, orbitShape: orbitShape, tipTuning: tipTuning, tipChoices: tipChoices, tipView: tipView, copyFrame: copyFrame,
    FORK_LIST: FORK_LIST, FORK_START: FORK_START, FORK_DEPTH: FORK_DEPTH, forkState: forkState, parseFork: parseFork, bigFork: bigFork, forkTuning: forkTuning, forkChoices: forkChoices, forkView: forkView,
    ARM_R: ARM_R, ARM_DEPTH: ARM_DEPTH, ARM_SAMPLES: ARM_SAMPLES, ARM_ITER: ARM_ITER, rayCut: rayCut, armsAt: armsAt, forkArms: forkArms, bigArms: bigArms, armChoices: armChoices, ringView: ringView, armsView: armsView, bigArmsView: bigArmsView,
    JRAY_LEVELS: JRAY_LEVELS, juliaArms: juliaArms, juliaArmsView: juliaArmsView, juliaArmsOpen: juliaArmsOpen,
    RATE_DECADES: RATE_DECADES, RATE_TOP: RATE_TOP, RATE_DEPTH: RATE_DEPTH, rhoDrift: rhoDrift, wiggleLog: wiggleLog, START_STAGES: START_STAGES, SECOND_STAGES: SECOND_STAGES, REACH_LIST: REACH_LIST, REACH_TOL: REACH_TOL, REACH_START: REACH_START, FINE_ORDERS: FINE_ORDERS, FINE_LEVELS: FINE_LEVELS, traceFineRay: traceFineRay, dropAlong: dropAlong, dropAt: dropAt, wiggleLeave: wiggleLeave, leaveChoices: leaveChoices, SIGN_PAST: SIGN_PAST, signAlong: signAlong, signShift: signShift, signReady: signReady, wiggleSign: wiggleSign, signChoices: signChoices, curveReady: curveReady, parab: parab, FINER_S: FINER_S, FINER_PAST: FINER_PAST, FINER_TOL: FINER_TOL, finerReady: finerReady, finerLevels: finerLevels, threeAt: threeAt, walkShift: walkShift, wiggleFiner: wiggleFiner, finerChoices: finerChoices, RULER_SS: RULER_SS, RULER_TOL: RULER_TOL, rulerReady: rulerReady, rulerGaps: rulerGaps, wiggleRuler: wiggleRuler, rulerChoices: rulerChoices, LIMIT_SS: LIMIT_SS, LIMIT_RUNGS: LIMIT_RUNGS, limitReady: limitReady, limitOrder: limitOrder, limitReread: limitReread, wiggleLimit: wiggleLimit, limitChoices: limitChoices, BOTH_TOL: BOTH_TOL, bothReady: bothReady, predictedAt: predictedAt, wiggleBoth: wiggleBoth, bothChoices: bothChoices, bothSlim: bothSlim, bothTransfer: bothTransfer, rayFlat: rayFlat, rayFlats: rayFlats, rayPts: rayPts, rayTrace: rayTrace, bothPut: bothPut, bothLand: bothLand, bothAsk: bothAsk, CHAIN: CHAIN, CHAIN_RUNGS: CHAIN_RUNGS, chainReady: chainReady, bothReachReady: bothReachReady, bothReachAsk: bothReachAsk, chainNarrower: chainNarrower, leaveReady: leaveReady, chainWork: chainWork, chainSlim: chainSlim, chainTransfer: chainTransfer, packGraph: packGraph, unpackGraph: unpackGraph, unpackStart: unpackStart, unpackStep: unpackStep, unpackEnd: unpackEnd, LADDER_SLICE_MS: LADDER_SLICE_MS, chainPut: chainPut, chainAsk: chainAsk, chainKeep: chainKeep, chainShow: chainShow, chainHeld: chainHeld, chainReads: chainReads, chainFlush: chainFlush, ROW_KEEP: ROW_KEEP, rowKeep: rowKeep, VIEW_KEEP: VIEW_KEEP, VIEW_FLAT: VIEW_FLAT, viewKeep: viewKeep, chainWhole: chainWhole, NEAR_RUNGS: NEAR_RUNGS, WAKE_RUNGS: WAKE_RUNGS, wakeReady: wakeReady, wakeWork: wakeWork, wakeSlim: wakeSlim, wakePut: wakePut, wakeAsk: wakeAsk, wakeHead: wakeHead, jbHead: jbHead, rayHead: rayHead, landHead: landHead, PAIR_HOME: PAIR_HOME, pairHead: pairHead, landViewOf: landViewOf, nearKey: nearKey, nearReady: nearReady, nearWork: nearWork, nearSlim: nearSlim, nearPut: nearPut, nearAsk: nearAsk,
    COPY_HOME: COPY_HOME, TUNE_HOME: TUNE_HOME, TIP_HOME: TIP_HOME, NEAR_HOME: NEAR_HOME, copyHome: copyHome, tuneHome: tuneHome, tipHome: tipHome, forkHome: forkHome, EPS_TOL: EPS_TOL, epsReady: epsReady, csqrtNear: csqrtNear, loopDelta: loopDelta, epsSideOf: epsSideOf, epsSeries: epsSeries, solveEps: solveEps, epsTerms: epsTerms, wiggleEps: wiggleEps, epsChoices: epsChoices, ETA_TOL: ETA_TOL, etaReady: etaReady, zetaOf: zetaOf, etaWhole: etaWhole, etaResidual: etaResidual, solveEta: solveEta, etaTerms: etaTerms, wiggleEta: wiggleEta, etaChoices: etaChoices, FOURTH_TOL: FOURTH_TOL, fourthReady: fourthReady, fourthResidual: fourthResidual, solveFourth: solveFourth, fourthTerms: fourthTerms, wiggleFourth: wiggleFourth, fourthChoices: fourthChoices, SOLVED_TOL: SOLVED_TOL, solvedReady: solvedReady, solvedResidual: solvedResidual, solveIn: solveIn, wiggleSolved: wiggleSolved, solvedChoices: solvedChoices, curveShift: curveShift, wiggleCurve: wiggleCurve, curveChoices: curveChoices, reachNum: reachNum, fineReady: fineReady, wiggleFine: wiggleFine, fineChoices: fineChoices, WHOLE_ORDERS: WHOLE_ORDERS, loopAt: loopAt, hopsWhole: hopsWhole, betaAt: betaAt, rayWhole: rayWhole, wholePoint: wholePoint, wiggleWhole: wiggleWhole, wholeChoices: wholeChoices, PAST_ORDERS: PAST_ORDERS, doubleMod: doubleMod, rayPartners: rayPartners, rayGap: rayGap, wigglePast: wigglePast, pastChoices: pastChoices, THIRD_STAGES: THIRD_STAGES, thirdExponent: thirdExponent, wiggleThird: wiggleThird, thirdChoices: thirdChoices, cutSpacing: cutSpacing, reachOf: reachOf, wiggleReach: wiggleReach, reachChoices: reachChoices, reachView: reachView, REACH_HOME: REACH_HOME, reachHome: reachHome, reachCircle: reachCircle, jetHops: jetHops, rayBendAt: rayBendAt, wiggleSecond: wiggleSecond, secondChoices: secondChoices, hopBend: hopBend, rayDriftAt: rayDriftAt, wiggleStart: wiggleStart, startChoices: startChoices, logChoices: logChoices, lineFit: lineFit, wiggleRate: wiggleRate, rateChoices: rateChoices, rateView: rateView, rateDecade: rateDecade, ratePlot: ratePlot,
    WIGGLE_ZOOMS: WIGGLE_ZOOMS, cutGap: cutGap, wiggle: wiggle, wiggleChoices: wiggleChoices, wiggleView: wiggleView, wiggleStep: wiggleStep, wiggleLam: wiggleLam,
    TURN_DEPTHS: TURN_DEPTHS, tanLei: tanLei, turnFwd: turnFwd, turnBack: turnBack, wrapAngle: wrapAngle, turnStretch: turnStretch, turnDeg: turnDeg, turnChoices: turnChoices, turnView: turnView, turnDepth: turnDepth, turnOpen: turnOpen,
    COPY_LIST: COPY_LIST, TUNE_LIST: TUNE_LIST, COPY_START: COPY_START, TUNE_START: TUNE_START, copyKey: copyKey, copyState: copyState, tuneState: tuneState,
    parseCopy: parseCopy, parseTune: parseTune, tuneBits: tuneBits, blockAngle: blockAngle, tune: tune, copyTuning: copyTuning, tuneChoices: tuneChoices, copyView: copyView, tuneView: tuneView
  };

  // --- Touch / mouse / keyboard, shared by every exhibit canvas ----------------------
  // One finger drags, two fingers pinch, a quick tap zooms in 2x where you tapped, wheel zooms
  // at the cursor, arrows / + / - / 0 work from the keyboard. o: { view(), dims() -> [W, H],
  // set(view, settle), zoomAt, pan, home(view), longPress(x, y) -> handled?, key(k) -> handled?,
  // tap(x, y) -> handled? (optional: take a quick tap instead of the 2x zoom) }.
  function bindGestures(canvas, o) {
    var pts = {}, gesture = null, settleTimer = 0, pressTimer = 0;
    var LONG_PRESS = 500;
    function local(e) { var r = canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
    function list() { return Object.keys(pts).map(function (k) { return pts[k]; }); }
    function W() { return o.dims()[0]; }
    function H() { return o.dims()[1]; }

    canvas.addEventListener('pointerdown', function (e) {
      canvas.setPointerCapture(e.pointerId);
      pts[e.pointerId] = local(e);
      var p = list();
      gesture = { start: Date.now(), origin: pts[e.pointerId], moved: p.length > 1, pinch: p.length > 1 };
      if (p.length === 2) gesture.dist = Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y);
      clearTimeout(pressTimer);
      if (p.length === 1 && o.longPress && e.button === 0) {
        var g = gesture, at = pts[e.pointerId];
        pressTimer = setTimeout(function () {
          if (gesture !== g || g.moved || g.pinch) return;
          if (!o.longPress(at.x, at.y)) return;
          g.done = true;
          if (navigator.vibrate) try { navigator.vibrate(12); } catch (err) {}
        }, LONG_PRESS);
      }
    });
    // Long press must not open the browser's image menu / callout.
    canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    canvas.addEventListener('pointermove', function (e) {
      if (!pts[e.pointerId] || !gesture) return;
      var before = list(), prev = pts[e.pointerId], now = local(e), view = o.view();
      pts[e.pointerId] = now;
      if (before.length === 1) {
        if (!gesture.moved) {
          // A few pixels of finger wobble is still a tap.
          if (Math.hypot(now.x - gesture.origin.x, now.y - gesture.origin.y) < 6) { pts[e.pointerId] = prev; return; }
          gesture.moved = true; clearTimeout(pressTimer);
        }
        o.set(o.pan(view, now.x - prev.x, now.y - prev.y, W(), H()), false);
      } else if (before.length === 2) {
        var p = list();
        var mid = { x: (p[0].x + p[1].x) / 2, y: (p[0].y + p[1].y) / 2 };
        var oldMid = { x: mid.x - (now.x - prev.x) / 2, y: mid.y - (now.y - prev.y) / 2 };
        var d = Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y);
        var v = o.pan(view, mid.x - oldMid.x, mid.y - oldMid.y, W(), H());
        if (gesture.dist > 0) v = o.zoomAt(v, mid.x, mid.y, d / gesture.dist, W(), H());
        gesture.dist = d;
        o.set(v, false);
      }
    });
    function up(e) {
      if (!pts[e.pointerId]) return;
      var p = pts[e.pointerId];
      delete pts[e.pointerId];
      clearTimeout(pressTimer);
      if (gesture && gesture.done) {
        // the long press already acted
      } else if (gesture && !gesture.moved && !gesture.pinch && Date.now() - gesture.start < 350 && !list().length) {
        // o.tap(x, y) -> handled? lets an exhibit take the tap (the open ladder picks a point instead of zooming).
        if (!(o.tap && o.tap(p.x, p.y))) o.set(o.zoomAt(o.view(), p.x, p.y, 2, W(), H()), true);
      } else if (!list().length) {
        o.set(o.view(), true);
      } else if (list().length === 1 && gesture) {
        gesture.dist = 0;
      }
      if (!list().length) gesture = null;
    }
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', up);

    canvas.addEventListener('wheel', function (e) {
      e.preventDefault();
      var p = local(e);
      var f = Math.exp(-e.deltaY * (e.deltaMode === 1 ? 0.05 : 0.0018));
      o.set(o.zoomAt(o.view(), p.x, p.y, f, W(), H()), false);
      clearTimeout(settleTimer);
      settleTimer = setTimeout(function () { o.set(o.view(), true); }, 160);
    }, { passive: false });

    canvas.addEventListener('keydown', function (e) {
      var k = e.key, s = 40, v = null, view = o.view(), w = W(), h = H();
      if (k === 'ArrowLeft') v = o.pan(view, s, 0, w, h);
      else if (k === 'ArrowRight') v = o.pan(view, -s, 0, w, h);
      else if (k === 'ArrowUp') v = o.pan(view, 0, s, w, h);
      else if (k === 'ArrowDown') v = o.pan(view, 0, -s, w, h);
      else if (k === '+' || k === '=') v = o.zoomAt(view, w / 2, h / 2, 2, w, h);
      else if (k === '-' || k === '_') v = o.zoomAt(view, w / 2, h / 2, 0.5, w, h);
      else if (k === '0' || k === 'Home') v = o.home(view);
      else if (o.key && o.key(k)) { e.preventDefault(); return; }
      if (v) { e.preventDefault(); o.set(v, true); }
    });
  }

  var SUB = '₀₁₂₃₄₅₆₇₈₉';
  function subs(n) { return String(n).split('').map(function (d) { return SUB[+d]; }).join(''); }

  // --- Browser: canvas explorer ---------------------------------------------------
  function mount(opts) {
    var canvas = opts.canvas, stage = opts.stage, onView = opts.onView || function () {};
    var ctx = canvas.getContext('2d', { alpha: false });
    var shot = document.createElement('canvas');      // last finished picture
    var shotCtx = shot.getContext('2d', { alpha: false });
    var shotView = null;
    var view = viewFor(location.search);
    var W = 0, H = 0, dpr = 1;
    var job = 0, raf = 0, urlTimer = 0;
    // The depth ladder: md = open rung (0 closed), pick = the picked point (complex), k = hops shown.
    var over = opts.over, octx = over ? over.getContext('2d') : null, onLadder = opts.onLadder || function () {};
    var md = parseLadder(location.search), pick = null, k = 1, MAX_HOPS = 300;
    // Rung 3's Colour by hops: flat bands of whole hops instead of the smooth blend (only while rung 3 is open).
    var banded = false;
    function bandsOn() { return md === 3 && banded; }
    // Rung 4's Colour the night: inside points painted by loop length (only while rung 4 is open).
    var night = false;
    function nightOn() { return md === 4 && night; }
    // Rung 5's Number the arms: the overlay numbers the arms at the junction (off: count them yourself).
    var armsOn = false;
    // Rung 6: the neighbour pair (from the URL's mf once "Find the biggest between" has flown there; null
    // before) and the learner's guess at the mediant's loop (null until guessed; a new pair clears it).
    var farey = md === 6 ? parseFarey(location.search) : null, guessed = null;
    function pairNow() { return farey || FAREY_START; }
    // Rung 7: the parent picked and the child flown to (from the URL's mb; null = parent 1/2, not flown yet).
    var bob = md === 7 ? parseBob(location.search) : null;
    function bobNow() { return bob || BOB_START; }
    // Rung 8: the bulb picked (from the URL's mj; null = the 1/3 bulb, the rabbit, not picked yet). Its Julia
    // set is open when the view is the Julia set of exactly its nucleus.
    var jb = md === 8 ? parseJb(location.search) : null;
    function jbNow() { return jb || JB_START; }
    // Rung 9: the bulb picked (from the URL's mr; null = the 1/3 bulb, the rabbit, not picked yet), how many hops
    // the rays have taken (each doubles every angle: the followed ray moves on), and the answers to its two questions.
    var ray = md === 9 ? parseRay(location.search) : null, rayH = 0, rayAns = [null, null];
    function rayNow() { return ray || RAY_START; }
    // Rung 10: the bulb picked (from the URL's mw; null = the 1/3 bulb, not picked yet) and the angles tapped as
    // the answer to "which two land on the root?" (numerators over 2^q − 1; two tapped = answered).
    var wake = md === 10 ? parseWake(location.search) : null, wakeSel = [];
    function wakeNow() { return wake || WAKE_START; }
    // Rung 11: the angle picked (from the URL's ma; null = 1/6, not picked yet) and the guess at what it lands on
    // ('root' or 'tip'; null until guessed; a new angle clears it).
    var land = md === 11 ? parseLand(location.search) : null, landGuess = null;
    function landNow() { return land || LAND_START; }
    // Rung 12: the angle picked (from the URL's mp; null = 1/7, not picked yet) and the partner guessed ([k, N];
    // null until guessed; a new angle clears it).
    var pair = md === 12 ? parsePair(location.search) : null, pairGuess = null;
    function pairNow() { return pair || PAIR_START; }
    // Rung 13: the copy picked (from the URL's mc; null = 3/7 & 4/7, not picked yet), the big-set angle tuned into it
    // (the URL's mt; null = 1/3) and the guess at the loop where the tuned ray lands (null until guessed).
    var copy = md >= 13 && md <= 39 ? parseCopy(location.search) : null, tuned = md === 13 ? parseTune(location.search) : md === 14 ? parseTip(location.search) : md >= 15 && md <= 39 ? parseFork(location.search) : null, tuneGuess = null;
    function copyNow() { return copy || COPY_START; }
    function tunedNow() { return tuned || TUNE_START; }
    // Rung 14: the same copy (mc) and, in tuned, the even-bottom angle (the URL's mt; null = 1/2), the guess at the
    // hops before c goes round (null until guessed).
    var tipGuess = null;
    function tipNow() { return tipState(tuned) || TIP_START; }
    // Rung 15: the same copy (mc) and, in tuned, the fork (the URL's mt = its bulb; null = the 1/3 bulb's junction),
    // the guess at how many rays land on the copy's fork (null until guessed).
    var forkGuess = null;
    function forkNow() { return forkState(tuned) || FORK_START; }
    // Rung 16: the same copy (mc) and fork (mt), the guess at how many arms meet at the copy's fork (null until guessed).
    var armsGuess = null;
    // Rung 17: the guess at the arms of the Julia set at z = c (the copy's fork); null until guessed.
    var twinGuess = null;
    // Rung 18: the guess at the turn (whole degrees; null until guessed). Before it, the Julia set is painted stretched
    // by |λ| only; after it, turned by arg λ too.
    var turnGuess = null;
    // The λ the renderer paints this view's Julia set through (rung 18, the copy's fork's own J_c only), else null.
    function turnLam(v) {
      if (md !== 18 || !turnOpen(v, copyNow(), forkNow())) return null;
      var S = forkHome(copyNow(), forkNow());  // step 46: λ from NEAR_HOME, no turnStretch on a paint
      return turnGuess !== null ? S.lam : [S.stretch, 0];
    }
    // Rung 19: the guess at the zoom that repeats the picture (a choice id: 'rho' right; null until guessed).
    var wiggleGuess = null;
    // Rung 20: the guess at how much the Mandelbrot gap shrinks per decade (a choice id: 'less' right; null until guessed).
    var rateGuess = null;
    var logGuess = null;
    // Rung 22: the guess at the Mandelbrot gap against the Julia gap on the biggest circle (a startChoices id).
    var startGuess = null;
    // Rung 23: the guess at what the ε² terms do to the biggest circle's measured / predicted (a secondChoices id).
    var secondGuess = null;
    // Rung 24: the guess at how much further than a tenth of the copy the second order reaches (a reachChoices id).
    var reachGuess = null;
    // Rung 25: the guess at where the third order leaves 5%, against the second order (a thirdChoices id).
    var thirdGuess = null;
    // Rung 26: the guess at whether rung 22's equation solved still holds within 5% past the edge (a pastChoices id).
    var pastGuess = null;
    // Rung 27: the guess at whether rung 22's equation worked out whole holds to the whole copy (a wholeChoices id).
    var wholeGuess = null;
    // Rung 28: the guess at whether the fine ruler moves the solved equation's reach by more than 0.05 (a fineChoices id),
    // and the copy × fork being worked out off the click (rung 27's lines take seconds: a skeleton shows meanwhile).
    var fineGuess = null;
    // Rung 29: the guess at where the solved equation leaves 5% against the dropped terms' prediction (a leaveChoices id);
    // the copy × fork is worked out off the click as rung 28's (it reads rung 28's fine ruler).
    var leaveGuess = null;
    // Rung 30: the guess at whether the signed prediction lands within 0.1 of the fine ruler's reach (a signChoices id);
    // worked out off the click with rung 28's ruler (fineLater), a skeleton meanwhile.
    var signGuess = null;
    // Rung 31: the guess at whether the second-order prediction lands within 0.05 of the fine ruler's reach (a
    // curveChoices id); worked out off the click on top of rung 30 (fineLater), a skeleton meanwhile.
    var curveGuess = null;
    // Rung 32: the guess at whether, on rays traced 16 points a level, the edge's predicted-against-measured difference
    // shrinks, stays or grows (a finerChoices id); worked out off the click on top of rung 31 (fineLater), a skeleton meanwhile.
    var finerGuess = null;
    // Rung 33: the guess at where the edge lands with δ solved into rung 22's equation (close / better / worse, solvedChoices).
    var solvedGuess = null;
    // Rung 34: the guess at where the edge lands with δ carried to fourth order (close / better / worse, fourthChoices).
    var fourthGuess = null;
    // Rung 35: the guess at where the edge lands with the η side read whole (close / better / worse, etaChoices).
    var etaGuess = null;
    // Rung 36: the guess at the worst circle with the ε side read whole too (under / stays / grows, epsChoices).
    var epsGuess = null;
    // Rung 37: the guess at the worst circle on the 16-a-level ruler (under / stays / grows, rulerChoices).
    var rulerGuess = null;
    // Rung 38: the guess at how many of rungs 28–36's verdicts change on the limit ruler (stand / one / more, limitChoices).
    var limitGuess = null;
    // Rung 39: the guess at rung 36's worst circle with both rulers at their limit (under / stays / grows, bothChoices).
    var bothGuess = null;
    function bothLanded() { if (md === 39) ladderChanged(); }  // one stable callback: bothAsk keeps each function once
    // Rungs 20–38 ask the worker for their copy × fork (chainAsk; rung 39 for rung 24's circles); the skeleton stays until the reply lands.
    function chainLanded() { if (md >= 13 && md <= 39) ladderChanged(); }  // one stable callback: ladderAsk keeps each function once (rungs 13–19 too: nearAsk)
    // Rungs 13–19 (step 46): this rung's copy × angle (or fork) worked out yet? If not, ask the worker (the skeleton shows).
    function nearHere(m, c, t) { var ok = nearReady(m, c, t); if (!ok) nearAsk(m, c, t, chainLanded); return ok; }
    function wakeLanded() { if (md >= 8 && md <= 12) ladderChanged(); }  // one stable callback, as chainLanded (step 47; step 48: rungs 8, 9, 11)
    function wakeHere(m, b) { var ok = wakeReady(m, b); if (!ok) wakeAsk(m, b, wakeLanded); return ok; }
    function fineLater(c, f) { chainAsk(md, c, f, chainLanded); }
    // The turn the renderer paints this view through, about the point P: rung 18's λ (J_c through λ), rung 19's
    // k · arg ρ (zoom ρ^k, turned so it sits where the picture before it sat), else null.
    function paintTurn(v) {
      var t18 = turnLam(v);
      if (t18) return { lam: t18, P: [v.cx, v.cy] };
      if (md !== 19) return null;
      var W = forkHome(copyNow(), forkNow()), l19 = wiggleLam(W, wiggleStep(v, copyNow(), forkNow()));  // step 46: ρ from NEAR_HOME, no wiggle on every paint
      return l19 ? { lam: l19, P: W.point } : null;
    }
    function paintKey() { return (bandsOn() ? 'b' : '') + (nightOn() ? 'n' : ''); }
    function centre() { return { re: view.x, im: view.y }; }
    // The first point a rung follows: the centre cross. Rung 4 over the whole Mandelbrot set starts on
    // the top bulb (loop 3) instead: the centre there is the cusp −0.75, an edge point that never settles.
    // Rung 5 opens on the top bulb too (loop 3, 1/3 of the way round), then follows the view a pill flies to.
    // Rung 6 follows the biggest bulb between the pair (its nucleus) once found.
    // Rung 7 follows the bulb on show: the child flown to, else the parent (over the whole set: 1/2).
    function firstPick(m) {
      if (m === 6 && farey) { var mf = mediant(farey), N = bulbNucleus(mf[0], mf[1]); return { re: N[0], im: N[1] }; }
      if (m === 7 && !view.j && (bob || isHome(view))) { var bn = bobNow(), N7 = bobBulb(bn.p, bn.q, bn.b).nucleus; return { re: N7[0], im: N7[1] }; }
      return (m === 4 || m === 5) && !view.j && isHome(view) ? { re: TOP_BULB[0], im: TOP_BULB[1] } : centre();
    }
    function startK() { return md === 2 && view.j ? 0 : 1; }  // rung 2 spins the picked z itself
    function ladderState() {
      if (!pick) pick = firstPick(md);
      if (md >= 19) chainShow(copyNow(), forkNow(), md === 21 ? FORK_LIST : null);  // step 63: the chain on show is never the one dropped; step 65: nor rung 21's forks
      var j = !!view.j, z0 = j ? [pick.re, pick.im] : [0, 0], c = j ? [view.cx, view.cy] : [pick.re, pick.im];
      var full = orbit(z0[0], z0[1], c[0], c[1], MAX_HOPS + 1);
      var maxK = full.escaped >= 0 ? full.escaped : MAX_HOPS;
      // A Julia start already past |z| = 2 escapes at hop 0: then hop 0 is all there is to show.
      k = clamp(k, Math.min(md === 2 ? 0 : 1, maxK), maxK);
      var pts = full.pts.slice(0, k + 1), z = pts[k], next = [z[0] * z[0] - z[1] * z[1] + c[0], 2 * z[0] * z[1] + c[1]];
      if (!pick.loop) pick.loop = { v: orbitLoop(z0[0], z0[1], c[0], c[1]) };
      var L = { md: md, k: k, maxK: maxK, j: j, z0: z0, c: c, pts: pts, escaped: full.escaped, loop: pick.loop.v,
        spin: spin(z[0], z[1]), next: next, banded: banded, night: night, armsOn: armsOn };
      if (md === 5) {
        // The bulb on the heart that holds the picked point (Mandelbrot only): p/q, nucleus, junction, arms.
        if (pick.bulb === undefined) pick.bulb = j ? null : bulbAt(pick.re, pick.im);
        L.bulb = pick.bulb;
      }
      if (md === 6) {
        // The pair, the biggest bulb between (once found), the guess, and the two ways to go between again.
        var f = pairNow(), mf = mediant(f);
        L.farey = { j: j, pair: f, found: !!farey, a: fareyBulb(f[0], f[1]), b: fareyBulb(f[2], f[3]),
          m: farey ? fareyBulb(mf[0], mf[1]) : null, mq: mf, guess: guessed, choices: fareyChoices(f), next: fareyNext(f) };
      }
      if (md === 7) {
        // The parent, its ring of children (where each touches it), the child flown to, the guess.
        var bn = bobNow(), par = bobBulb(bn.p, bn.q);
        L.bob = { j: j, p: bn.p, q: bn.q, b: bn.b || 0, parent: par, flown: !!bn.b, child: bn.b ? bobBulb(bn.p, bn.q, bn.b) : null,
          kids: BOB_KIDS.map(function (b) { return bobBulb(bn.p, bn.q, b); }), guess: guessed, choices: bn.b ? bobChoices(bn.q, bn.b) : [] };
      }
      if (md === 8) {
        // The bulb, its Julia set (loop points, pinches, pieces at each), whether it is open, the guess.
        // Step 48: the head at once; the pieces counted at each pinch (numbered once guessed) when the worker has them.
        var jm = jbNow(), ok8 = wakeHere(8, jm);
        L.jb = { j: j, m: jm, B: ok8 ? juliaBulb(jm) : jbHead(jm), pending: !ok8, open: jbOpen(view, jm), picked: !!jb, guess: guessed, choices: jbChoices(jm) };
      }
      if (md === 9) {
        // The bulb, its Julia set (rung 8's: ring, loop, pinch) and its rays: angles, binary blocks, the traced
        // rays, the followed ray after rayH hops (each hop doubles its angle), the two questions and the answers.
        // Step 48: the head at once (angles, blocks, jbHead's ring, loop and pinch); the traced rays when the worker has them.
        var rm = rayNow(), ok9 = wakeHere(9, rm), RB = ok9 ? bulbRays(rm) : rayHead(rm), fk = RB.ks[0];
        for (var h = 0; h < rayH; h++) fk = (2 * fk) % RB.N;
        L.jb = { j: j, m: rm, B: RB.J, pending: !ok9, open: rayOpen(view, rm), picked: !!ray, guess: null, choices: [] };
        L.ray = { j: j, m: rm, R: RB, pending: !ok9, open: L.jb.open, picked: !!ray, h: rayH, follow: RB.ks.indexOf(fk), quiz: rayQuiz(rm), ans: rayAns.slice() };
      }
      if (md === 10) {
        // The bulb, its wake (the two parameter rays landing on its root, traced, and the outline between them),
        // rung 9's q angles to choose from, the angles tapped so far, and whether the two tapped are the pair.
        // Step 47: the head at once (angles, bulb); the traced rays and outline once the worker has them (wakeHere).
        var wm = wakeNow(), ok10 = wakeHere(10, wm), WB = ok10 ? bulbWake(wm) : wakeHead(wm), ws = wakeSel.slice().sort(function (a, b) { return a - b; });
        L.wake = { j: j, m: wm, W: WB, pending: !ok10, picked: !!wake, sel: ws, done: ws.length === 2, right: ws.length === 2 && ws[0] === WB.k1 && ws[1] === WB.k2 };
      }
      if (md === 11) {
        // The angle, where its ray lands (the traced ray, the doubling chain, the root or tip), and the guess.
        // Step 48: the head at once (PAIR_HOME's root, or a tip worked out here); the traced ray when the worker has it.
        var lm = landNow(), LA = landHead(lm), ok11 = wakeHere(11, lm);
        if (ok11) LA = landing(lm);
        L.land = { j: j, m: lm, A: LA, pending: !ok11, picked: !!land, guess: landGuess, right: !!landGuess && landGuess === LA.kind,
          prevK: landStep(lm, -1, 0), nextK: landStep(lm, 1, 0), prevN: landStep(lm, 0, -1), nextN: landStep(lm, 0, 1) };
      }
      if (md === 12) {
        // The angle, its pair (rung 11's root and ray, the partner and its ray, the wake), the guesses and the guess.
        // Step 47: the head at once (partner, blocks, PAIR_HOME's root); both rays and the wake once the worker has them.
        var pm = pairNow(), ok12 = wakeHere(12, pm), PA = ok12 ? pairing(pm) : pairHead(pm), pg = pairGuess;
        L.pair = { j: j, m: pm, P: PA, pending: !ok12, picked: !!pair, choices: pairChoices(pm), guess: pg, right: !!pg && pg[0] === PA.k2 && pg[1] === PA.n2,
          prevK: pairStep(pm, -1, 0), nextK: pairStep(pm, 1, 0), prevN: pairStep(pm, 0, -1), nextN: pairStep(pm, 0, 1) };
      }
      if (md === 13) {
        // The copy (rung 12's pair: rays, cusp, wake), the big-set angle, its tuning, the tuned ray and where it lands.
        var cm = copyNow(), tm = tunedNow(), ok13 = nearHere(13, cm, tm), X = ok13 ? copyTuning(cm, tm) : null;
        L.copy = { j: j, c: cm, t: tm, X: X, pending: !ok13, picked: !!copy, tunedPicked: !!tuned, guess: tuneGuess, right: !!X && tuneGuess === X.loop };
      }
      if (md === 14) {
        // The copy, the even-bottom angle, its tuning (head and block), the tuned ray and the Misiurewicz point it lands on.
        var cm14 = copyNow(), tm14 = tipNow(), ok14 = nearHere(14, cm14, tm14), X14 = ok14 ? tipTuning(cm14, tm14) : null;
        L.tip = { j: j, c: cm14, t: tm14, X: X14, pending: !ok14, picked: !!copy, tipPicked: !!tuned, guess: tipGuess, right: !!X14 && tipGuess === X14.hops };
      }
      if (md === 15) {
        // The copy, the fork (the big set's rays on a bulb's junction), every ray tuned in and traced, the copy's fork.
        var cm15 = copyNow(), fm15 = forkNow(), ok15 = nearHere(15, cm15, fm15), X15 = ok15 ? forkTuning(cm15, fm15) : null;
        L.fork = { j: j, c: cm15, f: fm15, X: X15, pending: !ok15, picked: !!copy, forkPicked: !!tuned, guess: forkGuess, right: !!X15 && forkGuess === X15.count };
      }
      if (md === 16) {
        // The copy's fork zoomed in, its arms counted on a circle (the walk's crossings grouped by the fork's rays),
        // the big set's junction beside it, and which of the two the view is on (the nearer to the centre).
        var cm16 = copyNow(), fm16 = forkNow(), ok16 = nearHere(16, cm16, fm16), A16 = ok16 ? forkArms(cm16, fm16) : null, G16 = ok16 ? bigArms(fm16) : null;
        var near16 = A16 && G16 ? Math.hypot(view.x - A16.point[0], view.y - A16.point[1]) <= Math.hypot(view.x - G16.point[0], view.y - G16.point[1]) : true;
        L.arms = { j: j, c: cm16, f: fm16, A: A16, big: G16, pending: !ok16, side: near16 ? 'copy' : 'big', picked: !!copy, forkPicked: !!tuned,
          guess: armsGuess, right: !!A16 && armsGuess === A16.n };
      }
      if (md === 17) {
        // The Julia set of the copy's fork (c = the fork's point), its arms round z = c counted the rung 16 way (rung 8's
        // Julia walk, cut by the dynamic rays at the tuned angles), rung 16's count of the Mandelbrot set's fork beside it,
        // and which picture is on show: J_c of this very c ('julia'), the Mandelbrot set ('mandel'), or another Julia set.
        var cm17 = copyNow(), fm17 = forkNow(), ok17 = nearHere(17, cm17, fm17), J17 = ok17 ? juliaArms(cm17, fm17) : null, A17 = ok17 ? forkArms(cm17, fm17) : null, open17 = juliaArmsOpen(view, cm17, fm17);
        L.twin = { j: j, c: cm17, f: fm17, J: J17, A: A17, pending: !ok17, side: open17 ? 'julia' : j ? 'other' : 'mandel', picked: !!copy, forkPicked: !!tuned,
          guess: twinGuess, right: !!J17 && twinGuess === J17.n };
      }
      if (md === 18) {
        // λ for the copy's fork, its three depths (the cuts and their worst gap), the depth on show, which picture is
        // on show (J_c through λ, the Mandelbrot set, or another Julia set) and the guess at the turn.
        var cm18 = copyNow(), fm18 = forkNow(), ok18 = nearHere(18, cm18, fm18), S18 = ok18 ? turnStretch(cm18, fm18) : null, open18 = turnOpen(view, cm18, fm18);
        L.turn = { j: j, c: cm18, f: fm18, S: S18, pending: !ok18, depth: S18 ? turnDepth(view, cm18, fm18) : 0, side: open18 ? 'julia' : j ? 'other' : 'mandel',
          picked: !!copy, forkPicked: !!tuned, guess: turnGuess, right: !!S18 && turnGuess === S18.deg, lam: turnLam(view) };
      }
      if (md === 19) {
        // ρ for the copy's fork, its four zooms (the cuts and the gaps after each ρ-zoom), the zoom on show (−1: not
        // one of them), which picture is on show (J_c round z = c, the Mandelbrot set round c, or another Julia set)
        // and the guess at the zoom.
        var cm19 = copyNow(), fm19 = forkNow(), ok19 = nearHere(19, cm19, fm19), W19 = ok19 ? wiggle(cm19, fm19) : null, k19 = wiggleStep(view, cm19, fm19), H19 = forkHome(cm19, fm19);
        var open19 = atFork(view, H19);
        L.wiggle = { j: j, c: cm19, f: fm19, W: W19, k: k19, pending: !ok19, side: j && !open19 ? 'other' : j ? 'julia' : 'mandel',
          picked: !!copy, forkPicked: !!tuned, guess: wiggleGuess, right: wiggleGuess === 'rho' };
      }
      if (md === 22) {
        // Rung 20's circles for this copy × fork, the whole gap predicted (four stages), the circle on show, the guess.
        var cm22 = copyNow(), fm22 = forkNow(), ok22 = chainReady(22, cm22, fm22), G22 = ok22 ? wiggleStart(cm22, fm22) : null;
        if (!ok22) chainAsk(22, cm22, fm22, chainLanded);
        L.wstart = { j: j, c: cm22, f: fm22, G: G22, pending: !ok22, R: G22 ? G22.R : null, d: G22 ? rateDecade(view, cm22, fm22) : -1, picked: !!copy, forkPicked: !!tuned,
          guess: startGuess, ids: ['less', 'same', 'few', 'ten'] };
        L.wstart.right = G22 && startGuess !== null ? startGuess === G22.choices.right : false;
      }
      if (md === 23) {
        // Rung 22's prediction carried to ε² (four stages), rung 20's circles, the circle on show, the guess.
        var cm23 = copyNow(), fm23 = forkNow(), ok23 = chainReady(23, cm23, fm23), S23 = ok23 ? wiggleSecond(cm23, fm23) : null;
        if (!ok23) chainAsk(23, cm23, fm23, chainLanded);
        L.wsecond = { j: j, c: cm23, f: fm23, S: S23, pending: !ok23, G: S23 ? S23.G : null, R: S23 ? S23.R : null, d: S23 ? rateDecade(view, cm23, fm23) : -1, picked: !!copy, forkPicked: !!tuned,
          guess: secondGuess, ids: ['barely', 'part', 'close', 'over'] };
        L.wsecond.right = S23 && secondGuess !== null ? secondGuess === S23.choices.right : false;
      }
      if (md === 24) {
        // Rung 23's orders on circles out to the whole copy, the measurement's edge, where each order leaves 5%, the guess.
        var cm24 = copyNow(), fm24 = forkNow(), ok24 = chainReady(24, cm24, fm24), X24 = ok24 ? wiggleReach(cm24, fm24) : null, d24 = X24 ? reachCircle(view, cm24, fm24) : -1;
        if (!ok24) chainAsk(24, cm24, fm24, chainLanded);
        L.wreach = { j: j, c: cm24, f: fm24, X: X24, pending: !ok24, S: X24 ? X24.S : null, R: X24 ? X24.R : null, d: d24, circle: X24 && d24 >= 0 ? X24.circles[d24] : null,
          picked: !!copy, forkPicked: !!tuned, guess: reachGuess, ids: ['barely', 'two', 'more', 'edge'] };
        L.wreach.right = X24 && reachGuess !== null ? reachGuess === X24.choices.right : false;
      }
      if (md === 25) {
        // Rung 24's circles, the first / second / third orders and rung 22's equation solved, where each leaves 5%, the guess.
        var cm25 = copyNow(), fm25 = forkNow(), ok25 = chainReady(25, cm25, fm25), T25 = ok25 ? wiggleThird(cm25, fm25) : null, d25 = T25 ? reachCircle(view, cm25, fm25) : -1;
        if (!ok25) chainAsk(25, cm25, fm25, chainLanded);
        L.wthird = { j: j, c: cm25, f: fm25, X: T25, T: T25, pending: !ok25, S: T25 ? T25.S : null, R: T25 ? T25.R : null, d: d25, circle: T25 && d25 >= 0 ? T25.circles[d25] : null,
          picked: !!copy, forkPicked: !!tuned, guess: thirdGuess, ids: ['nearer', 'same', 'further'] };
        L.wthird.right = T25 && thirdGuess !== null ? thirdGuess === T25.choices.right : false;
      }
      if (md === 29) {
        // From J_c alone, the dropped terms' prediction of where the solved equation leaves 5%, against the fine ruler; null while worked out.
        var cm29 = copyNow(), fm29 = forkNow(), ok29 = leaveReady(cm29, fm29), L29 = ok29 ? wiggleLeave(cm29, fm29) : null, d29 = L29 ? reachCircle(view, cm29, fm29) : -1;
        if (!ok29) fineLater(cm29, fm29);
        L.wleave = { j: j, c: cm29, f: fm29, L: L29, F: L29 ? L29.F : null, pending: !ok29, T: L29 ? L29.T : null, S: L29 ? L29.S : null, R: L29 ? L29.R : null, d: d29, circle: L29 && d29 >= 0 ? L29.circles[d29] : null,
          picked: !!copy, forkPicked: !!tuned, guess: leaveGuess, ids: ['further', 'close', 'nearer'] };
        L.wleave.right = L29 && leaveGuess !== null ? leaveGuess === L29.choices.right : false;
      }
      if (md === 30) {
        // From J_c alone, the dropped terms with their sign, ray by ray, against the fine ruler; null while worked out.
        var cm30 = copyNow(), fm30 = forkNow(), ok30 = signReady(cm30, fm30), G30 = ok30 ? wiggleSign(cm30, fm30) : null, d30 = G30 ? reachCircle(view, cm30, fm30) : -1;
        if (!ok30) fineLater(cm30, fm30);
        L.wsign = { j: j, c: cm30, f: fm30, G: G30, F: G30 ? G30.F : null, pending: !ok30, T: G30 ? G30.T : null, S: G30 ? G30.S : null, R: G30 ? G30.R : null, d: d30, circle: G30 && d30 >= 0 ? G30.circles[d30] : null,
          picked: !!copy, forkPicked: !!tuned, guess: signGuess, ids: ['close', 'better', 'worse'] };
        L.wsign.right = G30 && signGuess !== null ? signGuess === G30.choices.right : false;
      }
      if (md === 31) {
        // Rung 30's signed shift taken to second order (the cut's own curvature), against the fine ruler; null while worked out.
        var cm31 = copyNow(), fm31 = forkNow(), ok31 = curveReady(cm31, fm31), Q31 = ok31 ? wiggleCurve(cm31, fm31) : null, d31 = Q31 ? reachCircle(view, cm31, fm31) : -1;
        if (!ok31) fineLater(cm31, fm31);
        L.wcurve = { j: j, c: cm31, f: fm31, Q: Q31, G: Q31 ? Q31.G : null, F: Q31 ? Q31.F : null, pending: !ok31, T: Q31 ? Q31.T : null, S: Q31 ? Q31.S : null, R: Q31 ? Q31.R : null, d: d31, circle: Q31 && d31 >= 0 ? Q31.circles[d31] : null,
          picked: !!copy, forkPicked: !!tuned, guess: curveGuess, ids: ['close', 'better', 'worse'] };
        L.wcurve.right = Q31 && curveGuess !== null ? curveGuess === Q31.choices.right : false;
      }
      if (md === 32) {
        // Rung 31 re-read on Julia rays traced 16 points a level; null while worked out.
        var cm32 = copyNow(), fm32 = forkNow(), ok32 = finerReady(cm32, fm32), Q32 = ok32 ? wiggleFiner(cm32, fm32) : null, d32 = Q32 ? reachCircle(view, cm32, fm32) : -1;
        if (!ok32) fineLater(cm32, fm32);
        L.wfiner = { j: j, c: cm32, f: fm32, Q: Q32, Cv: Q32 ? Q32.Cv : null, G: Q32 ? Q32.G : null, F: Q32 ? Q32.F : null, pending: !ok32, T: Q32 ? Q32.T : null, S: Q32 ? Q32.S : null, R: Q32 ? Q32.R : null, d: d32, circle: Q32 && d32 >= 0 ? Q32.circles[d32] : null,
          picked: !!copy, forkPicked: !!tuned, guess: finerGuess, ids: ['shrinks', 'stays', 'grows'] };
        L.wfiner.right = Q32 && finerGuess !== null ? finerGuess === Q32.choices.right : false;
      }
      if (md === 33) {
        // Rung 22's equation solved with the dropped terms inside it, on rung 32's finer rays; null while worked out.
        var cm33 = copyNow(), fm33 = forkNow(), ok33 = solvedReady(cm33, fm33), Q33 = ok33 ? wiggleSolved(cm33, fm33) : null, d33 = Q33 ? reachCircle(view, cm33, fm33) : -1;
        if (!ok33) fineLater(cm33, fm33);
        L.wsolved = { j: j, c: cm33, f: fm33, Q: Q33, Fr: Q33 ? Q33.Fr : null, F: Q33 ? Q33.F : null, pending: !ok33, T: Q33 ? Q33.T : null, S: Q33 ? Q33.S : null, R: Q33 ? Q33.R : null, d: d33, circle: Q33 && d33 >= 0 ? Q33.circles[d33] : null,
          picked: !!copy, forkPicked: !!tuned, guess: solvedGuess, ids: ['close', 'better', 'worse'] };
        L.wsolved.right = Q33 && solvedGuess !== null ? solvedGuess === Q33.choices.right : false;
      }
      if (md === 34) {
        // Rung 22's equation solved with δ carried to fourth order (h₄η⁴ + Qε⁴), on rung 32's finer rays; null while worked out.
        var cm34 = copyNow(), fm34 = forkNow(), ok34 = fourthReady(cm34, fm34), Q34 = ok34 ? wiggleFourth(cm34, fm34) : null, d34 = Q34 ? reachCircle(view, cm34, fm34) : -1;
        if (!ok34) fineLater(cm34, fm34);
        L.wfourth = { j: j, c: cm34, f: fm34, Q: Q34, Sv: Q34 ? Q34.Sv : null, F: Q34 ? Q34.F : null, pending: !ok34, T: Q34 ? Q34.T : null, S: Q34 ? Q34.S : null, R: Q34 ? Q34.R : null, d: d34, circle: Q34 && d34 >= 0 ? Q34.circles[d34] : null,
          picked: !!copy, forkPicked: !!tuned, guess: fourthGuess, ids: ['close', 'better', 'worse'] };
        L.wfourth.right = Q34 && fourthGuess !== null ? fourthGuess === Q34.choices.right : false;
      }
      if (md === 35) {
        // Rung 22's equation solved with the η side whole (log(ζ₀ / βη)) and the ε side at fourth order; null while worked out.
        var cm35 = copyNow(), fm35 = forkNow(), ok35 = etaReady(cm35, fm35), Q35 = ok35 ? wiggleEta(cm35, fm35) : null, d35 = Q35 ? reachCircle(view, cm35, fm35) : -1;
        if (!ok35) fineLater(cm35, fm35);
        L.weta = { j: j, c: cm35, f: fm35, Q: Q35, Fo: Q35 ? Q35.Fo : null, Sv: Q35 ? Q35.Sv : null, F: Q35 ? Q35.F : null, pending: !ok35, T: Q35 ? Q35.T : null, S: Q35 ? Q35.S : null, R: Q35 ? Q35.R : null, d: d35, circle: Q35 && d35 >= 0 ? Q35.circles[d35] : null,
          picked: !!copy, forkPicked: !!tuned, guess: etaGuess, ids: ['close', 'better', 'worse'] };
        L.weta.right = Q35 && etaGuess !== null ? etaGuess === Q35.choices.right : false;
      }
      if (md === 36) {
        // Rung 27's whole equation on rung 32's finer rays: both sides read exactly (delta orbits); null while worked out.
        var cm36 = copyNow(), fm36 = forkNow(), ok36 = epsReady(cm36, fm36), Q36 = ok36 ? wiggleEps(cm36, fm36) : null, d36 = Q36 ? reachCircle(view, cm36, fm36) : -1;
        if (!ok36) fineLater(cm36, fm36);
        L.weps = { j: j, c: cm36, f: fm36, Q: Q36, Et: Q36 ? Q36.Et : null, Fo: Q36 ? Q36.Fo : null, F: Q36 ? Q36.F : null, pending: !ok36, T: Q36 ? Q36.T : null, S: Q36 ? Q36.S : null, R: Q36 ? Q36.R : null, d: d36, circle: Q36 && d36 >= 0 ? Q36.circles[d36] : null,
          picked: !!copy, forkPicked: !!tuned, guess: epsGuess, ids: ['under', 'stays', 'grows'] };
        L.weps.right = Q36 && epsGuess !== null ? epsGuess === Q36.choices.right : false;
      }
      if (md === 39) {
        // Rung 36's predicted gaps at 8, 16, 32 and 64 points a level, carried to no chord beside the measured limit; worked
        // out in the Web Worker (bothAsk), rung 24's circles drawn meanwhile once rung 24's entry lands (chainAsk(24), asked
        // first: the worker answers in the order asked). null while worked out.
        var cm39 = copyNow(), fm39 = forkNow(), ok39 = bothReady(cm39, fm39), Q39 = ok39 ? wiggleBoth(cm39, fm39) : null, r39 = bothReachReady(cm39, fm39), X39 = r39 ? wiggleReach(cm39, fm39) : null, d39 = X39 ? reachCircle(view, cm39, fm39) : -1;
        if (!r39) bothReachAsk(cm39, fm39, chainLanded);
        if (!ok39) bothAsk(cm39, fm39, bothLanded);
        L.wboth = { j: j, c: cm39, f: fm39, Q: Q39, X: X39, pending: !ok39, R: X39 ? X39.R : null, S: X39 ? X39.S : null, d: d39, circle: X39 && d39 >= 0 ? X39.circles[d39] : null,
          picked: !!copy, forkPicked: !!tuned, guess: bothGuess, ids: ['under', 'stays', 'grows'] };
        L.wboth.right = Q39 && bothGuess !== null ? bothGuess === Q39.choices.right : false;
      }
      if (md === 38) {
        // Every circle's measured gap at 8, 16, 32 and 64 points a level and its limit, rungs 28–36 re-read; null while worked out.
        var cm38 = copyNow(), fm38 = forkNow(), ok38 = limitReady(cm38, fm38), Q38 = ok38 ? wiggleLimit(cm38, fm38) : null, d38 = Q38 ? reachCircle(view, cm38, fm38) : -1;
        if (!ok38) fineLater(cm38, fm38);
        L.wlimit = { j: j, c: cm38, f: fm38, Q: Q38, Ep: Q38 ? Q38.Ep : null, Et: Q38 ? Q38.Et : null, F: Q38 ? Q38.F : null, pending: !ok38, T: Q38 ? Q38.T : null, S: Q38 ? Q38.S : null, R: Q38 ? Q38.R : null, d: d38, circle: Q38 && d38 >= 0 ? Q38.circles[d38] : null,
          picked: !!copy, forkPicked: !!tuned, guess: limitGuess, ids: ['stand', 'one', 'more'] };
        L.wlimit.right = Q38 && limitGuess !== null ? limitGuess === Q38.choices.right : false;
      }
      if (md === 37) {
        // Rung 36's gaps against the Mandelbrot rays traced 8, 16 and 32 points a level; null while worked out.
        var cm37 = copyNow(), fm37 = forkNow(), ok37 = rulerReady(cm37, fm37), Q37 = ok37 ? wiggleRuler(cm37, fm37) : null, d37 = Q37 ? reachCircle(view, cm37, fm37) : -1;
        if (!ok37) fineLater(cm37, fm37);
        L.wruler = { j: j, c: cm37, f: fm37, Q: Q37, Ep: Q37 ? Q37.Ep : null, Et: Q37 ? Q37.Et : null, F: Q37 ? Q37.F : null, pending: !ok37, T: Q37 ? Q37.T : null, S: Q37 ? Q37.S : null, R: Q37 ? Q37.R : null, d: d37, circle: Q37 && d37 >= 0 ? Q37.circles[d37] : null,
          picked: !!copy, forkPicked: !!tuned, guess: rulerGuess, ids: ['under', 'stays', 'grows'] };
        L.wruler.right = Q37 && rulerGuess !== null ? rulerGuess === Q37.choices.right : false;
      }
      if (md === 28) {
        // The coarse ruler (rung 20's measured rays) against the fine one, every order re-read; null while it is worked out.
        var cm28 = copyNow(), fm28 = forkNow(), ok28 = fineReady(cm28, fm28), F28 = ok28 ? wiggleFine(cm28, fm28) : null, d28 = F28 ? reachCircle(view, cm28, fm28) : -1;
        if (!ok28) fineLater(cm28, fm28);
        L.wfine = { j: j, c: cm28, f: fm28, F: F28, pending: !ok28, T: F28 ? F28.T : null, S: F28 ? F28.S : null, R: F28 ? F28.R : null, d: d28, circle: F28 && d28 >= 0 ? F28.circles[d28] : null,
          picked: !!copy, forkPicked: !!tuned, guess: fineGuess, ids: ['out', 'stays', 'in'] };
        L.wfine.right = F28 && fineGuess !== null ? fineGuess === F28.choices.right : false;
      }
      if (md === 27) {
        // Rung 24's circles read ray by ray, the equation solved with its series pieces, each side whole, both whole; the guess.
        var cm27 = copyNow(), fm27 = forkNow(), ok27 = chainReady(27, cm27, fm27), W27 = ok27 ? wiggleWhole(cm27, fm27) : null, d27 = W27 ? reachCircle(view, cm27, fm27) : -1;
        if (!ok27) chainAsk(27, cm27, fm27, chainLanded);
        L.wwhole = { j: j, c: cm27, f: fm27, W: W27, pending: !ok27, T: W27 ? W27.T : null, S: W27 ? W27.S : null, R: W27 ? W27.R : null, d: d27, circle: W27 && d27 >= 0 ? W27.circles[d27] : null,
          picked: !!copy, forkPicked: !!tuned, guess: wholeGuess, ids: ['whole', 'further', 'same'] };
        L.wwhole.right = W27 && wholeGuess !== null ? wholeGuess === W27.choices.right : false;
      }
      if (md === 26) {
        // Rung 24's circles read ray by ray (past the edge too), the orders and the solved equation against it, the guess.
        var cm26 = copyNow(), fm26 = forkNow(), ok26 = chainReady(26, cm26, fm26), V26 = ok26 ? wigglePast(cm26, fm26) : null, d26 = V26 ? reachCircle(view, cm26, fm26) : -1;
        if (!ok26) chainAsk(26, cm26, fm26, chainLanded);
        L.wpast = { j: j, c: cm26, f: fm26, V: V26, pending: !ok26, T: V26 ? V26.T : null, S: V26 ? V26.S : null, R: V26 ? V26.R : null, d: d26, circle: V26 && d26 >= 0 ? V26.circles[d26] : null,
          picked: !!copy, forkPicked: !!tuned, guess: pastGuess, ids: ['whole', 'most', 'soon'] };
        L.wpast.right = V26 && pastGuess !== null ? pastGuess === V26.choices.right : false;
      }
      if (md === 21) {
        // Rung 20's circles and gaps for this copy × fork, the climb predicted from dρ/dc, the decade on show and the
        // guess at which of this copy's forks climbs fastest (its forks' predictions computed only once guessed).
        // Every fork of the copy is asked of the worker (this fork first): the drifts and the choices read all three
        // (each fork's wiggleLog: drift and size are rhoDrift's and |ρ| on its fork's own point, to the bit).
        var cm21 = copyNow(), fm21 = forkNow(), ok21 = chainReady(21, cm21, fm21);
        if (!ok21) chainAsk(21, cm21, fm21, chainLanded);
        FORK_LIST.forEach(function (f) { if (!chainReady(21, cm21, f)) chainAsk(21, cm21, f, chainLanded); });
        var all21 = FORK_LIST.every(function (f) { return chainReady(21, cm21, f); }), G21 = ok21 && all21 ? wiggleLog(cm21, fm21) : null;
        L.wlog = { j: j, c: cm21, f: fm21, G: G21, pending: !(ok21 && all21), R: G21 ? G21.R : null, d: G21 ? rateDecade(view, cm21, fm21) : -1, picked: !!copy, forkPicked: !!tuned,
          guess: logGuess, choices: G21 && logGuess !== null ? logChoices(cm21) : null, ids: FORK_LIST.map(copyKey).concat(['same']),
          drifts: FORK_LIST.map(function (f) { var Lf = all21 ? wiggleLog(cm21, f) : null; return Lf ? { f: f, drift: Lf.drift, size: Lf.size } : null; }) };
        L.wlog.right = L.wlog.choices ? logGuess === L.wlog.choices.right : false;
      }
      if (md === 20) {
        // The gaps after one ρ-zoom on five circles (four decades), their log-log slopes, the decade on show (−1: not
        // one of them) and the guess at the Mandelbrot set's shrink per decade.
        var cm20 = copyNow(), fm20 = forkNow(), ok20 = chainReady(20, cm20, fm20), R20 = ok20 ? wiggleRate(cm20, fm20) : null;
        if (!ok20) chainAsk(20, cm20, fm20, chainLanded);
        L.rate = { j: j, c: cm20, f: fm20, R: R20, pending: !ok20, d: R20 ? rateDecade(view, cm20, fm20) : -1, picked: !!copy, forkPicked: !!tuned,
          guess: rateGuess, right: rateGuess === 'less' };
      }
      if (md === 3) {
        // The picked point's band: the hop it passes |z| = 2 at, within the picture's own maxIter.
        L.maxIter = maxIterFor(view.z);
        L.band = j ? escapeHopsJulia(z0[0], z0[1], c[0], c[1], L.maxIter) : escapeHops(c[0], c[1], L.maxIter);
        L.rgb = colour(L.band);
        L.legend = legend(L.band, L.maxIter);
      }
      if (md === 4) {
        // The picked point's loop (orbitLoop: 6000 hops, brute force) and its colour in Colour the night.
        L.rgb = nightColour(L.loop);
        if (L.loop > 0 && !pick.cyc) {
          // The loop itself: hop until settled, then the last loop-length points.
          var tail = orbit(z0[0], z0[1], c[0], c[1], 6000).pts;
          pick.cyc = tail.slice(tail.length - L.loop);
        }
        L.cycle = L.loop > 0 ? pick.cyc : [];
        L.approach = full.pts.slice(0, Math.min(full.pts.length, 41));
      }
      return L;
    }
    function arrow(x0, y0, x1, y1, col, dash) {
      var a = Math.atan2(y1 - y0, x1 - x0), L = Math.hypot(x1 - x0, y1 - y0), hd = Math.min(10 * dpr, L / 3);
      octx.strokeStyle = col; octx.fillStyle = col; octx.lineWidth = 2 * dpr; octx.setLineDash(dash ? [5 * dpr, 4 * dpr] : []);
      octx.beginPath(); octx.moveTo(x0, y0); octx.lineTo(x1, y1); octx.stroke(); octx.setLineDash([]);
      if (L < 2) return;
      octx.beginPath(); octx.moveTo(x1, y1);
      octx.lineTo(x1 - hd * Math.cos(a - 0.45), y1 - hd * Math.sin(a - 0.45));
      octx.lineTo(x1 - hd * Math.cos(a + 0.45), y1 - hd * Math.sin(a + 0.45)); octx.closePath(); octx.fill();
    }
    function label(t, x, y, col) {
      octx.font = '600 ' + 13 * dpr + 'px -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif';
      octx.lineWidth = 3 * dpr; octx.strokeStyle = 'rgba(11,11,16,.85)'; octx.strokeText(t, x, y);
      octx.fillStyle = col; octx.fillText(t, x, y);
    }
    // Step 49: rungs 16 and 17's "n star" label with the star drawn as a path, not the U+2736 glyph: no system font has it, and
    // the first one on a page sent the browser through its font fallback, 44–52 ms on the page's thread (one held frame
    // on opening either rung). Text, then a six-pointed star the text's height, outlined and filled as label does.
    function starLabel(t, x, y, col) {
      octx.font = '600 ' + 13 * dpr + 'px -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif';
      var r = 5.5 * dpr, w = octx.measureText(t + ' ').width, x0 = x - (w + 2 * r) / 2, sx = x0 + w + r, k;
      octx.textAlign = 'left'; label(t, x0, y, col); octx.textAlign = 'center';
      octx.beginPath();
      for (k = 0; k < 12; k++) { var q = (k % 2 ? 0.5 : 1) * r, a = -Math.PI / 2 + k * Math.PI / 6; if (k) octx.lineTo(sx + q * Math.cos(a), y + q * Math.sin(a)); else octx.moveTo(sx + q * Math.cos(a), y + q * Math.sin(a)); }
      octx.closePath(); octx.lineJoin = 'round'; octx.lineWidth = 3 * dpr; octx.strokeStyle = 'rgba(11,11,16,.85)'; octx.stroke(); octx.fillStyle = col; octx.fill(); octx.lineJoin = 'miter';
    }
    // Drawn on a transparent canvas over the picture: the fractal never re-renders for it.
    function drawOver() {
      overLater = false;  // step 78: a draw now is the draw a guess queued (drawOverLater)
      if (!octx) return;
      octx.setTransform(1, 0, 0, 1, 0, 0);
      octx.clearRect(0, 0, over.width, over.height);
      if (!md) return;
      var L = ladderState();
      function px(re, im) { var p = complexToPx(view, re, im, W, H); return [p.px * dpr, p.py * dpr]; }
      var o = px(0, 0), u = unitsPerPx(view, W, H) / dpr;
      // The circle |z| = 2 (rung 1: past it, z flies off) or |z| = 1 (rung 2: inside it squaring shrinks).
      if (md < 5) {
        octx.beginPath(); octx.arc(o[0], o[1], (md === 2 ? 1 : 2) / u, 0, 2 * Math.PI);
        octx.setLineDash([4 * dpr, 5 * dpr]); octx.strokeStyle = 'rgba(242,240,234,.4)'; octx.lineWidth = 1 * dpr; octx.stroke(); octx.setLineDash([]);
      }
      // Number the arms round a junction, counter-clockwise (screen y points down: flip the angle).
      function numberArms(B, jn, JR) {
        octx.textAlign = 'center'; octx.textBaseline = 'middle';
        B.angles.slice().sort(function (a, b) { return a - b; }).forEach(function (a, i) {
          var ex = Math.cos(a), ey = -Math.sin(a);
          octx.beginPath(); octx.moveTo(jn[0] + ex * JR, jn[1] + ey * JR); octx.lineTo(jn[0] + ex * (JR + 14 * dpr), jn[1] + ey * (JR + 14 * dpr));
          octx.strokeStyle = '#ffd27a'; octx.lineWidth = 2 * dpr; octx.stroke();
          var nx = jn[0] + ex * (JR + 26 * dpr), ny = jn[1] + ey * (JR + 26 * dpr);
          octx.beginPath(); octx.arc(nx, ny, 11 * dpr, 0, 2 * Math.PI); octx.fillStyle = '#f5a623'; octx.fill();
          octx.font = '700 ' + 13 * dpr + 'px -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif';
          octx.fillStyle = '#0b0b10'; octx.fillText(String(i + 1), nx, ny + 0.5 * dpr);
        });
        octx.textAlign = 'start'; octx.textBaseline = 'alphabetic';
      }
      // Where bulb p/q meets the heart: a dot, its label just inside the heart (away from the bulb).
      function rootMark(B, text, col) {
        var rt = px(B.root[0], B.root[1]), I = cardioidPoint(B.p, B.q, 0.9), ip = px(I[0], I[1]);
        var ox = ip[0] - rt[0], oy = ip[1] - rt[1], ol = Math.hypot(ox, oy) || 1;
        octx.beginPath(); octx.arc(rt[0], rt[1], 5 * dpr, 0, 2 * Math.PI);
        octx.fillStyle = col; octx.fill(); octx.lineWidth = 2 * dpr; octx.strokeStyle = '#0b0b10'; octx.stroke();
        octx.textAlign = 'center'; octx.textBaseline = 'middle';
        label(text, rt[0] + ox / ol * 20 * dpr, rt[1] + oy / ol * 20 * dpr, col);
        octx.textAlign = 'start'; octx.textBaseline = 'alphabetic';
      }
      var pk = px(pick.re, pick.im);
      if (md < 6) { octx.beginPath(); octx.arc(pk[0], pk[1], 9 * dpr, 0, 2 * Math.PI); octx.strokeStyle = '#f2f0ea'; octx.lineWidth = 2 * dpr; octx.stroke(); }
      if (md === 5) {
        var B = L.bulb;
        if (B) {
          // Where the bulb meets the heart: a dot labelled p/q (how far round). The junction: a dashed amber ring.
          var rt = px(B.root[0], B.root[1]), jn = px(B.junction[0], B.junction[1]), JR = 16 * dpr;
          octx.beginPath(); octx.arc(rt[0], rt[1], 5 * dpr, 0, 2 * Math.PI);
          octx.fillStyle = '#f2f0ea'; octx.fill(); octx.lineWidth = 2 * dpr; octx.strokeStyle = '#0b0b10'; octx.stroke();
          // p/q sits just outside the bulb, past its cardioid point (away from the bulb and the cross).
          var nu = px(B.nucleus[0], B.nucleus[1]), ox = rt[0] - nu[0], oy = rt[1] - nu[1], ol = Math.hypot(ox, oy) || 1;
          octx.textAlign = 'center'; octx.textBaseline = 'middle';
          label(B.p + '/' + B.q, rt[0] + ox / ol * 22 * dpr, rt[1] + oy / ol * 22 * dpr, '#f2f0ea');
          octx.textAlign = 'start'; octx.textBaseline = 'alphabetic';
          octx.beginPath(); octx.arc(jn[0], jn[1], JR, 0, 2 * Math.PI);
          octx.setLineDash([4 * dpr, 4 * dpr]); octx.strokeStyle = '#f5a623'; octx.lineWidth = 2 * dpr; octx.stroke(); octx.setLineDash([]);
          if (L.armsOn) numberArms(B, jn, JR);
        }
        label(L.loop > 0 ? '↻ ' + L.loop : L.escaped >= 0 ? '#' + L.escaped : '…', pk[0] + 12 * dpr, pk[1] - 12 * dpr, '#ffd27a');
      } else if (md === 6) {
        var F = L.farey;
        if (!F.j) {
          // The two neighbours: where each meets the heart, labelled p/q.
          rootMark(F.a, F.a.p + '/' + F.a.q, '#f2f0ea');
          rootMark(F.b, F.b.p + '/' + F.b.q, '#f2f0ea');
          if (F.m) {
            // The biggest between: an amber ring round the whole bulb, "?" until the loop is guessed.
            var M6 = F.m, mn = px(M6.nucleus[0], M6.nucleus[1]);
            // Clear of the bulb's own orange fringe: 1.4 bulb-radii out, on a dark under-stroke.
            octx.beginPath(); octx.arc(mn[0], mn[1], Math.max(1.4 * M6.size / u, 12 * dpr) + 6 * dpr, 0, 2 * Math.PI);
            octx.strokeStyle = 'rgba(11,11,16,.85)'; octx.lineWidth = 5 * dpr; octx.stroke();
            octx.setLineDash([6 * dpr, 4 * dpr]); octx.strokeStyle = '#f5a623'; octx.lineWidth = 2.5 * dpr; octx.stroke(); octx.setLineDash([]);
            rootMark(M6, F.guess ? M6.p + '/' + M6.q : '?', '#ffd27a');
            if (F.guess && M6.junction) {
              var j6 = px(M6.junction[0], M6.junction[1]), JR6 = 16 * dpr;
              octx.beginPath(); octx.arc(j6[0], j6[1], JR6, 0, 2 * Math.PI);
              octx.setLineDash([4 * dpr, 4 * dpr]); octx.strokeStyle = '#f5a623'; octx.lineWidth = 2 * dpr; octx.stroke(); octx.setLineDash([]);
              if (L.armsOn) numberArms(M6, j6, JR6);
            }
          }
        }
      } else if (md === 7) {
        var BB = L.bob;
        if (!BB.j) {
          // The parent: a dashed ring round its rim, its loop at its nucleus.
          var P7 = BB.parent, pn = px(P7.nucleus[0], P7.nucleus[1]);
          octx.beginPath(); octx.arc(pn[0], pn[1], P7.size / u, 0, 2 * Math.PI);
          octx.setLineDash([3 * dpr, 5 * dpr]); octx.strokeStyle = 'rgba(242,240,234,.55)'; octx.lineWidth = 1.5 * dpr; octx.stroke(); octx.setLineDash([]);
          octx.textAlign = 'center'; octx.textBaseline = 'middle';
          label(P7.p + '/' + P7.q + ' · ↻ ' + P7.q, pn[0], pn[1] + 34 * dpr, '#f2f0ea');  // below the centre cross
          // Its children: a dot where each touches the parent, labelled 1/b (how far round the parent), set just outside.
          BB.kids.forEach(function (K) {
            var rt = px(K.root[0], K.root[1]), ox = rt[0] - pn[0], oy = rt[1] - pn[1], ol = Math.hypot(ox, oy) || 1, on = BB.child && K.b === BB.child.b;
            octx.beginPath(); octx.arc(rt[0], rt[1], (on ? 5 : 4) * dpr, 0, 2 * Math.PI);
            octx.fillStyle = on ? '#ffd27a' : '#f2f0ea'; octx.fill(); octx.lineWidth = 2 * dpr; octx.strokeStyle = '#0b0b10'; octx.stroke();
            if (!BB.child) label('1/' + K.b, rt[0] + ox / ol * 22 * dpr, rt[1] + oy / ol * 22 * dpr, '#f2f0ea');
          });
          if (BB.child) {
            // The child flown to: an amber ring clear of its fringe, "?" until its loop is guessed, then ↻ q·b.
            var C7 = BB.child, cn = px(C7.nucleus[0], C7.nucleus[1]), cr = Math.max(1.4 * C7.size / u, 12 * dpr) + 6 * dpr;
            octx.beginPath(); octx.arc(cn[0], cn[1], cr, 0, 2 * Math.PI);
            octx.strokeStyle = 'rgba(11,11,16,.85)'; octx.lineWidth = 5 * dpr; octx.stroke();
            octx.setLineDash([6 * dpr, 4 * dpr]); octx.strokeStyle = '#f5a623'; octx.lineWidth = 2.5 * dpr; octx.stroke(); octx.setLineDash([]);
            var ux = cn[0] - pn[0], uy = cn[1] - pn[1], ul = Math.hypot(ux, uy) || 1;
            label(BB.guess ? '↻ ' + C7.loop : '?', cn[0] + ux / ul * (cr + 18 * dpr), cn[1] + uy / ul * (cr + 18 * dpr), '#ffd27a');
          }
          octx.textAlign = 'start'; octx.textBaseline = 'alphabetic';
        }
      } else if (md === 8 || md === 9) {
        var JB = L.jb, J8 = JB.B;
        if (!JB.j) {
          // Mandelbrot: an amber ring round the bulb picked, labelled, with its loop.
          var bn8 = px(J8.c[0], J8.c[1]), br8 = Math.max(1.4 * J8.size / u, 12 * dpr) + 6 * dpr;
          octx.beginPath(); octx.arc(bn8[0], bn8[1], br8, 0, 2 * Math.PI);
          octx.strokeStyle = 'rgba(11,11,16,.85)'; octx.lineWidth = 5 * dpr; octx.stroke();
          octx.setLineDash([6 * dpr, 4 * dpr]); octx.strokeStyle = '#f5a623'; octx.lineWidth = 2.5 * dpr; octx.stroke(); octx.setLineDash([]);
          octx.textAlign = 'center'; octx.textBaseline = 'middle';
          label(J8.p + '/' + J8.q + (J8.b ? ' ▸ 1/' + J8.b : '') + ' · ↻ ' + J8.loop, bn8[0], bn8[1] - br8 - 14 * dpr, '#ffd27a');
          octx.textAlign = 'start'; octx.textBaseline = 'alphabetic';
        } else if (JB.open) {
          // Its Julia set: the attracting loop (amber dots joined round, in hop order) and the pinches (white
          // rings); once guessed, the pieces at each pinch are numbered.
          var C8 = J8.loopPts.map(function (q) { return px(q[0], q[1]); });
          octx.beginPath();
          C8.forEach(function (q, i) { if (i) octx.lineTo(q[0], q[1]); else octx.moveTo(q[0], q[1]); });
          octx.closePath(); octx.strokeStyle = J8.b ? 'rgba(245,166,35,.3)' : 'rgba(245,166,35,.75)'; octx.lineWidth = (J8.b ? 1 : 1.5) * dpr; octx.stroke();
          C8.forEach(function (q) {
            octx.beginPath(); octx.arc(q[0], q[1], 5 * dpr, 0, 2 * Math.PI);
            octx.fillStyle = '#ffd27a'; octx.fill(); octx.lineWidth = 2 * dpr; octx.strokeStyle = '#0b0b10'; octx.stroke();
          });
          J8.pinches.forEach(function (P8) {
            var pp = px(P8.at[0], P8.at[1]), PR = 9 * dpr;
            octx.beginPath(); octx.arc(pp[0], pp[1], PR, 0, 2 * Math.PI);
            octx.strokeStyle = 'rgba(11,11,16,.85)'; octx.lineWidth = 5 * dpr; octx.stroke();
            octx.strokeStyle = '#f2f0ea'; octx.lineWidth = 2.5 * dpr; octx.stroke();
            if (JB.guess && !JB.pending) numberArms(P8, pp, PR);  // step 48: the counts come from the worker
          });
          if (md === 9 && !L.ray.pending) {
            // Rung 9 (step 48: once the worker has traced them): the q rays from far outside down onto the pinch, each labelled with its angle where it
            // comes into the picture; the ray being followed (one hop = double its angle) in amber, on top.
            var RY = L.ray, R9 = RY.R, cw = over.width, ch = over.height, order = R9.rays.map(function (r, i) { return i; });
            order.sort(function (a, b) { return (a === RY.follow) - (b === RY.follow); });
            order.forEach(function (i) {
              var me = i === RY.follow, P9 = R9.rays[i].map(function (z) { return px(z[0], z[1]); }), lab = null;
              octx.beginPath();
              P9.forEach(function (q, n) { if (n) octx.lineTo(q[0], q[1]); else octx.moveTo(q[0], q[1]); });
              octx.strokeStyle = 'rgba(11,11,16,.8)'; octx.lineWidth = (me ? 6 : 4) * dpr; octx.stroke();
              octx.strokeStyle = me ? '#f5a623' : 'rgba(242,240,234,.8)'; octx.lineWidth = (me ? 3 : 1.5) * dpr; octx.stroke();
              // Its label: where the ray crosses a ring round the pinch (clear of the picture's edges and its
              // buttons), neighbours alternating between two rings so close rays' labels do not overlap.
              var ap = px(R9.alpha[0], R9.alpha[1]), rr = (i % 2 ? 0.36 : 0.26) * Math.min(cw, ch);
              for (var n = 0; n < P9.length && !lab; n++) if (Math.hypot(P9[n][0] - ap[0], P9[n][1] - ap[1]) < rr) lab = P9[n];
              if (lab) {
                octx.textAlign = 'center'; octx.textBaseline = 'middle';
                label(R9.ks[i] + '/' + R9.N, lab[0], lab[1], me ? '#ffd27a' : '#f2f0ea');
                octx.textAlign = 'start'; octx.textBaseline = 'alphabetic';
              }
            });
          }
        }
      } else if (md === 10) {
        var WK = L.wake, W10 = WK.W;
        // Step 47: until the worker has traced the rays (WK.pending) the root alone; the wake and the rays when they land.
        if (!WK.j && WK.pending) {
          var rp10 = px(W10.root[0], W10.root[1]);
          octx.beginPath(); octx.arc(rp10[0], rp10[1], 5 * dpr, 0, 2 * Math.PI);
          octx.fillStyle = '#f2f0ea'; octx.fill(); octx.lineWidth = 2 * dpr; octx.strokeStyle = '#0b0b10'; octx.stroke();
        } else if (!WK.j) {
          // Rung 10: the wake shaded (from far out down to the root, between the two rays), the two rays (dark
          // under-stroke, amber on top), the root (white dot), each ray labelled "?" until answered, then k/N.
          var cw10 = over.width, ch10 = over.height, rt10 = px(W10.root[0], W10.root[1]);
          // Shade by dimming everything outside the wake (the picture is mostly amber: a tint would not show).
          octx.beginPath(); octx.rect(0, 0, cw10, ch10);
          W10.outline.forEach(function (c, i) { var q = px(c[0], c[1]); if (i) octx.lineTo(q[0], q[1]); else octx.moveTo(q[0], q[1]); });
          octx.closePath(); octx.fillStyle = 'rgba(11,11,16,.55)'; octx.fill('evenodd');
          W10.rays.forEach(function (r, i) {
            var P10 = r.map(function (c) { return px(c[0], c[1]); }), lab = null, rr = (i ? 0.34 : 0.26) * Math.min(cw10, ch10);
            octx.beginPath();
            P10.forEach(function (q, n) { if (n) octx.lineTo(q[0], q[1]); else octx.moveTo(q[0], q[1]); });
            octx.lineTo(rt10[0], rt10[1]);
            octx.strokeStyle = 'rgba(11,11,16,.8)'; octx.lineWidth = 6 * dpr; octx.stroke();
            octx.strokeStyle = '#f5a623'; octx.lineWidth = 3 * dpr; octx.stroke();
            // Label where the ray first comes inside a ring round the root, and inside the picture (clear of its edges).
            var mg = 30 * dpr;
            for (var n = 0; n < P10.length && !lab; n++) {
              var Q10 = P10[n];
              if (Math.hypot(Q10[0] - rt10[0], Q10[1] - rt10[1]) < rr && Q10[0] > mg && Q10[0] < cw10 - mg && Q10[1] > mg && Q10[1] < ch10 - mg) lab = Q10;
            }
            if (lab) {
              octx.textAlign = 'center'; octx.textBaseline = 'middle';
              label(WK.done ? (i ? W10.k2 : W10.k1) + '/' + W10.N : '?', lab[0], lab[1], '#ffd27a');
              octx.textAlign = 'start'; octx.textBaseline = 'alphabetic';
            }
          });
          octx.beginPath(); octx.arc(rt10[0], rt10[1], 5 * dpr, 0, 2 * Math.PI);
          octx.fillStyle = '#f2f0ea'; octx.fill(); octx.lineWidth = 2 * dpr; octx.strokeStyle = '#0b0b10'; octx.stroke();
        }
      } else if (md === 11) {
        var LK = L.land, A11 = LK.A;
        if (!LK.j) {
          // Rung 11: the ray (dark under-stroke, amber on top) from far out to where it lands (white dot), labelled
          // k/N where it comes inside a ring round that point. Once guessed: a root's component ringed, its loop
          // beside its root; a tip labelled with the rays that land there.
          var cw11 = over.width, ch11 = over.height, lp = px(A11.point[0], A11.point[1]), P11 = LK.pending ? [] : A11.ray.map(function (c) { return px(c[0], c[1]); });  // step 48: no ray until the worker's
          octx.beginPath();
          P11.forEach(function (q, n) { if (n) octx.lineTo(q[0], q[1]); else octx.moveTo(q[0], q[1]); });
          octx.lineTo(lp[0], lp[1]);
          octx.strokeStyle = 'rgba(11,11,16,.8)'; octx.lineWidth = 6 * dpr; octx.stroke();
          octx.strokeStyle = '#f5a623'; octx.lineWidth = 3 * dpr; octx.stroke();
          var mg11 = 30 * dpr, rr11 = 0.3 * Math.min(cw11, ch11), lab11 = null;
          for (var n11 = 0; n11 < P11.length && !lab11; n11++) {
            var Q11 = P11[n11];
            if (Math.hypot(Q11[0] - lp[0], Q11[1] - lp[1]) < rr11 && Q11[0] > mg11 && Q11[0] < cw11 - mg11 && Q11[1] > mg11 && Q11[1] < ch11 - mg11) lab11 = Q11;
          }
          octx.textAlign = 'center'; octx.textBaseline = 'middle';
          if (lab11) label(A11.k + '/' + A11.n, lab11[0], lab11[1], '#ffd27a');
          if (LK.guess && A11.kind === 'root') {
            var cn11 = px(A11.nucleus[0], A11.nucleus[1]), cr11 = Math.max(1.15 * A11.size / u, 12 * dpr) + 6 * dpr;
            octx.beginPath(); octx.arc(cn11[0], cn11[1], cr11, 0, 2 * Math.PI);
            octx.strokeStyle = 'rgba(11,11,16,.85)'; octx.lineWidth = 5 * dpr; octx.stroke();
            octx.setLineDash([6 * dpr, 4 * dpr]); octx.strokeStyle = '#f5a623'; octx.lineWidth = 2.5 * dpr; octx.stroke(); octx.setLineDash([]);
            var ux11 = cn11[0] - lp[0], uy11 = cn11[1] - lp[1], ul11 = Math.hypot(ux11, uy11) || 1;
            label('↻ ' + A11.loop, lp[0] - ux11 / ul11 * 24 * dpr, lp[1] - uy11 / ul11 * 24 * dpr, '#ffd27a');  // just outside, past the root
          } else if (LK.guess) {
            label(A11.rays.map(function (f) { return f[0] + '/' + f[1]; }).join(' · '), lp[0], lp[1] + 22 * dpr, '#f2f0ea');
          }
          octx.textAlign = 'start'; octx.textBaseline = 'alphabetic';
          octx.beginPath(); octx.arc(lp[0], lp[1], 5 * dpr, 0, 2 * Math.PI);
          octx.fillStyle = '#f2f0ea'; octx.fill(); octx.lineWidth = 2 * dpr; octx.strokeStyle = '#0b0b10'; octx.stroke();
        }
      } else if (md === 12) {
        var PK = L.pair, P12 = PK.P;
        if (!PK.j) {
          // Rung 12: the angle's ray (amber) landing on its root (white dot), labelled k/N; the partner's label "?"
          // until guessed. Once guessed: everything outside the wake dimmed (as rung 10), the partner's ray drawn too.
          var cw12 = over.width, ch12 = over.height, rt12 = px(P12.root[0], P12.root[1]), mg12 = 30 * dpr;
          if (PK.guess && !PK.pending) {
            octx.beginPath(); octx.rect(0, 0, cw12, ch12);
            P12.outline.forEach(function (c, i) { var q = px(c[0], c[1]); if (i) octx.lineTo(q[0], q[1]); else octx.moveTo(q[0], q[1]); });
            octx.closePath(); octx.fillStyle = 'rgba(11,11,16,.55)'; octx.fill('evenodd');
          }
          var shown12 = PK.pending ? [] : PK.guess ? [[P12.ray2, P12.k2 + '/' + P12.n2, 0.34], [P12.L.ray, P12.k + '/' + P12.n, 0.24]] : [[P12.L.ray, P12.k + '/' + P12.n, 0.24]];
          octx.textAlign = 'center'; octx.textBaseline = 'middle';
          shown12.forEach(function (s12) {
            var Q12 = s12[0].map(function (c) { return px(c[0], c[1]); }), lab12 = null, rr12 = s12[2] * Math.min(cw12, ch12);
            octx.beginPath();
            Q12.forEach(function (q, n) { if (n) octx.lineTo(q[0], q[1]); else octx.moveTo(q[0], q[1]); });
            octx.lineTo(rt12[0], rt12[1]);
            octx.strokeStyle = 'rgba(11,11,16,.8)'; octx.lineWidth = 6 * dpr; octx.stroke();
            octx.strokeStyle = '#f5a623'; octx.lineWidth = 3 * dpr; octx.stroke();
            for (var n12 = 0; n12 < Q12.length && !lab12; n12++) {
              var q12 = Q12[n12];
              if (Math.hypot(q12[0] - rt12[0], q12[1] - rt12[1]) < rr12 && q12[0] > mg12 && q12[0] < cw12 - mg12 && q12[1] > mg12 && q12[1] < ch12 - mg12) lab12 = q12;
            }
            if (lab12) label(s12[1], lab12[0], lab12[1], '#ffd27a');
          });
          if (!PK.guess) label('+ ?', rt12[0], rt12[1] - 22 * dpr, '#f2f0ea');
          octx.textAlign = 'start'; octx.textBaseline = 'alphabetic';
          octx.beginPath(); octx.arc(rt12[0], rt12[1], 5 * dpr, 0, 2 * Math.PI);
          octx.fillStyle = '#f2f0ea'; octx.fill(); octx.lineWidth = 2 * dpr; octx.strokeStyle = '#0b0b10'; octx.stroke();
        }
      } else if (md === 13) {
        var CK = L.copy, X13 = CK.X;
        if (!CK.j && X13) {
          // Rung 13: outside the copy's wake dimmed (rung 12's outline), its two rays (light, thin) on its cusp, labelled
          // with their angles; the tuned ray (amber) landing on its root (white dot), labelled with its angle; once
          // guessed, the component it lands on ringed, its loop beside its root.
          var C13 = X13.C, cw13 = over.width, ch13 = over.height, mg13 = 30 * dpr, cusp = px(C13.root[0], C13.root[1]), rt13 = px(X13.R.point[0], X13.R.point[1]);
          octx.beginPath(); octx.rect(0, 0, cw13, ch13);
          C13.outline.forEach(function (c, i) { var q = px(c[0], c[1]); if (i) octx.lineTo(q[0], q[1]); else octx.moveTo(q[0], q[1]); });
          octx.closePath(); octx.fillStyle = 'rgba(11,11,16,.55)'; octx.fill('evenodd');
          var rayLine = function (R13, end, col, w, txt, ring) {
            var Q = R13.map(function (c) { return px(c[0], c[1]); }), lab = null, rr = ring * Math.min(cw13, ch13);
            octx.beginPath();
            Q.forEach(function (q, n) { if (n) octx.lineTo(q[0], q[1]); else octx.moveTo(q[0], q[1]); });
            octx.lineTo(end[0], end[1]);
            octx.strokeStyle = 'rgba(11,11,16,.8)'; octx.lineWidth = (w + 3) * dpr; octx.stroke();
            octx.strokeStyle = col; octx.lineWidth = w * dpr; octx.stroke();
            for (var n = 0; n < Q.length && !lab; n++) {
              var q = Q[n];
              if (Math.hypot(q[0] - end[0], q[1] - end[1]) < rr && q[0] > mg13 && q[0] < cw13 - mg13 && q[1] > mg13 && q[1] < ch13 - mg13) lab = q;
            }
            if (lab) label(txt, lab[0], lab[1], col);
          };
          octx.textAlign = 'center'; octx.textBaseline = 'middle';
          rayLine(C13.rays[0], cusp, '#f2f0ea', 1.5, C13.lo.join('/'), 0.42);
          rayLine(C13.rays[1], cusp, '#f2f0ea', 1.5, C13.hi.join('/'), 0.48);
          rayLine(X13.ray, rt13, '#f5a623', 3, X13.T.k + '/' + X13.T.n, 0.3);
          if (CK.guess) {
            var cn13 = px(X13.R.nucleus[0], X13.R.nucleus[1]), cr13 = Math.max(1.15 * X13.R.size / u, 12 * dpr) + 6 * dpr;
            octx.beginPath(); octx.arc(cn13[0], cn13[1], cr13, 0, 2 * Math.PI);
            octx.strokeStyle = 'rgba(11,11,16,.85)'; octx.lineWidth = 5 * dpr; octx.stroke();
            octx.setLineDash([6 * dpr, 4 * dpr]); octx.strokeStyle = '#f5a623'; octx.lineWidth = 2.5 * dpr; octx.stroke(); octx.setLineDash([]);
            var ux13 = cn13[0] - rt13[0], uy13 = cn13[1] - rt13[1], ul13 = Math.hypot(ux13, uy13) || 1;
            label('↻ ' + X13.loop, rt13[0] - ux13 / ul13 * 24 * dpr, rt13[1] - uy13 / ul13 * 24 * dpr, '#ffd27a');
          } else label('↻ ?', rt13[0], rt13[1] - 22 * dpr, '#f2f0ea');
          octx.textAlign = 'start'; octx.textBaseline = 'alphabetic';
          [cusp, rt13].forEach(function (d) {
            octx.beginPath(); octx.arc(d[0], d[1], 5 * dpr, 0, 2 * Math.PI);
            octx.fillStyle = '#f2f0ea'; octx.fill(); octx.lineWidth = 2 * dpr; octx.strokeStyle = '#0b0b10'; octx.stroke();
          });
        }
      } else if (md === 14) {
        var TK = L.tip, X14 = TK.X;
        if (!TK.j && X14) {
          // Rung 14: outside the copy's wake dimmed (rung 12's outline), its two rays (light, thin) on its cusp, labelled;
          // the tuned ray (amber) landing on the copy's tip (white dot), labelled with its angle; once guessed, the hops
          // before c goes round and its loop beside the tip.
          var C14 = X14.C, cw14 = over.width, ch14 = over.height, mg14 = 30 * dpr, cusp14 = px(C14.root[0], C14.root[1]), tp14 = px(X14.point[0], X14.point[1]);
          octx.beginPath(); octx.rect(0, 0, cw14, ch14);
          C14.outline.forEach(function (c, i) { var q = px(c[0], c[1]); if (i) octx.lineTo(q[0], q[1]); else octx.moveTo(q[0], q[1]); });
          octx.closePath(); octx.fillStyle = 'rgba(11,11,16,.55)'; octx.fill('evenodd');
          var rayLine14 = function (R14, end, col, w, txt, ring) {
            var Q = R14.map(function (c) { return px(c[0], c[1]); }), lab = null, rr = ring * Math.min(cw14, ch14);
            octx.beginPath();
            Q.forEach(function (q, n) { if (n) octx.lineTo(q[0], q[1]); else octx.moveTo(q[0], q[1]); });
            octx.lineTo(end[0], end[1]);
            octx.strokeStyle = 'rgba(11,11,16,.8)'; octx.lineWidth = (w + 3) * dpr; octx.stroke();
            octx.strokeStyle = col; octx.lineWidth = w * dpr; octx.stroke();
            for (var n = 0; n < Q.length && !lab; n++) {
              var q = Q[n];
              if (Math.hypot(q[0] - end[0], q[1] - end[1]) < rr && q[0] > mg14 && q[0] < cw14 - mg14 && q[1] > mg14 && q[1] < ch14 - mg14) lab = q;
            }
            if (lab) label(txt, lab[0], lab[1], col);
          };
          octx.textAlign = 'center'; octx.textBaseline = 'middle';
          rayLine14(C14.rays[0], cusp14, '#f2f0ea', 1.5, C14.lo.join('/'), 0.42);
          rayLine14(C14.rays[1], cusp14, '#f2f0ea', 1.5, C14.hi.join('/'), 0.48);
          rayLine14(X14.ray, tp14, '#f5a623', 3, X14.T.k + '/' + X14.T.n, 0.3);
          if (TK.guess) label(X14.hops + ' → ↻ ' + X14.loop, tp14[0], tp14[1] + 24 * dpr, '#ffd27a');
          else label('? → ↻', tp14[0], tp14[1] + 24 * dpr, '#f2f0ea');
          octx.textAlign = 'start'; octx.textBaseline = 'alphabetic';
          [cusp14, tp14].forEach(function (d) {
            octx.beginPath(); octx.arc(d[0], d[1], 5 * dpr, 0, 2 * Math.PI);
            octx.fillStyle = '#f2f0ea'; octx.fill(); octx.lineWidth = 2 * dpr; octx.strokeStyle = '#0b0b10'; octx.stroke();
          });
        }
      } else if (md === 15) {
        var FK = L.fork, X15 = FK.X;
        if (!FK.j && X15) {
          // Rung 15: outside the copy's wake dimmed (rung 12's outline), its two rays (light, thin) on its cusp; the fork
          // (white dot) with "? rays" until guessed; then every tuned ray (amber) landing on it, numbered 1, 2, … in
          // their order round the circle (smallest angle first), and the count beside the fork.
          var C15 = X15.C, cw15 = over.width, ch15 = over.height, mg15 = 30 * dpr, cusp15 = px(C15.root[0], C15.root[1]), fp15 = px(X15.point[0], X15.point[1]);
          octx.beginPath(); octx.rect(0, 0, cw15, ch15);
          C15.outline.forEach(function (c, i) { var q = px(c[0], c[1]); if (i) octx.lineTo(q[0], q[1]); else octx.moveTo(q[0], q[1]); });
          octx.closePath(); octx.fillStyle = 'rgba(11,11,16,.55)'; octx.fill('evenodd');
          var rayLine15 = function (R15, end, col, w, txt, ring) {
            var Q = R15.map(function (c) { return px(c[0], c[1]); }), lab = null, rr = ring * Math.min(cw15, ch15);
            octx.beginPath();
            Q.forEach(function (q, n) { if (n) octx.lineTo(q[0], q[1]); else octx.moveTo(q[0], q[1]); });
            octx.lineTo(end[0], end[1]);
            octx.strokeStyle = 'rgba(11,11,16,.8)'; octx.lineWidth = (w + 3) * dpr; octx.stroke();
            octx.strokeStyle = col; octx.lineWidth = w * dpr; octx.stroke();
            for (var n = 0; n < Q.length && !lab; n++) {
              var q = Q[n];
              if (Math.hypot(q[0] - end[0], q[1] - end[1]) < rr && q[0] > mg15 && q[0] < cw15 - mg15 && q[1] > mg15 && q[1] < ch15 - mg15) lab = q;
            }
            if (lab && txt) label(txt, lab[0], lab[1], col);
          };
          octx.textAlign = 'center'; octx.textBaseline = 'middle';
          rayLine15(C15.rays[0], cusp15, '#f2f0ea', 1.5, C15.lo.join('/'), 0.42);
          rayLine15(C15.rays[1], cusp15, '#f2f0ea', 1.5, C15.hi.join('/'), 0.48);
          if (FK.guess) {
            X15.rays.forEach(function (r, i) { rayLine15(r, fp15, '#f5a623', 2.5, String(i + 1), 0.1 + 0.06 * i); });
            label(X15.count + ' →•', fp15[0], fp15[1] + 24 * dpr, '#ffd27a');
          } else label('? →•', fp15[0], fp15[1] + 24 * dpr, '#f2f0ea');
          octx.textAlign = 'start'; octx.textBaseline = 'alphabetic';
          [cusp15, fp15].forEach(function (d) {
            octx.beginPath(); octx.arc(d[0], d[1], 5 * dpr, 0, 2 * Math.PI);
            octx.fillStyle = '#f2f0ea'; octx.fill(); octx.lineWidth = 2 * dpr; octx.strokeStyle = '#0b0b10'; octx.stroke();
          });
        }
      } else if (md === 16 || md === 17) {
        // Rung 16: round the copy's fork and the big set's junction (whichever is on screen), the circle the walk takes
        // (dashed amber) and the fork's rays coming in (thin amber) to its point (white dot), "?" until guessed; then
        // every crossing of the walk (small light dots), the rays' cuts (amber ticks) and each arm numbered 1, 2, …
        // counter-clockwise (rung 5's numberArms), with the count beside the point. Rung 17 draws the same round z = c
        // in the Julia set (its dynamic rays), and round c in the Mandelbrot set (rung 16's parameter rays).
        var cw16 = over.width, ch16 = over.height;
        var ring16 = function (A, shown) {
          var c = px(A.point[0], A.point[1]), R = A.r / u;
          if (c[0] < -R || c[0] > cw16 + R || c[1] < -R || c[1] > ch16 + R || R < 8 * dpr) return;
          A.rays.forEach(function (ry) {
            // Only the ray's last stretch in from just off screen (far-out points would be ~1e11 px away at this zoom).
            var far = 4 * Math.max(cw16, ch16) * u, s0 = 0;
            for (var n0 = ry.length - 1; n0 >= 0; n0--) if (Math.hypot(ry[n0][0] - A.point[0], ry[n0][1] - A.point[1]) > far) { s0 = n0; break; }
            octx.beginPath();
            ry.slice(s0).forEach(function (z, n) { var q = px(z[0], z[1]); if (n) octx.lineTo(q[0], q[1]); else octx.moveTo(q[0], q[1]); });
            octx.lineTo(c[0], c[1]);
            octx.strokeStyle = 'rgba(11,11,16,.8)'; octx.lineWidth = 4.5 * dpr; octx.stroke();
            octx.strokeStyle = '#f5a623'; octx.lineWidth = 1.5 * dpr; octx.stroke();
          });
          octx.beginPath(); octx.arc(c[0], c[1], R, 0, 2 * Math.PI);
          octx.setLineDash([5 * dpr, 5 * dpr]); octx.strokeStyle = '#f5a623'; octx.lineWidth = 2 * dpr; octx.stroke(); octx.setLineDash([]);
          octx.textAlign = 'center'; octx.textBaseline = 'middle';
          if (shown) {
            // Screen y points down: a complex-plane angle a sits at (cos a, −sin a).
            A.walk.angles.forEach(function (a) {
              octx.beginPath(); octx.arc(c[0] + R * Math.cos(a), c[1] - R * Math.sin(a), 3.5 * dpr, 0, 2 * Math.PI);
              octx.fillStyle = '#f2f0ea'; octx.fill(); octx.lineWidth = 1.5 * dpr; octx.strokeStyle = '#0b0b10'; octx.stroke();
            });
            A.cuts.forEach(function (a) {
              var ex = Math.cos(a), ey = -Math.sin(a);
              octx.beginPath(); octx.moveTo(c[0] + ex * (R - 9 * dpr), c[1] + ey * (R - 9 * dpr)); octx.lineTo(c[0] + ex * (R + 9 * dpr), c[1] + ey * (R + 9 * dpr));
              octx.strokeStyle = '#0b0b10'; octx.lineWidth = 5 * dpr; octx.stroke();
              octx.strokeStyle = '#f5a623'; octx.lineWidth = 3 * dpr; octx.stroke();
            });
            numberArms({ angles: A.arms.map(function (m) { return m.dir; }) }, c, R);
            octx.textAlign = 'center'; octx.textBaseline = 'middle';
            starLabel(String(A.n), c[0], c[1] + 20 * dpr, '#ffd27a');
          } else starLabel('?', c[0], c[1] + 20 * dpr, '#f2f0ea');
          octx.textAlign = 'start'; octx.textBaseline = 'alphabetic';
          octx.beginPath(); octx.arc(c[0], c[1], 5 * dpr, 0, 2 * Math.PI);
          octx.fillStyle = '#f2f0ea'; octx.fill(); octx.lineWidth = 2 * dpr; octx.strokeStyle = '#0b0b10'; octx.stroke();
        };
        if (md === 16) {
          var AM = L.arms;
          if (!AM.j && AM.A) {
            ring16(AM.A, !!AM.guess);
            if (AM.big) ring16(AM.big, !!AM.guess);
          }
        } else {
          var TW = L.twin;
          if (TW.side === 'julia' && TW.J) ring16(TW.J, !!TW.guess);
          else if (TW.side === 'mandel' && TW.A) ring16(TW.A, !!TW.guess);
        }
      } else if (md === 18) {
        // Rung 18: round the copy's fork, the circle of the depth on show (dashed amber), the rays of the picture on
        // show (the Mandelbrot set's, or the Julia set's carried through λ just as its picture is painted), then the
        // cuts: the Mandelbrot set's (amber ticks, outside the circle) and the Julia set's carried through λ (white
        // ticks, inside): apart by the turn until it is guessed, then on top of each other.
        var TS = L.turn, S18 = TS.S;
        if (S18 && TS.side !== 'other') {
          var D18 = S18.depths[TS.depth], P18 = S18.point, c18 = px(P18[0], P18[1]), R18 = D18.r / u, cw18 = over.width, ch18 = over.height;
          var lam18 = TS.guess !== null ? S18.lam : [S18.stretch, 0], tn18 = TS.guess !== null ? S18.turn : 0;
          var rays18 = TS.side === 'julia' ? S18.J.rays.map(function (ry) { return ry.map(function (z) { return turnFwd(P18, lam18, z); }); }) : S18.A.rays;
          var far18 = 4 * Math.max(cw18, ch18) * u;
          rays18.forEach(function (ry) {
            var s0 = 0;
            for (var n0 = ry.length - 1; n0 >= 0; n0--) if (Math.hypot(ry[n0][0] - P18[0], ry[n0][1] - P18[1]) > far18) { s0 = n0; break; }
            octx.beginPath();
            ry.slice(s0).forEach(function (z, n) { var q = px(z[0], z[1]); if (n) octx.lineTo(q[0], q[1]); else octx.moveTo(q[0], q[1]); });
            octx.lineTo(c18[0], c18[1]);
            octx.strokeStyle = 'rgba(11,11,16,.8)'; octx.lineWidth = 4.5 * dpr; octx.stroke();
            octx.strokeStyle = TS.side === 'julia' ? '#f2f0ea' : '#f5a623'; octx.lineWidth = 1.5 * dpr; octx.stroke();
          });
          octx.beginPath(); octx.arc(c18[0], c18[1], R18, 0, 2 * Math.PI);
          octx.strokeStyle = 'rgba(11,11,16,.55)'; octx.lineWidth = 4 * dpr; octx.stroke();  // reads on bright orange too
          octx.setLineDash([5 * dpr, 5 * dpr]); octx.strokeStyle = '#f5a623'; octx.lineWidth = 2 * dpr; octx.stroke(); octx.setLineDash([]);
          var tick18 = function (a, r0, r1, col) {
            var ex = Math.cos(a), ey = -Math.sin(a);  // screen y points down
            octx.beginPath(); octx.moveTo(c18[0] + ex * r0, c18[1] + ey * r0); octx.lineTo(c18[0] + ex * r1, c18[1] + ey * r1);
            octx.strokeStyle = '#0b0b10'; octx.lineWidth = 5 * dpr; octx.stroke();
            octx.strokeStyle = col; octx.lineWidth = 3 * dpr; octx.stroke();
          };
          D18.mcuts.forEach(function (a) { tick18(a, R18, R18 + 14 * dpr, '#f5a623'); });
          D18.jcuts.forEach(function (a) { tick18(a + tn18, R18 - 14 * dpr, R18, '#f2f0ea'); });
          octx.beginPath(); octx.arc(c18[0], c18[1], 5 * dpr, 0, 2 * Math.PI);
          octx.fillStyle = '#f2f0ea'; octx.fill(); octx.lineWidth = 2 * dpr; octx.strokeStyle = '#0b0b10'; octx.stroke();
        }
      } else if (md === 19) {
        // Rung 19: round the copy's fork, the circle of the zoom on show (dashed amber, the same size on screen at
        // every zoom), the rays of the picture on show, turned just as it is painted (k · arg ρ), then the cuts: the
        // picture one ρ-zoom before (amber ticks, outside the circle) and this one (white ticks, inside), both as
        // painted. At zoom ρ⁰ only the amber ticks: nothing to compare yet.
        var WG = L.wiggle, W19 = WG.W;
        if (W19 && WG.side !== 'other' && WG.k >= 0) {
          var k19 = WG.k, Z19 = W19.zooms[k19], P19 = W19.point, c19 = px(P19[0], P19[1]), R19 = Z19.r / u, cw19 = over.width, ch19 = over.height;
          var jul19 = WG.side === 'julia', l19 = wiggleLam(W19, k19) || [1, 0], far19 = 4 * Math.max(cw19, ch19) * u;
          (jul19 ? W19.S.J.rays : W19.S.A.rays).forEach(function (ry) {
            var s0 = 0;
            for (var n0 = ry.length - 1; n0 >= 0; n0--) if (Math.hypot(ry[n0][0] - P19[0], ry[n0][1] - P19[1]) > far19) { s0 = n0; break; }
            octx.beginPath();
            ry.slice(s0).forEach(function (z, n) { var t = turnFwd(P19, l19, z), q = px(t[0], t[1]); if (n) octx.lineTo(q[0], q[1]); else octx.moveTo(q[0], q[1]); });
            octx.lineTo(c19[0], c19[1]);
            octx.strokeStyle = 'rgba(11,11,16,.8)'; octx.lineWidth = 4.5 * dpr; octx.stroke();
            octx.strokeStyle = jul19 ? '#f2f0ea' : '#f5a623'; octx.lineWidth = 1.5 * dpr; octx.stroke();
          });
          octx.beginPath(); octx.arc(c19[0], c19[1], R19, 0, 2 * Math.PI);
          octx.strokeStyle = 'rgba(11,11,16,.55)'; octx.lineWidth = 4 * dpr; octx.stroke();
          octx.setLineDash([5 * dpr, 5 * dpr]); octx.strokeStyle = '#f5a623'; octx.lineWidth = 2 * dpr; octx.stroke(); octx.setLineDash([]);
          var tick19 = function (a, r0, r1, col) {
            var ex = Math.cos(a), ey = -Math.sin(a);  // screen y points down
            octx.beginPath(); octx.moveTo(c19[0] + ex * r0, c19[1] + ey * r0); octx.lineTo(c19[0] + ex * r1, c19[1] + ey * r1);
            octx.strokeStyle = '#0b0b10'; octx.lineWidth = 5 * dpr; octx.stroke();
            octx.strokeStyle = col; octx.lineWidth = 3 * dpr; octx.stroke();
          };
          var cuts19 = function (Z) { return jul19 ? Z.jcuts : Z.mcuts; };
          var before19 = k19 ? W19.zooms[k19 - 1] : Z19;
          cuts19(before19).forEach(function (a) { tick19(a + before19.k * W19.turn, R19, R19 + 14 * dpr, '#f5a623'); });
          if (k19) cuts19(Z19).forEach(function (a) { tick19(a + k19 * W19.turn, R19 - 14 * dpr, R19, '#f2f0ea'); });
          octx.beginPath(); octx.arc(c19[0], c19[1], 5 * dpr, 0, 2 * Math.PI);
          octx.fillStyle = '#f2f0ea'; octx.fill(); octx.lineWidth = 2 * dpr; octx.strokeStyle = '#0b0b10'; octx.stroke();
        }
      } else if (md >= 20 && md <= 39) {
        // Rung 20: round the copy's fork, the decade's circle r (dashed amber) and the circle |ρ| times smaller (dashed
        // white), the Mandelbrot set's rays (amber). Once guessed, the cuts on the big circle: amber where the rays cut
        // r, white where they cut r / |ρ|, turned by arg ρ: the gap between them is the wiggle at this size.
        var RT = md === 39 ? L.wboth : md === 38 ? L.wlimit : md === 37 ? L.wruler : md === 36 ? L.weps : md === 35 ? L.weta : md === 34 ? L.wfourth : md === 33 ? L.wsolved : md === 32 ? L.wfiner : md === 31 ? L.wcurve : md === 30 ? L.wsign : md === 29 ? L.wleave : md === 28 ? L.wfine : md === 27 ? L.wwhole : md === 26 ? L.wpast : md === 25 ? L.wthird : md === 24 ? L.wreach : md === 23 ? L.wsecond : md === 22 ? L.wstart : md === 21 ? L.wlog : L.rate, R20 = RT.R;  // rungs 21..23 draw rung 20's circles, its ticks shown at once; rungs 24, 25 rung 24's circles
        if (R20 && RT.d >= 0) {
          var D20 = md >= 24 ? RT.circle : R20.decades[RT.d], P20 = R20.point, c20 = px(P20[0], P20[1]), R20o = D20.r / u, R20i = R20o / R20.size, far20 = 4 * Math.max(over.width, over.height) * u;
          var draw20 = function (x, y, n) { var q = px(x, y); if (n) octx.lineTo(q[0], q[1]); else octx.moveTo(q[0], q[1]); };
          R20.mrays.forEach(function (ry) {
            octx.beginPath();
            rayTrace(ry, P20, far20, draw20);
            octx.lineTo(c20[0], c20[1]);
            octx.strokeStyle = 'rgba(11,11,16,.8)'; octx.lineWidth = 4.5 * dpr; octx.stroke();
            octx.strokeStyle = '#f5a623'; octx.lineWidth = 1.5 * dpr; octx.stroke();
          });
          // Rung 22, once guessed: the predicted rays (J_c through λ, bent and drifted: dashed white) over the measured ones.
          // Rung 23, once guessed: rung 22's first order (dotted grey) and the second order (dashed white). Rung 25: the
          // second order (dotted grey) and the third order (dashed white). Rung 30: the solved rays (dotted grey) and the same
          // rays moved by the signed dropped terms δ̃ (dashed white); rung 31 the same; rung 32 the same on the finer rays; rung 33 the rays solved with δ inside; rung 34 rung 33's rays (dotted grey) and δ to fourth order (dashed white); rung 35 rung 34's rays (dotted grey) and the η side whole (dashed white); rung 36 rung 35's rays (dotted grey) and both sides whole (dashed white); rung 37 rung 36's rays (dotted grey) and the Mandelbrot rays traced 32 points a level (dashed white); rung 38 rung 36's rays (dotted grey) and the Mandelbrot rays traced 64 points a level (dashed white).
          var pred20 = RT.guess === null ? [] : md === 22 ? [[RT.G.rays.bend, [6, 4], '#f2f0ea']] : md === 39 ? [[RT.Q.rays16, [2, 4], '#9a97a3'], [RT.Q.rays64, [6, 4], '#f2f0ea']] : md === 38 ? [[RT.Q.Ep.rays, [2, 4], '#9a97a3'], [RT.Q.rays64, [6, 4], '#f2f0ea']] : md === 37 ? [[RT.Q.Ep.rays, [2, 4], '#9a97a3'], [RT.Q.rays32, [6, 4], '#f2f0ea']] : md === 36 ? [[RT.Et.rays, [2, 4], '#9a97a3'], [RT.Q.rays, [6, 4], '#f2f0ea']] : md === 35 ? [[RT.Fo.rays, [2, 4], '#9a97a3'], [RT.Q.rays, [6, 4], '#f2f0ea']] : md === 34 ? [[RT.Sv.rays, [2, 4], '#9a97a3'], [RT.Q.rays, [6, 4], '#f2f0ea']] : md === 33 ? [[RT.Fr.rays, [2, 4], '#9a97a3'], [RT.Q.rays, [6, 4], '#f2f0ea']] : md === 32 ? [[RT.Q.rays, [2, 4], '#9a97a3'], [RT.Q.moved, [6, 4], '#f2f0ea']] : md === 30 || md === 31 ? [[RT.G.rays, [2, 4], '#9a97a3'], [RT.G.moved, [6, 4], '#f2f0ea']] : md === 29 ? [[RT.T.rays.solved, [2, 4], '#9a97a3'], [RT.F.rays, [6, 4], '#f2f0ea']] : md === 28 ? [[RT.F.rays, [6, 4], '#f2f0ea']] : md === 27 ? [[RT.T.rays.solved, [2, 4], '#9a97a3'], [RT.W.rays.whole, [6, 4], '#f2f0ea']] : md === 26 ? [[RT.T.rays.cross3, [2, 4], '#9a97a3'], [RT.T.rays.solved, [6, 4], '#f2f0ea']] : md === 25 ? [[RT.S.rays.cross, [2, 4], '#9a97a3'], [RT.T.rays.cross3, [6, 4], '#f2f0ea']] : md >= 23 ? [[RT.S.rays.first, [2, 4], '#9a97a3'], [RT.S.rays.cross, [6, 4], '#f2f0ea']] : [];
          pred20.forEach(function (pr) { pr[0].forEach(function (ry) {
            octx.beginPath();
            rayTrace(ry, P20, far20, draw20);
            octx.setLineDash([pr[1][0] * dpr, pr[1][1] * dpr]); octx.strokeStyle = pr[2]; octx.lineWidth = 1.5 * dpr; octx.stroke(); octx.setLineDash([]);
          }); });
          [[R20o, '#f5a623'], [R20i, '#f2f0ea']].forEach(function (cr) {
            octx.beginPath(); octx.arc(c20[0], c20[1], cr[0], 0, 2 * Math.PI);
            octx.strokeStyle = 'rgba(11,11,16,.55)'; octx.lineWidth = 4 * dpr; octx.stroke();
            octx.setLineDash([5 * dpr, 5 * dpr]); octx.strokeStyle = cr[1]; octx.lineWidth = 2 * dpr; octx.stroke(); octx.setLineDash([]);
          });
          if (RT.guess !== null || md >= 21) {
            var tick20 = function (a, r0, r1, col) {
              var ex = Math.cos(a), ey = -Math.sin(a);  // screen y points down
              octx.beginPath(); octx.moveTo(c20[0] + ex * r0, c20[1] + ey * r0); octx.lineTo(c20[0] + ex * r1, c20[1] + ey * r1);
              octx.strokeStyle = '#0b0b10'; octx.lineWidth = 5 * dpr; octx.stroke();
              octx.strokeStyle = col; octx.lineWidth = 3 * dpr; octx.stroke();
            };
            D20.mcuts.forEach(function (a) { if (a !== null) tick20(a, R20o, R20o + 14 * dpr, '#f5a623'); });
            D20.mcuts2.forEach(function (a) { if (a !== null) tick20(a + R20.turn, R20o - 14 * dpr, R20o, '#f2f0ea'); });
          }
          octx.beginPath(); octx.arc(c20[0], c20[1], 5 * dpr, 0, 2 * Math.PI);
          octx.fillStyle = '#f2f0ea'; octx.fill(); octx.lineWidth = 2 * dpr; octx.strokeStyle = '#0b0b10'; octx.stroke();
        }
      } else if (md === 4) {
        // The way in (faint), then the loop it settles into: amber dots joined round, numbered by hop order.
        var A = L.approach.map(function (q) { return px(q[0], q[1]); });
        octx.beginPath();
        A.forEach(function (q, i) { if (i) octx.lineTo(q[0], q[1]); else octx.moveTo(q[0], q[1]); });
        octx.strokeStyle = 'rgba(242,240,234,.22)'; octx.lineWidth = 1 * dpr; octx.stroke();
        var C = L.cycle.map(function (q) { return px(q[0], q[1]); });
        if (C.length > 1) {
          octx.beginPath();
          C.forEach(function (q, i) { if (i) octx.lineTo(q[0], q[1]); else octx.moveTo(q[0], q[1]); });
          octx.closePath(); octx.strokeStyle = '#f5a623'; octx.lineWidth = 2 * dpr; octx.stroke();
        }
        C.forEach(function (q) {
          octx.beginPath(); octx.arc(q[0], q[1], 5 * dpr, 0, 2 * Math.PI);
          octx.fillStyle = '#ffd27a'; octx.fill(); octx.lineWidth = 2 * dpr; octx.strokeStyle = '#0b0b10'; octx.stroke();
        });
        octx.beginPath(); octx.arc(pk[0], pk[1], 6 * dpr, 0, 2 * Math.PI);
        octx.fillStyle = 'rgb(' + L.rgb.join(',') + ')'; octx.fill();
        label(L.loop > 0 ? '↻ ' + L.loop : L.escaped >= 0 ? '#' + L.escaped : '…', pk[0] + 12 * dpr, pk[1] - 12 * dpr, '#ffd27a');
      } else if (md === 3) {
        // The orbit up to the hop that decides the colour (faint), then the picked point in its own band.
        var n3 = L.band >= 0 ? Math.min(L.band, MAX_HOPS) : Math.min(L.maxK, 60);
        var Q = orbit(L.z0[0], L.z0[1], L.c[0], L.c[1], n3).pts.map(function (q) { return px(q[0], q[1]); });
        octx.beginPath();
        Q.forEach(function (q, i) { if (i) octx.lineTo(q[0], q[1]); else octx.moveTo(q[0], q[1]); });
        octx.strokeStyle = 'rgba(242,240,234,.3)'; octx.lineWidth = 1 * dpr; octx.stroke();
        octx.beginPath(); octx.arc(pk[0], pk[1], 6 * dpr, 0, 2 * Math.PI);
        octx.fillStyle = 'rgb(' + L.rgb.join(',') + ')'; octx.fill();
        label(L.band >= 0 ? '#' + L.band : '∞', pk[0] + 12 * dpr, pk[1] - 12 * dpr, '#ffd27a');
      } else if (md === 1) {
        var P = L.pts.map(function (q) { return px(q[0], q[1]); });
        octx.beginPath();
        P.forEach(function (q, i) { if (i) octx.lineTo(q[0], q[1]); else octx.moveTo(q[0], q[1]); });
        octx.strokeStyle = 'rgba(242,240,234,.45)'; octx.lineWidth = 1.5 * dpr; octx.stroke();
        P.forEach(function (q, i) {
          var last = i === P.length - 1, out = i === L.escaped;
          octx.beginPath(); octx.arc(q[0], q[1], (last ? 6 : 3.5) * dpr, 0, 2 * Math.PI);
          if (out) { octx.strokeStyle = '#f2f0ea'; octx.lineWidth = 2.5 * dpr; octx.stroke(); }
          else { octx.fillStyle = last ? '#ffd27a' : '#f5a623'; octx.fill(); }
        });
        var e = P[P.length - 1];
        label('z' + subs(L.k), e[0] + 10 * dpr, e[1] - 10 * dpr, '#ffd27a');
      } else {
        var z = px(L.pts[L.k][0], L.pts[L.k][1]), z2 = px(L.spin.sx, L.spin.sy), nx = px(L.next[0], L.next[1]), R = 26 * dpr;
        // The two angles, measured from the positive real axis (screen y points down: angles turn the other way).
        octx.beginPath(); octx.moveTo(o[0], o[1]); octx.lineTo(o[0] + 2.2 * R, o[1]);
        octx.strokeStyle = 'rgba(242,240,234,.35)'; octx.lineWidth = 1 * dpr; octx.stroke();
        octx.beginPath(); octx.arc(o[0], o[1], R, 0, -L.spin.a * Math.PI / 180, true); octx.strokeStyle = '#f2f0ea'; octx.lineWidth = 2 * dpr; octx.stroke();
        octx.beginPath(); octx.arc(o[0], o[1], 1.5 * R, 0, -L.spin.a2 * Math.PI / 180, true); octx.strokeStyle = '#f5a623'; octx.stroke();
        arrow(o[0], o[1], z[0], z[1], '#f2f0ea');
        arrow(o[0], o[1], z2[0], z2[1], '#f5a623');
        arrow(z2[0], z2[1], nx[0], nx[1], '#ffd27a', true);
        label('z', z[0] + 8 * dpr, z[1] - 8 * dpr, '#f2f0ea');
        label('z²', z2[0] + 8 * dpr, z2[1] - 8 * dpr, '#f5a623');
        label('z² + c', nx[0] + 8 * dpr, nx[1] + 16 * dpr, '#ffd27a');
      }
    }
    function ladderChanged() { drawOver(); onLadder(md ? ladderState() : { md: 0 }); }
    // Step 78: a guess on rungs 38 and 39 drew the picture inside the click: the overlay strokes every 64-a-level ray dashed
    // (rung 38: 24.5 of the click's 32 ms at 4x, rung 39 14.3 of 18), and the frame after the click waited on it. guessChanged
    // writes the panel now and queues the overlay in a task of its own once the frame has painted (afterPaint: the frame's rAF,
    // then a timer), so neither the click nor its frame holds it. Queued once; a drawOver in between is that draw (overLater).
    var overLater = false;
    function drawOverLater() { if (overLater) return; overLater = true; afterPaint(function () { if (overLater) drawOver(); }); }
    function guessChanged() { drawOverLater(); onLadder(md ? ladderState() : { md: 0 }); }

    function size(boot) {
      var r = canvas.getBoundingClientRect();
      W = Math.max(1, r.width); H = Math.max(1, r.height);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      if (over) { over.width = canvas.width; over.height = canvas.height; }
      shotView = null;
      render();
      if (boot !== true) drawOver();  // step 53: at boot the ladder's first panel task draws it (ladderChanged); a resize event is not true
    }

    // Instant feedback: redraw the last picture moved/scaled to the current view.
    function preview() {
      ctx.fillStyle = 'rgb(' + INSIDE.join(',') + ')';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      if (!shotView) return;
      var tl = complexToPx(view, shotView.re0, shotView.im0, W, H);
      var br = complexToPx(view, shotView.re1, shotView.im1, W, H);
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(shot, tl.px * dpr, tl.py * dpr, (br.px - tl.px) * dpr, (br.py - tl.py) * dpr);
    }

    // Progressive render: a coarse pass (8 px blocks) then full resolution, a few rows per frame.
    // Step 74: the full-resolution pass writes into one strip of STRIP rows (cw × STRIP × 4 bytes, ~100 KB at 390 px, 2×),
    // made when that pass starts and reused down the picture; each frame puts only the strip's rows drawn so far. Before, one
    // ImageData the size of the whole canvas (2.5 MB) was made before the coarse pass (which never uses it), held by the
    // pending frame's closure for the whole render, and every frame re-put every row drawn since the pass began.
    var STRIP = 32;
    var SPAN = 32;  // step 82: the pixels drawn between two reads of the frame's budget
    var BUDGET = 14;  // step 82: a frame's ms of drawing (a 16.7 ms frame less its style, layout and paint at 4x)
    function render() {
      var id = ++job, v = view;
      cancelAnimationFrame(raf);
      preview();
      var cw = canvas.width, ch = canvas.height;
      var u = unitsPerPx(view, W, H) / dpr;
      var re0 = view.x - (cw / 2) * u, im0 = view.y + (ch / 2) * u;
      var maxIter = maxIterFor(view.z), flat = bandsOn(), lit = nightOn(), pt = paintTurn(v), tl = pt && pt.lam, tP = pt && pt.P;
      stage.setAttribute('aria-busy', 'true');
      var ws = drawReady();
      if (ws.length) {  // step 83: the worker draws; this thread only puts its bands (step 84: the ready workers share it)
        drawQ = []; drawPut = false;
        var dp = { v: { j: !!v.j, cx: v.cx, cy: v.cy }, cw: cw, ch: ch, u: u, re0: re0, im0: im0, maxIter: maxIter, flat: flat, lit: lit, tl: tl || null, tP: tP || null, z: view.z };
        for (var wi = 0; wi < ws.length; wi++) ws[wi].w.postMessage({ id: id, p: dp, k: wi, n: ws.length });
        drawAt = { id: id, cw: cw, ch: ch, re0: re0, im0: im0, u: u, lv: new Uint8Array(ch), coarse: 0, sharp: 0, ready: false };
        return;
      }
      var passes = [8, 1], pass = 0, row = 0;
      var img = null, data = null, y0 = 0;  // the strip: made when the full-resolution pass starts; its top row is y0
      var col = 0;  // step 82: where the row being drawn stands (a frame's budget can end inside a row)

      // Step 82: the budget is read every SPAN pixels, not once a row. On rungs 22–39 a full-resolution row costs 2–4 ms at 4x
      // (390 px, 2x: 780 pixels, many at the iteration cap), so a frame checked once a row ran its 12 ms and then most of one
      // more row: the pick's longest frame was that step, 14.5 ms of script (17.8 at worst), not the click. Now a frame does
      // not start a span the last one says will not fit (spent + the last span's ms < BUDGET), and the next frame finishes the
      // row; the strip puts only finished rows. BUDGET is 14, not 12: step 81's frames drew 12 ms and most of a row (13–14 ms on
      // average at 4x), and a frame that stops at its budget must draw as much, or the picture comes slower.
      function step() {
        if (id !== job) return;
        var block = passes[pass], t0 = performance.now(), t = t0, span = 0;
        if (block === 1 && !img) { img = ctx.createImageData(cw, Math.min(STRIP, ch)); data = img.data; y0 = row; }
        while (row < ch && t - t0 + span < BUDGET) {
          if (block === 1 && col === 0 && row - y0 === STRIP) { ctx.putImageData(img, 0, y0); y0 = row; }  // the strip is full: put it, start the next
          var cy = im0 - (row + block / 2) * u, cEnd = Math.min(cw, col + SPAN * block);
          for (; col < cEnd; col += block) {
            var pre = re0 + (col + block / 2) * u, pim = cy;
            if (tl) { var tz = turnBack(tP, tl, pre, pim); pre = tz[0]; pim = tz[1]; }  // rung 18: J_c through λ; rung 19: zoom ρ^k turned
            var c = pixelColour(v, pre, pim, maxIter, flat, lit);
            if (block === 1) {
              var o = ((row - y0) * cw + col) * 4;
              data[o] = c[0]; data[o + 1] = c[1]; data[o + 2] = c[2]; data[o + 3] = 255;
            } else {
              ctx.fillStyle = 'rgb(' + c[0] + ',' + c[1] + ',' + c[2] + ')';
              ctx.fillRect(col, row, block, block);
            }
          }
          if (col >= cw) { col = 0; row += block; }
          var t1 = performance.now(); span = t1 - t; t = t1;
        }
        if (block === 1 && row > y0) ctx.putImageData(img, 0, y0, 0, 0, cw, row - y0);  // the strip's rows drawn so far
        if (row >= ch) {
          if (pass === 0) stage.classList.add('ready');
          pass++; row = 0;
          if (pass >= passes.length) {
            img = data = null;  // the picture is on the canvas: the strip goes
            pictureDone(cw, ch, re0, im0, u);
            return;
          }
        }
        raf = requestAnimationFrame(step);
      }
      raf = requestAnimationFrame(step);
    }
    // The picture is whole on the canvas: keep a copy for the preview on move.
    function pictureDone(cw, ch, re0, im0, u) {
      shot.width = cw; shot.height = ch;
      shotCtx.drawImage(canvas, 0, 0);
      shotView = { re0: re0, im0: im0, re1: re0 + cw * u, im1: im0 - ch * u };
      stage.setAttribute('aria-busy', 'false');
    }

    // Step 83: the drawing worker (draw-worker.js). Made at mount; it says ready once mandel.js has loaded in it, and until
    // then (the boot picture) render draws here as step 82 did, so the first picture is no slower. Its bands queue and one
    // frame (named step, as render's own, so scripts/step-split.mjs times it) puts every band queued; a band of an older
    // picture (job moved on) is dropped. A worker that fails says so on the console and the picture in flight is drawn again
    // by the workers left, or here; no Worker (an old browser, Node's tests) draws here always.
    // Step 84: two drawing workers where the device has the cores (navigator.hardwareConcurrency 4 or more; one on fewer),
    // each drawing interleaved row bands of the same picture, so the final picture comes in about half the worker time. Bands
    // come in any order: each row's level (0 none, 1 coarse, 2 sharp) is kept, a coarse band never covers a sharp row, the
    // stage is ready once every row holds at least the coarse pass, and the picture is done once every row is sharp.
    // Step 90: more workers where the device has the cores: min(4, hardwareConcurrency − 2) on 6 or more (two cores left to
    // the page and the browser), still two on 4–5 and one below. Measured in headful Chrome at 4x (scripts/final-split.mjs
    // --workers=N, three runs): the final picture after a pick on rung 22 83–87 ms with two, 59–62 with three, 47–50 with four.
    var drawers = [], drawQ = [], drawPut = false, drawAt = null;
    function drawCount() {
      if (opts.drawWorkers) return Math.max(1, Math.floor(opts.drawWorkers));
      var dw = parseQuery(location.search).dw;  // step 90: ?dw=1…8 sets the count, for scripts/final-split.mjs --workers=N
      if (/^[1-8]$/.test(dw || '')) return +dw;
      var hc = typeof navigator !== 'undefined' && navigator && navigator.hardwareConcurrency;
      return hc >= 6 ? Math.min(4, hc - 2) : hc >= 4 ? 2 : 1;
    }
    function drawReady() { var r = []; for (var i = 0; i < drawers.length; i++) if (drawers[i].ready) r.push(drawers[i]); return r; }
    function drawStart() {
      if (opts.drawWorker === false || typeof Worker === 'undefined') return;
      for (var i = 0, n = drawCount(); i < n; i++) drawOne();
    }
    function drawOne() {
      var dr;
      try { dr = { w: new Worker(opts.drawWorker || '/draw-worker.js'), ready: false }; } catch (err) { return; }
      drawers.push(dr);
      dr.w.onmessage = function (e) {
        var d = e.data;
        if (d.ready) { dr.ready = true; return; }
        if (!drawAt || d.id !== drawAt.id || d.id !== job) return;
        drawQ.push(d);
        drawFrame();
      };
      dr.w.onerror = function (e) {
        var was = dr.ready && drawAt && drawAt.id === job, at = drawers.indexOf(dr);
        if (at >= 0) drawers.splice(at, 1);
        var left = drawReady().length;
        if (typeof console !== 'undefined') console.warn('explorer: the drawing worker failed (' + (e && e.message) + '); ' + (left ? 'drawing with the other worker' : 'drawing on the main thread'));
        if (was) { drawQ = []; drawAt = null; render(); }
      };
    }
    function drawFrame() { if (!drawPut) { drawPut = true; raf = requestAnimationFrame(function step() { drawPut = false; drawBands(); }); } }
    // Step 84: a frame puts bands for PUT_BUDGET ms at most and leaves the rest, in order, to the next one. Two workers deliver
    // the same bytes in half the time, and a frame that comes after a long task found 143 bands queued (911 rows, 19 ms of
    // putImageData at 4x on rung 34 live).
    var PUT_BUDGET = 8;
    function drawBands() {
      var a = drawAt, q = drawQ, t0 = performance.now();
      drawQ = [];
      if (!a || a.id !== job) return;
      for (var i = 0; i < q.length; i++) {
        if (i && performance.now() - t0 >= PUT_BUDGET) { drawQ = q.slice(i).concat(drawQ); drawFrame(); return; }
        var d = q[i], lv = a.lv, r, r0, img = null;
        if (d.pass === 1) {
          ctx.putImageData(new ImageData(d.buf, a.cw, d.h), 0, d.y);
          for (r = d.y; r < d.y + d.h; r++) { if (lv[r] < 1) a.coarse++; if (lv[r] < 2) a.sharp++; lv[r] = 2; }
        } else {  // a coarse band puts only the rows no sharp band has reached (another worker may be ahead)
          for (r = d.y; r < d.y + d.h && !lv[r]; r++);
          if (r === d.y + d.h) ctx.putImageData(new ImageData(d.buf, a.cw, d.h), 0, d.y);
          else for (r = d.y; r < d.y + d.h; r++) {
            if (lv[r]) continue;
            for (r0 = r; r < d.y + d.h && !lv[r]; r++);
            img = img || new ImageData(d.buf, a.cw, d.h);
            ctx.putImageData(img, 0, d.y, 0, r0 - d.y, a.cw, r - r0);
          }
          for (r = d.y; r < d.y + d.h; r++) if (!lv[r]) { lv[r] = 1; a.coarse++; }
        }
        if (!a.ready && a.coarse === a.ch) { a.ready = true; stage.classList.add('ready'); }
        if (a.sharp === a.ch) { drawAt = null; pictureDone(a.cw, a.ch, a.re0, a.im0, a.u); return; }
      }
    }
    function drawStop() { var ws = drawReady(); for (var i = 0; i < ws.length; i++) ws[i].w.postMessage({ id: job }); drawAt = null; drawQ = []; }

    function urlFor(v) { return location.pathname + mergeSearch(location.search, KEYS, ownQuery(v, md, farey, bob, jb, ray, wake, land, pair, copy, tuned)) + location.hash; }

    // push: a mode switch (Mandelbrot <-> Julia) is a new history entry, so Back returns.
    function set(next, settle, push) {
      var switched = !!next.j !== !!view.j || next.cx !== view.cx || next.cy !== view.cy;
      if (switched) { shotView = null; stage.classList.remove('ready'); }  // old picture is a different set
      if (!view.j && next.j) lastMandel = view;
      view = next;
      onView(view);
      if (switched && md) { pick = firstPick(md); k = startK(); ladderChanged(); } else drawOver();
      if (settle) {
        render();
        clearTimeout(urlTimer);
        if (push) history.pushState(null, '', urlFor(view));
        else urlTimer = setTimeout(function () { history.replaceState(null, '', urlFor(view)); }, 250);
      } else {
        cancelAnimationFrame(raf); job++; drawStop(); drawPut = false;
        preview();
      }
    }

    // Mandelbrot -> the Julia set of the point under (px, py); Julia -> back to the Mandelbrot view.
    var lastMandel = null;
    function toggleJulia(px, py) {
      if (view.j) {
        var back = lastMandel || { x: HOME.x, y: HOME.y, z: HOME.z };
        set(back, true, true);
      } else {
        set(juliaAt(view, px == null ? W / 2 : px, py == null ? H / 2 : py, W, H), true, true);
      }
    }

    bindGestures(canvas, {
      view: function () { return view; },
      dims: function () { return [W, H]; },
      set: set, zoomAt: zoomAt, pan: pan, home: homeOf,
      longPress: function (x, y) { if (view.j) return false; toggleJulia(x, y); return true; },
      // Ladder open: a tap picks the point to follow instead of zooming (buttons, pinch and wheel still zoom).
      tap: function (x, y) { if (!md) return false; pickAt(pxToComplex(view, x, y, W, H)); return true; },
      key: function (key) {
        if (key === 'j' || key === 'J') { toggleJulia(); return true; }
        if (md && (key === 'h' || key === 'H')) { hop(1); return true; }
        return false;
      }
    });

    if (window.ResizeObserver) new ResizeObserver(function () {
      var r = canvas.getBoundingClientRect();
      if (Math.abs(r.width - W) > 0.5 || Math.abs(r.height - H) > 0.5) size();
    }).observe(canvas);
    else window.addEventListener('resize', size);

    window.addEventListener('popstate', function () {
      var m = parseLadder(location.search), changed = m !== md, was = paintKey();
      md = m;
      farey = md === 6 ? parseFarey(location.search) : null; bob = md === 7 ? parseBob(location.search) : null;
      jb = md === 8 ? parseJb(location.search) : null;
      ray = md === 9 ? parseRay(location.search) : null; rayH = 0; rayAns = [null, null];
      wake = md === 10 ? parseWake(location.search) : null; wakeSel = [];
      land = md === 11 ? parseLand(location.search) : null; landGuess = null;
      pair = md === 12 ? parsePair(location.search) : null; pairGuess = null;
      copy = md >= 13 && md <= 39 ? parseCopy(location.search) : null; tuned = md === 13 ? parseTune(location.search) : md === 14 ? parseTip(location.search) : md >= 15 && md <= 39 ? parseFork(location.search) : null; tuneGuess = null; tipGuess = null; forkGuess = null; armsGuess = null; twinGuess = null; turnGuess = null; wiggleGuess = null; rateGuess = null; logGuess = null; startGuess = null; secondGuess = null; reachGuess = null; thirdGuess = null; pastGuess = null; wholeGuess = null; fineGuess = null; leaveGuess = null; signGuess = null;
      guessed = null; armsOn = md === 5 && armsOn;
      if (was !== paintKey()) shotView = null;
      set(viewFor(location.search), true);
      // Back / Forward between bulbs (rung 5), pairs (rung 6) or bulbs on bulbs (rung 7): follow what the URL names.
      if (md >= 5) pick = firstPick(md);
      if (changed || md >= 5) { k = startK(); ladderChanged(); }
    });

    function pickAt(p) { pick = { re: p.re, im: p.im, mine: true }; k = startK(); ladderChanged(); }
    function hop(dk) { if (!md) return; var L = ladderState(); k = dk === Infinity ? L.maxK : clamp(L.k + dk, startK(), L.maxK); ladderChanged(); }
    // Open / switch / close a rung: a new history entry, so Back closes it again.
    function setLadder(m) {
      m = m >= 1 && m <= RUNGS && m === Math.floor(m) ? m : 0;
      if (m === md) return;
      if (!md || (m >= 4 && !(pick && pick.mine))) pick = firstPick(m);  // a point you tapped is kept
      var was = paintKey();
      md = m; k = startK();
      farey = null; guessed = null;  // rung 6 opens on 1/2 and 1/3, not found yet
      bob = null;                    // rung 7 opens on parent 1/2, no child flown to yet
      jb = null;                     // rung 8 opens on the 1/3 bulb (the rabbit), not picked yet
      ray = null; rayH = 0; rayAns = [null, null];  // rung 9 too, rays not moved, questions not answered
      wake = null; wakeSel = [];     // rung 10 opens on the 1/3 bulb's wake over the whole set, nothing tapped
      land = null; landGuess = null; // rung 11 opens on the ray 1/6 over the view on show, not guessed
      pair = null; pairGuess = null; // rung 12 opens on the ray 1/7 over the view on show, not guessed
      copy = null; tuned = null; tuneGuess = null; // rung 13 opens on 3/7 & 4/7 with 1/3 tuned in, flown to below
      tipGuess = null;               // rung 14 opens on 3/7 & 4/7 with 1/2 tuned in, over the view on show
      forkGuess = null;              // rung 15 opens on 3/7 & 4/7 with the 1/3 bulb's fork, over the view on show
      armsGuess = null;              // rung 16 too, flown down to the copy's fork (below), not guessed
      twinGuess = null;              // rung 17 opens the Julia set at 3/7 & 4/7's 1/3 fork, zoomed on z = c, not guessed
      turnGuess = null;              // rung 18 opens on the Mandelbrot set at that fork, depth 1, the turn not guessed
      wiggleGuess = null;            // rung 19 too, at zoom ρ⁰, the zoom not guessed
      rateGuess = null;              // rung 20 on the Mandelbrot set at that fork, the biggest circle, not guessed
      logGuess = null;               // rung 21 too, the fastest climb not guessed
      startGuess = null;             // rung 22 too, the first gap not guessed
      secondGuess = null;            // rung 23 too, the second order not guessed
      reachGuess = null;             // rung 24 on a tenth of the copy, the reach not guessed
      thirdGuess = null;             // rung 25 too, the third order not guessed
      pastGuess = null;              // rung 26 too, past the edge not guessed
      wholeGuess = null;             // rung 27 too, the whole equation not guessed
      fineGuess = null;              // rung 28 too, the fine ruler not guessed
      leaveGuess = null;             // rung 29 too, where the series leaves not guessed
      signGuess = null;              // rung 30 too, which way it leaves not guessed
      curveGuess = null;             // rung 31 too, the cut's own curvature not guessed
      finerGuess = null;             // rung 32 too, the finer solved ray not guessed
      solvedGuess = null;            // rung 33 too, the dropped terms solved in not guessed
      fourthGuess = null;            // rung 34 too, the dropped terms' next order not guessed
      etaGuess = null;               // rung 35 too, the η side whole not guessed
      epsGuess = null;               // rung 36 too, the ε side whole not guessed
      rulerGuess = null;             // rung 37 too, the ruler checked not guessed
      limitGuess = null;             // rung 38 too, the ruler's limit not guessed
      bothGuess = null;              // rung 39 too, both rulers' limit not guessed
      if (m === 6) armsOn = false;
      if (m === 16) { set(armsView(COPY_START, FORK_START), true, true); ladderChanged(); return; }
      if (m === 17) { set(juliaArmsView(COPY_START, FORK_START), true, true); ladderChanged(); return; }
      if (m === 18) { shotView = null; set(turnView(COPY_START, FORK_START, 0, 'mandel'), true, true); ladderChanged(); return; }
      if (m === 19) { shotView = null; set(wiggleView(COPY_START, FORK_START, 0, 'mandel'), true, true); ladderChanged(); return; }
      if (m >= 20 && m <= 23) { shotView = null; set(rateView(COPY_START, FORK_START, 0), true, true); ladderChanged(); return; }
      if (m >= 24 && m <= 39) { shotView = null; set(reachView(COPY_START, FORK_START, REACH_START), true, true); ladderChanged(); return; }
      clearTimeout(urlTimer);
      history.pushState(null, '', urlFor(view));
      ladderChanged();
      if (was !== paintKey()) render();  // leaving rung 3 / 4 brings the plain colours back
    }

    drawStart();  // step 83: the drawing worker loads while the boot picture draws here
    size(true);
    onView(view);
    // Step 53: the ladder's first panel (drawOver + onLadder: the rung's text, its canvas, a forced layout on rung 3)
    // was ~10–15 ms of the explorer's boot task, 30–67 ms on a 4× slower CPU, and that task plus the frame after it
    // ran over 50 ms. It now runs in a task of its own, right after the boot; nothing in between reads the panel.
    setTimeout(ladderChanged, 0);
    return {
      setLadder: setLadder,
      // Rung 3: Colour by hops on / off; redraws the picture (inside stays night either way).
      setBanded: function (on) {
        on = !!on;
        if (on === banded) return;
        banded = on;
        if (md === 3) render();
        ladderChanged();
      },
      // Rung 4: Colour the night on / off; redraws the picture (outside colours never change).
      setNight: function (on) {
        on = !!on;
        if (on === night) return;
        night = on;
        if (md === 4) render();
        ladderChanged();
      },
      hop: hop,
      restart: function () { if (md) { k = startK(); ladderChanged(); } },
      pickCentre: function () { if (md) pickAt(centre()); },
      // Rung 5: fly to the loop-q bulb on the heart (a new history entry: URL = the bulb's view + md=5).
      flyTo: function (q) {
        var v = spokeView(q);
        if (!v || md !== 5) return;
        set(v, true, true);
        pick = { re: v.x, im: v.y };
        k = startK(); ladderChanged();
      },
      // Rung 6: fly to the biggest bulb between a neighbour pair (default: the pair on show) — a new history
      // entry, URL = the view + md=6 + mf=the pair. The loop is hidden again until guessed; arms unnumbered.
      findBetween: function (f) {
        f = fareyPair(f || pairNow());
        if (!f || md !== 6) return;
        farey = f; guessed = null; armsOn = false;
        set(fareyView(f), true, true);
        pick = firstPick(6);
        k = startK(); ladderChanged();
      },
      // Rung 7: pick a parent (p/q) and fly to it, or fly to its child 1/b — a new history entry each,
      // URL = the view + md=7 + mb=p.q[.1.b]. The child's loop is hidden again until guessed.
      bobTo: function (m) {
        m = bobState(m);
        if (!m || md !== 7) return;
        bob = m; guessed = null;
        set(bobView(m), true, true);
        pick = firstPick(7);
        k = startK(); ladderChanged();
      },
      bobChild: function (b) { var n = bobNow(); this.bobTo({ p: n.p, q: n.q, b: b }); },
      // Rung 8: pick a bulb (a new history entry, URL mj=p.q[.1.b]). If a Julia set is on show, the new
      // bulb's Julia set opens in its place; on the Mandelbrot set the bulb is ringed. The guess is cleared.
      jbPick: function (m) {
        m = jbState(m);
        if (!m || md !== 8) return;
        jb = m; guessed = null;
        if (view.j) set(jbView(m), true, true);
        else { clearTimeout(urlTimer); history.pushState(null, '', urlFor(view)); }
        k = startK(); ladderChanged();
      },
      // Rung 8: open the Julia set of the bulb picked (a new history entry: URL = j=1&cx=&cy= + md=8&mj=).
      jbOpenJulia: function () {
        if (md !== 8) return;
        jb = jbNow(); guessed = null;
        set(jbView(jb), true, true);
        k = startK(); ladderChanged();
      },
      // Rung 9: pick a bulb (a new history entry, URL mr=p.q). If a Julia set is on show, the new bulb's Julia
      // set (and its rays) opens in its place; on the Mandelbrot set the bulb is ringed. Hops and answers clear.
      rayPick: function (m) {
        m = rayState(m);
        if (!m || md !== 9) return;
        ray = m; rayH = 0; rayAns = [null, null];
        if (view.j) set(rayView(m), true, true);
        else { clearTimeout(urlTimer); history.pushState(null, '', urlFor(view)); }
        ladderChanged();
      },
      // Rung 9: open the Julia set of the bulb picked, with its rays (URL = j=1&cx=&cy= + md=9&mr=).
      rayOpenJulia: function () {
        if (md !== 9) return;
        ray = rayNow(); rayH = 0; rayAns = [null, null];
        set(rayView(ray), true, true);
        ladderChanged();
      },
      // Rung 9: one more hop (dh = 1: every angle doubles, the followed ray moves on) or back to the start (dh = 0).
      rayHop: function (dh) {
        if (md !== 9 || !rayOpen(view, rayNow())) return;
        rayH = dh ? rayH + 1 : 0; ladderChanged();
      },
      // Rung 9: answer question i (0: double an angle under a full turn, 1: past it) with a fraction 'a/b'.
      // The second question opens once the first is answered.
      rayGuess: function (i, f) {
        if (md !== 9 || !rayOpen(view, rayNow()) || (i !== 0 && i !== 1) || (i === 1 && !rayAns[0]) || rayAns[i] || typeof f !== 'string') return;
        rayAns[i] = f; ladderChanged();
      },
      // Rung 10: pick a bulb (a new history entry, URL md=10&mw=p.q): fly to its wake; the answer clears.
      wakePick: function (m) {
        m = wakeState(m);
        if (!m || md !== 10) return;
        wake = m; wakeSel = [];
        set(wakeView(m), true, true);
        ladderChanged();
      },
      // Rung 10: tap one of the bulb's q angles (k, over 2^q − 1) as one of the two landing on its root; the
      // second tap answers (then the rays are labelled and the wake's width shown).
      wakeGuess: function (k) {
        if (md !== 10 || view.j || wakeSel.length >= 2 || wakeSel.indexOf(k) >= 0 || wakeHead(wakeNow()).ks.indexOf(k) < 0) return;
        wakeSel.push(k); ladderChanged();
      },
      // Rung 11: pick an angle (a new history entry, URL md=11&ma=k.N): fly to where its ray lands; the guess clears.
      landPick: function (m) {
        m = landState(m);
        if (!m || md !== 11 || !landHead(m)) return;
        land = m; landGuess = null;
        set(landViewOf(landHead(m)), true, true);
        ladderChanged();
      },
      // Rung 11: step the top (dk = ±1) or the bottom (dn = ±1) of the angle on show, then fly there as landPick.
      landStep: function (dk, dn) { if (md === 11) this.landPick(landStep(landNow(), dk || 0, dn || 0)); },
      // Rung 11: guess what the ray lands on, 'root' (a bulb's or small copy's) or 'tip' (of the antennas): reveals.
      landGuess: function (g) {
        if (md !== 11 || view.j || landGuess || (g !== 'root' && g !== 'tip')) return;
        landGuess = g; ladderChanged();
      },
      // Rung 12: pick an odd-bottom angle (a new history entry, URL md=12&mp=k.N): fly to its root; the guess clears.
      pairPick: function (m) {
        m = pairState(m);
        if (!m || md !== 12 || !pairHead(m)) return;
        pair = m; pairGuess = null;
        set(pairView(m), true, true);
        ladderChanged();
      },
      // Rung 12: step the top (dk = ±1) or the bottom (dn = ±1, odd bottoms only), then fly there as pairPick.
      pairStep: function (dk, dn) { if (md === 12) this.pairPick(pairStep(pairNow(), dk || 0, dn || 0)); },
      // Rung 12: guess the partner, one of the choices offered ([k, N]): reveals the pair and the wake.
      pairGuess: function (f) {
        if (md !== 12 || view.j || pairGuess || !f) return;
        var ok = pairChoices(pairNow()).some(function (c) { return c[0] === f[0] && c[1] === f[1]; });
        if (!ok) return;
        pairGuess = [f[0], f[1]]; ladderChanged();
      },
      // Rung 13: pick a copy (a new history entry, URL md=13&mc=k.N[&mt=k.N]): fly to it; the guess clears.
      copyPick: function (m) {
        m = copyState(m);
        if (!m || md !== 13 || !tuneView(m, tunedNow())) return;
        copy = m; tuneGuess = null;
        set(tuneView(m, tunedNow()), true, true);
        ladderChanged();
      },
      // Rung 13: pick the big-set angle to tune in (a new history entry, URL mt=k.N): the copy stays in frame
      // (flown back to if the view moved off it); the guess clears.
      tunePick: function (m) {
        m = tuneState(m);
        if (!m || md !== 13 || !tuneView(copyNow(), m)) return;
        tuned = m; copy = copyNow(); tuneGuess = null;
        set(tuneView(copy, m), true, true);
        ladderChanged();
      },
      // Rung 13: guess the loop where the tuned ray lands, one of the choices offered: reveals it.
      tuneGuess: function (n) {
        var X = md === 13 && nearReady(13, copyNow(), tunedNow()) && copyTuning(copyNow(), tunedNow());
        if (!X || view.j || tuneGuess || X.choices.indexOf(n) < 0) return;
        tuneGuess = n; ladderChanged();
      },
      // Rung 14: pick a copy (a new history entry, URL md=14&mc=k.N[&mt=k.N]): fly to it and its tip; the guess clears.
      tipCopyPick: function (m) {
        m = copyState(m);
        if (!m || md !== 14 || !tipView(m, tipNow())) return;
        copy = m; tuned = tipNow(); tipGuess = null;
        set(tipView(m, tuned), true, true);
        ladderChanged();
      },
      // Rung 14: pick the even-bottom angle to tune in (a new history entry, URL mt=k.N); the guess clears.
      tipPick: function (m) {
        m = tipState(m);
        if (!m || md !== 14 || !tipView(copyNow(), m)) return;
        tuned = m; copy = copyNow(); tipGuess = null;
        set(tipView(copy, m), true, true);
        ladderChanged();
      },
      // Rung 14: guess the hops of c before it goes round, one of the choices offered: reveals it.
      tipGuess: function (n) {
        var X = md === 14 && nearReady(14, copyNow(), tipNow()) && tipTuning(copyNow(), tipNow());
        if (!X || view.j || tipGuess || X.choices.indexOf(n) < 0) return;
        tipGuess = n; ladderChanged();
      },
      // Rung 15: pick a copy (a new history entry, URL md=15&mc=k.N[&mt=1.q]): fly to it and its fork; the guess clears.
      forkCopyPick: function (m) {
        m = copyState(m);
        if (!m || md !== 15 || !forkView(m, forkNow())) return;
        copy = m; tuned = forkNow(); forkGuess = null;
        set(forkView(m, tuned), true, true);
        ladderChanged();
      },
      // Rung 15: pick the fork (a bulb's junction) to tune in (a new history entry, URL mt=1.q); the guess clears.
      forkPick: function (m) {
        m = forkState(m);
        if (!m || md !== 15 || !forkView(copyNow(), m)) return;
        tuned = m; copy = copyNow(); forkGuess = null;
        set(forkView(copy, m), true, true);
        ladderChanged();
      },
      // Rung 15: guess how many rays land on the copy's fork, one of the choices offered: reveals them.
      forkGuess: function (n) {
        var X = md === 15 && nearReady(15, copyNow(), forkNow()) && forkTuning(copyNow(), forkNow());
        if (!X || view.j || forkGuess || X.choices.indexOf(n) < 0) return;
        forkGuess = n; ladderChanged();
      },
      // Rung 16: pick a copy (a new history entry, URL md=16&mc=k.N[&mt=1.q]): fly down to its fork; the guess clears.
      armsCopyPick: function (m) {
        m = copyState(m);
        if (!m || md !== 16 || !armsView(m, forkNow())) return;
        copy = m; tuned = forkNow(); armsGuess = null;
        set(armsView(m, tuned), true, true);
        ladderChanged();
      },
      // Rung 16: pick the fork (a bulb's junction, URL mt=1.q): fly down to the copy's twin of it; the guess clears.
      armsForkPick: function (m) {
        m = forkState(m);
        if (!m || md !== 16 || !armsView(copyNow(), m)) return;
        tuned = m; copy = copyNow(); armsGuess = null;
        set(armsView(copy, m), true, true);
        ladderChanged();
      },
      // Rung 16: fly to the copy's fork ('copy') or the big set's junction beside it ('big'); the guess is kept.
      armsSide: function (side) {
        if (md !== 16 || (side !== 'copy' && side !== 'big')) return;
        var v = side === 'big' ? bigArmsView(forkNow()) : armsView(copyNow(), forkNow());
        if (v) { set(v, true, true); ladderChanged(); }
      },
      // Rung 16: guess how many arms meet at the copy's fork, one of the choices offered: numbers them.
      armsGuess: function (n) {
        var A = md === 16 && nearReady(16, copyNow(), forkNow()) && forkArms(copyNow(), forkNow());
        if (!A || view.j || armsGuess || A.choices.indexOf(n) < 0) return;
        armsGuess = n; ladderChanged();
      },
      // Rung 17: pick a copy (a new history entry, URL md=17&mc=k.N[&mt=1.q] + the Julia view): open the Julia set of
      // its fork, zoomed on z = c; the guess clears.
      twinCopyPick: function (m) {
        m = copyState(m);
        if (!m || md !== 17 || !juliaArmsView(m, forkNow())) return;
        copy = m; tuned = forkNow(); twinGuess = null;
        set(juliaArmsView(m, tuned), true, true);
        ladderChanged();
      },
      // Rung 17: pick the fork (a bulb's junction, URL mt=1.q): the Julia set of the copy's twin of it; the guess clears.
      twinForkPick: function (m) {
        m = forkState(m);
        if (!m || md !== 17 || !juliaArmsView(copyNow(), m)) return;
        tuned = m; copy = copyNow(); twinGuess = null;
        set(juliaArmsView(copy, m), true, true);
        ladderChanged();
      },
      // Rung 17: fly between the Julia set round z = c ('julia') and the Mandelbrot set round c ('mandel', rung 16's
      // view), same circle, same zoom; the guess is kept.
      twinSide: function (side) {
        if (md !== 17 || (side !== 'julia' && side !== 'mandel')) return;
        var v = side === 'julia' ? juliaArmsView(copyNow(), forkNow()) : armsView(copyNow(), forkNow());
        if (v) { set(v, true, true); ladderChanged(); }
      },
      // Rung 17: guess how many arms the Julia set has at z = c, one of the choices offered: numbers them.
      twinGuess: function (n) {
        var J = md === 17 && nearReady(17, copyNow(), forkNow()) && juliaArms(copyNow(), forkNow());
        if (!J || twinGuess || J.choices.indexOf(n) < 0) return;
        twinGuess = n; ladderChanged();
      },
      // Rung 18: pick a copy (a new history entry, URL md=18&mc=k.N[&mt=1.q]): fly to its fork, depth 1, the
      // Mandelbrot set; the guess clears.
      turnCopyPick: function (m) {
        m = copyState(m);
        if (!m || md !== 18 || !turnView(m, forkNow(), 0, 'mandel')) return;
        copy = m; tuned = forkNow(); turnGuess = null;
        set(turnView(m, tuned, 0, 'mandel'), true, true);
        ladderChanged();
      },
      // Rung 18: pick the fork (a bulb's junction, URL mt=1.q): the copy's twin of it; the guess clears.
      turnForkPick: function (m) {
        m = forkState(m);
        if (!m || md !== 18 || !turnView(copyNow(), m, 0, 'mandel')) return;
        tuned = m; copy = copyNow(); turnGuess = null;
        set(turnView(copy, m, 0, 'mandel'), true, true);
        ladderChanged();
      },
      // Rung 18: fly between the Julia set through λ ('julia') and the Mandelbrot set ('mandel'), at the depth on show.
      turnSide: function (side) {
        if (md !== 18 || (side !== 'julia' && side !== 'mandel')) return;
        var v = turnView(copyNow(), forkNow(), turnDepth(view, copyNow(), forkNow()), side);
        if (v) { set(v, true, true); ladderChanged(); }
      },
      // Rung 18: zoom to depth d (0, 1, 2: the circle 1, 1/10, 1/100 of rung 16's), on the picture on show.
      turnDepthPick: function (d) {
        if (md !== 18) return;
        var v = turnView(copyNow(), forkNow(), d, turnOpen(view, copyNow(), forkNow()) ? 'julia' : 'mandel');
        if (v) { set(v, true, true); ladderChanged(); }
      },
      // Rung 18: guess the turn (whole degrees, one of the choices): the Julia set is painted turned by arg λ too.
      // Rung 19: pick a copy (a new history entry, URL md=19&mc=k.N[&mt=1.q]): fly to its fork, zoom ρ⁰, the
      // Mandelbrot set; the guess clears.
      wiggleCopyPick: function (m) {
        m = copyState(m);
        if (!m || md !== 19 || !wiggleView(m, forkNow(), 0, 'mandel')) return;
        copy = m; tuned = forkNow(); wiggleGuess = null; shotView = null;
        set(wiggleView(m, tuned, 0, 'mandel'), true, true);
        ladderChanged();
      },
      // Rung 19: pick the fork (a bulb's junction, URL mt=1.q): the copy's twin of it; the guess clears.
      wiggleForkPick: function (m) {
        m = forkState(m);
        if (!m || md !== 19 || !wiggleView(copyNow(), m, 0, 'mandel')) return;
        tuned = m; copy = copyNow(); wiggleGuess = null; shotView = null;
        set(wiggleView(copy, m, 0, 'mandel'), true, true);
        ladderChanged();
      },
      // Rung 19: fly between J_c round z = c ('julia') and the Mandelbrot set round c ('mandel'), at the zoom on show.
      wiggleSide: function (side) {
        if (md !== 19 || (side !== 'julia' && side !== 'mandel')) return;
        var v = wiggleView(copyNow(), forkNow(), Math.max(0, wiggleStep(view, copyNow(), forkNow())), side);
        if (v) { shotView = null; set(v, true, true); ladderChanged(); }
      },
      // Rung 19: zoom by ρ^k (k = 0..3; once the zoom is guessed), on the picture on show, turned by k · arg ρ.
      wiggleZoom: function (k) {
        if (md !== 19 || wiggleGuess === null) return;
        var W = forkHome(copyNow(), forkNow()), j19 = atFork(view, W);
        var v = wiggleView(copyNow(), forkNow(), k, j19 ? 'julia' : 'mandel');
        if (v) { shotView = null; set(v, true, true); ladderChanged(); }
      },
      // Rung 19: guess the zoom that shows the same picture again (a choice id: rho, lam, two, rho2).
      wiggleGuess: function (g) {
        var W = md === 19 && nearReady(19, copyNow(), forkNow()) && wiggle(copyNow(), forkNow());
        if (!W || wiggleGuess !== null || !W.choices.some(function (q) { return q.id === g; })) return;
        wiggleGuess = g;
        ladderChanged();
      },
      // Rung 22: pick a copy or a fork (a new history entry, URL md=22&mc=k.N[&mt=1.q]): fly to its fork, the biggest
      // circle; the guess clears (it is about this copy × fork's numbers).
      startCopyPick: function (m) {
        m = copyState(m);
        if (!m || md !== 22 || !reachHome(m, forkNow())) return;
        copy = m; tuned = forkNow(); startGuess = null; shotView = null;
        set(rateView(m, tuned, 0), true, true);
        ladderChanged();
      },
      startForkPick: function (m) {
        m = forkState(m);
        if (!m || md !== 22 || !reachHome(copyNow(), m)) return;
        tuned = m; copy = copyNow(); startGuess = null; shotView = null;
        set(rateView(copy, m, 0), true, true);
        ladderChanged();
      },
      startFly: function (d) {
        if (md !== 22) return;
        var v = rateView(copyNow(), forkNow(), d);
        if (v) { shotView = null; set(v, true, true); ladderChanged(); }
      },
      // Rung 22: guess the Mandelbrot gap against the Julia gap on the biggest circle (less / same / few / ten).
      startGuess: function (g) {
        if (md !== 22 || startGuess !== null || !chainReady(22, copyNow(), forkNow()) || ['less', 'same', 'few', 'ten'].indexOf(g) < 0) return;
        startGuess = g;
        ladderChanged();
      },
      // Rung 23: pick a copy or a fork (a new history entry, URL md=23&mc=k.N[&mt=1.q]): fly to its fork, the biggest
      // circle; the guess clears (it is about this copy × fork's numbers).
      secondCopyPick: function (m) {
        m = copyState(m);
        if (!m || md !== 23 || !reachHome(m, forkNow())) return;
        copy = m; tuned = forkNow(); secondGuess = null; shotView = null;
        set(rateView(m, tuned, 0), true, true);
        ladderChanged();
      },
      secondForkPick: function (m) {
        m = forkState(m);
        if (!m || md !== 23 || !reachHome(copyNow(), m)) return;
        tuned = m; copy = copyNow(); secondGuess = null; shotView = null;
        set(rateView(copy, m, 0), true, true);
        ladderChanged();
      },
      secondFly: function (d) {
        if (md !== 23) return;
        var v = rateView(copyNow(), forkNow(), d);
        if (v) { shotView = null; set(v, true, true); ladderChanged(); }
      },
      // Rungs 24, 25: pick a copy or a fork (a new history entry, URL md=24 or 25&mc=k.N[&mt=1.q]): fly to its fork, a tenth of the
      // copy; the guess clears (it is about this copy × fork's numbers). reachFly: circle i of REACH_LIST.
      reachCopyPick: function (m) {
        m = copyState(m);
        if (!m || (md < 24 || md > 39) || !reachHome(m, forkNow())) return;
        copy = m; tuned = forkNow(); reachGuess = null; thirdGuess = null; pastGuess = null; wholeGuess = null; fineGuess = null; leaveGuess = null; signGuess = null; curveGuess = null; finerGuess = null; solvedGuess = null; fourthGuess = null; etaGuess = null; epsGuess = null; rulerGuess = null; limitGuess = null; bothGuess = null; shotView = null;
        set(reachView(m, tuned, REACH_START), true, true);
        ladderChanged();
      },
      reachForkPick: function (m) {
        m = forkState(m);
        if (!m || (md < 24 || md > 39) || !reachHome(copyNow(), m)) return;
        tuned = m; copy = copyNow(); reachGuess = null; thirdGuess = null; pastGuess = null; wholeGuess = null; fineGuess = null; leaveGuess = null; signGuess = null; curveGuess = null; finerGuess = null; solvedGuess = null; fourthGuess = null; etaGuess = null; epsGuess = null; rulerGuess = null; limitGuess = null; bothGuess = null; shotView = null;
        set(reachView(copy, m, REACH_START), true, true);
        ladderChanged();
      },
      reachFly: function (i) {
        if (md < 24 || md > 39) return;
        var v = reachView(copyNow(), forkNow(), i);
        if (v) { shotView = null; set(v, true, true); ladderChanged(); }
      },
      // Rung 24: guess how much further the second order reaches (barely / two / more / edge).
      // Rung 25: guess where the third order leaves 5%, against the second order (nearer / same / further).
      thirdGuess: function (g) {
        if (md !== 25 || thirdGuess !== null || !chainReady(25, copyNow(), forkNow()) || ['nearer', 'same', 'further'].indexOf(g) < 0) return;
        thirdGuess = g;
        ladderChanged();
      },
      // Rung 26: guess whether the solved equation holds within 5% past the edge (whole / most / soon).
      // Rung 27: guess whether rung 22's equation worked out whole holds to the whole copy (whole / further / same).
      // Rung 28: guess whether the fine ruler moves the solved equation's reach by more than 0.05 (out / stays / in).
      // Rung 29: guess where the solved equation leaves 5% against the dropped terms' prediction (further / close / nearer).
      // Rung 30: guess whether the signed prediction lands within 0.1 of the measured reach (close / better / worse).
      // Rung 31: guess whether the second-order prediction lands within 0.05 of the measured reach (close / better / worse).
      // Rung 32: guess whether on the finer rays the edge's predicted-against-measured difference shrinks / stays / grows.
      // Rung 33: guess whether, with δ solved in, the edge lands within 0.5 points of the measured (close / better / worse).
      // Rung 34: guess whether, with δ carried to fourth order, the edge lands within 0.5 points of the measured (close / better / worse).
      // Rung 35: guess whether, with the η side read whole, the edge lands within 0.5 points of the measured (close / better / worse).
      // Rung 36: guess whether, with the ε side read whole too, the worst circle drops under 0.05 points (under / stays / grows).
      // Rung 39: guess whether, with both rulers at their limit, rung 36's worst circle drops under 0.005 points (under / stays / grows).
      bothGuess: function (g) {
        if (md !== 39 || bothGuess !== null || !bothReady(copyNow(), forkNow()) || ['under', 'stays', 'grows'].indexOf(g) < 0) return;
        bothGuess = g;
        guessChanged();
      },
      // Rung 38: guess whether, against a ruler with no chord, rungs 28–36's verdicts all stand, one changes, or more (stand / one / more).
      limitGuess: function (g) {
        if (md !== 38 || limitGuess !== null || !limitReady(copyNow(), forkNow()) || ['stand', 'one', 'more'].indexOf(g) < 0) return;
        limitGuess = g;
        guessChanged();
      },
      // Rung 37: guess whether, measured 16 a level instead of 8, rung 36's worst circle drops under 0.03 points (under / stays / grows).
      rulerGuess: function (g) {
        if (md !== 37 || rulerGuess !== null || !rulerReady(copyNow(), forkNow()) || ['under', 'stays', 'grows'].indexOf(g) < 0) return;
        rulerGuess = g;
        ladderChanged();
      },
      epsGuess: function (g) {
        if (md !== 36 || epsGuess !== null || !epsReady(copyNow(), forkNow()) || ['under', 'stays', 'grows'].indexOf(g) < 0) return;
        epsGuess = g;
        ladderChanged();
      },
      etaGuess: function (g) {
        if (md !== 35 || etaGuess !== null || !etaReady(copyNow(), forkNow()) || ['close', 'better', 'worse'].indexOf(g) < 0) return;
        etaGuess = g;
        ladderChanged();
      },
      fourthGuess: function (g) {
        if (md !== 34 || fourthGuess !== null || !fourthReady(copyNow(), forkNow()) || ['close', 'better', 'worse'].indexOf(g) < 0) return;
        fourthGuess = g;
        ladderChanged();
      },
      solvedGuess: function (g) {
        if (md !== 33 || solvedGuess !== null || !solvedReady(copyNow(), forkNow()) || ['close', 'better', 'worse'].indexOf(g) < 0) return;
        solvedGuess = g;
        ladderChanged();
      },
      finerGuess: function (g) {
        if (md !== 32 || finerGuess !== null || !finerReady(copyNow(), forkNow()) || ['shrinks', 'stays', 'grows'].indexOf(g) < 0) return;
        finerGuess = g;
        ladderChanged();
      },
      curveGuess: function (g) {
        if (md !== 31 || curveGuess !== null || !curveReady(copyNow(), forkNow()) || ['close', 'better', 'worse'].indexOf(g) < 0) return;
        curveGuess = g;
        ladderChanged();
      },
      signGuess: function (g) {
        if (md !== 30 || signGuess !== null || !signReady(copyNow(), forkNow()) || ['close', 'better', 'worse'].indexOf(g) < 0) return;
        signGuess = g;
        ladderChanged();
      },
      leaveGuess: function (g) {
        // step 69: rung 29 reads its own entry (leaveReady), not rung 28's: a rung-29 reply is now the leave projection alone
        if (md !== 29 || leaveGuess !== null || !leaveReady(copyNow(), forkNow()) || ['further', 'close', 'nearer'].indexOf(g) < 0) return;
        leaveGuess = g;
        ladderChanged();
      },
      fineGuess: function (g) {
        if (md !== 28 || fineGuess !== null || !fineReady(copyNow(), forkNow()) || ['out', 'stays', 'in'].indexOf(g) < 0) return;
        fineGuess = g;
        ladderChanged();
      },
      wholeGuess: function (g) {
        if (md !== 27 || wholeGuess !== null || !chainReady(27, copyNow(), forkNow()) || ['whole', 'further', 'same'].indexOf(g) < 0) return;
        wholeGuess = g;
        ladderChanged();
      },
      pastGuess: function (g) {
        if (md !== 26 || pastGuess !== null || !chainReady(26, copyNow(), forkNow()) || ['whole', 'most', 'soon'].indexOf(g) < 0) return;
        pastGuess = g;
        ladderChanged();
      },
      reachGuess: function (g) {
        if (md !== 24 || reachGuess !== null || !chainReady(24, copyNow(), forkNow()) || ['barely', 'two', 'more', 'edge'].indexOf(g) < 0) return;
        reachGuess = g;
        ladderChanged();
      },
      // Rung 23: guess what the ε² terms do on the biggest circle (barely / part / close / over).
      secondGuess: function (g) {
        if (md !== 23 || secondGuess !== null || !chainReady(23, copyNow(), forkNow()) || ['barely', 'part', 'close', 'over'].indexOf(g) < 0) return;
        secondGuess = g;
        ladderChanged();
      },
      // Rung 21: pick a copy or a fork (a new history entry, URL md=21&mc=k.N[&mt=1.q]): fly to its fork, the biggest
      // circle; the guess clears when the copy changes (it is about the copy's forks), stays when only the fork does.
      logCopyPick: function (m) {
        m = copyState(m);
        if (!m || md !== 21 || !reachHome(m, forkNow())) return;
        copy = m; tuned = forkNow(); logGuess = null; shotView = null;
        set(rateView(m, tuned, 0), true, true);
        ladderChanged();
      },
      logForkPick: function (m) {
        m = forkState(m);
        if (!m || md !== 21 || !reachHome(copyNow(), m)) return;
        tuned = m; copy = copyNow(); shotView = null;
        set(rateView(copy, m, 0), true, true);
        ladderChanged();
      },
      logFly: function (d) {
        if (md !== 21) return;
        var v = rateView(copyNow(), forkNow(), d);
        if (v) { shotView = null; set(v, true, true); ladderChanged(); }
      },
      // Rung 21: guess whose gap / r climbs fastest among this copy's forks (a fork key, or 'same').
      logGuess: function (g) {
        if (md !== 21 || logGuess !== null || !FORK_LIST.every(function (f) { return chainReady(21, copyNow(), f); }) || FORK_LIST.map(copyKey).concat(['same']).indexOf(g) < 0) return;
        logGuess = g;
        ladderChanged();
      },
      // Rung 20: pick a copy (a new history entry, URL md=20&mc=k.N[&mt=1.q]): fly to its fork, the biggest circle;
      // the guess clears.
      rateCopyPick: function (m) {
        m = copyState(m);
        if (!m || md !== 20 || !reachHome(m, forkNow())) return;
        copy = m; tuned = forkNow(); rateGuess = null; shotView = null;
        set(rateView(m, tuned, 0), true, true);
        ladderChanged();
      },
      // Rung 20: pick the fork (a bulb's junction, URL mt=1.q): the copy's twin of it; the guess clears.
      rateForkPick: function (m) {
        m = forkState(m);
        if (!m || md !== 20 || !reachHome(copyNow(), m)) return;
        tuned = m; copy = copyNow(); rateGuess = null; shotView = null;
        set(rateView(copy, m, 0), true, true);
        ladderChanged();
      },
      // Rung 20: fly to decade d's circle (0 = the biggest, 4 = 10⁴ times smaller).
      rateFly: function (d) {
        if (md !== 20) return;
        var v = rateView(copyNow(), forkNow(), d);
        if (v) { shotView = null; set(v, true, true); ladderChanged(); }
      },
      // Rung 20: guess how much the Mandelbrot gap shrinks when the circle shrinks 10× (a choice id: two, less, ten, hundred).
      rateGuess: function (g) {
        var R = md === 20 && chainReady(20, copyNow(), forkNow()) && wiggleRate(copyNow(), forkNow());
        if (!R || rateGuess !== null || !R.choices.some(function (q) { return q.id === g; })) return;
        rateGuess = g;
        ladderChanged();
      },
      turnGuess: function (g) {
        var S = md === 18 && nearReady(18, copyNow(), forkNow()) && turnStretch(copyNow(), forkNow());
        if (!S || turnGuess !== null || S.choices.indexOf(g) < 0) return;
        turnGuess = g;
        if (turnOpen(view, copyNow(), forkNow())) { shotView = null; render(); }
        ladderChanged();
      },
      // Rung 6 / 7: the learner's guess at the loop of the bulb on show; rung 8: at the pieces meeting at
      // its pinch (reveals the answer either way).
      guess: function (n) {
        if (!(n > 0) || !((md === 6 && farey) || (md === 7 && bob && bob.b) || (md === 8 && jbOpen(view, jbNow())))) return;
        guessed = n; ladderChanged();
      },
      // Rung 5: number the arms at the junction on / off (count first, then check).
      setArms: function (on) { on = !!on; if (on === armsOn) return; armsOn = on; ladderChanged(); },
      ladder: function () { return md ? ladderState() : { md: 0 }; },
      zoomIn: function () { set(zoomAt(view, W / 2, H / 2, 2, W, H), true); },
      zoomOut: function () { set(zoomAt(view, W / 2, H / 2, 0.5, W, H), true); },
      home: function () { set(homeOf(view), true); },
      julia: function () { toggleJulia(); },
      view: function () { return view; }
    };
  }

  api.mount = mount;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.OpenMathMandel = api;
})(typeof window !== 'undefined' ? window : this);
