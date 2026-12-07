// OpenMath tests — `node test.js`. Fails (exit 1) if the explorer's seams break:
// the math (Mandelbrot + Julia + Sierpinski + Koch), the no-stretch view, zoom anchoring, URL = state, and the page wiring + STATUS truth.
'use strict';
const fs = require('fs');
const path = require('path');
const M = require('./mandel.js');
const R = require('./rule.js');

let failed = 0, passed = 0;
function ok(cond, name) { if (cond) passed++; else { failed++; console.error('FAIL ' + name); } }
const near = (a, b, eps) => Math.abs(a - b) <= eps;

// --- the formula ----------------------------------------------------------------
ok(M.escape(0, 0, 500) === -1, 'c = 0 is inside the set');
ok(M.escape(-1, 0, 500) === -1, 'c = -1 (period-2 bulb) is inside');
ok(M.escape(-2, 0, 500) === -1, 'c = -2 (tip of the needle) is inside');
ok(M.escape(-0.1226, 0.7449, 2000) === -1, 'c = -0.1226+0.7449i (period-3 bulb centre) is inside');
ok(M.escape(1, 0, 500) > 0, 'c = 1 escapes');
ok(M.escape(0.26, 0, 500) > 0, 'c = 0.26 escapes (just right of the cusp)');
ok(M.escape(2, 2, 500) > 0 && M.escape(2, 2, 500) < 3, 'c = 2+2i escapes almost at once');
// Brute force agrees with the cardioid/bulb shortcut on a grid of points.
let agree = true;
for (let x = -2.1; x <= 0.6; x += 0.05) for (let y = -1.2; y <= 1.2; y += 0.05) {
  let zx = 0, zy = 0, i = 0;
  for (; i < 400 && zx * zx + zy * zy <= 256; i++) { const t = zx * zx - zy * zy + x; zy = 2 * zx * zy + y; zx = t; }
  const inside = i >= 400, got = M.escape(x, y, 400) === -1;
  if (inside !== got) { agree = false; console.error('  disagree at', x.toFixed(2), y.toFixed(2)); }
}
ok(agree, 'escape() shortcut matches brute-force z -> z^2 + c on a grid');
ok(M.maxIterFor(1) >= 100 && M.maxIterFor(1e6) > M.maxIterFor(1e3) && M.maxIterFor(1e12) <= 3000, 'more steps at deeper zoom, capped');

// --- colour ---------------------------------------------------------------------
const inside = M.colour(-1);
ok(inside.join() === '11,11,16', 'inside the set is the page background #0b0b10');
let colourOk = true;
for (let n = 0; n < 2000; n += 0.37) { const c = M.colour(n); if (c.length !== 3 || c.some(v => !(v >= 0 && v <= 255) || v !== Math.round(v))) colourOk = false; }
ok(colourOk, 'every escape colour is a valid rgb triple');

// --- whole set on open, no stretch -------------------------------------------------
for (const [w, h] of [[320, 400], [375, 469], [390, 488], [768, 480], [960, 600], [1440, 900]]) {
  const v = M.HOME;
  const tl = M.pxToComplex(v, 0, 0, w, h), br = M.pxToComplex(v, w, h, w, h);
  ok(tl.re < -2 && br.re > 0.47 && tl.im > 1.12 && br.im < -1.12, `whole set fits at ${w}x${h}`);
  const ux = (br.re - tl.re) / w, uy = (tl.im - br.im) / h;
  ok(near(ux, uy, 1e-12), `no stretch at ${w}x${h} (same units across and down)`);
}

// --- zoom keeps the point under the finger ----------------------------------------
{
  const w = 390, h = 488;
  let v = M.HOME;
  for (const [px, py, f] of [[100, 120, 2], [300, 400, 3.5], [10, 10, 0.5], [195, 244, 1e6]]) {
    const before = M.pxToComplex(v, px, py, w, h);
    v = M.zoomAt(v, px, py, f, w, h);
    const after = M.pxToComplex(v, px, py, w, h);
    const u = M.unitsPerPx(v, w, h);
    ok(near(before.re, after.re, u) && near(before.im, after.im, u), `zoomAt(${f}) keeps the point under (${px},${py})`);
  }
  const p = M.pan(M.HOME, 50, -30, w, h);
  const moved = M.complexToPx(p, M.HOME.x, M.HOME.y, w, h);
  ok(near(moved.px, w / 2 + 50, 1e-9) && near(moved.py, h / 2 - 30, 1e-9), 'pan moves the picture with the finger');
  ok(M.zoomAt(M.HOME, 0, 0, 1e30, w, h).z === M.MAX_ZOOM, 'zoom stops at MAX_ZOOM');
  ok(M.zoomAt(M.HOME, 0, 0, 1e-9, w, h).z === M.MIN_ZOOM, 'zoom out stops at MIN_ZOOM');
}

// --- URL = state --------------------------------------------------------------------
{
  const home = M.parseState('');
  ok(home.x === M.HOME.x && home.y === M.HOME.y && home.z === 1, 'no query = whole set');
  for (const bad of ['?x=abc&y=0&z=2', '?x=1', '?x=0&y=0&z=-5', '?x=0&y=0&z=0', '?x=Infinity&y=0&z=2', '?x=<script>&y=0&z=1']) {
    const s = M.parseState(bad);
    ok(s.x === M.HOME.x && s.y === M.HOME.y && s.z === 1, 'bad query falls back to whole set: ' + bad);
  }
  for (const v of [{ x: -0.743643887037151, y: 0.131825904205330, z: 2.5e9 }, { x: -1.25, y: 0.02, z: 40 }, { x: 0.3, y: -0.5, z: 1 }]) {
    const back = M.parseState(M.serializeState(v));
    const u = M.unitsPerPx(v, 390, 488);
    ok(near(back.x, v.x, u / 4) && near(back.y, v.y, u / 4) && near(back.z, v.z, v.z * 1e-3), 'URL round-trips to the same pixels at z=' + v.z);
  }
  const far = M.parseState('?x=99&y=-99&z=1e40');
  ok(far.x <= 2 && far.y >= -2 && far.z === M.MAX_ZOOM, 'out-of-range query is clamped');
  ok(M.isHome(M.HOME) && !M.isHome({ x: 0, y: 0, z: 1 }), 'isHome');
}

// --- Julia sets: same formula, c fixed, z = the pixel -------------------------------
{
  // Brute force: iterate z -> z^2 + c from z0 = the pixel.
  const brute = (zx, zy, cx, cy, n) => { let i = 0; for (; i < n && zx * zx + zy * zy <= 256; i++) { const t = zx * zx - zy * zy + cx; zy = 2 * zx * zy + cy; zx = t; } return i >= n; };
  let jAgree = true;
  for (const [cx, cy] of [[0, 0], [-1, 0], [-0.8, 0.156], [-0.7269, 0.1889], [0.285, 0.01], [-0.4, 0.6], [0.4, 0.4]]) {
    for (let x = -2; x <= 2; x += 0.05) for (let y = -2; y <= 2; y += 0.05) {
      if (brute(x, y, cx, cy, 300) !== (M.escapeJulia(x, y, cx, cy, 300) === -1)) { jAgree = false; console.error('  julia disagree', cx, cy, x.toFixed(2), y.toFixed(2)); }
    }
  }
  ok(jAgree, 'escapeJulia() matches brute-force z -> z^2 + c (z = pixel) on grids for 7 values of c');
  ok(M.escapeJulia(0.5, 0, 0, 0, 500) === -1 && M.escapeJulia(1.1, 0, 0, 0, 500) > 0, 'c = 0: Julia set is the unit disc');
  ok(M.escapeJulia(2, 2, -0.8, 0.156, 500) > 0 && M.escapeJulia(2, 2, -0.8, 0.156, 500) < 4, 'far z escapes almost at once');
  ok(M.sample({ x: 0, y: 0, z: 1 }, 1, 0, 300) === M.escape(1, 0, 300) && M.sample({ x: 0, y: 0, z: 1, j: 1, cx: -1, cy: 0 }, 0.3, 0.2, 300) === M.escapeJulia(0.3, 0.2, -1, 0, 300), 'renderer sampler picks the formula by mode');
  // c inside the Mandelbrot set <=> its Julia set is connected <=> z = 0 stays bounded (same orbit).
  let conn = true, nIn = 0, nOut = 0;
  for (let cx = -2.1; cx <= 0.6; cx += 0.03) for (let cy = -1.2; cy <= 1.2; cy += 0.03) {
    const inM = M.escape(cx, cy, 400) === -1, zeroBounded = M.escapeJulia(0, 0, cx, cy, 400) === -1;
    if (inM) nIn++; else nOut++;
    if (inM !== zeroBounded) { conn = false; console.error('  connectedness mismatch at', cx.toFixed(2), cy.toFixed(2)); }
  }
  ok(conn && nIn > 500 && nOut > 500, `c inside Mandelbrot <=> z = 0 bounded in its Julia set (${nIn} in, ${nOut} out)`);
  // Whole Julia set (|z| <= 2) on open at any width, no stretch.
  for (const [w, h] of [[296, 370], [320, 400], [375, 469], [390, 488], [768, 480], [1440, 900]]) {
    const v = M.homeOf({ j: 1, cx: -0.8, cy: 0.156 });
    const tl = M.pxToComplex(v, 0, 0, w, h), br = M.pxToComplex(v, w, h, w, h);
    ok(tl.re < -2 && br.re > 2 && tl.im > 2 && br.im < -2, `whole Julia set (|z|<=2) fits at ${w}x${h}`);
    ok(near((br.re - tl.re) / w, (tl.im - br.im) / h, 1e-12), `Julia: no stretch at ${w}x${h}`);
  }
  // Bridge: long-press / "Julia here" at a Mandelbrot pixel opens that same c, whole Julia set.
  const w = 390, h = 488, mv = { x: -0.7436, y: 0.1318, z: 300 };
  const jv = M.juliaAt(mv, 120, 300, w, h), c = M.pxToComplex(mv, 120, 300, w, h);
  ok(jv.j === 1 && near(jv.cx, c.re, M.unitsPerPx(mv, w, h)) && near(jv.cy, c.im, M.unitsPerPx(mv, w, h)), 'juliaAt() takes c from the pixel under the finger (to pixel precision)');
  ok(M.isHome(jv) && jv.z === M.JULIA_HOME.z, 'juliaAt() opens on the whole Julia set');
  // Zoom / pan stay in Julia mode with the same c.
  const z2 = M.zoomAt(jv, 50, 60, 3, w, h), p2 = M.pan(jv, 10, 10, w, h);
  ok(z2.j === 1 && z2.cx === jv.cx && z2.cy === jv.cy && p2.j === 1 && p2.cx === jv.cx, 'zoom and pan keep Julia mode and c');
  const before = M.pxToComplex(jv, 50, 60, w, h), after = M.pxToComplex(z2, 50, 60, w, h);
  ok(near(before.re, after.re, M.unitsPerPx(z2, w, h)) && near(before.im, after.im, M.unitsPerPx(z2, w, h)), 'Julia zoom keeps the point under the finger');
  ok(M.homeOf(z2).cx === jv.cx && M.isHome(M.homeOf(z2)), '"Whole set" in Julia mode = whole Julia set, same c');
  // URL = state for ?j=1&cx=&cy= (+ optional x, y, z).
  const s1 = M.serializeState(jv);
  ok(/^\?j=1&cx=[^&]+&cy=[^&]+$/.test(s1), 'Julia home URL is just ?j=1&cx=&cy= : ' + s1);
  const b1 = M.parseState(s1);
  ok(b1.j === 1 && b1.cx === jv.cx && b1.cy === jv.cy && M.isHome(b1), 'Julia home URL round-trips (c exact)');
  for (const v of [z2, { x: 0.12345678901, y: -0.4, z: 2.5e7, j: 1, cx: -0.7269, cy: 0.1889 }, { x: 1, y: 1, z: 1, j: 1, cx: 0.285, cy: 0.01 }]) {
    const back = M.parseState(M.serializeState(v)), u = M.unitsPerPx(v, w, h);
    ok(back.j === 1 && back.cx === v.cx && back.cy === v.cy && near(back.x, v.x, u / 4) && near(back.y, v.y, u / 4) && near(back.z, v.z, v.z * 1e-3), 'Julia URL round-trips to the same pixels at z=' + v.z);
  }
  for (const bad of ['?j=1', '?j=1&cx=abc&cy=0', '?j=1&cx=0', '?j=1&cx=<script>&cy=0', '?j=1&cx=Infinity&cy=0']) {
    const s = M.parseState(bad);
    ok(!s.j && s.x === M.HOME.x && s.z === 1, 'bad Julia query falls back to the whole Mandelbrot set: ' + bad);
  }
  const jb = M.parseState('?j=1&cx=-0.8&cy=0.156&x=abc&y=0&z=2');
  ok(jb.j === 1 && jb.cx === -0.8 && M.isHome(jb), 'good c with bad x/y/z = whole Julia set of that c');
  const jf = M.parseState('?j=1&cx=9&cy=-9&x=99&y=-99&z=1e40');
  ok(jf.cx === 2 && jf.cy === -2 && jf.x <= 2.5 && jf.y >= -2.5 && jf.z === M.MAX_ZOOM, 'out-of-range Julia query is clamped');
  ok(!M.parseState('?j=0&cx=1&cy=1&x=-1&y=0&z=2').j, 'j must be exactly 1');
  ok(M.serializeState({ x: -1, y: 0, z: 2 }).indexOf('j=') < 0, 'Mandelbrot URLs carry no Julia params');
}

// --- One URL, several exhibits: each owns its keys ---------------------------------
{
  const s = M.mergeSearch('?x=-1&y=0&z=4&f=k&n=5', ['x', 'y', 'z', 'j', 'cx', 'cy'], '?x=0.5&y=0.1&z=8');
  const q = M.parseQuery(s);
  ok(q.x === '0.5' && q.z === '8' && q.f === 'k' && q.n === '5', 'mergeSearch rewrites only the owner\'s keys: ' + s);
  ok(M.mergeSearch('?x=1&y=0&z=2', M.KEYS, '') === '', 'mergeSearch with nothing left = clean URL');
  const r = M.mergeSearch('?x=1&y=0&z=2&j=1&cx=0&cy=0', R.KEYS, '?f=k&n=2');
  ok(/^\?f=k&n=2&/.test(r) && M.parseState(r).j === 1 && M.parseState(r).z === 2, 'rule URL keeps the Mandelbrot/Julia state beside it: ' + r);
  ok(M.parseQuery('?a=%E0%A4%A&f=k').f === 'k', 'a malformed escape does not break the other params');
}

// --- One rule, repeated: Sierpinski + Koch ----------------------------------------
{
  const A0 = R.START_AREA;
  ok(near(R.triArea(R.START), A0, 1e-12) && near(A0, Math.sqrt(3), 1e-12), 'start triangle: side 2, area sqrt(3)');
  for (let n = 0; n <= R.SHAPES.s.maxN; n++) {
    const t = R.sierpinski(n), area = t.reduce((a, x) => a + R.triArea(x), 0);
    ok(t.length === Math.pow(3, n) && R.count('s', n) === t.length, `Sierpinski step ${n} has 3^${n} = ${Math.pow(3, n)} filled triangles`);
    ok(near(area / A0, Math.pow(0.75, n), 1e-9), `Sierpinski step ${n} keeps (3/4)^${n} of the area`);
    ok(t.every(x => near(R.triArea(x), A0 / Math.pow(4, n), 1e-12)), `Sierpinski step ${n}: every triangle is 1/4^${n} of the start`);
  }
  // Self-similarity: the bottom-left corner of step n is step n-1 shrunk by 1/2 toward that corner.
  {
    const s4 = R.sierpinski(4), s3 = R.sierpinski(3), ax = R.START[0], ay = R.START[1];
    const half = s3.map(t => t.map((v, i) => (i % 2 ? ay : ax) + (v - (i % 2 ? ay : ax)) / 2).map(v => v.toFixed(9)).join());
    const inCorner = new Set(s4.map(t => t.map(v => v.toFixed(9)).join()));
    ok(half.every(k => inCorner.has(k)), 'Sierpinski: each corner of step n is step n-1 at half size (self-similar)');
  }
  // Holes really are holes: the centroid of the start triangle is empty from step 1 on.
  const inTri = (t, x, y) => { const d = (ax, ay, bx, by) => (bx - ax) * (y - ay) - (by - ay) * (x - ax); const a = d(t[0], t[1], t[2], t[3]), b = d(t[2], t[3], t[4], t[5]), c = d(t[4], t[5], t[0], t[1]); return (a >= 0 && b >= 0 && c >= 0) || (a <= 0 && b <= 0 && c <= 0); };
  ok(R.sierpinski(0).some(t => inTri(t, 0, 0)) && !R.sierpinski(1).some(t => inTri(t, 0, 0)) && !R.sierpinski(5).some(t => inTri(t, 0, 0)), 'Sierpinski: the middle is cut out from step 1');
  const P0 = R.perimeter(R.START);
  let prevA = 0, kochOk = true;
  for (let n = 0; n <= R.SHAPES.k.maxN; n++) {
    const p = R.koch(n), edges = p.length / 2, area = R.polyArea(p) / A0;
    ok(edges === 3 * Math.pow(4, n) && R.count('k', n) === edges, `Koch step ${n} has 3*4^${n} = ${3 * Math.pow(4, n)} edges`);
    ok(near(R.perimeter(p) / P0, Math.pow(4 / 3, n), 1e-9), `Koch step ${n} perimeter is (4/3)^${n} x start`);
    ok(near(area, 8 / 5 - 3 / 5 * Math.pow(4 / 9, n), 1e-9), `Koch step ${n} area is 8/5 - 3/5*(4/9)^${n} of the start`);
    if (!(area > prevA && area < 8 / 5)) kochOk = false;
    prevA = area;
  }
  ok(kochOk && near(prevA, 8 / 5, 3e-3), 'Koch area grows every step and converges to 8/5 of the start triangle (never past it)');
  ok(R.koch(3).every((v, i, a) => i % 2 || Math.hypot(a[i], a[i + 1]) <= 2 / Math.sqrt(3) + 1e-9), 'Koch bumps point outward and stay inside the circumcircle');
  // Whole shape on open at any width, no stretch.
  for (const [w, h] of [[296, 370], [320, 400], [375, 469], [390, 488], [768, 480], [1440, 900]]) {
    for (const f of ['s', 'k']) {
      const v = R.homeOf({ f, n: 3 }), tl = R.pxToPoint(v, 0, 0, w, h), br = R.pxToPoint(v, w, h, w, h);
      const pts = f === 'k' ? R.koch(4) : R.START;
      let fits = true;
      for (let i = 0; i < pts.length; i += 2) if (!(pts[i] > tl.re && pts[i] < br.re && pts[i + 1] < tl.im && pts[i + 1] > br.im)) fits = false;
      ok(fits, `whole ${f === 'k' ? 'Koch snowflake' : 'Sierpinski triangle'} fits at ${w}x${h}`);
      ok(near((br.re - tl.re) / w, (tl.im - br.im) / h, 1e-12), `${f}: no stretch at ${w}x${h}`);
    }
  }
  // Reused view maths: zoom anchors the finger point, pan follows the finger, mode + step kept.
  {
    const w = 390, h = 488, v0 = R.homeOf({ f: 'k', n: 4 });
    const before = R.pxToPoint(v0, 80, 300, w, h), v1 = R.zoomAt(v0, 80, 300, 4, w, h), after = R.pxToPoint(v1, 80, 300, w, h);
    ok(near(before.re, after.re, R.unitsPerPx(v1, w, h)) && near(before.im, after.im, R.unitsPerPx(v1, w, h)) && v1.f === 'k' && v1.n === 4, 'rule zoom keeps the point under the finger, shape and step');
    const p = R.pan(v0, 30, -20, w, h), at = R.pointToPx(p, v0.x, v0.y, w, h);
    ok(near(at.px, w / 2 + 30, 1e-9) && near(at.py, h / 2 - 20, 1e-9), 'rule pan moves the picture with the finger');
    ok(R.zoomAt(v0, 0, 0, 1e9, w, h).z === R.MAX_ZOOM && R.zoomAt(v0, 0, 0, 1e-9, w, h).z === R.MIN_ZOOM, 'rule zoom is clamped');
    ok(typeof M.viewMaths === 'function' && !/function unitsPerPx|function zoomAt|function pan\(/.test(fs.readFileSync(path.join(__dirname, 'rule.js'), 'utf8')), 'rule.js reuses mandel.js view maths (no forked copy)');
  }
  // URL = state for f, n, fx, fy, fz.
  {
    ok(R.serializeState(R.homeOf(R.DEFAULT)) === '', 'default rule view writes nothing to the URL');
    const d = R.parseState('');
    ok(d.f === 's' && d.n === R.DEFAULT.n && R.isHome(d), 'no query = Sierpinski, default step, whole shape');
    const k5 = R.parseState('?f=k&n=5');
    ok(k5.f === 'k' && k5.n === 5 && R.isHome(k5) && R.serializeState(k5) === '?f=k&n=5', 'Koch step 5 home URL round-trips: ?f=k&n=5');
    for (const v of [{ f: 'k', n: 6, x: 0.523456789, y: -0.31, z: 812.5 }, { f: 's', n: 8, x: -0.9, y: -0.5, z: 64 }, { f: 's', n: 0, x: 0.1, y: 0.2, z: 1.5 }]) {
      const back = R.parseState(R.serializeState(v)), u = R.unitsPerPx(v, 390, 488);
      ok(back.f === v.f && back.n === v.n && near(back.x, v.x, u / 4) && near(back.y, v.y, u / 4) && near(back.z, v.z, v.z * 1e-3), `rule URL round-trips to the same pixels: ${v.f} step ${v.n} z=${v.z}`);
    }
    for (const bad of ['?f=x&n=2', '?f=k&n=abc', '?f=k&n=-1', '?f=k&n=2.5', '?f=k&n=<script>', '?f=s&n=3&fx=abc&fy=0&fz=2', '?f=s&n=3&fx=0&fy=0&fz=0']) {
      const s = R.parseState(bad);
      ok(['s', 'k'].includes(s.f) && Number.isInteger(s.n) && s.n >= 0 && s.n <= R.SHAPES[s.f].maxN && R.isHome(s), 'bad rule query falls back to a whole shape: ' + bad);
    }
    const big = R.parseState('?f=k&n=99&fx=50&fy=-50&fz=1e40');
    ok(big.n === R.SHAPES.k.maxN && big.x <= 1.6 && big.y >= -1.6 && big.z === R.MAX_ZOOM, 'out-of-range rule query is clamped');
    const both = '?x=-0.5&y=0.1&z=8&f=k&n=2&fx=0.2&fy=0&fz=3';
    ok(M.parseState(both).z === 8 && R.parseState(both).z === 3 && R.parseState(both).f === 'k', 'Mandelbrot and rule state live side by side in one URL');
    ok(R.serializeState({ f: 'k', n: 2, x: 0.3, y: 0, z: 3 }).split(/[?&]/).filter(Boolean).every(kv => R.KEYS.includes(kv.split('=')[0])), 'rule URLs only use the rule\'s own keys');
  }
}

// --- page wiring + public STATUS truth ----------------------------------------------
{
  const html = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
  ok(/<canvas id="mandel"[^>]*tabindex="0"/.test(html), 'page has the keyboard-focusable explorer canvas');
  ok(/<script src="\/mandel\.js"><\/script>/.test(html), 'page loads /mandel.js');
  ok(html.indexOf('src="/mandel.js"') < html.indexOf('M.mount('), 'mandel.js loads before it is mounted');
  ok(/touch-action:none/.test(html), 'canvas owns touch (no page scroll fighting the pinch)');
  ok(/prefers-reduced-motion/.test(html), 'skeleton shimmer respects reduced motion');
  for (const id of ['zIn', 'zOut', 'zHome', 'stage', 'zoomNum', 'coord', 'limit']) ok(html.includes(`id="${id}"`), 'page has #' + id);
  ok(!/first release in preparation/.test(html), 'STATUS no longer claims nothing is released');
  const st = /<span class="status"[^>]*data-en="([^"]+)"[^>]*data-zh="([^"]+)"/.exec(html);
  ok(st && /Mandelbrot/.test(st[1]) && /Mandelbrot/.test(st[2]), 'STATUS (EN + 繁中) names the shipped exhibit');
  ok(st && /Julia/.test(st[1]) && /Julia/.test(st[2]) && !/Next: Julia/.test(st[1]) && !/下一步：Julia/.test(st[2]), 'STATUS (EN + 繁中) names Julia sets as shipped, not next');
  ok(st && /Sierpinski/.test(st[1]) && /Sierpinski/.test(st[2]) && /Koch/.test(st[1]) && /Koch/.test(st[2]) && !/Next: Sierpinski/.test(st[1]) && !/下一步：Sierpinski/.test(st[2]), 'STATUS (EN + 繁中) names Sierpinski + Koch as shipped, not next');
  ok(st && /Next: nature/.test(st[1]) && /下一步：大自然/.test(st[2]), 'STATUS (EN + 繁中) names the next step: nature\'s fractals');
  ok(/<canvas id="rule"[^>]*tabindex="0"/.test(html), 'page has the keyboard-focusable rule canvas');
  ok(/<script src="\/rule\.js"><\/script>/.test(html) && html.indexOf('src="/mandel.js"') < html.indexOf('src="/rule.js"') && html.indexOf('src="/rule.js"') < html.indexOf('R.mount('), 'rule.js loads after mandel.js and before it is mounted');
  for (const id of ['rstage', 'shapeS', 'shapeK', 'rSlider', 'rMore', 'rLess', 'rIn', 'rOut', 'rHome', 'rStep', 'rCount', 'rRule']) ok(html.includes(`id="${id}"`), 'page has #' + id);
  ok(/rx\.more\b/.test(html) && /rx\.setStep\(/.test(html) && /rx\.setShape\('k'\)/.test(html), 'step button, slider and shape toggle are wired');
  ok(/\.seg button,\.steps button\{[^}]*height:44px/.test(html), 'rule controls are 44px touch targets');
  ok(html.includes('id="juliaBtn"') && /ex\.julia\b/.test(html), 'page has the "Julia here" button wired to the explorer');
  ok(html.includes('id="aim"') && html.includes('id="juliaNote"'), 'page has the centre cross and the Julia explainer');
  ok(/-webkit-touch-callout:none/.test(html), 'long-press does not open the browser callout');
  ok(/<meta property="og:image" content="https:\/\/openmath\.dawnstudio\.app\/og\.png">/.test(html) && fs.existsSync(path.join(__dirname, 'og.png')), 'link media card present (og:image exists)');
  // Every bilingual element carries both languages.
  const pairs = html.match(/data-en="[^"]*"/g).length, zhs = html.match(/data-zh="[^"]*"/g).length;
  ok(pairs === zhs, 'every data-en has a data-zh');
}

console.log(`${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
