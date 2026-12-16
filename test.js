// OpenMath tests — `node test.js`. Fails (exit 1) if the explorer's seams break:
// the math (Mandelbrot + Julia + Sierpinski + Koch + tree + fern + the depth ladders: counts, box-counting, the z orbit and squaring's spin), the no-stretch view, zoom anchoring, URL = state, and the page wiring + STATUS truth.
'use strict';
const fs = require('fs');
// Step 73: a flat ray (Float64Array x0, y0, x1, y1, …) compared as the [x, y] pairs it was made from (JSON.stringify's replacer).
const flatPairs = (k, v) => (ArrayBuffer.isView(v) ? Array.from({ length: v.length >> 1 }, (_, i) => [v[2 * i], v[2 * i + 1]]) : v);
const path = require('path');
const M = require('./mandel.js');
const R = require('./rule.js');

let failed = 0, passed = 0;
const asyncChecks = [];  // seams that settle on a timer (rung 39's worker fallback); the run ends when they have
function ok(cond, name) { if (cond) passed++; else { failed++; console.error('FAIL ' + name); } }
const near = (a, b, eps) => Math.abs(a - b) <= eps;
// Step 51: the explorer's page wiring lives in /explorer.js, loaded by a <script src> on index.html. Every page-wiring
// test reads the page as the browser runs it: index.html with explorer.js put back where its tag stands (its one-line
// header comment left out), so each check follows the code into its own file field by field.
const EXPLORER_TAG = '<script src="/explorer.js"></script>';
function explorerBody() { const s = fs.readFileSync(path.join(__dirname, 'explorer.js'), 'utf8'); return s.slice(s.indexOf('\n') + 1); }
function readPage() {
  const raw = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8'), i = raw.indexOf(EXPLORER_TAG);
  if (i < 0 || raw.indexOf(EXPLORER_TAG, i + 1) >= 0) return raw;  // the step-51 checks fail loudly on a missing or doubled tag
  return raw.slice(0, i) + '<script>\n' + explorerBody() + '</script>' + raw.slice(i + EXPLORER_TAG.length);
}

// Step 57: STATUS is three parts in one <div class="status" id="status">: the head and the newest steps in spans (shown text =
// data-en), the older steps only in #statusOlder's data-old-en / data-old-zh until #statusOld (a <details>) is opened. Its whole
// text, in page order, is head + ' ' + older + ' ' + newest (EN) and head + older + newest (繁中): the checks below read that.
function statusOf(html) {
  const d = /<div class="status" id="status"><span id="statusHead" data-en="([^"]*)" data-zh="([^"]*)">[^<]*<\/span><details id="statusOld"><summary [^>]*>[^<]*<\/summary><span id="statusOlder" data-old-en="([^"]*)" data-old-zh="([^"]*)"><\/span><\/details><span id="statusNew" data-en="([^"]*)" data-zh="([^"]*)">[^<]*<\/span><\/div>/.exec(html);
  return d && [d[0], [d[1], d[3], d[5]].join(' '), d[2] + d[4] + d[6]];
}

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

// --- Nature's fractals: the branching tree + Barnsley's fern ----------------------
{
  const T = R.TREE;
  for (const [a, r] of [[T.a, T.r], [35, 0.75], [12, 0.62], [50, 0.68], [0, 0.5], [90, 0.8]]) {
    for (let n = 0; n <= R.SHAPES.t.maxN; n++) {
      const lv = R.tree(n, a, r), all = lv.reduce((s, l) => s + l.length / 4, 0);
      ok(lv.length === n + 1 && all === Math.pow(2, n + 1) - 1 && R.count('t', n) === all, `tree a=${a} r=${r} step ${n} has 2^${n + 1} - 1 = ${Math.pow(2, n + 1) - 1} branches`);
      let lenOk = true, total = 0;
      lv.forEach((l, k) => {
        if (l.length / 4 !== Math.pow(2, k)) lenOk = false;
        for (let i = 0; i < l.length; i += 4) {
          const len = Math.hypot(l[i + 2] - l[i], l[i + 3] - l[i + 1]);
          total += len;
          if (!near(len, Math.pow(r, k), 1e-9)) lenOk = false;
        }
      });
      ok(lenOk, `tree a=${a} r=${r} step ${n}: level k has 2^k branches, each r^k long (shrinks by ${r} per level)`);
      ok(near(total, R.treeLength(n, r), 1e-9) && near(total, Array.from({ length: n + 1 }, (_, k) => Math.pow(2 * r, k)).reduce((s, x) => s + x, 0), 1e-9), `tree a=${a} r=${r} step ${n}: total length = 1 + 2r + ... + (2r)^${n}`);
    }
    // Each child starts at its parent's end, turned by exactly +a / -a.
    const lv = R.tree(4, a, r);
    let attach = true;
    for (let k = 1; k < lv.length; k++) for (let i = 0; i < lv[k].length; i += 4) {
      const p = lv[k - 1], j = Math.floor(i / 8) * 4, c = lv[k];
      const pa = Math.atan2(p[j + 3] - p[j + 1], p[j + 2] - p[j]), ca = Math.atan2(c[i + 3] - c[i + 1], c[i + 2] - c[i]);
      let turn = (ca - pa) * 180 / Math.PI; turn = ((turn + 540) % 360) - 180;
      if (!near(c[i], p[j + 2], 1e-12) || !near(c[i + 1], p[j + 3], 1e-12) || !near(Math.abs(turn), a, 1e-9)) attach = false;
    }
    ok(attach, `tree a=${a} r=${r}: every child grows from its parent's tip, turned by ${a} degrees`);
    // Whole tree (its last step) fits on open at any width, no stretch; stepping never rescales it.
    const fit = R.treeFit(a, r), full = [].concat(...R.tree(R.SHAPES.t.maxN, a, r));
    for (const [w, h] of [[296, 370], [320, 400], [390, 488], [1440, 900]]) {
      const v = R.homeOf({ f: 't', n: 5, a, r }), tl = R.pxToPoint(v, 0, 0, w, h), br = R.pxToPoint(v, w, h, w, h);
      let fits = true;
      for (let i = 0; i < full.length; i += 2) {
        const x = (full[i] - fit.cx) * fit.s, y = (full[i + 1] - fit.cy) * fit.s;
        if (!(x > tl.re && x < br.re && y < tl.im && y > br.im)) fits = false;
      }
      ok(fits && near((br.re - tl.re) / w, (tl.im - br.im) / h, 1e-12), `whole tree a=${a} r=${r} fits at ${w}x${h}, no stretch`);
    }
  }
  // Self-similarity: the left subtree of step n is step n-1, scaled by r and turned by a, from the trunk tip.
  {
    const a = 30, r = 0.7, rad = a * Math.PI / 180, big = R.tree(5, a, r), small = R.tree(4, a, r);
    const cos = Math.cos(rad), sin = Math.sin(rad);
    const map = (x, y) => [0 + r * (x * cos - y * sin), 1 + r * (x * sin + y * cos)];
    const have = new Set([].concat(...big.slice(1).map(l => { const o = []; for (let i = 0; i < l.length; i += 4) o.push([l[i], l[i + 1], l[i + 2], l[i + 3]].map(v => v.toFixed(9)).join()); return o; })));
    let sim = true;
    small.forEach(l => { for (let i = 0; i < l.length; i += 4) { const p = map(l[i], l[i + 1]), q = map(l[i + 2], l[i + 3]); if (!have.has([p[0], p[1], q[0], q[1]].map(v => v.toFixed(9)).join())) sim = false; } });
    ok(sim, 'tree: each side branch is the whole tree one step smaller (self-similar)');
  }
  // Fern: four rules, probabilities sum to 1, every dot inside the known box, seeded + growing.
  ok(R.FERN.length === 4 && near(R.FERN.reduce((s, m) => s + m.p, 0), 1, 1e-12), 'fern: four rules, weights sum to 1');
  {
    const [x0, y0, x1, y1] = R.FERN_BOX;
    let inBox = true, grows = true, prev = null;
    for (let n = 0; n <= R.SHAPES.b.maxN; n++) {
      const p = R.fern(n);
      ok(p.length === 2 * 10 * Math.pow(4, n) && R.count('b', n) === p.length / 2, `fern step ${n} has 10*4^${n} = ${10 * Math.pow(4, n)} dots`);
      for (let i = 0; i < p.length; i += 2) if (!(p[i] > x0 && p[i] < x1 && p[i + 1] >= y0 && p[i + 1] < y1)) { inBox = false; }
      if (prev && !prev.every((v, i) => v === p[i])) grows = false;
      prev = Array.from(p);
    }
    ok(inBox, 'fern: every dot stays inside the known box -2.1820 < x < 2.6558, 0 <= y < 9.9983');
    ok(grows, 'fern: step n is the start of step n+1 (one more step only adds dots)');
    const b = R.bbox(R.fern(R.SHAPES.b.maxN));
    ok(b[0] < -2.1 && b[2] > 2.55 && b[3] > 9.9, 'fern: the last step reaches out to the edges of its box (the whole fern is drawn)');
    // Self-similarity: the "smaller fern" rule maps the fern into itself — its image of the dots lands on dots.
    const pts = R.fern(6), m = R.FERN[1], grid = new Set(), cell = 0.05, key = (x, y) => Math.round(x / cell) + ',' + Math.round(y / cell);
    for (let i = 0; i < pts.length; i += 2) grid.add(key(pts[i], pts[i + 1]));
    let hit = 0, tot = 0;
    for (let i = 0; i < pts.length; i += 2 * 37) { tot++; if (grid.has(key(m.a * pts[i] + m.b * pts[i + 1] + m.e, m.c * pts[i] + m.d * pts[i + 1] + m.f))) hit++; }
    ok(hit / tot > 0.97, `fern: the whole fern, shrunk and leaned, lands on the fern (${(100 * hit / tot).toFixed(1)}%)`);
    for (const [w, h] of [[296, 370], [390, 488], [1440, 900]]) {
      const v = R.homeOf({ f: 'b', n: 4 }), tl = R.pxToPoint(v, 0, 0, w, h), br = R.pxToPoint(v, w, h, w, h), F = R.FERN_FIT;
      const c = [[x0, y0], [x1, y1]].map(([x, y]) => [(x - F.cx) * F.s, (y - F.cy) * F.s]);
      ok(c.every(([x, y]) => x > tl.re && x < br.re && y < tl.im && y > br.im) && near((br.re - tl.re) / w, (tl.im - br.im) / h, 1e-12), `whole fern fits at ${w}x${h}, no stretch`);
    }
  }
  // URL = state for f=t / f=b and the tree knobs ta, tr.
  {
    const t = R.parseState('?f=t&n=7');
    ok(t.f === 't' && t.n === 7 && t.a === R.TREE.a && t.r === R.TREE.r && R.isHome(t) && R.serializeState(t) === '?f=t&n=7', 'tree home URL with default knobs round-trips: ?f=t&n=7');
    const b = R.parseState('?f=b&n=6');
    ok(b.f === 'b' && b.n === 6 && R.serializeState(b) === '?f=b&n=6', 'fern URL round-trips: ?f=b&n=6');
    for (const v of [{ f: 't', n: 9, a: 40, r: 0.75, x: 0.2, y: -0.3, z: 12.5 }, { f: 't', n: 12, a: 0, r: 0.45, x: 0, y: 0, z: 1 }, { f: 't', n: 0, a: 90, r: 0.8, x: -1.2, y: 1.1, z: 640 }, { f: 'b', n: 7, x: 0.4, y: -0.6, z: 30 }]) {
      const s = R.serializeState(R.normalize(v)), back = R.parseState(s), u = R.unitsPerPx(v, 390, 488);
      ok(back.f === v.f && back.n === v.n && (v.f !== 't' || (back.a === v.a && back.r === v.r)) && near(back.x, v.x, u / 4) && near(back.y, v.y, u / 4) && near(back.z, v.z, v.z * 1e-3), `rule URL round-trips: ${v.f} step ${v.n}${v.f === 't' ? ` a=${v.a} r=${v.r}` : ''} z=${v.z} (${s})`);
    }
    ok(R.serializeState(R.normalize({ f: 'k', n: 2, a: 40, r: 0.5, x: 0, y: 0, z: 1 })).indexOf('ta=') < 0, 'tree knobs are written only for the tree');
    for (const bad of ['?f=t&n=3&ta=abc', '?f=t&n=3&ta=-5', '?f=t&n=3&ta=<b>', '?f=t&n=3&tr=x', '?f=t&n=3&tr=Infinity']) {
      const s = R.parseState(bad);
      ok(s.f === 't' && s.n === 3 && Number.isInteger(s.a) && s.a >= R.TREE.minA && s.a <= R.TREE.maxA && s.r >= R.TREE.minR && s.r <= R.TREE.maxR, 'bad tree knobs fall back inside range: ' + bad);
    }
    const big = R.parseState('?f=t&n=99&ta=99&tr=5');
    ok(big.n === R.SHAPES.t.maxN && big.a === R.TREE.maxA && big.r === R.TREE.maxR, 'out-of-range tree query is clamped');
    // One URL: Mandelbrot + Julia state beside the tree, each exhibit rewrites only its own keys.
    const tv = R.normalize({ f: 't', n: 8, a: 35, r: 0.75, x: 0.1, y: 0.2, z: 4 });
    const url = M.mergeSearch('?x=-0.5&y=0.1&z=8&j=1&cx=-0.8&cy=0.156&f=k&n=2&fx=0.3&fy=0&fz=3', R.KEYS, R.serializeState(tv));
    const mm = M.parseState(url), rr = R.parseState(url);
    ok(mm.j === 1 && mm.cx === -0.8 && mm.z === 8 && rr.f === 't' && rr.n === 8 && rr.a === 35 && rr.r === 0.75 && near(rr.z, 4, 1e-9), 'tree state lives beside Mandelbrot/Julia state in one URL: ' + url);
    const back = M.mergeSearch(url, M.KEYS, M.serializeState({ x: -1, y: 0, z: 2 }));
    ok(R.parseState(back).a === 35 && R.parseState(back).f === 't' && M.parseState(back).z === 2, 'moving the Mandelbrot view keeps the tree knobs: ' + back);
    // Changing shape or step keeps the tree knobs; zoom and pan keep them too.
    const z = R.zoomAt(tv, 10, 10, 3, 390, 488);
    ok(z.a === 35 && z.r === 0.75 && z.f === 't' && z.n === 8 && R.withView(tv, { f: 's' }).a === 35, 'zoom, pan and shape changes keep the tree knobs');
  }
}

// --- the depth ladder (rung 1: how many; rung 2: how rough) ------------------------
{
  // Rung 1: the count table is R.count, row for row, for every shape and every step.
  for (const f of ['s', 'k', 't', 'b']) {
    for (let n = 0; n <= R.SHAPES[f].maxN; n++) {
      const rows = R.ladderRows(f, n, R.TREE.r);
      ok(rows.length === n + 1 && rows.every((w, k) => w.n === k && w.pieces === R.count(f, k)), `ladder rung 1: ${f} step ${n} table = R.count(${f}, 0..${n})`);
    }
    const rows = R.ladderRows(f, R.SHAPES[f].maxN, 0.6);
    if (f === 's') ok(rows.every((w, k) => (!k || w.times === 3) && near(w.size, Math.pow(2, -k), 1e-15)), 'rung 1 Sierpinski: x3 each step, each side 1/2^n');
    if (f === 'k') ok(rows.every((w, k) => (!k || w.times === 4) && near(w.size, Math.pow(3, -k), 1e-15)), 'rung 1 Koch: x4 each step, each edge 1/3^n');
    if (f === 't') ok(rows.every((w, k) => (!k || w.pieces - rows[k - 1].pieces === Math.pow(2, k)) && near(w.size, Math.pow(0.6, k), 1e-12)), 'rung 1 tree: step k adds 2^k twigs, each r^k long');
    if (f === 'b') ok(rows.every((w, k) => (!k || w.times === 4) && w.size === null), 'rung 1 fern: x4 dots each step, a dot has no size');
  }
  // Rung 2: halve the ruler, count the boxes. Lands on the known dimensions.
  const S = R.boxCount('s', 8), K = R.boxCount('k', 7), B = R.boxCount('b', 7);
  ok(Math.abs(S.dim - Math.log(3) / Math.log(2)) <= 0.05, `rung 2: Sierpinski step 8 box-counting ${S.dim.toFixed(3)} is within 0.05 of log3/log2 = 1.585`);
  ok(Math.abs(K.dim - Math.log(4) / Math.log(3)) <= 0.05, `rung 2: Koch step 7 box-counting ${K.dim.toFixed(3)} is within 0.05 of log4/log3 = 1.262`);
  ok(B.dim >= 1.7 && B.dim <= 1.8, `rung 2: fern step 7 box-counting ${B.dim.toFixed(3)} is 1.7-1.8`);
  ok(near(R.EXACT_DIM.s, 1.585, 5e-4) && near(R.EXACT_DIM.k, 1.262, 5e-4), 'rung 2 quotes the exact answers to 3 places');
  for (const [name, bc] of [['Sierpinski', S], ['Koch', K], ['fern', B]]) {
    ok(bc.N.length === R.BOX.K + 1 && bc.N[0] === 1 && bc.N.every((x, k) => !k || (x >= bc.N[k - 1] && x <= 4 * bc.N[k - 1])), `rung 2 ${name}: halving the ruler never loses boxes, at most x4`);
    ok(bc.cells.every((c, k) => c.length === 2 * bc.N[k]), `rung 2 ${name}: the boxes drawn are the boxes counted`);
  }
  // A sheet is 2: the filled start triangle (Sierpinski step 0) is near 2; a line is 1: the bare start triangle's edge.
  ok(R.boxCount('s', 0).dim > 1.75, 'rung 2: a filled triangle (step 0) counts near 2, a sheet');
  ok(Math.abs(R.boxCount('k', 0).dim - 1) < 0.1, 'rung 2: a plain triangle edge (Koch step 0) counts near 1, a line');
  // The tree's roughness depends on bend + shrink: shrink more -> smoother.
  const tl = R.boxCount('t', 12, 14, 0.62).dim, tt = R.boxCount('t', 12, 38, 0.77).dim;
  ok(tl > 1 && tt < 2 && tl < tt, `rung 2: tree roughness moves with the knobs (lightning ${tl.toFixed(2)} < broccoli ${tt.toFixed(2)})`);
  ok(R.boxCount('s', 8) === S, 'rung 2 results are cached (stepping the ruler does not recount)');

  // URL: the ladder owns one key, d = 1 | 2; closed writes nothing.
  ok(R.KEYS.includes('d') && !M.KEYS.includes('d'), 'the ladder key d belongs to the rule exhibit only');
  ok(R.parseState('').d === 0 && R.serializeState(R.homeOf(R.DEFAULT)) === '', 'ladder closed by default, writes nothing');
  ok(R.parseState('?d=1').d === 1 && R.serializeState(R.parseState('?d=1')) === '?d=1', 'rung 1 URL round-trips: ?d=1');
  ok(R.serializeState(R.parseState('?f=k&n=7&d=2')) === '?f=k&n=7&d=2', 'rung 2 URL round-trips beside shape + step: ?f=k&n=7&d=2');
  for (const bad of ['?d=3', '?d=0', '?d=x', '?d=', '?d=1.5', '?d=-1']) ok(R.parseState(bad).d === 0 && R.serializeState(R.parseState(bad)).indexOf('d=') < 0, 'bad ladder key closes the ladder: ' + bad);
  const lv = R.normalize({ f: 't', n: 9, d: 2, a: 40, r: 0.66, x: 0.2, y: -0.1, z: 3 });
  const lurl = M.mergeSearch('?x=-0.75&y=0.1&z=16&j=1&cx=-0.4&cy=0.6', R.KEYS, R.serializeState(lv));
  const lm = M.parseState(lurl), lr = R.parseState(lurl);
  ok(lm.j === 1 && lm.cx === -0.4 && lm.z === 16 && lr.d === 2 && lr.f === 't' && lr.n === 9 && lr.a === 40 && near(lr.z, 3, 1e-9), 'ladder key round-trips beside Mandelbrot/Julia + rule state: ' + lurl);
  const lback = M.mergeSearch(lurl, M.KEYS, M.serializeState({ x: -1, y: 0, z: 2 }));
  ok(R.parseState(lback).d === 2 && M.parseState(lback).z === 2, 'moving the Mandelbrot view keeps the ladder open: ' + lback);
  const closed = M.mergeSearch(lurl, R.KEYS, R.serializeState(R.withView(lr, { d: 0 })));
  ok(closed.indexOf('d=') < 0 && M.parseState(closed).cx === -0.4, 'closing the ladder removes only d: ' + closed);
  ok(R.zoomAt(lv, 5, 5, 2, 390, 488).d === 2 && R.withView(lv, { f: 's', n: 4 }).d === 2 && R.homeOf(lv).d === 2, 'zoom, shape and step changes keep the ladder rung');
}

// --- the explorer's depth ladder (rung 1: follow z hop; rung 2: why squaring spins) ------
{
  // The orbit is brute-force z -> z^2 + c, hop by hop.
  for (const [zx, zy, cx, cy] of [[0, 0, -0.75, 0.1], [0, 0, 0.3, 0.5], [0.2, -0.4, -0.8, 0.156], [0, 0, -0.1226, 0.7449]]) {
    const o = M.orbit(zx, zy, cx, cy, 40);
    let x = zx, y = zy, same = o.pts[0][0] === zx && o.pts[0][1] === zy;
    for (let k = 1; k < o.pts.length; k++) { const t = x * x - y * y + cx; y = 2 * x * y + cy; x = t; if (!near(o.pts[k][0], x, 1e-12) || !near(o.pts[k][1], y, 1e-12)) same = false; }
    ok(same, `orbit matches brute force z -> z² + c hop by hop (z0 = ${zx}+${zy}i, c = ${cx}+${cy}i)`);
    const last = o.pts[o.pts.length - 1];
    ok(o.escaped < 0 ? o.pts.length === 41 : (o.escaped === o.pts.length - 1 && Math.hypot(last[0], last[1]) > 2 && o.pts.slice(0, -1).every((p) => Math.hypot(p[0], p[1]) <= 2)), 'orbit stops at the first hop past |z| = 2, or after n hops');
  }
  // Escapes past |z| = 2 exactly when escape() says c is outside (sample grid, Mandelbrot and Julia).
  let agreeM = true, agreeJ = true;
  for (let x = -2.1; x <= 0.6; x += 0.05) for (let y = -1.2; y <= 1.2; y += 0.05) {
    // escape() waits for |z| > 16, a few hops after |z| > 2: so escape(N) out => orbit(N) out => escape(N + 5) out.
    const om = M.orbit(0, 0, x, y, 400).escaped >= 0;
    if ((M.escape(x, y, 400) > 0 && !om) || (om && !(M.escape(x, y, 405) > 0))) { agreeM = false; console.error('  orbit/escape disagree at', x.toFixed(2), y.toFixed(2)); }
    const oj = M.orbit(x + 0.7, y, -0.8, 0.156, 400).escaped >= 0;
    if ((M.escapeJulia(x + 0.7, y, -0.8, 0.156, 400) > 0 && !oj) || (oj && !(M.escapeJulia(x + 0.7, y, -0.8, 0.156, 405) > 0))) { agreeJ = false; console.error('  julia orbit/escape disagree at', x.toFixed(2), y.toFixed(2)); }
  }
  ok(agreeM, 'orbit escapes (|z| > 2) exactly where escape() says c is outside');
  ok(agreeJ, 'Julia orbit (z0 = pixel, c fixed) escapes exactly where escapeJulia() says');
  // In-set points never pass |z| = 2 within maxIter, and settle into their loop.
  for (const [cx, cy, p] of [[0, 0, 1], [-1, 0, 2], [-0.1226, 0.7449, 3]]) {
    const o = M.orbit(0, 0, cx, cy, M.maxIterFor(1e12));
    ok(o.escaped === -1 && o.pts.every((q) => Math.hypot(q[0], q[1]) <= 2), `c = ${cx}+${cy}i never passes |z| = 2 within maxIter`);
    ok(M.orbitLoop(0, 0, cx, cy) === p, `c = ${cx}+${cy}i settles into a loop of ${p}`);
  }
  ok(M.orbitLoop(0, 0, 0.5, 0.5) === 0, 'an escaping orbit has no loop');
  ok(M.orbit(3, 0, 0, 0, 10).escaped === 0 && M.orbit(3, 0, 0, 0, 10).pts.length === 1, 'a start already past |z| = 2 has escaped at hop 0');
  // Squaring spins: arg(z²) = 2·arg(z), |z²| = |z|².
  let spinOk = true;
  for (let a = 0; a < 360; a += 7.3) for (const r of [0.3, 1, 1.7]) {
    const x = r * Math.cos(a * Math.PI / 180), y = r * Math.sin(a * Math.PI / 180), s = M.spin(x, y);
    const wrap = ((2 * s.a - s.a2) % 360 + 360) % 360;
    if (!near(s.r, r, 1e-12) || !near(s.r2, r * r, 1e-12) || !(near(wrap, 0, 1e-9) || near(wrap, 360, 1e-9)) || !near(s.sx, x * x - y * y, 1e-12) || !near(s.sy, 2 * x * y, 1e-12) || s.a < 0 || s.a >= 360) spinOk = false;
  }
  ok(spinOk, 'spin: arg(z²) = 2·arg(z) (mod 360°) and |z²| = |z|², z² = (x² − y², 2xy)');
  // URL: md=1|2 round-trips beside the rule state and the Julia state; it never collides with d.
  ok(M.KEYS.includes('md') && !M.KEYS.includes('d') && !R.KEYS.includes('md'), 'explorer owns md, rule owns d: no shared key');
  for (const md of [1, 2]) {
    const jv = M.normalize({ x: 0.1, y: 0.2, z: 3, j: 1, cx: -0.8, cy: 0.156 });
    const url = M.mergeSearch('?f=k&n=5&d=2&ta=40', M.KEYS, M.ownQuery(jv, md));
    const q = M.parseQuery(url), back = M.parseState(url);
    ok(M.parseLadder(url) === md && q.f === 'k' && q.n === '5' && q.d === '2' && q.ta === '40' && back.j === 1 && back.cx === -0.8 && near(back.x, 0.1, 1e-12), `md=${md} round-trips beside the rule state and the Julia state: ${url}`);
    ok(R.parseState(url).d === 2 && R.parseState(url).f === 'k', 'the rule ladder (d) survives the explorer writing md');
    const url2 = M.mergeSearch(url, R.KEYS, '?f=s&n=3');
    ok(M.parseLadder(url2) === md && M.parseState(url2).j === 1, 'the rule exhibit rewriting its keys keeps md and Julia');
    ok(M.ownQuery(M.HOME, md) === '?md=' + md && M.parseState('?md=' + md).z === M.HOME.z, 'md alone at the whole set: ?md=' + md);
  }
  ok(M.ownQuery(M.HOME, 0) === '' && M.mergeSearch('?md=2&f=k', M.KEYS, M.ownQuery(M.HOME, 0)) === '?f=k', 'closing the ladder drops md and keeps the rest');
  for (const bad of ['?md=40', '?md=', '?md=1x', '?md=0', '']) ok(M.parseLadder(bad) === 0, 'bad md falls back to closed: ' + JSON.stringify(bad));
}

// --- the explorer's ladder, rung 3: count the hops (where every colour comes from) ------
{
  // Brute force: z -> z^2 + c from z0 until |z| > 2; that hop is the band, or -1 after maxIter hops.
  const brute = (zx, zy, cx, cy, n) => {
    let x = zx, y = zy;
    if (x * x + y * y > 4) return 0;
    for (let i = 1; i <= n; i++) { const t = x * x - y * y + cx; y = 2 * x * y + cy; x = t; if (x * x + y * y > 4) return i; }
    return -1;
  };
  const mv = M.HOME, jv = M.homeOf({ j: 1, cx: -0.8, cy: 0.156 });
  let bandM = true, bandJ = true, orbM = true, orbJ = true, smooth = true;
  const seen = new Set();
  for (let x = -2.2; x <= 0.7; x += 0.04) for (let y = -1.3; y <= 1.3; y += 0.04) {
    const n = 200, hm = brute(0, 0, x, y, n), hj = brute(x + 0.5, y, -0.8, 0.156, n);
    if (hm >= 0) seen.add(hm);
    // The banded colour of a pixel = colour(floor(hop count)), hop count from brute force.
    if (String(M.pixelColour(mv, x, y, n, true)) !== String(M.colour(Math.floor(hm)))) { bandM = false; console.error('  band (M) off at', x.toFixed(2), y.toFixed(2)); }
    if (String(M.pixelColour(jv, x + 0.5, y, n, true)) !== String(M.colour(Math.floor(hj)))) { bandJ = false; console.error('  band (J) off at', x.toFixed(2), y.toFixed(2)); }
    // orbit's escape hop (|z| > 2) and the band agree.
    if (M.orbit(0, 0, x, y, n).escaped !== M.escapeHops(x, y, n)) { orbM = false; console.error('  orbit/band (M) disagree at', x.toFixed(2), y.toFixed(2)); }
    if (M.orbit(x + 0.5, y, -0.8, 0.156, n).escaped !== M.escapeHopsJulia(x + 0.5, y, -0.8, 0.156, n)) { orbJ = false; console.error('  orbit/band (J) disagree at', x.toFixed(2), y.toFixed(2)); }
    // Colour by hops off = today's smooth colouring, unchanged.
    if (String(M.pixelColour(mv, x, y, n, false)) !== String(M.colour(M.escape(x, y, n)))) smooth = false;
  }
  ok(bandM, 'banded colour of a pixel = colour(floor(hop count)) from brute force (Mandelbrot grid)');
  ok(bandJ, 'banded colour = colour(floor(hop count)) from brute force (Julia: z0 = pixel, c fixed)');
  ok(orbM, 'orbit escape hop (|z| > 2) and the band agree on a grid (Mandelbrot)');
  ok(orbJ, 'orbit escape hop (|z| > 2) and the band agree on a grid (Julia)');
  ok(smooth, 'Colour by hops off = smooth colouring, unchanged');
  ok(seen.size > 20 && [...seen].every(Number.isInteger), 'bands are whole hop counts, many of them: ' + seen.size);
  ok(String(M.pixelColour(mv, 0, 0, 500, true)) === String(M.colour(-1)) && String(M.pixelColour(mv, -1, 0, 500, true)) === String(M.colour(-1)), 'inside stays night when banded');
  ok(M.escapeHops(1, 0, 50) === 3 && M.escapeHopsJulia(3, 0, 0, 0, 50) === 0, 'c = 1 passes |z| = 2 at hop 3 (0, 1, 2, 5: |2| is not past 2); a start past 2 is hop 0');
  ok(M.escapeHops(0.251, 0, 90) === -1 && M.escapeHops(0.251, 0, 400) === 97, 'slow escapers are night until maxIter is big enough');
  // Neighbouring bands differ: the strip reads as separate steps.
  let distinct = true;
  for (let n = 0; n < 36; n++) if (String(M.colour(n)) === String(M.colour(n + 1))) distinct = false;
  ok(distinct, 'hops 0..36: every band has its own colour');
  // Legend strip: covers one palette trip, shows the picked band, never past maxIter.
  for (const [band, mi] of [[-1, 120], [0, 120], [7, 120], [30, 120], [90, 120], [119, 120], [500, 3000], [2999, 3000], [5, 20]]) {
    const L = M.legend(band, mi);
    ok(L.nMax <= mi && (band < 0 || band <= L.nMax) && L.nMax >= Math.min(36, mi) && L.ticks[0] === 0 && L.ticks.every((t) => t <= L.nMax) && L.ticks.length >= 3, `legend(${band}, ${mi}) = 0..${L.nMax}, ticks ${L.ticks.join(',')}`);
  }
  // URL: md=3 round-trips beside the rule state and the Julia state; bad md closes.
  const jq = M.normalize({ x: 0.1, y: -0.2, z: 4, j: 1, cx: -0.8, cy: 0.156 });
  const url = M.mergeSearch('?f=t&n=7&d=1&ta=40', M.KEYS, M.ownQuery(jq, 3)), q = M.parseQuery(url), back = M.parseState(url);
  ok(M.parseLadder(url) === 3 && q.f === 't' && q.n === '7' && q.d === '1' && q.ta === '40' && back.j === 1 && back.cx === -0.8 && near(back.y, -0.2, 1e-12), 'md=3 round-trips beside the rule state and the Julia state: ' + url);
  ok(R.parseState(url).d === 1 && R.parseState(url).f === 't', 'the rule ladder (d) survives md=3');
  const url2 = M.mergeSearch(url, R.KEYS, R.serializeState(R.parseState('?f=s&n=2&d=2')));
  ok(M.parseLadder(url2) === 3 && M.parseState(url2).j === 1, 'the rule exhibit rewriting its keys keeps md=3 and Julia: ' + url2);
  ok(M.ownQuery(M.HOME, 3) === '?md=3', 'md=3 alone at the whole set');
  for (const bad of ['?md=40', '?md=03', '?md=3.0', '?md= 3', '?md=-3']) ok(M.parseLadder(bad) === 0, 'bad md falls back to closed: ' + bad);
}

// --- the explorer's ladder, rung 4: the night side (every dark bulb is a loop length) ------
{
  // Brute force: hop 20000 times, then the smallest p with z back within 1e-6 after p hops (0 = escaped / none).
  const bruteLoop = (zx, zy, cx, cy) => {
    let x = zx, y = zy;
    for (let i = 0; i < 20000; i++) { const t = x * x - y * y + cx; y = 2 * x * y + cy; x = t; if (x * x + y * y > 4) return 0; }
    let px = x, py = y;
    for (let p = 1; p <= 64; p++) { const t = px * px - py * py + cx; py = 2 * px * py + cy; px = t; if (Math.abs(px - x) < 1e-6 && Math.abs(py - y) < 1e-6) return p; }
    return 0;
  };
  // Known bulb centres: main cardioid 1, left bulb 2, top / bottom bulbs 3, the needle's mini-brot 3, more 4s.
  for (const [cx, cy, p] of [[0, 0, 1], [-1, 0, 2], [-0.1226, 0.7449, 3], [-0.1226, -0.7449, 3], [-1.7549, 0, 3], [-1.3107, 0, 4], [0.2822, 0.5301, 4], [-0.1565, 1.0323, 4]]) {
    ok(bruteLoop(0, 0, cx, cy) === p && M.loopLength(0, 0, cx, cy, 6000) === p && M.orbitLoop(0, 0, cx, cy) === p && M.sampleLoop(M.HOME, cx, cy, 120) === p, `c = ${cx}${cy < 0 ? '' : '+'}${cy}i settles into a loop of ${p} (brute force, loopLength, orbitLoop, sampler)`);
  }
  // Julia: z0 = the pixel, c fixed; every settled start falls into that c's one attracting loop.
  ok(M.loopLength(0.1, 0.1, -1, 0, 6000) === 2 && M.loopLength(0.3, -0.2, -1, 0, 6000) === 2 && M.loopLength(0.2, 0, -0.1226, 0.7449, 6000) === 3 && bruteLoop(0.2, 0, -0.1226, 0.7449) === 3, 'Julia: starts inside a c = −1 / period-3 Julia set fall into its loop of 2 / 3');
  // Grid: every loop the sampler reports is real (brute force agrees); escapes are 0; most of the inside settles.
  const mv = M.HOME, jv = M.homeOf({ j: 1, cx: -0.1226, cy: 0.7449 });
  let real = true, realJ = true, inside = 0, settled = 0, colourOk = true, outsideSame = true, nightOff = true;
  const lengths = new Set();
  for (let x = -2.1; x <= 0.6; x += 0.03) for (let y = -1.2; y <= 1.2; y += 0.03) {
    const mi = 300, n = M.escape(x, y, mi), p = M.sampleLoop(mv, x, y, mi);
    if (n >= 0) {
      // Outside: Colour the night changes nothing (smooth and banded).
      if (String(M.pixelColour(mv, x, y, mi, false, true)) !== String(M.colour(n)) || String(M.pixelColour(mv, x, y, mi, true, true)) !== String(M.pixelColour(mv, x, y, mi, true, false))) outsideSame = false;
    } else {
      inside++;
      if (p > 0) { settled++; lengths.add(p); if (bruteLoop(0, 0, x, y) !== p) { real = false; console.error('  loop (M) off at', x.toFixed(2), y.toFixed(2), p, bruteLoop(0, 0, x, y)); } }
      // Inside: the night-coloured pixel is palette(loop length); unsettled stays night.
      if (String(M.pixelColour(mv, x, y, mi, false, true)) !== String(M.nightColour(p)) || String(M.pixelColour(mv, x, y, mi, true, true)) !== String(M.nightColour(p))) colourOk = false;
      if (String(M.pixelColour(mv, x, y, mi, false, false)) !== String(M.colour(-1))) nightOff = false;
    }
    const zx = x + 0.6, pj = M.sampleLoop(jv, zx, y, 300);
    if (pj > 0 && (pj !== 3 || bruteLoop(zx, y, jv.cx, jv.cy) !== 3)) { realJ = false; console.error('  loop (J) off at', zx.toFixed(2), y.toFixed(2), pj); }
  }
  ok(real, 'every loop length the sampler paints matches brute force (Mandelbrot grid)');
  ok(realJ, 'Julia (c = period-3 centre): every settled pixel reports loop 3, brute force agrees');
  ok(settled / inside > 0.85, `most of the inside settles at the home view: ${settled} / ${inside}`);
  ok([1, 2, 3, 4, 5].every((p) => lengths.has(p)), 'the home view shows bulbs of loop 1 to 5 at least: ' + [...lengths].sort((a, b) => a - b).join(','));
  ok(colourOk, 'Colour the night: an inside pixel = nightColour(loop length), unsettled stays night (smooth and banded)');
  ok(outsideSame, 'Colour the night leaves every outside pixel unchanged');
  ok(nightOff, 'Colour the night off = today\'s flat night');
  ok(String(M.nightColour(0)) === String(M.colour(-1)) && String(M.nightColour(9)) === String(M.nightColour(1)), 'unsettled = night; loop 9 goes round the palette again');
  let palOk = true;
  for (let a = 1; a <= 8; a++) {
    const c = M.nightColour(a);
    if (String(c) === String(M.colour(-1))) palOk = false;
    for (let b = a + 1; b <= 8; b++) { const d = M.nightColour(b); if (Math.abs(c[0] - d[0]) + Math.abs(c[1] - d[1]) + Math.abs(c[2] - d[2]) < 60) palOk = false; }
  }
  ok(palOk, 'loops 1–8: each its own colour, none the plain night');
  // Rung 4 opens on a point that settles: the whole set's centre (−0.75, the cusp) never does, the top bulb does.
  ok(M.orbitLoop(0, 0, M.HOME.x, M.HOME.y) === 0 && M.orbitLoop(0, 0, M.TOP_BULB[0], M.TOP_BULB[1]) === 3, 'rung 4 starts on the top bulb (loop 3), not the unsettled cusp at the centre');
  // Cheap per pixel: a settled bulb centre stops after a few dozen hops; the edge pays at most the budget.
  ok(M.loopIterFor(120) === 500 && M.loopIterFor(3000) === 6000, 'loop budget: 4 × maxIter, 500..6000');
  // URL: md=4 round-trips beside the rule state and the Julia state; bad md closes.
  const jq = M.normalize({ x: 0.1, y: -0.2, z: 4, j: 1, cx: -0.8, cy: 0.156 });
  const url = M.mergeSearch('?f=b&n=3&d=2', M.KEYS, M.ownQuery(jq, 4)), q = M.parseQuery(url), back = M.parseState(url);
  ok(M.parseLadder(url) === 4 && q.f === 'b' && q.n === '3' && q.d === '2' && back.j === 1 && back.cx === -0.8 && near(back.y, -0.2, 1e-12), 'md=4 round-trips beside the rule state and the Julia state: ' + url);
  ok(R.parseState(url).d === 2 && R.parseState(url).f === 'b', 'the rule ladder (d) survives md=4');
  const url2 = M.mergeSearch(url, R.KEYS, R.serializeState(R.parseState('?f=s&n=2&d=1')));
  ok(M.parseLadder(url2) === 4 && M.parseState(url2).j === 1, 'the rule exhibit rewriting its keys keeps md=4 and Julia: ' + url2);
  ok(M.ownQuery(M.HOME, 4) === '?md=4', 'md=4 alone at the whole set');
  for (const bad of ['?md=40', '?md=04', '?md=4.0', '?md=four', '?md=-4']) ok(M.parseLadder(bad) === 0, 'bad md falls back to closed: ' + bad);
}

// --- the explorer's ladder, rung 5: spokes (each bulb's antenna has as many arms as its loop) ------
{
  const gcd = (a, b) => (b ? gcd(b, a % b) : a);
  const hop = (x, y, cx, cy) => [x * x - y * y + cx, 2 * x * y + cy];
  // The cardioid point formula: at c(2πp/q) the fixed point's multiplier 1 − √(1 − 4c) is e^{2πi·p/q}
  // (it turns exactly p/q of the way round), and the bulb grown from there loops q, for q = 2..9, every p.
  let formulaOk = true, nucleusOk = true, insideOk = true, count = 0;
  for (let q = 2; q <= 9; q++) for (let p = 1; p < q; p++) {
    if (gcd(p, q) !== 1) continue;
    count++;
    const [rx, ry] = M.cardioidPoint(p, q);
    // √(1 − 4c), principal branch (re ≥ 0), then λ = 1 − √(1 − 4c).
    const ax = 1 - 4 * rx, ay = -4 * ry, m = Math.hypot(ax, ay), sx = Math.sqrt((m + ax) / 2), sy = Math.sign(ay) * Math.sqrt((m - ax) / 2);
    const lx = 1 - sx, ly = -sy, t = 2 * Math.PI * p / q;
    if (!near(lx, Math.cos(t), 1e-12) || !near(ly, Math.sin(t), 1e-12)) { formulaOk = false; console.error('  multiplier off at', p + '/' + q, lx, ly); }
    // The nucleus: z = 0 comes back to 0 after exactly q hops (and no fewer), and it loops q.
    const [nx, ny] = M.bulbNucleus(p, q);
    let z = [0, 0], back = 0;
    for (let i = 1; i <= q; i++) { z = hop(z[0], z[1], nx, ny); if (Math.hypot(z[0], z[1]) < 1e-9) { back = i; break; } }
    if (back !== q || M.loopLength(0, 0, nx, ny, 6000) !== q) { nucleusOk = false; console.error('  nucleus off at', p + '/' + q, back); }
    // Inside the bulb grown from the cardioid point: halfway from the cardioid point to the nucleus loops q.
    const hx = (rx + nx) / 2, hy = (ry + ny) / 2;
    if (M.loopLength(0, 0, hx, hy, 60000) !== q || M.orbitLoop(0, 0, hx, hy) !== q) { insideOk = false; console.error('  half-way off at', p + '/' + q, M.loopLength(0, 0, hx, hy, 60000)); }
    const b = M.bulbAt(nx, ny);
    if (!b || b.p !== p || b.q !== q) { insideOk = false; console.error('  bulbAt off at', p + '/' + q); }
  }
  ok(count === 27, 'p/q bulbs for q = 2..9: 27 of them (p coprime to q)');
  ok(formulaOk, 'cardioid point c = e^{iθ}/2 − e^{2iθ}/4, θ = 2π·p/q: the fixed point turns exactly p/q of the way round (multiplier e^{iθ})');
  ok(nucleusOk, 'every p/q nucleus (q = 2..9): z = 0 is back at 0 after exactly q hops and loopLength = q');
  ok(insideOk, 'the bulb grown at each cardioid point loops q (half-way in: loopLength, orbitLoop) and bulbAt names it p/q');
  ok(M.bulbAt(0, 0) === null && M.bulbAt(0.5, 0.5) === null && M.bulbAt(-0.1226, 1.0) === null, 'bulbAt: the heart, the outside and the antenna are not bulbs on the heart');
  // The junction: z lands on a fixed point after q + 1 hops, coming from its mirror (z_q = −z_{q+1} ≠ 0);
  // known values for 1/2 (−1.5437) and 1/3 (−0.1011 + 0.9563i).
  let junctionOk = true;
  for (const [p, q] of [[1, 2], [1, 3], [2, 3], [1, 4], [2, 5], [1, 5], [1, 7], [3, 7]]) {
    const [jx, jy] = M.antennaJunction(p, q);
    let z = [0, 0], zs = [z];
    for (let i = 1; i <= q + 2; i++) { z = hop(z[0], z[1], jx, jy); zs.push(z); }
    const fixed = Math.hypot(zs[q + 2][0] - zs[q + 1][0], zs[q + 2][1] - zs[q + 1][1]) < 1e-9;
    const mirror = Math.hypot(zs[q][0] + zs[q + 1][0], zs[q][1] + zs[q + 1][1]) < 1e-9 && Math.hypot(zs[q][0], zs[q][1]) > 1e-3;
    if (!fixed || !mirror || M.escape(jx, jy, 3000) >= 0 && M.distanceTo(jx, jy, 3000) > 1e-9) { junctionOk = false; console.error('  junction off at', p + '/' + q); }
  }
  ok(junctionOk, 'each antenna junction lands on a fixed point after q + 1 hops, from its mirror image (a tip of the set, not outside)');
  const j2 = M.antennaJunction(1, 2), j3 = M.antennaJunction(1, 3);
  ok(near(j2[0], -1.543689, 1e-6) && near(j2[1], 0, 1e-12) && near(j3[0], -0.101096, 1e-6) && near(j3[1], 0.956287, 1e-6), 'junctions match the known points: 1/2 at −1.543689, 1/3 at −0.101096 + 0.956287i');
  // Arms, counted numerically: walk a small circle round the junction, count the set's crossings.
  for (const [p, q] of [[1, 3], [2, 3], [1, 4], [3, 4], [1, 5], [2, 5], [3, 5], [4, 5]]) {
    const [jx, jy] = M.antennaJunction(p, q), [nx, ny] = M.bulbNucleus(p, q), d = Math.hypot(jx - nx, jy - ny);
    const ns = [0.03, 0.05, 0.1].map((f) => M.countArms(jx, jy, f * d).n);
    ok(ns.every((n) => n === q), `${p}/${q} bulb: the antenna junction splits into ${q} arms (counted on circles of 3%, 5%, 10% of its reach: ${ns.join(', ')})`);
  }
  for (const [p, q] of M.SPOKES) {
    const b = M.bulb(p, q);
    ok(b.arms === q && b.angles.length === q, `pill bulb ${p}/${q}: ${b.arms} arms numbered on the overlay = its loop ${q}`);
  }
  // The pills: each fly-to view (through the URL) is centred on a point that loops q, with the junction in frame.
  ok(M.SPOKES.map((s) => s[1]).join(',') === '2,3,4,5,7', 'fly-to pills: loop 2, 3, 4, 5, 7');
  for (const [p, q] of M.SPOKES) {
    const v = M.spokeView(q), back = M.parseState(M.serializeState(v)), b = M.bulb(p, q);
    const half = Math.min(1.5, 1.3) / back.z;
    ok(M.loopLength(0, 0, back.x, back.y, 6000) === q && M.bulbAt(back.x, back.y) === b, `fly to loop ${q}: the view's centre (after the URL round-trip) loops ${q}, in the ${p}/${q} bulb`);
    ok(Math.abs(b.junction[0] - back.x) < 0.6 * half && Math.abs(b.junction[1] - back.y) < 0.6 * half, `fly to loop ${q}: the junction sits well inside the frame at any width`);
  }
  ok(M.spokeView(6) === null, 'no pill for loop 6: spokeView(6) is null');
  // URL: md=5 round-trips beside the rule state and the Julia state; bad md closes.
  ok(M.RUNGS === 39, 'the explorer ladder has 39 rungs');
  const jq = M.normalize({ x: 0.1, y: -0.2, z: 4, j: 1, cx: -0.8, cy: 0.156 });
  const url = M.mergeSearch('?f=k&n=4&d=1', M.KEYS, M.ownQuery(jq, 5)), q = M.parseQuery(url), back = M.parseState(url);
  ok(M.parseLadder(url) === 5 && q.f === 'k' && q.n === '4' && q.d === '1' && back.j === 1 && back.cx === -0.8 && near(back.y, -0.2, 1e-12), 'md=5 round-trips beside the rule state and the Julia state: ' + url);
  ok(R.parseState(url).d === 1 && R.parseState(url).f === 'k', 'the rule ladder (d) survives md=5');
  const url2 = M.mergeSearch(url, R.KEYS, R.serializeState(R.parseState('?f=s&n=2&d=2')));
  ok(M.parseLadder(url2) === 5 && M.parseState(url2).j === 1, 'the rule exhibit rewriting its keys keeps md=5 and Julia: ' + url2);
  const fly = M.mergeSearch('?f=t&d=2', M.KEYS, M.ownQuery(M.spokeView(3), 5));
  ok(M.parseLadder(fly) === 5 && M.loopLength(0, 0, M.parseState(fly).x, M.parseState(fly).y, 6000) === 3 && R.parseState(fly).d === 2, 'a fly-to link (md=5 + the bulb view) round-trips beside the rule state: ' + fly);
  ok(M.ownQuery(M.HOME, 5) === '?md=5' && M.ownQuery(M.HOME, 40) === '' && M.ownQuery(M.HOME, 4.5) === '', 'md=5 alone at the whole set; no md for 40 or 4.5');
  for (const bad of ['?md=05', '?md=5.0', '?md=five', '?md=-5', '?md=40', '?md=40', '?md= 5']) ok(M.parseLadder(bad) === 0, 'bad md falls back to closed: ' + bad);
  for (const md of [1, 2, 3, 4, 5, 6, 7]) ok(M.parseLadder('?md=' + md) === md, 'md=' + md + ' opens rung ' + md);
}

// --- the explorer's ladder, rung 6: bulbs in between (Farey addition: add the tops, add the bottoms) ------
{
  const gcd = (a, b) => (b ? gcd(b, a % b) : a);
  const hop = (x, y, cx, cy) => [x * x - y * y + cx, 2 * x * y + cy];
  // Every heart bulb is the mediant of exactly one neighbour pair: walk the Stern–Brocot tree from (1/1, 0/1)
  // down to loop 55 and check every pair it passes (p, r ≥ 1: the 0/1 and 1/1 ends are the cusp).
  const pairs = [];
  (function walk(p, q, r, s) {
    const m = [p + r, q + s];
    if (m[1] > M.FAREY_MAX_Q) return;
    if (p >= 1 && r >= 1 && p < q && r < s) pairs.push([p, q, r, s]);
    walk(p, q, m[0], m[1]); walk(m[0], m[1], r, s);
  })(1, 1, 0, 1);
  ok(pairs.length > 400 && pairs.every((f) => Math.abs(f[0] * f[3] - f[1] * f[2]) === 1), 'neighbour pairs (|ps − qr| = 1) down to loop 55: ' + pairs.length);
  let pairOk = true, nucOk = true, sideOk = true;
  for (const g of pairs) {
    const f = M.fareyPair(g), m = f && M.mediant(f);
    if (!f || f[0] * f[3] <= f[1] * f[2] || M.fareyPair([g[2], g[3], g[0], g[1]]).join() !== f.join()) { pairOk = false; console.error('  pair off', g); continue; }
    // The mediant's nucleus: z = 0 back at 0 after exactly q + s hops (and no fewer).
    const [nx, ny] = M.bulbNucleus(m[0], m[1]);
    let z = [0, 0], back = 0;
    for (let i = 1; i <= m[1]; i++) { z = hop(z[0], z[1], nx, ny); if (Math.hypot(z[0], z[1]) < 1e-7) { back = i; break; } }
    if (back !== f[1] + f[3]) { nucOk = false; console.error('  mediant nucleus off', f, back); }
    // It sits on the heart between them: its cardioid angle lies strictly between theirs, and its nucleus is
    // nearer its own cardioid point than either neighbour's.
    const R0 = M.cardioidPoint(m[0], m[1]), A = M.cardioidPoint(f[0], f[1]), C = M.cardioidPoint(f[2], f[3]);
    const dn = (P) => Math.hypot(P[0] - nx, P[1] - ny);
    if (!(m[0] / m[1] < f[0] / f[1] && m[0] / m[1] > f[2] / f[3]) || !(dn(R0) < dn(A) && dn(R0) < dn(C))) { sideOk = false; console.error('  mediant not between', f); }
  }
  ok(pairOk, 'fareyPair keeps every neighbour pair, larger fraction first, in either order');
  ok(nucOk, 'every mediant nucleus (loop ≤ 55) loops q + s: z = 0 is back at 0 after exactly q + s hops');
  ok(sideOk, 'every mediant sits on the heart between its neighbours (angle between theirs; nucleus nearest its own cardioid point)');
  // Brute force loop length along the walks the panel offers (1/2–1/3, the Fibonacci side, the far side).
  for (const f of [[1, 2, 1, 3], [2, 5, 1, 3], [2, 5, 3, 8], [5, 13, 3, 8], [5, 13, 8, 21], [13, 34, 8, 21], [1, 2, 2, 5], [1, 2, 3, 7]]) {
    const m = M.mediant(f), N = M.bulbNucleus(m[0], m[1]), Rm = M.cardioidPoint(m[0], m[1]), h = [(N[0] + Rm[0]) / 2, (N[1] + Rm[1]) / 2];
    ok(M.loopLength(0, 0, N[0], N[1], 60000) === m[1] && M.loopLength(0, 0, h[0], h[1], 200000) === m[1], `between ${f[0]}/${f[1]} and ${f[2]}/${f[3]}: the mediant ${m[0]}/${m[1]} bulb loops ${m[1]} (nucleus and half-way in)`);
  }
  // The biggest between: among every bulb strictly between the neighbours with loop ≤ 2(q + s) (cap 40),
  // the mediant is the biggest (by size = |nucleus − cardioid point|, the same as bulb().size).
  const size = (p, q) => { const N = M.bulbNucleus(p, q), R0 = M.cardioidPoint(p, q); return Math.hypot(N[0] - R0[0], N[1] - R0[1]); };
  for (const f of [[1, 2, 1, 3], [2, 5, 1, 3], [2, 5, 3, 8], [5, 13, 3, 8], [1, 2, 2, 5], [1, 3, 1, 4], [3, 4, 2, 3], [1, 4, 1, 5]]) {
    const m = M.mediant(f), sm = size(m[0], m[1]), cap = Math.min(40, 2 * m[1]);
    let biggest = true, n = 0;
    for (let q = 2; q <= cap; q++) for (let p = 1; p < q; p++) {
      if (gcd(p, q) !== 1 || (p === m[0] && q === m[1]) || !(p / q < f[0] / f[1] && p / q > f[2] / f[3])) continue;
      n++; if (size(p, q) >= sm) { biggest = false; console.error('  bigger than the mediant', p + '/' + q, f); }
    }
    ok(biggest && n > 0, `between ${f[0]}/${f[1]} and ${f[2]}/${f[3]}: ${m[0]}/${m[1]} is the biggest of ${n + 1} bulbs with loop ≤ ${cap}`);
    if (m[1] <= M.ARMS_MAX_Q) ok(near(M.fareyBulb(m[0], m[1]).size, sm, 1e-15) && M.fareyBulb(m[0], m[1]) === M.bulb(m[0], m[1]), `fareyBulb(${m[0]}/${m[1]}) is the rung 5 bulb (same size)`);
  }
  // Arms: the mediant's antenna splits into q + s arms (counted on screen) for the first steps: 2/5, 3/8, 3/7.
  for (const f of [[1, 2, 1, 3], [2, 5, 1, 3], [1, 2, 2, 5]]) {
    const m = M.mediant(f), b = M.fareyBulb(m[0], m[1]);
    ok(b.arms === f[1] + f[3] && b.angles.length === b.arms, `${m[0]}/${m[1]}: ${b.arms} arms counted = ${f[1]} + ${f[3]}`);
  }
  let armsOk = true;
  for (let q = 2; q <= M.ARMS_MAX_Q; q++) for (let p = 1; p < q; p++) if (gcd(p, q) === 1 && M.fareyBulb(p, q).arms !== q) { armsOk = false; console.error('  arms off', p + '/' + q); }
  ok(armsOk, 'every bulb up to loop ' + M.ARMS_MAX_Q + ' (where the panel counts arms on screen) has q counted arms');
  ok(M.fareyBulb(5, 13).arms === 0 && M.fareyBulb(5, 13).junction === null, 'past loop 9 the arms are not counted on screen (the rule says q): 5/13');
  // Go between again: the two new neighbour pairs; the Fibonacci side gives 2/5 → 3/8 → 5/13 → 8/21 → 13/34 → 21/55.
  let fw = M.FAREY_START.slice(), fib = [];
  while (fw) { fib.push(M.mediant(fw).join('/')); const nx = M.fareyNext(fw); fw = fw[1] < fw[3] ? nx[1] : nx[0]; }
  ok(fib.join(' ') === '2/5 3/8 5/13 8/21 13/34 21/55', 'the Fibonacci side of the walk: ' + fib.join(' '));
  ok(M.fareyNext([1, 2, 1, 3]).map((g) => g.join('.')).join(' ') === '1.2.2.5 2.5.1.3', 'go between again from 1/2–1/3: 1/2–2/5 or 2/5–1/3');
  ok(M.fareyNext([13, 34, 8, 21]).every((g) => g === null), 'the walk stops past loop 55');
  ok(M.fareyChoices([1, 2, 1, 3]).join() === '4,5,6' && pairs.every((g) => new Set(M.fareyChoices(g)).size === 3 && M.fareyChoices(g).includes(g[1] + g[3])), 'guess the loop: three different choices, one is q + s (1/2–1/3: 4, 5, 6)');
  // The view: through the URL, both neighbours' cardioid points and the whole mediant bulb sit inside the frame at any width.
  for (const g of [[1, 2, 1, 3], [2, 5, 1, 3], [2, 5, 3, 8], [5, 13, 3, 8], [13, 34, 8, 21], [1, 2, 3, 7], [1, 3, 1, 4]]) {
    const v = M.parseState(M.serializeState(M.fareyView(g))), m = M.mediant(g), B = M.fareyBulb(m[0], m[1]), half = 1.3 / v.z;
    const inside = (P) => Math.abs(P[0] - v.x) < half && Math.abs(P[1] - v.y) < half;
    const pts = [M.cardioidPoint(g[0], g[1]), M.cardioidPoint(g[2], g[3]), B.root, B.nucleus].concat(B.junction ? [B.junction] : []);
    ok(pts.every(inside) && B.size * v.z > 0.01, `fly between ${g[0]}/${g[1]} and ${g[2]}/${g[3]}: both neighbours and the ${m[0]}/${m[1]} bulb in frame (z = ${v.z})`);
  }
  ok(M.fareyView([1, 2, 1, 4]) === null, 'no view for a pair that is not neighbours (1/2, 1/4)');
  // URL: md=6&mf= round-trips beside the rule state and the Julia state; bad md / mf close / drop.
  const v6 = M.fareyView([2, 5, 1, 3]);
  const url = M.mergeSearch('?f=k&n=4&d=1', M.KEYS, M.ownQuery(v6, 6, [1, 3, 2, 5])), q = M.parseQuery(url);
  ok(M.parseLadder(url) === 6 && q.mf === '2.5.1.3' && M.parseFarey(url).join() === '2,5,1,3' && R.parseState(url).d === 1 && R.parseState(url).f === 'k' && M.parseState(url).z === v6.z, 'md=6&mf=2.5.1.3 round-trips beside the rule state: ' + url);
  const url2 = M.mergeSearch(url, R.KEYS, R.serializeState(R.parseState('?f=s&n=2&d=2')));
  ok(M.parseLadder(url2) === 6 && M.parseFarey(url2).join() === '2,5,1,3' && R.parseState(url2).d === 2, 'the rule exhibit rewriting its keys keeps md=6 and mf: ' + url2);
  const jq = M.normalize({ x: 0.1, y: -0.2, z: 4, j: 1, cx: -0.8, cy: 0.156 });
  const url3 = M.mergeSearch('?d=1&f=s', M.KEYS, M.ownQuery(jq, 6));
  ok(M.parseLadder(url3) === 6 && M.parseState(url3).j === 1 && M.parseState(url3).cx === -0.8 && M.parseFarey(url3) === null && R.parseState(url3).d === 1, 'md=6 round-trips beside the Julia state and the rule ladder: ' + url3);
  ok(M.ownQuery(M.HOME, 6) === '?md=6' && M.ownQuery(M.HOME, 5, [1, 2, 1, 3]) === '?md=5' && M.ownQuery(M.HOME, 6, [1, 2, 1, 4]) === '?md=6', 'mf only with md=6, only for neighbours');
  const closed = M.mergeSearch(url, M.KEYS, M.ownQuery(M.HOME, 0, [2, 5, 1, 3]));
  ok(M.parseLadder(closed) === 0 && !('mf' in M.parseQuery(closed)) && R.parseState(closed).f === 'k', 'closing the ladder drops md and mf, keeps the rule state: ' + closed);
  for (const bad of ['?mf=1.2.1.4', '?mf=1.3.1.2', '?mf=1.2.1.3.1', '?mf=01.2.1.3', '?mf=2.2.1.3', '?mf=1.2.0.1', '?mf=21.55.13.34', '?mf=a.b.c.d', '?mf=-1.2.1.3', '?mf=1.2.1.3 ', '?mf='])
    ok(M.parseFarey(bad) === null, 'bad mf is dropped: ' + bad);
  const vf = M.viewFor('?md=6&mf=2.5.3.8'), fv = M.fareyView([2, 5, 3, 8]);
  ok(vf.x === fv.x && vf.y === fv.y && vf.z === fv.z, 'a rung 6 link with a pair but no view opens on that pair\'s view, not the whole set');
  ok(M.isHome(M.viewFor('?md=5&mf=2.5.3.8')) && M.isHome(M.viewFor('?md=6&mf=1.2.1.4')) && M.viewFor('?md=6&mf=2.5.3.8&x=-1&y=0&z=2').x === -1 && M.viewFor('?md=6&mf=2.5.3.8&j=1&cx=-0.8&cy=0.156').j === 1, 'viewFor: only md=6 with a good pair; a view in the URL (Mandelbrot or Julia) wins');
  ok(M.parseFarey('?mf=1.2.1.3').join() === '1,2,1,3' && M.parseFarey('?mf=13.34.8.21').join() === '13,34,8,21', 'good mf parses (up to loop 55)');
  for (const bad of ['?md=40', '?md=06', '?md=6.0', '?md=six']) ok(M.parseLadder(bad) === 0, 'bad md falls back to closed: ' + bad);
  ok(M.KEYS.includes('mf') && !R.KEYS.includes('mf') && !M.KEYS.some((k) => R.KEYS.includes(k)), 'mf is the explorer\'s own key; no key shared with rule.js');
}

// --- the explorer's ladder, rung 7: bulbs on bulbs (loops multiply) ------------------------------
{
  // Brute force: z = 0 back to exactly 0 after n hops, and not before.
  const backAt = (c) => { let x = 0, y = 0; for (let i = 1; i <= 200; i++) { const t = x * x - y * y + c[0]; y = 2 * x * y + c[1]; x = t; if (Math.hypot(x, y) < 1e-9) return i; } return 0; };
  // Distance from c to the heart's rim (the cardioid), sampled finely.
  const toHeart = (c) => { let d = Infinity; for (let i = 0; i < 20000; i++) { const t = 2 * Math.PI * i / 20000, P = [Math.cos(t) / 2 - Math.cos(2 * t) / 4, Math.sin(t) / 2 - Math.sin(2 * t) / 4]; d = Math.min(d, Math.hypot(c[0] - P[0], c[1] - P[1])); } return d; };
  ok(M.BOB_PARENTS.map((P) => P.join('/')).join() === '1/2,1/3' && M.BOB_KIDS.join() === '2,3,4,5', 'rung 7: parents 1/2 and 1/3, children 1/2 .. 1/5');
  for (const [p, q] of M.BOB_PARENTS) {
    const P = M.bobBulb(p, q);
    ok(backAt(P.nucleus) === q && P.loop === q, `parent ${p}/${q}: its nucleus comes back to 0 after exactly ${q} hops`);
    for (const b of M.BOB_KIDS) {
      const B = M.bobBulb(p, q, b), n = q * b, N = B.nucleus, R = B.root, tag = `child 1/${b} on ${p}/${q}`;
      ok(B.loop === n && backAt(N) === n, `${tag}: the nucleus comes back to 0 after exactly ${q}·${b} = ${n} hops`);
      ok(M.loopLength(0, 0, N[0], N[1], 6000) === n, `${tag}: loopLength at the nucleus = ${n}`);
      const H = [(N[0] + R[0]) / 2, (N[1] + R[1]) / 2];
      ok(M.orbitLoop(0, 0, H[0], H[1]) === n && M.loopLength(0, 0, H[0], H[1], 6000) === n, `${tag}: half-way in, brute force (orbitLoop) and loopLength agree: loop ${n}`);
      // It touches its parent, not the heart: the contact point is on the parent's rim (parent loop's multiplier
      // has size 1 there), far from the heart, and the nearest bulb to the child is its parent.
      const dP = Math.hypot(R[0] - P.nucleus[0], R[1] - P.nucleus[1]);
      ok(Math.abs(dP - P.size) < 0.05 * P.size, `${tag}: it touches the parent's rim (|root − parent nucleus| ≈ parent size)`);
      const pN = Math.hypot(N[0] - P.nucleus[0], N[1] - P.nucleus[1]) - P.size;
      ok(toHeart(R) > 5 * B.size && pN < 0.15 * toHeart(N), `${tag}: it touches its parent, not the heart (heart ${toHeart(R).toFixed(4)} away, parent rim ${pN.toFixed(4)})`);
      ok(M.bulbAt(N[0], N[1]) === null, `${tag}: not a bulb on the heart (bulbAt says none)`);
      const others = M.BOB_PARENTS.concat([[1, 4], [2, 5], [1, 5], [2, 3]]).filter((Q) => Q.join() !== [p, q].join()).map((Q) => M.bobBulb(Q[0], Q[1]));
      ok(others.every((O) => Math.hypot(N[0] - O.nucleus[0], N[1] - O.nucleus[1]) - O.size > dP - P.size + Math.hypot(N[0] - R[0], N[1] - R[1])), `${tag}: its parent is the nearest bulb`);
      // The fly-to view: through the URL its centre loops q·b, and the child + the contact sit inside the frame.
      const v = M.parseState(M.serializeState(M.bobView({ p, q, b }))), half = 1.3 / v.z;
      ok(M.loopLength(0, 0, v.x, v.y, 6000) === n, `${tag}: the fly-to view's centre (after the URL round-trip) loops ${n}`);
      ok(Math.abs(R[0] - v.x) < half && Math.abs(R[1] - v.y) < half && B.size < half && B.size * v.z > 0.05, `${tag}: the child and where it touches its parent are in frame (z = ${v.z})`);
      const ch = M.bobChoices(q, b);
      ok(ch.length === 3 && new Set(ch).size === 3 && ch.includes(n) && ch.every((c, i) => !i || c > ch[i - 1]), `${tag}: guess its loop: three different choices, small to big, one is ${n} (${ch})`);
    }
    const pv = M.parseState(M.serializeState(M.bobView({ p, q })));
    ok(M.loopLength(0, 0, pv.x, pv.y, 6000) === q && M.BOB_KIDS.every((b) => { const R = M.bobBulb(p, q, b).root; return Math.abs(R[0] - pv.x) < 1.3 / pv.z && Math.abs(R[1] - pv.y) < 1.3 / pv.z; }), `parent ${p}/${q}: its view's centre loops ${q} and every child's contact point is in frame`);
  }
  ok(M.bobBulb(1, 2, 3).loop === 6 && M.bobBulb(1, 3, 2).loop === 6, 'the 1/3 bulb on the 1/2 bulb loops 6; so does the 1/2 bulb on the 1/3 bulb');
  // URL: md=7&mb= round-trips beside the rule state, the Julia state and rung 6's pair; bad md / mb close / drop.
  const v7 = M.bobView({ p: 1, q: 3, b: 2 });
  const url = M.mergeSearch('?f=k&n=4&d=1', M.KEYS, M.ownQuery(v7, 7, [1, 2, 1, 3], { p: 1, q: 3, b: 2 })), q = M.parseQuery(url);
  ok(M.parseLadder(url) === 7 && q.mb === '1.3.1.2' && !('mf' in q) && M.parseBob(url).b === 2 && R.parseState(url).d === 1 && R.parseState(url).f === 'k' && M.parseState(url).z === v7.z, 'md=7&mb=1.3.1.2 round-trips beside the rule state (no mf outside rung 6): ' + url);
  const url2 = M.mergeSearch(url, R.KEYS, R.serializeState(R.parseState('?f=s&n=2&d=2')));
  ok(M.parseLadder(url2) === 7 && M.bobKey(M.parseBob(url2)) === '1.3.1.2' && R.parseState(url2).d === 2, 'the rule exhibit rewriting its keys keeps md=7 and mb: ' + url2);
  const jq = M.normalize({ x: 0.1, y: -0.2, z: 4, j: 1, cx: -0.8, cy: 0.156 });
  const url3 = M.mergeSearch('?d=1&f=s', M.KEYS, M.ownQuery(jq, 7));
  ok(M.parseLadder(url3) === 7 && M.parseState(url3).j === 1 && M.parseState(url3).cx === -0.8 && M.parseBob(url3) === null && R.parseState(url3).d === 1, 'md=7 round-trips beside the Julia state and the rule ladder: ' + url3);
  const url4 = M.mergeSearch(url, M.KEYS, M.ownQuery(M.fareyView([2, 5, 1, 3]), 6, [2, 5, 1, 3], { p: 1, q: 3, b: 2 }));
  ok(M.parseLadder(url4) === 6 && M.parseQuery(url4).mf === '2.5.1.3' && !('mb' in M.parseQuery(url4)) && R.parseState(url4).f === 'k', 'switching to rung 6 swaps mb for mf: ' + url4);
  const back6 = M.mergeSearch(url4, M.KEYS, M.ownQuery(v7, 7, [2, 5, 1, 3], { p: 1, q: 2 }));
  ok(M.parseLadder(back6) === 7 && M.parseQuery(back6).mb === '1.2' && !('mf' in M.parseQuery(back6)), 'a parent alone is mb=p.q: ' + back6);
  const closed = M.mergeSearch(url, M.KEYS, M.ownQuery(M.HOME, 0, null, { p: 1, q: 3, b: 2 }));
  ok(M.parseLadder(closed) === 0 && !('mb' in M.parseQuery(closed)) && R.parseState(closed).f === 'k', 'closing the ladder drops md and mb, keeps the rule state: ' + closed);
  for (const bad of ['?mb=1.4', '?mb=2.2', '?mb=1.2.1.6', '?mb=1.2.1.1', '?mb=1.2.2.5', '?mb=1.2.1', '?mb=01.2', '?mb=1.2.1.3.1', '?mb=a.b', '?mb=1.2 ', '?mb='])
    ok(M.parseBob(bad) === null, 'bad mb is dropped: ' + bad);
  ok(M.parseBob('?mb=1.2').b === undefined && M.parseBob('?mb=1.3.1.5').b === 5, 'good mb parses (parent alone, or parent + child)');
  const vb = M.viewFor('?md=7&mb=1.2.1.3'), bv = M.bobView({ p: 1, q: 2, b: 3 });
  ok(vb.x === bv.x && vb.y === bv.y && vb.z === bv.z, 'a rung 7 link with a bulb but no view opens on that bulb\'s view, not the whole set');
  ok(M.isHome(M.viewFor('?md=6&mb=1.2.1.3')) && M.isHome(M.viewFor('?md=7&mb=1.4')) && M.viewFor('?md=7&mb=1.2.1.3&x=-1&y=0&z=2').x === -1 && M.viewFor('?md=7&mb=1.2.1.3&j=1&cx=-0.8&cy=0.156').j === 1, 'viewFor: only md=7 with a good mb; a view in the URL (Mandelbrot or Julia) wins');
  for (const bad of ['?md=40', '?md=07', '?md=7.0', '?md=seven', '?md=-7', '?md=40']) ok(M.parseLadder(bad) === 0, 'bad md falls back to closed: ' + bad);
  ok(M.KEYS.includes('mb') && !R.KEYS.includes('mb') && !M.KEYS.some((k) => R.KEYS.includes(k)) && ['f', 'n', 'ta', 'tr', 'fx', 'fy', 'fz', 'd'].every((k) => R.KEYS.includes(k) && !M.KEYS.includes(k)), 'mb is the explorer\'s own key; no key shared with rule.js (f, n, ta, tr, fx, fy, fz, d)');
}

// --- the explorer's ladder, rung 8: each bulb's Julia set (the loop shows as pinches) --------------
{
  const backAt = (c) => { let x = 0, y = 0; for (let i = 1; i <= 200; i++) { const t = x * x - y * y + c[0]; y = 2 * x * y + c[1]; x = t; if (Math.hypot(x, y) < 1e-9) return i; } return 0; };
  const hop = (z, c) => [z[0] * z[0] - z[1] * z[1] + c[0], 2 * z[0] * z[1] + c[1]];
  const turn = (l) => { const t = Math.atan2(l[1], l[0]) / (2 * Math.PI); return t < 0 ? t + 1 : t; };
  ok(M.JB_LIST.map((m) => M.jbKey(m)).join() === '1.2,1.3,1.4,2.5,1.2.1.3,1.3.1.2', 'rung 8 offers heart bulbs 1/2, 1/3, 1/4, 2/5 and the bulbs on bulbs 1/3 on 1/2, 1/2 on 1/3');
  for (const m of M.JB_LIST) {
    const J = M.juliaBulb(m), tag = 'rung 8 ' + (m.b ? `1/${m.b} on ${m.p}/${m.q}` : `${m.p}/${m.q}`), n = m.q * (m.b || 1), c = J.c;
    // c is the bulb's nucleus (rung 5 / rung 7's own), and it stays exactly that through the URL.
    const N = M.bobBulb(m.p, m.q, m.b).nucleus;
    ok(c[0] === N[0] && c[1] === N[1] && J.loop === n && backAt(c) === n, `${tag}: c is the bulb's nucleus (z = 0 back at 0 after exactly ${n} hops)`);
    const v = M.parseState(M.serializeState(M.jbView(m)));
    ok(v.j === 1 && v.cx === c[0] && v.cy === c[1] && M.isHome(v) && M.jbOpen(v, m), `${tag}: the Julia view's c survives the URL exactly (whole Julia set on show)`);
    ok(M.loopLength(0, 0, v.cx, v.cy, 6000) === n && M.orbitLoop(0, 0, v.cx, v.cy) === n, `${tag}: after the URL round-trip c loops ${n} (loopLength and brute force)`);
    // The attracting loop: n different points, z = 0 among them, each hop to the next, back after n.
    const L = J.loopPts;
    ok(L.length === n && L[0][0] === 0 && L[0][1] === 0 && L.every((p, i) => !i || Math.hypot(p[0] - hop(L[i - 1], c)[0], p[1] - hop(L[i - 1], c)[1]) < 1e-12) && Math.hypot(...hop(L[n - 1], c)) < 1e-9, `${tag}: the attracting loop has ${n} points, z = 0 → … → back to 0`);
    ok(L.every((p, i) => L.every((r, j) => i === j || Math.hypot(p[0] - r[0], p[1] - r[1]) > 1e-3)), `${tag}: its ${n} points are all different`);
    ok(L.every((p) => M.sampleLoop(M.jbView(m), p[0] + 1e-4, p[1], 300) === n), `${tag}: Julia pixels next to each loop point settle into the same loop of ${n} (the night painter agrees)`);
    // The pinches: heart bulb → the alpha fixed point; bulb on a bulb → the parent's old loop of q (back after exactly q hops).
    const P = J.pinches.map((x) => x.at), k = m.b ? m.q : 1;
    ok(P.length === k && P.every((p, i) => { let z = p; for (let s = 1; s <= k; s++) { z = hop(z, c); if (s < k && Math.hypot(z[0] - p[0], z[1] - p[1]) < 1e-6) return false; } return Math.hypot(z[0] - p[0], z[1] - p[1]) < 1e-10; }), `${tag}: ${k} pinch${k > 1 ? 'es' : ''}, back after exactly ${k} hop${k > 1 ? 's' : ''}`);
    if (!m.b) {
      const a = M.alphaPoint(c), f = hop(a, c);
      ok(Math.hypot(f[0] - a[0], f[1] - a[1]) < 1e-12 && Math.hypot(P[0][0] - a[0], P[0][1] - a[1]) < 1e-10 && a[0] < 0.5, `${tag}: the pinch is the alpha fixed point z = (1 − √(1 − 4c))/2`);
    }
    // Its multiplier turns p/q (heart) or 1/b (on a bulb): exactly at the bulb's root, nearly at its centre, where it repels (on the Julia set).
    const want = m.b ? 1 / m.b : m.p / m.q, lam = J.lam;
    ok(Math.abs(turn(lam) - want) < 0.002 && Math.hypot(...lam) > 1, `${tag}: the pinch's multiplier turns ${want.toFixed(4)} of the way round (2π·${m.b ? '1/' + m.b : m.p + '/' + m.q}; got ${turn(lam).toFixed(5)}), |λ| = ${Math.hypot(...lam).toFixed(3)} > 1`);
    const root = M.bobBulb(m.p, m.q, m.b).root, rl = m.b ? M.pinchCycle(m.q, M.bobBulb(m.p, m.q).nucleus, root).lam : [2 * M.alphaPoint(root)[0], 2 * M.alphaPoint(root)[1]];
    ok(Math.abs(turn(rl) - want) < 1e-6 && Math.abs(Math.hypot(...rl) - 1) < 1e-6, `${tag}: at the bulb's root the multiplier is exactly e^{2πi·${want.toFixed(4)}}`);
    // Pieces at each pinch, counted by walking circles round it on the Julia set: q on the heart, b on a bulb; pinches × pieces = loop.
    const want2 = m.b || m.q;
    ok(J.pieces === want2 && J.pinches.every((x) => x.n === want2 && x.angles.length === want2), `${tag}: ${want2} pieces meet at every pinch (circle walk: ${J.pinches.map((x) => x.n)})`);
    // On other circles too: at least 5 of 6 radii (4% .. 15% of the way to the nearest loop point) agree; a thin hair may fool one.
    const other = J.pinches.map((x) => [0.04, 0.05, 0.07, 0.09, 0.11, 0.15].filter((f) => M.countPieces(x.at[0], x.at[1], c[0], c[1], f * x.near).n === want2).length);
    ok(other.every((h) => h >= 5), `${tag}: the count holds on other circles too (${other.map((h) => h + '/6')})`);
    ok(P.length * J.pieces === n, `${tag}: ${P.length} pinch${P.length > 1 ? 'es' : ''} × ${J.pieces} pieces = loop ${n}`);
    // Each pinch has exactly `pieces` loop points nearest it (one in each piece).
    const owners = P.map(() => 0);
    L.forEach((l) => { let b = 0; P.forEach((p, i) => { if (Math.hypot(l[0] - p[0], l[1] - p[1]) < Math.hypot(l[0] - P[b][0], l[1] - P[b][1])) b = i; }); owners[b]++; });
    ok(owners.every((o) => o === want2), `${tag}: ${want2} loop points round each pinch (${owners})`);
    const ch = M.jbChoices(m);
    ok(ch.length === 3 && new Set(ch).size === 3 && ch.includes(want2) && ch.every((x, i) => !i || x > ch[i - 1]), `${tag}: guess the pieces: three different choices, small to big, one is ${want2} (${ch})`);
  }
  ok(M.juliaBulb({ p: 1, q: 2 }).c[0] === -1 && Math.abs(M.juliaBulb({ p: 1, q: 3 }).c[0] + 0.1226) < 1e-4, 'the 1/2 bulb\'s Julia set is the basilica (c = −1); the 1/3 bulb\'s is the rabbit (c ≈ −0.1226 + 0.7449i)');
  ok(M.juliaBulb({ p: 1, q: 5 }) === null && M.jbState({ p: 1, q: 2, b: 4 }) === null && M.jbView(null) === null, 'bulbs not offered are refused');
  // Not open: a Julia view with another c, or the Mandelbrot set.
  ok(!M.jbOpen(M.normalize({ x: 0, y: 0, z: 0.62, j: 1, cx: -0.8, cy: 0.156 }), { p: 1, q: 3 }) && !M.jbOpen(M.HOME, { p: 1, q: 3 }), 'a Julia set with another c (or the Mandelbrot set) is not the bulb\'s');
  // URL: md=8&mj= round-trips beside the rule state, the Julia state and rungs 6 / 7.
  const jv = M.jbView({ p: 1, q: 2, b: 3 });
  const url = M.mergeSearch('?f=t&n=6&ta=40&d=2', M.KEYS, M.ownQuery(jv, 8, [1, 2, 1, 3], { p: 1, q: 3, b: 2 }, { p: 1, q: 2, b: 3 })), q = M.parseQuery(url);
  ok(M.parseLadder(url) === 8 && q.mj === '1.2.1.3' && !('mf' in q) && !('mb' in q) && M.jbOpen(M.parseState(url), M.parseJb(url)) && R.parseState(url).f === 't' && R.parseState(url).a === 40 && R.parseState(url).d === 2, 'md=8&mj=1.2.1.3 round-trips beside the rule state and the Julia state (no mf / mb): ' + url);
  const url2 = M.mergeSearch(url, R.KEYS, R.serializeState(R.parseState('?f=s&n=3&d=1')));
  ok(M.parseLadder(url2) === 8 && M.jbKey(M.parseJb(url2)) === '1.2.1.3' && M.parseState(url2).cx === jv.cx && R.parseState(url2).d === 1, 'the rule exhibit rewriting its keys keeps md=8, mj and c: ' + url2);
  const url3 = M.mergeSearch(url, M.KEYS, M.ownQuery(M.bobView({ p: 1, q: 3, b: 2 }), 7, null, { p: 1, q: 3, b: 2 }, { p: 1, q: 2 }));
  ok(M.parseLadder(url3) === 7 && M.parseQuery(url3).mb === '1.3.1.2' && !('mj' in M.parseQuery(url3)) && !M.parseState(url3).j, 'switching to rung 7 swaps mj for mb: ' + url3);
  const url4 = M.mergeSearch(url, M.KEYS, M.ownQuery(M.fareyView([1, 2, 1, 3]), 6, [1, 2, 1, 3], null, { p: 1, q: 2 }));
  ok(M.parseLadder(url4) === 6 && M.parseQuery(url4).mf === '1.2.1.3' && !('mj' in M.parseQuery(url4)), 'switching to rung 6 swaps mj for mf: ' + url4);
  const url5 = M.mergeSearch('?f=k', M.KEYS, M.ownQuery(M.HOME, 8, null, null, { p: 2, q: 5 }));
  ok(url5 === '?md=8&mj=2.5&f=k' && M.parseJb(url5).q === 5 && M.isHome(M.viewFor(url5)), 'a bulb picked on the whole set: ?md=8&mj=2.5 (opens on the whole set, ringed): ' + url5);
  const closed = M.mergeSearch(url, M.KEYS, M.ownQuery(jv, 0, null, null, { p: 1, q: 2, b: 3 }));
  ok(M.parseLadder(closed) === 0 && !('mj' in M.parseQuery(closed)) && M.parseState(closed).j === 1 && R.parseState(closed).f === 't', 'closing the ladder drops md and mj, keeps the Julia view and the rule state: ' + closed);
  ok(M.parseJb('?mj=1.3&md=7') !== null && M.ownQuery(jv, 7, null, null, { p: 1, q: 3 }).indexOf('mj') < 0, 'mj is written only with md=8');
  for (const bad of ['?mj=1.5', '?mj=3.5', '?mj=1.2.1.4', '?mj=1.4.1.2', '?mj=1.2.2.3', '?mj=1.2.1', '?mj=01.2', '?mj=1.3.1.2.1', '?mj=a.b', '?mj=1.3 ', '?mj='])
    ok(M.parseJb(bad) === null, 'bad mj is dropped: ' + bad);
  ok(M.parseLadder('?md=8') === 8, 'md=8 opens rung 8');
  for (const bad of ['?md=40', '?md=08', '?md=8.0', '?md=eight', '?md=-8', '?md=40']) ok(M.parseLadder(bad) === 0, 'bad md falls back to closed: ' + bad);
  ok(M.KEYS.includes('mj') && !R.KEYS.includes('mj') && !M.KEYS.some((k) => R.KEYS.includes(k)) && ['f', 'n', 'ta', 'tr', 'fx', 'fy', 'fz', 'd'].every((k) => R.KEYS.includes(k) && !M.KEYS.includes(k)), 'mj is the explorer\'s own key; no key shared with rule.js (f, n, ta, tr, fx, fy, fz, d)');
}

// --- the explorer's ladder, rung 9: rays (the angles that land on each pinch) ------------------------
{
  const hop = (z, c) => [z[0] * z[0] - z[1] * z[1] + c[0], 2 * z[0] * z[1] + c[1]];
  const gcd = (a, b) => (b ? gcd(b, a % b) : a);
  ok(M.RAY_LIST.map((m) => M.rayKey(m)).join() === '1.2,1.3,1.4,2.5', 'rung 9 offers rung 8\'s heart bulbs 1/2, 1/3, 1/4, 2/5');
  const WANT = { '1.2': [1, 2], '1.3': [1, 2, 4], '1.4': [1, 2, 4, 8], '2.5': [5, 9, 10, 18, 20] };
  for (const m of M.RAY_LIST) {
    const p = m.p, q = m.q, N = 2 ** q - 1, tag = `rung 9 ${p}/${q}`, B = M.bulbRays(m), J = M.juliaBulb(m);
    // The angles: k/(2^q − 1), the known ones (rabbit 1/7, 2/7, 4/7; basilica 1/3, 2/3; 1/4: 1, 2, 4, 8 /15; 2/5: 5, 9, 10, 18, 20 /31).
    ok(B.N === N && B.ks.join() === WANT[rayKeyOf(m)].join(), `${tag}: the ${q} rays are ${B.ks.map((k) => k + '/' + N).join(', ')}`);
    // Brute force: of every orbit of doubling on k/N with q members, exactly one turns its sorted order p/q round.
    let found = [];
    for (let k = 1; k < N; k++) {
      const orb = [k]; let x = (2 * k) % N; while (x !== k) { orb.push(x); x = (2 * x) % N; }
      if (orb.length !== q || Math.min(...orb) !== k) continue;
      const s = orb.slice().sort((a, b) => a - b);
      for (let r = 1; r < q; r++) if (s.every((v, i) => (2 * v) % N === s[(i + r) % q])) { if (r === p) found.push(s.join()); }
    }
    ok(found.length === 1 && found[0] === B.ks.join(), `${tag}: brute force finds exactly one doubling cycle of ${q} angles turning ${p}/${q} (${found})`);
    // Doubling (mod 1) is a single q-cycle: from the smallest angle back to it after exactly q hops, each hop p places round the sorted order.
    let k = B.ks[0], steps = 0; const seen = new Set();
    do { seen.add(k); k = (2 * k) % N; steps++; } while (k !== B.ks[0] && steps < 100);
    ok(steps === q && seen.size === q && B.ks.every((v) => seen.has(v)), `${tag}: doubling goes round all ${q} angles and back after exactly ${q} hops`);
    ok(B.ks.every((v, i) => (2 * v) % N === B.ks[(i + p) % q]), `${tag}: each doubling moves every ray ${p}/${q} of the way round (same as the pieces at the pinch)`);
    // Binary: each angle's digits are one q-digit block, repeating; the blocks are the rotations of one another, and doubling = rotate left.
    const bits = B.bits, rot = (s) => s.slice(1) + s[0];
    ok(bits.every((b, i) => b.length === q && parseInt(b, 2) === B.ks[i] && Math.abs(Array.from({ length: 4 }, () => b).join('').split('').reduce((a, d, j) => a + +d / 2 ** (j + 1), 0) - B.ks[i] / N) < 2 ** (-4 * q) * 2), `${tag}: binary ${bits.map((b) => '0.' + b + b + '…').join(', ')} is k/${N}`);
    ok(bits.every((b) => bits.includes(rot(b))) && B.ks.every((v, i) => M.rayBinary((2 * v) % N, q) === rot(bits[i])), `${tag}: the blocks are rotations of one block; doubling rotates the block one place left`);
    // Each traced ray: far out it starts at angle k/N; every point is outside the filled Julia set; it lands on the pinch (alpha).
    const view = M.rayView(m), u = M.unitsPerPx(view, 360, 360), a = B.alpha;
    ok(view.j === 1 && view.cx === J.c[0] && view.cy === J.c[1] && M.isHome(view) && M.rayOpen(M.parseState(M.serializeState(view)), m), `${tag}: the rays are drawn on rung 8's Julia set (c = the nucleus, whole set, exact through the URL)`);
    ok(Math.hypot(hop(a, B.c)[0] - a[0], hop(a, B.c)[1] - a[1]) < 1e-12 && Math.hypot(a[0] - J.pinches[0].at[0], a[1] - J.pinches[0].at[1]) < 1e-10, `${tag}: the pinch is the alpha fixed point`);
    B.rays.forEach((r, i) => {
      const kk = B.ks[i], s = r[0], e = r[r.length - 1], th = Math.atan2(s[1], s[0]) / (2 * Math.PI);
      ok(Math.abs(((th - kk / N) % 1 + 1.5) % 1 - 0.5) < 1e-12 && Math.hypot(...s) > 50, `${tag} ray ${kk}/${N}: starts far out at angle ${kk}/${N}`);
      ok(r.every((z) => isFinite(z[0]) && isFinite(z[1])) && r.slice(0, -40).every((z) => M.escapeJulia(z[0], z[1], B.c[0], B.c[1], 20000) !== -1), `${tag} ray ${kk}/${N}: every point is outside the filled Julia set`);
      const dpx = Math.hypot(e[0] - a[0], e[1] - a[1]) / u;
      ok(dpx < 2, `${tag} ray ${kk}/${N}: lands on the pinch (last point ${dpx.toFixed(3)} px from alpha at the whole-set view, 360 px)`);
      // One hop carries the ray of angle t onto the ray of angle 2t: the point at depth t hops to the point at depth t − 1 on ray 2t.
      const j2 = B.ks.indexOf((2 * kk) % N), S = 8;
      let worst = 0; for (let j = S; j < r.length; j += 37) { const h = hop(r[j], B.c), o = B.rays[j2][j - S]; worst = Math.max(worst, Math.hypot(h[0] - o[0], h[1] - o[1]) / Math.max(1, Math.hypot(...o))); }
      ok(worst < 1e-6, `${tag} ray ${kk}/${N}: one hop maps it onto ray ${(2 * kk) % N}/${N} (worst gap ${worst.toExponential(1)})`);
    });
    // The rays come into the pinch in the same turn order as their angles: far out and at the pinch, sorted round the same way.
    const near = B.rays.map((r) => { const z = r.find((z) => Math.hypot(z[0] - a[0], z[1] - a[1]) < 0.05 * J.pinches[0].near); return z ? Math.atan2(z[1] - a[1], z[0] - a[0]) : NaN; });
    const order = near.map((t, i) => i).sort((x, y) => near[x] - near[y]), cyc = order.indexOf(0);
    ok(order.map((_, i) => order[(cyc + i) % q]).join() === B.ks.map((_, i) => i).join(), `${tag}: round the pinch the rays sit in the order of their angles`);
    // Between the rays lie the pieces: one loop point between each two neighbouring rays.
    const lp = J.loopPts.map((l) => Math.atan2(l[1] - a[1], l[0] - a[0])), sorted = near.slice().sort((x, y) => x - y);
    ok(sorted.every((t, i) => { const t2 = i + 1 < q ? sorted[i + 1] : sorted[0] + 2 * Math.PI; return lp.filter((x) => (x > t && x < t2) || (x + 2 * Math.PI > t && x + 2 * Math.PI < t2)).length === 1; }), `${tag}: one piece (one loop point) between each two neighbouring rays`);
    // The two questions: double the biggest angle under a half turn, then the biggest angle (it goes past a full turn).
    const Q = M.rayQuiz(m);
    ok(Q.length === 2 && 2 * Q[0].k < N && Q[0].ans === (2 * Q[0].k) + '/' + N && Q[1].k === B.ks[q - 1] && 2 * Q[1].k > N && Q[1].ans === (2 * Q[1].k - N) + '/' + N, `${tag}: questions: ${Q[0].k}/${N} doubled = ${Q[0].ans}, ${Q[1].k}/${N} doubled = ${2 * Q[1].k}/${N} = 1 + ${Q[1].ans}`);
    const val = (f) => { const [x, y] = f.split('/').map(Number); return x / y; };
    ok(Q.every((x) => x.choices.length === 3 && new Set(x.choices.map(val)).size === 3 && x.choices.includes(x.ans) && x.choices.every((f, i) => !i || val(f) > val(x.choices[i - 1]))), `${tag}: each question offers three different answers, small to big (${Q.map((x) => x.choices).join(' | ')})`);
    ok(gcd(N, 2) === 1, `${tag}: N = ${N} is odd, so doubling never leaves the denominator`);
  }
  function rayKeyOf(m) { return m.p + '.' + m.q; }
  ok(M.rayQuiz({ p: 1, q: 3 })[0].ans === '4/7' && M.rayQuiz({ p: 1, q: 3 })[1].ans === '1/7' && M.rayQuiz({ p: 1, q: 3 })[1].choices.includes('8/7'), 'the rabbit: 2/7 doubled is 4/7, 4/7 doubled is 8/7 = 1 + 1/7 → 1/7');
  ok(M.bulbRays({ p: 1, q: 5 }) === null && M.rayState({ p: 1, q: 2, b: 3 }) === null && M.rayView(null) === null, 'bulbs not offered (and bulbs on bulbs) are refused');
  // URL: md=9&mr= round-trips beside the rule state, the Julia state and rungs 6 / 7 / 8.
  const rv = M.rayView({ p: 1, q: 4 });
  const url = M.mergeSearch('?f=t&n=6&ta=40&d=2', M.KEYS, M.ownQuery(rv, 9, [1, 2, 1, 3], { p: 1, q: 3, b: 2 }, { p: 1, q: 2, b: 3 }, { p: 1, q: 4 })), q = M.parseQuery(url);
  ok(M.parseLadder(url) === 9 && q.mr === '1.4' && !('mf' in q) && !('mb' in q) && !('mj' in q) && M.rayOpen(M.parseState(url), M.parseRay(url)) && R.parseState(url).f === 't' && R.parseState(url).a === 40 && R.parseState(url).d === 2, 'md=9&mr=1.4 round-trips beside the rule state and the Julia state (no mf / mb / mj): ' + url);
  const url2 = M.mergeSearch(url, R.KEYS, R.serializeState(R.parseState('?f=s&n=3&d=1')));
  ok(M.parseLadder(url2) === 9 && M.rayKey(M.parseRay(url2)) === '1.4' && M.parseState(url2).cx === rv.cx && R.parseState(url2).d === 1, 'the rule exhibit rewriting its keys keeps md=9, mr and c: ' + url2);
  const url3 = M.mergeSearch(url, M.KEYS, M.ownQuery(rv, 8, null, null, { p: 1, q: 4 }, { p: 1, q: 4 }));
  ok(M.parseLadder(url3) === 8 && M.parseQuery(url3).mj === '1.4' && !('mr' in M.parseQuery(url3)) && M.jbOpen(M.parseState(url3), M.parseJb(url3)), 'switching to rung 8 swaps mr for mj, same Julia set: ' + url3);
  const url4 = M.mergeSearch(url, M.KEYS, M.ownQuery(M.bobView({ p: 1, q: 2, b: 3 }), 7, null, { p: 1, q: 2, b: 3 }, null, { p: 1, q: 4 }));
  ok(M.parseLadder(url4) === 7 && M.parseQuery(url4).mb === '1.2.1.3' && !('mr' in M.parseQuery(url4)), 'switching to rung 7 swaps mr for mb: ' + url4);
  const url5 = M.mergeSearch(url, M.KEYS, M.ownQuery(M.fareyView([1, 2, 1, 3]), 6, [1, 2, 1, 3], null, null, { p: 1, q: 4 }));
  ok(M.parseLadder(url5) === 6 && M.parseQuery(url5).mf === '1.2.1.3' && !('mr' in M.parseQuery(url5)), 'switching to rung 6 swaps mr for mf: ' + url5);
  const url6 = M.mergeSearch('?f=k', M.KEYS, M.ownQuery(M.HOME, 9, null, null, null, { p: 2, q: 5 }));
  ok(url6 === '?md=9&mr=2.5&f=k' && M.parseRay(url6).q === 5 && M.isHome(M.viewFor(url6)), 'a bulb picked on the whole set: ?md=9&mr=2.5: ' + url6);
  const closed = M.mergeSearch(url, M.KEYS, M.ownQuery(rv, 0, null, null, null, { p: 1, q: 4 }));
  ok(M.parseLadder(closed) === 0 && !('mr' in M.parseQuery(closed)) && M.parseState(closed).j === 1 && R.parseState(closed).f === 't', 'closing the ladder drops md and mr, keeps the Julia view and the rule state: ' + closed);
  ok(M.parseRay('?mr=1.3&md=8') !== null && M.ownQuery(rv, 8, null, null, null, { p: 1, q: 3 }).indexOf('mr') < 0, 'mr is written only with md=9');
  for (const bad of ['?mr=1.5', '?mr=3.5', '?mr=1.2.1.3', '?mr=2.4', '?mr=01.3', '?mr=1.3.', '?mr=a.b', '?mr=1.3 ', '?mr='])
    ok(M.parseRay(bad) === null, 'bad mr is dropped: ' + bad);
  ok(M.parseLadder('?md=9') === 9, 'md=9 opens rung 9');
  for (const bad of ['?md=40', '?md=09', '?md=9.0', '?md=nine', '?md=-9', '?md=40']) ok(M.parseLadder(bad) === 0, 'bad md falls back to closed: ' + bad);
  ok(M.KEYS.includes('mr') && !R.KEYS.includes('mr') && !M.KEYS.some((k) => R.KEYS.includes(k)) && ['f', 'n', 'ta', 'tr', 'fx', 'fy', 'fz', 'd'].every((k) => R.KEYS.includes(k) && !M.KEYS.includes(k)), 'mr is the explorer\'s own key; no key shared with rule.js (f, n, ta, tr, fx, fy, fz, d)');
}

// --- the explorer's ladder, rung 10: rays on the Mandelbrot set (two of the q angles land on the bulb's root) ---
{
  const gcd = (a, b) => (b ? gcd(b, a % b) : a);
  ok(M.WAKE_LIST.map((m) => M.wakeKey(m)).join() === '1.2,1.3,1.4,2.5', 'rung 10 offers rung 9\'s heart bulbs 1/2, 1/3, 1/4, 2/5');
  const PAIR = { '1.2': [1, 2], '1.3': [1, 2], '1.4': [1, 2], '2.5': [9, 10] };
  for (const m of M.WAKE_LIST) {
    const p = m.p, q = m.q, N = 2 ** q - 1, key = M.wakeKey(m), tag = `rung 10 ${p}/${q}`, W = M.bulbWake(m), RB = M.bulbRays(m), root = M.cardioidPoint(p, q);
    // The pair: the known one (1/3 and 2/3; 1/7 and 2/7; 1/15 and 2/15; 9/31 and 10/31), two of rung 9's q angles.
    ok(W.N === N && W.k1 === PAIR[key][0] && W.k2 === PAIR[key][1] && RB.ks.includes(W.k1) && RB.ks.includes(W.k2), `${tag}: the two rays on the root are ${W.k1}/${N} and ${W.k2}/${N}, two of its Julia set's ${q} (${RB.ks.map((k) => k + '/' + N)})`);
    // Brute force: in the Julia set of the bulb's centre, which gap between neighbouring rays holds the critical value c?
    // Close each gap's outline (ray, the pinch, the next ray, the far circle between) and look for c in it.
    const holds = [];
    for (let i = 0; i < q; i++) {
      const j = (i + 1) % q, a1 = RB.ks[i] / N, a2 = RB.ks[j] / N + (j ? 0 : 1);
      if (M.inOutline(M.wakeOutline(RB.rays[i], RB.rays[j], RB.alpha, a1, a2), RB.c)) holds.push([RB.ks[i], RB.ks[j]].sort((x, y) => x - y).join());
    }
    ok(holds.length === 1 && holds[0] === [W.k1, W.k2].join(), `${tag}: brute force: in its Julia set c sits in exactly one gap, between rays ${holds} (the pair named)`);
    // Each traced ray: starts far out at its angle, every point is outside the set, ends within 2 px of the root at the bulb's view (360 px).
    const view = M.wakeView(m), u = M.unitsPerPx(view, 360, 360);
    W.rays.forEach((r, i) => {
      const kk = i ? W.k2 : W.k1, s = r[0], e = r[r.length - 1], th = Math.atan2(s[1], s[0]) / (2 * Math.PI);
      ok(Math.abs(((th - kk / N) % 1 + 1.5) % 1 - 0.5) < 1e-12 && Math.hypot(...s) > 50, `${tag} ray ${kk}/${N}: starts far out at angle ${kk}/${N}`);
      ok(r.every((c) => isFinite(c[0]) && isFinite(c[1]) && M.escape(c[0], c[1], 20000) !== -1), `${tag} ray ${kk}/${N}: every point (${r.length}) is outside the set (escapes)`);
      const dpx = Math.hypot(e[0] - root[0], e[1] - root[1]) / u;
      ok(dpx < 2, `${tag} ray ${kk}/${N}: lands on the root (cardioid point ${p}/${q}): last point ${dpx.toFixed(2)} px away at the bulb's view (360 px)`);
      // Down the ray, it closes in on the root (the last quarter only gets nearer).
      const d = r.map((c) => Math.hypot(c[0] - root[0], c[1] - root[1])), tail = d.slice(Math.floor(d.length * 3 / 4));
      ok(tail.every((x, n) => !n || x <= tail[n - 1] * (1 + 1e-9)), `${tag} ray ${kk}/${N}: closes in on the root all the way down`);
    });
    // The view: the root, the whole bulb and its junction in frame (360 × 360), no stretch.
    const inFrame = (c) => { const P = M.complexToPx(view, c[0], c[1], 360, 360); return P.px > 0 && P.px < 360 && P.py > 0 && P.py < 360; };
    ok(inFrame(root) && inFrame(W.nucleus) && inFrame(W.junction) && inFrame([W.nucleus[0] + W.size, W.nucleus[1]]) && inFrame([W.nucleus[0] - W.size, W.nucleus[1]]), `${tag}: the bulb's view frames its root, the whole bulb and its junction`);
    // The wake: the bulb's nucleus and junction inside it; the heart's centre and every other heart bulb's nucleus outside.
    ok(M.inWake(m, W.nucleus) && M.inWake(m, W.junction), `${tag}: the bulb's centre and its antenna's junction lie in the wake`);
    const others = [];
    for (let qq = 2; qq <= 7; qq++) for (let pp = 1; pp < qq; pp++) if (gcd(pp, qq) === 1 && !(pp === p && qq === q)) others.push([pp, qq]);
    const wrong = others.filter(([pp, qq]) => M.inWake(m, M.bulbNucleus(pp, qq)));
    ok(!M.inWake(m, [0, 0]) && wrong.length === 0, `${tag}: the heart's centre and the other ${others.length} heart bulbs (loop ≤ 7) lie outside the wake${wrong.length ? ': not ' + wrong.join(' ') : ''}`);
    // Width: 1/(2^q − 1) of a turn.
    ok(near(W.width, 1 / (2 ** q - 1), 1e-15) && W.k2 - W.k1 === 1, `${tag}: the wake is ${W.k2}/${N} − ${W.k1}/${N} = 1/${N} = 1/(2^${q} − 1) of a turn`);
  }
  ok(M.bulbWake({ p: 1, q: 5 }) === null && M.wakeState({ p: 1, q: 2, b: 3 }) === null && M.wakeView(null) === null && M.wakeAngles(1, 3).k1 === 1, 'bulbs not offered (and bulbs on bulbs) are refused');
  // URL: md=10&mw= round-trips beside the rule state, the Julia state and rungs 6 / 7 / 8 / 9.
  const wv = M.wakeView({ p: 2, q: 5 });
  const url = M.mergeSearch('?f=t&n=6&ta=40&d=2', M.KEYS, M.ownQuery(wv, 10, [1, 2, 1, 3], { p: 1, q: 3, b: 2 }, { p: 1, q: 2, b: 3 }, { p: 1, q: 4 }, { p: 2, q: 5 })), q = M.parseQuery(url);
  ok(M.parseLadder(url) === 10 && q.mw === '2.5' && !('mf' in q) && !('mb' in q) && !('mj' in q) && !('mr' in q) && near(M.parseState(url).x, wv.x, M.unitsPerPx(wv, 360, 360) / 10) && R.parseState(url).f === 't' && R.parseState(url).a === 40 && R.parseState(url).d === 2, 'md=10&mw=2.5 round-trips beside the rule state (no mf / mb / mj / mr): ' + url);
  const url2 = M.mergeSearch(url, R.KEYS, R.serializeState(R.parseState('?f=s&n=3&d=1')));
  ok(M.parseLadder(url2) === 10 && M.wakeKey(M.parseWake(url2)) === '2.5' && R.parseState(url2).d === 1 && R.parseState(url2).f === 's', 'the rule exhibit rewriting its keys keeps md=10 and mw: ' + url2);
  const jv = M.rayView({ p: 1, q: 3 }), urlJ = M.mergeSearch('?f=k&d=1', M.KEYS, M.ownQuery(jv, 10, null, null, null, null, { p: 1, q: 2 }));
  ok(M.parseLadder(urlJ) === 10 && M.parseQuery(urlJ).mw === '1.2' && M.rayOpen(M.parseState(urlJ), { p: 1, q: 3 }) && R.parseState(urlJ).d === 1, 'md=10 round-trips beside a Julia view (c exact): ' + urlJ);
  const url9 = M.mergeSearch(url, M.KEYS, M.ownQuery(jv, 9, null, null, null, { p: 1, q: 3 }, { p: 2, q: 5 }));
  ok(M.parseLadder(url9) === 9 && M.parseQuery(url9).mr === '1.3' && !('mw' in M.parseQuery(url9)), 'switching to rung 9 swaps mw for mr: ' + url9);
  const url8 = M.mergeSearch(url, M.KEYS, M.ownQuery(jv, 8, null, null, { p: 1, q: 3 }, null, { p: 2, q: 5 }));
  ok(M.parseLadder(url8) === 8 && M.parseQuery(url8).mj === '1.3' && !('mw' in M.parseQuery(url8)), 'switching to rung 8 swaps mw for mj: ' + url8);
  const url7 = M.mergeSearch(url, M.KEYS, M.ownQuery(M.bobView({ p: 1, q: 2, b: 3 }), 7, null, { p: 1, q: 2, b: 3 }, null, null, { p: 2, q: 5 }));
  ok(M.parseLadder(url7) === 7 && M.parseQuery(url7).mb === '1.2.1.3' && !('mw' in M.parseQuery(url7)), 'switching to rung 7 swaps mw for mb: ' + url7);
  const url6 = M.mergeSearch(url, M.KEYS, M.ownQuery(M.fareyView([1, 2, 1, 3]), 6, [1, 2, 1, 3], null, null, null, { p: 2, q: 5 }));
  ok(M.parseLadder(url6) === 6 && M.parseQuery(url6).mf === '1.2.1.3' && !('mw' in M.parseQuery(url6)), 'switching to rung 6 swaps mw for mf: ' + url6);
  // A link naming only the rung and the bulb opens on that bulb's wake.
  const bare = M.mergeSearch('?f=k', M.KEYS, M.ownQuery(M.HOME, 10, null, null, null, null, { p: 1, q: 4 }));
  ok(bare === '?md=10&mw=1.4&f=k' && JSON.stringify(M.viewFor(bare)) === JSON.stringify(M.wakeView({ p: 1, q: 4 })), 'a bare ?md=10&mw=1.4 opens on the 1/4 bulb\'s wake: ' + bare);
  const closed = M.mergeSearch(url, M.KEYS, M.ownQuery(wv, 0, null, null, null, null, { p: 2, q: 5 }));
  ok(M.parseLadder(closed) === 0 && !('mw' in M.parseQuery(closed)) && R.parseState(closed).f === 't', 'closing the ladder drops md and mw, keeps the rule state: ' + closed);
  ok(M.parseWake('?mw=1.3&md=9') !== null && M.ownQuery(wv, 9, null, null, null, null, { p: 1, q: 3 }).indexOf('mw') < 0, 'mw is written only with md=10');
  for (const bad of ['?mw=1.5', '?mw=3.5', '?mw=1.2.1.3', '?mw=2.4', '?mw=01.3', '?mw=1.3.', '?mw=a.b', '?mw=1.3 ', '?mw='])
    ok(M.parseWake(bad) === null, 'bad mw is dropped: ' + bad);
  ok(M.parseLadder('?md=10') === 10, 'md=10 opens rung 10');
  for (const bad of ['?md=40', '?md=010', '?md=01', '?md=1x', '?md=10.0', '?md=ten', '?md=-10', '?md=100', '?md=1 0', '?md=0'])
    ok(M.parseLadder(bad) === 0, 'bad md falls back to closed: ' + bad);
  for (let k = 1; k <= 9; k++) ok(M.parseLadder('?md=' + k) === k, `md=${k} still opens rung ${k}`);
  ok(M.KEYS.includes('mw') && !R.KEYS.includes('mw') && !M.KEYS.some((k) => R.KEYS.includes(k)) && ['f', 'n', 'ta', 'tr', 'fx', 'fy', 'fz', 'd'].every((k) => R.KEYS.includes(k) && !M.KEYS.includes(k)), 'mw is the explorer\'s own key; no key shared with rule.js (f, n, ta, tr, fx, fy, fz, d)');
}

// --- the explorer's ladder, rung 11: where does a ray land? (odd bottoms on roots, even bottoms on tips) ---
{
  const gcd = (a, b) => (b ? gcd(b, a % b) : a);
  ok(M.LAND_LIST.map((m) => M.landKey(m)).join() === '1.3,1.7,3.7,1.15,1.6,1.4,5.12,1.2', 'rung 11 offers 1/3, 1/7, 3/7, 1/15, 1/6, 1/4, 5/12, 1/2');
  ok(M.LAND_NS.join() === '2,3,4,5,6,7,8,9,10,11,12,14,15,16' && M.LAND_LIST.every((m) => M.landState(m)) && M.landKey(M.LAND_START) === '1.6', 'bottoms 2..16 but 13 can be stepped to; the list is among them; it opens on 1/6');
  // Brute force: z_m(c), z_0 = 0.
  const zm = (c, m) => { let x = 0, y = 0; for (let i = 0; i < m; i++) [x, y] = [x * x - y * y + c[0], 2 * x * y + c[1]]; return [x, y]; };
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  let count = 0;
  for (const N of M.LAND_NS) for (let k = 1; k < N; k++) {
    if (gcd(k, N) !== 1) continue;
    count++;
    const m = { k, n: N }, tag = `rung 11 ${k}/${N}`, L = M.landing(m), view = M.landView(m), u = M.unitsPerPx(view, 360, 360);
    // The doubling chain, brute force: tops 2^i·k mod N until one repeats.
    const seen = new Map(); let x = k; while (!seen.has(x)) { seen.set(x, seen.size); x = (2 * x) % N; }
    const pre = seen.get(x), per = seen.size - pre;
    ok(L && L.pre === pre && L.per === per && L.head.length === pre && L.block.length === per && (pre > 0) === (N % 2 === 0), `${tag}: ${pre} doublings of head, then round in ${per} (${L && L.head}|${L && L.block}); head only for an even bottom`);
    // The ray: starts far out at its angle, every point escapes, ends within 3 px of where it lands at its view (360 px).
    const r = L.ray, s0 = r[0], e = r[r.length - 1], th = Math.atan2(s0[1], s0[0]) / (2 * Math.PI);
    ok(Math.abs(((th - k / N) % 1 + 1.5) % 1 - 0.5) < 1e-12 && Math.hypot(...s0) > 50, `${tag}: the ray starts far out at angle ${k}/${N}`);
    ok(r.length > 100 && r.every((c) => isFinite(c[0]) && isFinite(c[1]) && M.escape(c[0], c[1], 20000) !== -1), `${tag}: every point of the ray (${r.length}) escapes`);
    const dpx = dist(e, L.point) / u;
    // A root is parabolic, so the ray closes in slowly (about 1/depth): a few px at a small bulb's view; a tip is geometric.
    ok(dpx < (N % 2 ? 5 : 1), `${tag}: the ray ends ${dpx.toFixed(2)} px from its landing point at the angle's view (360 px)`);
    const P = M.complexToPx(view, L.point[0], L.point[1], 360, 360);
    ok(P.px > 0 && P.px < 360 && P.py > 0 && P.py < 360, `${tag}: the view frames the landing point`);
    if (N % 2) {
      // Odd bottom: the root of a component of loop per. Its nucleus: z = 0 back at 0 after exactly per hops (brute force).
      const nz = zm(L.nucleus, per), early = [];
      for (let d = 1; d < per; d++) if (Math.hypot(...zm(L.nucleus, d)) < 1e-6) early.push(d);
      ok(L.kind === 'root' && L.loop === per && Math.hypot(...nz) < 1e-9 && early.length === 0, `${tag}: lands on the root of a loop-${per} component (its nucleus is back at 0 after exactly ${per} hops)`);
      // The view frames the whole component: its nucleus, and for a small copy its heart's far end (~3 sizes past the nucleus).
      const fr = (c) => { const Q = M.complexToPx(view, c[0], c[1], 360, 360); return Q.px > 0 && Q.px < 360 && Q.py > 0 && Q.py < 360; };
      const back = [L.nucleus[0] + 2.5 * (L.nucleus[0] - L.point[0]), L.nucleus[1] + 2.5 * (L.nucleus[1] - L.point[1])];
      ok(fr(L.nucleus) && (!L.copy || fr(back)), `${tag}: the view frames the ${L.copy ? 'small copy, cusp to far end' : 'bulb'}`);
      ok(M.loopLength(0, 0, (L.nucleus[0] + L.point[0]) / 2, (L.nucleus[1] + L.point[1]) / 2, 20000) === per, `${tag}: half-way from the nucleus to the root still loops ${per}`);
      // At the root the loop's multiplier is 1: a point z with f^per(z) = z and (f^per)'(z) = 1 (brute force from cycleWalk's z).
      const W = M.cycleWalk(per, L.nucleus, 0, 1); let w = W.z, dw = [1, 0];
      for (let i = 0; i < per; i++) { dw = [2 * (w[0] * dw[0] - w[1] * dw[1]), 2 * (w[0] * dw[1] + w[1] * dw[0])]; w = [w[0] * w[0] - w[1] * w[1] + W.c[0], 2 * w[0] * w[1] + W.c[1]]; }
      ok(dist(W.c, L.point) < 1e-12 && dist(w, W.z) < 1e-6 && Math.hypot(dw[0] - 1, dw[1]) < 1e-4, `${tag}: at the root the loop-${per} cycle has multiplier 1 (|μ − 1| = ${Math.hypot(dw[0] - 1, dw[1]).toExponential(1)})`);
    } else {
      // Even bottom: a Misiurewicz point: after pre + 1 hops of z (pre hops of c) the orbit goes round in per, and not sooner.
      const c = L.point, a = zm(c, pre + 1), b = zm(c, pre + 1 + per), a0 = zm(c, pre), b0 = zm(c, pre + per);
      ok(L.kind === 'tip' && dist(a, b) < 1e-9 && dist(a0, b0) > 1e-4 && [...Array(pre + 2 + per).keys()].every((i) => Math.hypot(...zm(c, i)) <= 2), `${tag}: lands on a Misiurewicz point: f^${pre + per}(c) = f^${pre}(c), not f^${pre - 1 + per}(c) = f^${pre - 1}(c); 0's orbit stays inside |z| ≤ 2`);
      ok(L.rays.some((f) => f[0] === k && f[1] === N), `${tag}: its own angle is among the rays landing there (${L.rays.map((f) => f.join('/'))})`);
    }
  }
  ok(count === 67, `every angle the steppers reach is checked (${count})`);
  // The landmarks named in the brief.
  const at = (k, n) => M.landing({ k, n });
  ok(dist(at(1, 6).point, [0, 1]) < 1e-12 && dist(at(1, 2).point, [-2, 0]) < 1e-12 && dist(at(1, 4).point, [-0.2282, 1.1151]) < 1e-4, '1/6 lands on c = i, 1/2 on c = −2, 1/4 on −0.2282 + 1.1151i');
  ok(at(1, 6).rays.length === 1 && at(1, 2).rays.length === 1 && at(1, 4).rays.length === 1, '1/6, 1/2 and 1/4 land on tips (one ray each)');
  ok(dist(at(5, 12).point, M.antennaJunction(1, 2)) < 1e-9 && at(5, 12).rays.map((f) => f.join('/')).join() === '5/12,7/12', '5/12 lands where two arms meet: the 1/2 bulb\'s antenna junction (−1.5437), with 7/12');
  ok(dist(at(1, 3).point, [-0.75, 0]) < 1e-6 && at(1, 3).loop === 2 && at(1, 3).parent === 1 && !at(1, 3).copy, '1/3 lands on the root of the 1/2 bulb (−0.75): a bulb on the heart');
  ok(dist(at(1, 7).point, M.cardioidPoint(1, 3)) < 1e-6 && at(1, 7).loop === 3 && !at(1, 7).copy, '1/7 lands on the root of the 1/3 bulb');
  ok(dist(at(1, 15).point, M.cardioidPoint(1, 4)) < 1e-6 && at(1, 15).loop === 4 && !at(1, 15).copy, '1/15 lands on the root of the 1/4 bulb');
  ok(dist(at(3, 7).point, [-1.75, 0]) < 1e-9 && at(3, 7).loop === 3 && at(3, 7).copy, '3/7 lands on the cusp of a small copy, loop 3, at −1.75');
  ok(dist(at(2, 5).point, [-1.25, 0]) < 1e-6 && at(2, 5).parent === 2 && dist(at(1, 5).point, at(4, 15).point) < 1e-9 && at(1, 5).copy, '2/5 lands on −1.25 (the 1/2 bulb on the 1/2 bulb); 1/5 = 3/15 and 4/15 share a small copy\'s cusp');
  // Rung 10 agrees: each heart bulb's two wake rays land on its root.
  for (const w of M.WAKE_LIST.filter((w) => M.LAND_NS.includes(2 ** w.q - 1))) {
    const W = M.bulbWake(w), a1 = at(W.k1 / gcd(W.k1, W.N), W.N / gcd(W.k1, W.N)), a2 = at(W.k2 / gcd(W.k2, W.N), W.N / gcd(W.k2, W.N));
    ok(dist(a1.point, W.root) < 1e-6 && dist(a2.point, W.root) < 1e-6, `rung 10's wake rays ${W.k1}/${W.N}, ${W.k2}/${W.N} land on the ${w.p}/${w.q} bulb's root here too`);
  }
  // The doubling chain in binary.
  const o6 = M.angleOrbit(1, 6), o7 = M.angleOrbit(1, 7), o12 = M.angleOrbit(5, 12);
  ok(o6.head === '0' && o6.block === '01' && o6.chain.map((f) => f.join('/')).join() === '1/6,1/3,2/3,1/3', '1/6 = 0.0|01 01 …: 1/6 → 1/3 → 2/3 → 1/3');
  ok(o7.head === '' && o7.block === '001' && o7.chain.map((f) => f.join('/')).join() === '1/7,2/7,4/7,1/7', '1/7 = 0.|001 001 …: 1/7 → 2/7 → 4/7 → 1/7');
  ok(o12.head === '01' && o12.block === '10' && o12.chain.map((f) => f.join('/')).join() === '5/12,5/6,2/3,1/3,2/3', '5/12 = 0.01|10 10 …: 5/12 → 5/6 → 2/3 → 1/3 → 2/3');
  // Stepping: tops in lowest terms, bottoms offered (13 skipped), ends hold.
  const st = (m, dk, dn) => M.landKey(M.landStep(m, dk, dn));
  ok(st({ k: 1, n: 6 }, 1, 0) === '5.6' && st({ k: 5, n: 6 }, 1, 0) === '5.6' && st({ k: 1, n: 6 }, -1, 0) === '1.6' && st({ k: 1, n: 12 }, 0, 1) === '1.14' && st({ k: 1, n: 2 }, 0, -1) === '1.2' && st({ k: 1, n: 16 }, 0, 1) === '1.16' && st({ k: 1, n: 6 }, 0, 1) === '1.7', 'steppers: 1/6 → 5/6 (top, lowest terms), 12 → 14 (13 skipped), the ends hold, 1/6 → 1/7 (bottom)');
  for (const bad of [{ k: 2, n: 6 }, { k: 0, n: 5 }, { k: 5, n: 5 }, { k: 1, n: 13 }, { k: 1, n: 17 }, { k: 1.5, n: 7 }, null]) ok(M.landState(bad) === null && M.landing(bad) === null && M.landView(bad) === null, 'angles not offered are refused: ' + JSON.stringify(bad));
  // URL: md=11&ma= round-trips beside the rule state, the Julia state and rungs 6 / 7 / 8 / 9 / 10.
  const av = M.landView({ k: 5, n: 12 });
  const url = M.mergeSearch('?f=t&n=6&ta=40&d=2', M.KEYS, M.ownQuery(av, 11, [1, 2, 1, 3], { p: 1, q: 3, b: 2 }, { p: 1, q: 2, b: 3 }, { p: 1, q: 4 }, { p: 2, q: 5 }, { k: 5, n: 12 })), q = M.parseQuery(url);
  ok(M.parseLadder(url) === 11 && q.ma === '5.12' && ['mf', 'mb', 'mj', 'mr', 'mw'].every((kk) => !(kk in q)) && near(M.parseState(url).x, av.x, M.unitsPerPx(av, 360, 360) / 10) && R.parseState(url).f === 't' && R.parseState(url).a === 40 && R.parseState(url).d === 2, 'md=11&ma=5.12 round-trips beside the rule state (no mf / mb / mj / mr / mw): ' + url);
  const url2 = M.mergeSearch(url, R.KEYS, R.serializeState(R.parseState('?f=s&n=3&d=1')));
  ok(M.parseLadder(url2) === 11 && M.landKey(M.parseLand(url2)) === '5.12' && R.parseState(url2).d === 1 && R.parseState(url2).f === 's', 'the rule exhibit rewriting its keys keeps md=11 and ma: ' + url2);
  const jv = M.rayView({ p: 1, q: 3 }), urlJ = M.mergeSearch('?f=k&d=1', M.KEYS, M.ownQuery(jv, 11, null, null, null, null, null, { k: 1, n: 6 }));
  ok(M.parseLadder(urlJ) === 11 && M.parseQuery(urlJ).ma === '1.6' && M.rayOpen(M.parseState(urlJ), { p: 1, q: 3 }) && R.parseState(urlJ).d === 1, 'md=11 round-trips beside a Julia view (c exact): ' + urlJ);
  const urls = [
    [10, M.ownQuery(M.wakeView({ p: 1, q: 3 }), 10, null, null, null, null, { p: 1, q: 3 }, { k: 5, n: 12 }), 'mw', '1.3'],
    [9, M.ownQuery(jv, 9, null, null, null, { p: 1, q: 3 }, null, { k: 5, n: 12 }), 'mr', '1.3'],
    [8, M.ownQuery(jv, 8, null, null, { p: 1, q: 3 }, null, null, { k: 5, n: 12 }), 'mj', '1.3'],
    [7, M.ownQuery(M.bobView({ p: 1, q: 2, b: 3 }), 7, null, { p: 1, q: 2, b: 3 }, null, null, null, { k: 5, n: 12 }), 'mb', '1.2.1.3'],
    [6, M.ownQuery(M.fareyView([1, 2, 1, 3]), 6, [1, 2, 1, 3], null, null, null, null, { k: 5, n: 12 }), 'mf', '1.2.1.3']];
  for (const [md, own, key, val] of urls) {
    const u2 = M.mergeSearch(url, M.KEYS, own), q2 = M.parseQuery(u2);
    ok(M.parseLadder(u2) === md && q2[key] === val && !('ma' in q2) && R.parseState(u2).f === 't', `switching to rung ${md} swaps ma for ${key}: ${u2}`);
    const back = M.mergeSearch(u2, M.KEYS, M.ownQuery(av, 11, null, null, null, null, null, { k: 5, n: 12 })), q3 = M.parseQuery(back);
    ok(M.parseLadder(back) === 11 && q3.ma === '5.12' && !(key in q3), `and back to rung 11 swaps ${key} for ma: ${back}`);
  }
  const bare = M.mergeSearch('?f=k', M.KEYS, M.ownQuery(M.HOME, 11, null, null, null, null, null, { k: 1, n: 4 }));
  ok(bare === '?md=11&ma=1.4&f=k' && JSON.stringify(M.viewFor(bare)) === JSON.stringify(M.landView({ k: 1, n: 4 })), 'a bare ?md=11&ma=1.4 opens on where 1/4 lands: ' + bare);
  const closed = M.mergeSearch(url, M.KEYS, M.ownQuery(av, 0, null, null, null, null, null, { k: 5, n: 12 }));
  ok(M.parseLadder(closed) === 0 && !('ma' in M.parseQuery(closed)) && R.parseState(closed).f === 't', 'closing the ladder drops md and ma, keeps the rule state: ' + closed);
  ok(M.parseLand('?ma=1.6&md=10') !== null && M.ownQuery(av, 10, null, null, null, null, null, { k: 1, n: 6 }).indexOf('ma') < 0, 'ma is written only with md=11');
  for (const bad of ['?ma=2.6', '?ma=1.13', '?ma=1.17', '?ma=6.6', '?ma=0.5', '?ma=01.6', '?ma=1.06', '?ma=1.6.', '?ma=a.b', '?ma=1/6', '?ma=1.6 ', '?ma='])
    ok(M.parseLand(bad) === null, 'bad ma is dropped: ' + bad);
  ok(M.parseLadder('?md=11') === 11, 'md=11 opens rung 11');
  for (const bad of ['?md=40', '?md=011', '?md=11.0', '?md=1 1', '?md=eleven', '?md=-11', '?md=111'])
    ok(M.parseLadder(bad) === 0, 'bad md falls back to closed: ' + bad);
  for (let k = 1; k <= 10; k++) ok(M.parseLadder('?md=' + k) === k, `md=${k} still opens rung ${k}`);
  ok(M.KEYS.includes('ma') && !R.KEYS.includes('ma') && !M.KEYS.some((kk) => R.KEYS.includes(kk)) && ['f', 'n', 'ta', 'tr', 'fx', 'fy', 'fz', 'd'].every((kk) => R.KEYS.includes(kk) && !M.KEYS.includes(kk)), 'ma is the explorer\'s own key; no key shared with rule.js (f, n, ta, tr, fx, fy, fz, d)');
}

// --- the explorer's ladder, rung 12: which ray is its partner? (Lavaurs: two rays per root, arcs never cross) ---
{
  const gcd = (a, b) => (b ? gcd(b, a % b) : a);
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  ok(M.PAIR_LIST.map((m) => M.pairKey(m)).join() === '1.3,1.7,3.7,1.15,1.5,2.5', 'rung 12 offers 1/3, 1/7, 3/7, 1/15, 1/5, 2/5');
  ok(M.PAIR_NS.join() === '3,5,7,9,11,15' && M.PAIR_LIST.every((m) => M.pairState(m)) && M.pairKey(M.PAIR_START) === '1.7', 'odd bottoms 3..15 (rung 11\'s) can be stepped to; it opens on 1/7');
  // Brute-force period of j/D under doubling.
  const period = (j, D) => { let x = j, d = 0; do { x = (2 * x) % D; d++; } while (x !== j && d < 64); return d; };
  // Lavaurs: every arc joins two angles of one period, every angle of period 2..10 has exactly one arc, and no two arcs cross.
  const lav = M.lavaurs(10), arcs = lav.arcs;
  let cross = 0;
  for (let a = 0; a < arcs.length; a++) for (let b = a + 1; b < arcs.length; b++) {
    const [p, q] = arcs[a], [r, s] = arcs[b], lo = Math.min(p, q), hi = Math.max(p, q);
    if ((lo < r && r < hi) !== (lo < s && s < hi)) cross++;
  }
  let want = 0; for (let p = 2; p <= 10; p++) for (let j = 1; j < 2 ** p - 1; j++) if (period(j, 2 ** p - 1) === p) want++;
  ok(arcs.length * 2 === want && cross === 0, `Lavaurs: ${arcs.length} arcs join all ${want} angles of period 2..10, and no two arcs cross`);
  for (let p = 2; p <= 10; p++) {
    const D = 2 ** p - 1, P = lav.pair[p];
    ok(Object.keys(P).length > 0 && Object.keys(P).every((j) => period(+j, D) === p && period(P[j], D) === p && P[P[j]] === +j && P[j] !== +j), `period ${p}: every angle has one partner of the same period, and partners are mutual`);
  }
  // The named pairs.
  const pt = (k, n) => { const P = M.partnerOf(k, n); return P.k2 + '/' + P.n2; };
  ok(pt(1, 7) === '2/7' && pt(2, 7) === '1/7' && pt(3, 7) === '4/7' && pt(1, 3) === '2/3' && pt(1, 15) === '2/15' && pt(1, 5) === '4/15' && pt(2, 5) === '3/5', '1/7 ↔ 2/7, 3/7 ↔ 4/7, 1/3 ↔ 2/3, 1/15 ↔ 2/15, 1/5 ↔ 4/15, 2/5 ↔ 3/5');
  // Rung 10's wake pairs agree: the two rays on each heart bulb's root are Lavaurs partners.
  for (const w of M.WAKE_LIST) {
    const W = M.bulbWake(w), P = M.partnerOf(W.k1, W.N);
    ok(P.j2 === W.k2 && P.D === W.N, `rung 10's wake pair ${W.k1}/${W.N}, ${W.k2}/${W.N} (the ${w.p}/${w.q} bulb) are Lavaurs partners`);
  }
  // Every odd-bottom angle the steppers reach: its partner has the same period and its traced ray lands on the same root.
  let count = 0;
  for (const N of M.PAIR_NS) for (let k = 1; k < N; k++) {
    if (gcd(k, N) !== 1) continue;
    count++;
    const m = { k, n: N }, tag = `rung 12 ${k}/${N}`, W = M.pairing(m), L = M.landing(m), view = M.pairView(m), u = M.unitsPerPx(view, 360, 360);
    const per = period(k, N), per2 = period(W.k2, W.n2);
    ok(W && W.per === per && per2 === per && W.k2 * N !== k * W.n2 && gcd(W.k2, W.n2) === 1, `${tag}: its partner ${W.k2}/${W.n2} has the same period (${per})`);
    const r = W.ray2, s0 = r[0], e = r[r.length - 1], th = Math.atan2(s0[1], s0[0]) / (2 * Math.PI);
    ok(Math.abs(((th - W.k2 / W.n2) % 1 + 1.5) % 1 - 0.5) < 1e-12 && Math.hypot(...s0) > 50 && r.length > 100 && r.every((c) => isFinite(c[0]) && isFinite(c[1]) && M.escape(c[0], c[1], 20000) !== -1), `${tag}: the partner's ray starts far out at ${W.k2}/${W.n2} and every point escapes`);
    const dpx = dist(e, L.point) / u;
    ok(dpx < 5, `${tag}: the partner's ray ends ${dpx.toFixed(2)} px from ${k}/${N}'s root at the angle's view (360 px)`);
    // The partner's own landing (rung 11), where its bottom is offered there: the very same root.
    if (M.landState({ k: W.k2, n: W.n2 })) ok(dist(M.landing({ k: W.k2, n: W.n2 }).point, L.point) < 1e-9, `${tag}: rung 11 lands ${W.k2}/${W.n2} on the same root`);
    // The guesses: 3–4, the partner among them, never the angle itself; every wrong one that rung 11 can land lands elsewhere.
    const ch = M.pairChoices(m);
    ok(ch.length >= 3 && ch.length <= 4 && ch.filter((f) => f[0] * W.n2 === W.k2 * f[1]).length === 1 && !ch.some((f) => f[0] * N === k * f[1]) && ch.every((f, i) => !i || f[0] / f[1] > ch[i - 1][0] / ch[i - 1][1]), `${tag}: guesses ${ch.map((f) => f.join('/'))} hold the partner once, smallest first`);
    for (const f of ch) if (f[0] * W.n2 !== W.k2 * f[1] && M.landState({ k: f[0], n: f[1] }) && f[1] % 2) ok(dist(M.landing({ k: f[0], n: f[1] }).point, L.point) > 1e-4, `${tag}: the wrong guess ${f.join('/')} lands somewhere else`);
    // The wake: between the two angles, width = the gap; the component's nucleus inside, the heart's centre outside.
    ok(near(W.width, Math.abs(W.k2 / W.n2 - k / N), 1e-12) && W.lo[0] / W.lo[1] < W.hi[0] / W.hi[1] && M.inPairWake(m, L.nucleus) && !M.inPairWake(m, [0, 0]), `${tag}: the wake is ${W.widthTop}/${W.D} of a turn and holds the component's nucleus, not the heart's centre`);
  }
  ok(count === 36, `every odd-bottom angle the steppers reach is checked (${count})`);
  // Binary: the two blocks.
  const b17 = M.pairing({ k: 1, n: 7 }), b15 = M.pairing({ k: 1, n: 5 });
  ok(b17.block === '001' && b17.block2 === '010' && b15.block === '0011' && b15.block2 === '0100', '1/7 = 0.001…, 2/7 = 0.010…; 1/5 = 0.0011…, 4/15 = 0.0100…');
  // Stepping: odd bottoms only.
  const st = (m, dk, dn) => M.pairKey(M.pairStep(m, dk, dn));
  ok(st({ k: 1, n: 7 }, 1, 0) === '2.7' && st({ k: 6, n: 7 }, 1, 0) === '6.7' && st({ k: 1, n: 7 }, 0, 1) === '1.9' && st({ k: 1, n: 11 }, 0, 1) === '1.15' && st({ k: 1, n: 3 }, 0, -1) === '1.3' && st({ k: 1, n: 15 }, 0, 1) === '1.15' && st({ k: 2, n: 9 }, 1, 0) === '4.9', 'steppers: tops in lowest terms, odd bottoms only (7 → 9, 11 → 15), the ends hold');
  for (const bad of [{ k: 1, n: 6 }, { k: 3, n: 9 }, { k: 1, n: 13 }, { k: 0, n: 7 }, { k: 7, n: 7 }, null]) ok(M.pairState(bad) === null && M.pairing(bad) === null && M.pairView(bad) === null && M.pairChoices(bad).length === 0, 'angles not offered are refused: ' + JSON.stringify(bad));
  // URL: md=12&mp= round-trips beside the rule state, the Julia state and rungs 6..11.
  const pv = M.pairView({ k: 1, n: 5 });
  const own = (v, md) => M.ownQuery(v, md, [1, 2, 1, 3], { p: 1, q: 3, b: 2 }, { p: 1, q: 2, b: 3 }, { p: 1, q: 4 }, { p: 2, q: 5 }, { k: 5, n: 12 }, { k: 1, n: 5 });
  const url = M.mergeSearch('?f=t&n=6&ta=40&d=2', M.KEYS, own(pv, 12)), q = M.parseQuery(url);
  ok(M.parseLadder(url) === 12 && q.mp === '1.5' && ['mf', 'mb', 'mj', 'mr', 'mw', 'ma'].every((kk) => !(kk in q)) && near(M.parseState(url).x, pv.x, M.unitsPerPx(pv, 360, 360) / 10) && R.parseState(url).f === 't' && R.parseState(url).a === 40 && R.parseState(url).d === 2, 'md=12&mp=1.5 round-trips beside the rule state (no mf / mb / mj / mr / mw / ma): ' + url);
  const url2 = M.mergeSearch(url, R.KEYS, R.serializeState(R.parseState('?f=s&n=3&d=1')));
  ok(M.parseLadder(url2) === 12 && M.pairKey(M.parsePair(url2)) === '1.5' && R.parseState(url2).d === 1 && R.parseState(url2).f === 's', 'the rule exhibit rewriting its keys keeps md=12 and mp: ' + url2);
  const jv = M.rayView({ p: 1, q: 3 }), urlJ = M.mergeSearch('?f=k&d=1', M.KEYS, own(jv, 12));
  ok(M.parseLadder(urlJ) === 12 && M.parseQuery(urlJ).mp === '1.5' && M.rayOpen(M.parseState(urlJ), { p: 1, q: 3 }) && R.parseState(urlJ).d === 1, 'md=12 round-trips beside a Julia view (c exact): ' + urlJ);
  for (const [md, key, val] of [[11, 'ma', '5.12'], [10, 'mw', '2.5'], [9, 'mr', '1.4'], [8, 'mj', '1.2.1.3'], [7, 'mb', '1.3.1.2'], [6, 'mf', '1.2.1.3']]) {
    const u2 = M.mergeSearch(url, M.KEYS, own(md === 8 || md === 9 ? jv : M.HOME, md)), q2 = M.parseQuery(u2);
    ok(M.parseLadder(u2) === md && q2[key] === val && !('mp' in q2) && R.parseState(u2).f === 't', `switching to rung ${md} swaps mp for ${key}: ${u2}`);
    const back = M.mergeSearch(u2, M.KEYS, own(pv, 12)), q3 = M.parseQuery(back);
    ok(M.parseLadder(back) === 12 && q3.mp === '1.5' && !(key in q3), `and back to rung 12 swaps ${key} for mp: ${back}`);
  }
  const bare = M.mergeSearch('?f=k', M.KEYS, M.ownQuery(M.HOME, 12, null, null, null, null, null, null, { k: 3, n: 7 }));
  ok(bare === '?md=12&mp=3.7&f=k' && JSON.stringify(M.viewFor(bare)) === JSON.stringify(M.landView({ k: 3, n: 7 })), 'a bare ?md=12&mp=3.7 opens on its root (the small copy at −1.75): ' + bare);
  const closed = M.mergeSearch(url, M.KEYS, own(pv, 0));
  ok(M.parseLadder(closed) === 0 && !('mp' in M.parseQuery(closed)) && R.parseState(closed).f === 't', 'closing the ladder drops md and mp, keeps the rule state: ' + closed);
  ok(M.parsePair('?mp=1.7&md=11') !== null && own(pv, 11).indexOf('mp') < 0, 'mp is written only with md=12');
  for (const bad of ['?mp=1.6', '?mp=3.9', '?mp=1.13', '?mp=1.17', '?mp=7.7', '?mp=0.7', '?mp=01.7', '?mp=1.07', '?mp=1.7.', '?mp=a.b', '?mp=1/7', '?mp=1.7 ', '?mp='])
    ok(M.parsePair(bad) === null, 'bad mp is dropped: ' + bad);
  ok(M.parseLadder('?md=12') === 12, 'md=12 opens rung 12');
  for (const bad of ['?md=40', '?md=012', '?md=12.0', '?md=1 2', '?md=twelve', '?md=-12', '?md=121'])
    ok(M.parseLadder(bad) === 0, 'bad md falls back to closed: ' + bad);
  for (let k = 1; k <= 11; k++) ok(M.parseLadder('?md=' + k) === k, `md=${k} still opens rung ${k}`);
  ok(M.KEYS.includes('mp') && !R.KEYS.includes('mp') && !M.KEYS.some((kk) => R.KEYS.includes(kk)) && ['f', 'n', 'ta', 'tr', 'fx', 'fy', 'fz', 'd'].every((kk) => R.KEYS.includes(kk) && !M.KEYS.includes(kk)), 'mp is the explorer\'s own key; no key shared with rule.js (f, n, ta, tr, fx, fy, fz, d)');
}

// --- the explorer's ladder, rung 13: small copies (tuning: swap each binary digit for a block, 0 → A, 1 → B) ---
{
  const gcd = (a, b) => (b ? gcd(b, a % b) : a);
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  ok(M.COPY_LIST.map(M.copyKey).join() === '3.7,1.5,7.15,1.9' && M.copyKey(M.COPY_START) === '3.7', 'rung 13 offers the copies 3/7 & 4/7, 1/5 & 4/15, 7/15 & 8/15, 1/9 & 8/63; it opens on 3/7 & 4/7');
  ok(M.TUNE_LIST.map(M.copyKey).join() === '1.3,1.7,2.7,1.15,3.7' && M.copyKey(M.TUNE_START) === '1.3', 'rung 13 tunes the big-set angles 1/3, 1/7, 2/7, 1/15, 3/7; it opens on 1/3');
  // Brute force: the binary digits of k/N by doubling (one per hop), its period, and digit substitution.
  const period = (k, N) => { let x = k, d = 0; do { x = (2 * x) % N; d++; } while (x !== k && d < 64); return d; };
  const digits = (k, N, n) => { let s = '', x = k; for (let i = 0; i < n; i++) { s += 2 * x >= N ? '1' : '0'; x = (2 * x) % N; } return s; };
  // Each copy really is a copy (rung 11: its root is no bulb's), and its blocks are its two rays' digits.
  for (const c of M.COPY_LIST) {
    const W = M.pairing(c), p = period(c.k, c.n), A = digits(W.lo[0], W.lo[1], p), B = digits(W.hi[0], W.hi[1], p);
    ok(W && W.L.copy && W.lo[0] === c.k && W.lo[1] === c.n && period(W.hi[0], W.hi[1]) === p, `copy ${c.k}/${c.n} & ${W.hi[0]}/${W.hi[1]}: a small copy's cusp (rung 11), both rays loop ${p}`);
    // Tuning 0 and 1 (the big heart's own two rays, 0/1 and 1/1) gives the copy's own pair back.
    const T0 = M.blockAngle(M.tuneBits('0', A, B)), T1 = M.blockAngle(M.tuneBits('1', A, B));
    ok(T0.k * c.n === c.k * T0.n && T1.k * W.hi[1] === W.hi[0] * T1.n, `copy ${c.k}/${c.n}: tuning the big heart's rays 0 → ${A}, 1 → ${B} gives the copy's own pair back`);
    for (const t of M.TUNE_LIST) {
      const tag = `rung 13 copy ${c.k}/${c.n}, angle ${t.k}/${t.n}`, X = M.copyTuning(c, t), q = period(t.k, t.n);
      ok(!!X, `${tag}: worked out`);
      if (!X) continue;
      // The tuned angle = brute-force digit substitution, read back as a fraction; its period = p × q.
      const sub = digits(t.k, t.n, q).split('').map((d) => (d === '1' ? B : A)).join(''), D = 2 ** sub.length - 1, j = parseInt(sub, 2), g = gcd(j, D);
      ok(X.T.block === sub && X.T.k === j / g && X.T.n === D / g && X.T.A === A && X.T.B === B, `${tag}: tuned = ${sub} = ${X.T.k}/${X.T.n} (brute-force substitution)`);
      ok(period(X.T.k, X.T.n) === p * q && X.T.per === p * q && digits(X.T.k, X.T.n, p * q) === sub, `${tag}: its period is ${p} × ${q} = ${p * q}`);
      // Its ray: starts far out at its angle, every point escapes.
      const r = X.ray, s0 = r[0], e = r[r.length - 1], th = Math.atan2(s0[1], s0[0]) / (2 * Math.PI);
      ok(Math.abs(((th - X.T.k / X.T.n) % 1 + 1.5) % 1 - 0.5) < 1e-12 && Math.hypot(...s0) > 50 && r.length > 100 && r.every((z) => isFinite(z[0]) && isFinite(z[1]) && M.escape(z[0], z[1], 20000) !== -1), `${tag}: the tuned ray starts far out at ${X.T.k}/${X.T.n} and every point escapes`);
      // It lands within a few px (the copy's 360-px view) of the root of a component whose nucleus loops p·q (brute force).
      const v = M.copyView(c), u = M.unitsPerPx(v, 360, 360), dpx = dist(e, X.R.point) / u;
      ok(dpx < 5, `${tag}: the tuned ray ends ${dpx.toFixed(2)} px from its root at the copy's view (360 px)`);
      // The tuned view frames the copy's cusp, its heart and the whole landing component, at a phone width and a wide one.
      const tv = M.tuneView(c, t), R0 = X.R;
      for (const [w, h] of [[360, 450], [1280, 760]]) {
        const inside = (z, m) => { const q = M.complexToPx(tv, z[0], z[1], w, h); return q.px > m && q.px < w - m && q.py > m && q.py < h - m; };
        ok(inside(W.root, 20) && inside(R0.point, 20) && inside(W.L.nucleus, 20) && [[1, 0], [-1, 0], [0, 1], [0, -1]].every(([a, b2]) => inside([R0.nucleus[0] + a * R0.size, R0.nucleus[1] + b2 * R0.size], 4)), `${tag}: the tuned view frames the copy's cusp and heart and the whole landing component (${w}×${h})`);
      }
      let z = [0, 0], back = 0;
      for (let i = 1; i <= p * q && !back; i++) { z = [z[0] * z[0] - z[1] * z[1] + X.R.nucleus[0], 2 * z[0] * z[1] + X.R.nucleus[1]]; if (Math.hypot(...z) < 1e-6) back = i; }
      ok(back === p * q && X.loop === p * q && M.loopLength(0, 0, X.R.nucleus[0], X.R.nucleus[1], 20000) === p * q, `${tag}: the nucleus is back at 0 after exactly ${p * q} hops (brute force): loop ${p} × ${q}`);
      ok(dist(X.R.point, X.R.nucleus) < 3 * X.R.size + 1e-12 && X.R.size <= 1.2 * W.L.size, `${tag}: the root sits by its component, no bigger than the copy's heart`);
      // In the copy's wake (rung 12's), not in the big set's heart.
      ok(M.inPairWake(c, X.R.nucleus) && M.inPairWake(c, X.R.point) && !M.inPairWake(c, [0, 0]), `${tag}: the component lies in the copy's wake`);
      // Partners stay partners: the tuned angle's partner (Lavaurs) is the tuning of t's partner.
      if (p * q <= 16) {
        const P = M.partnerOf(t.k, t.n), P2 = M.partnerOf(X.T.k, X.T.n), TP = M.blockAngle(M.tuneBits(digits(P.k2, P.n2, q), A, B));
        ok(P2.k2 * TP.n === TP.k * P2.n2, `${tag}: its partner ${P2.k2}/${P2.n2} is the tuning of ${t.k}/${t.n}'s partner ${P.k2}/${P.n2}`);
      }
      // The guesses hold p·q once, smallest first.
      ok(X.choices.filter((v2) => v2 === p * q).length === 1 && X.choices.length >= 3 && X.choices.every((v2, i) => !i || v2 > X.choices[i - 1]), `${tag}: loop guesses ${X.choices} hold ${p * q} once`);
    }
  }
  // The named example: 3/7 & 4/7, A = 011, B = 100: 1/3 = .01… → .011100… = 28/63 = 4/9, on the copy's 1/2 bulb, loop 2 × 3 = 6.
  const X13 = M.copyTuning({ k: 3, n: 7 }, { k: 1, n: 3 });
  ok(X13.T.A === '011' && X13.T.B === '100' && X13.T.block === '011100' && X13.T.k * 63 === 28 * X13.T.n && X13.loop === 6 && X13.R.parent === 3, '3/7 & 4/7: 1/3 = .01… tunes to .011100… = 28/63, landing on the copy\'s own 1/2 bulb (loop 6, a bulb on its loop-3 heart)');
  // Tuning the pair 1/3 & 2/3 (the 1/2 bulb: A = 01, B = 10) gives its own pair back for 0 and 1, and 1/3 → 2/5's... 01 10 = 6/15 = 2/5.
  const h0 = M.blockAngle(M.tuneBits('0', '01', '10')), h1 = M.blockAngle(M.tuneBits('1', '01', '10')), h2 = M.blockAngle(M.tuneBits('01', '01', '10'));
  ok(h0.k === 1 && h0.n === 3 && h1.k === 2 && h1.n === 3 && h2.k === 2 && h2.n === 5, 'tuning by the pair 1/3 & 2/3: 0 → 1/3, 1 → 2/3 (its own pair back), 1/3 → .0110… = 2/5 (the 1/2 bulb\'s own 1/2 bulb, loop 4)');
  // Not offered: refused.
  for (const bad of [[{ k: 1, n: 7 }, { k: 1, n: 3 }], [{ k: 3, n: 7 }, { k: 1, n: 6 }], [null, { k: 1, n: 3 }], [{ k: 3, n: 7 }, null], [{ k: 4, n: 7 }, { k: 1, n: 3 }]])
    ok(M.copyTuning(bad[0], bad[1]) === null && (!bad[0] || M.copyState(bad[0]) === null || M.tuneState(bad[1]) === null), 'pairs not offered are refused: ' + JSON.stringify(bad));
  // URL: md=13&mc=&mt= round-trips beside the rule state, the Julia state and rungs 6..12.
  const cv = M.copyView({ k: 1, n: 5 });
  const own = (v, md) => M.ownQuery(v, md, [1, 2, 1, 3], { p: 1, q: 3, b: 2 }, { p: 1, q: 2, b: 3 }, { p: 1, q: 4 }, { p: 2, q: 5 }, { k: 5, n: 12 }, { k: 1, n: 5 }, { k: 1, n: 5 }, { k: 2, n: 7 });
  const url = M.mergeSearch('?f=t&n=6&ta=40&d=2', M.KEYS, own(cv, 13)), q = M.parseQuery(url);
  ok(M.parseLadder(url) === 13 && q.mc === '1.5' && q.mt === '2.7' && ['mf', 'mb', 'mj', 'mr', 'mw', 'ma', 'mp'].every((kk) => !(kk in q)) && near(M.parseState(url).x, cv.x, M.unitsPerPx(cv, 360, 360) / 10) && R.parseState(url).f === 't' && R.parseState(url).a === 40 && R.parseState(url).d === 2, 'md=13&mc=1.5&mt=2.7 round-trips beside the rule state (no mf / mb / mj / mr / mw / ma / mp): ' + url);
  ok(M.copyKey(M.parseCopy(url)) === '1.5' && M.copyKey(M.parseTune(url)) === '2.7', 'mc and mt parse back');
  const url2 = M.mergeSearch(url, R.KEYS, R.serializeState(R.parseState('?f=s&n=3&d=1')));
  ok(M.parseLadder(url2) === 13 && M.parseQuery(url2).mc === '1.5' && M.parseQuery(url2).mt === '2.7' && R.parseState(url2).d === 1 && R.parseState(url2).f === 's', 'the rule exhibit rewriting its keys keeps md=13, mc and mt: ' + url2);
  const jv = M.rayView({ p: 1, q: 3 }), urlJ = M.mergeSearch('?f=k&d=1', M.KEYS, own(jv, 13));
  ok(M.parseLadder(urlJ) === 13 && M.parseQuery(urlJ).mc === '1.5' && M.rayOpen(M.parseState(urlJ), { p: 1, q: 3 }) && R.parseState(urlJ).d === 1, 'md=13 round-trips beside a Julia view (c exact): ' + urlJ);
  for (const [md, key, val] of [[12, 'mp', '1.5'], [11, 'ma', '5.12'], [10, 'mw', '2.5'], [9, 'mr', '1.4'], [8, 'mj', '1.2.1.3'], [7, 'mb', '1.3.1.2'], [6, 'mf', '1.2.1.3']]) {
    const u2 = M.mergeSearch(url, M.KEYS, own(md === 8 || md === 9 ? jv : M.HOME, md)), q2 = M.parseQuery(u2);
    ok(M.parseLadder(u2) === md && q2[key] === val && !('mc' in q2) && !('mt' in q2) && R.parseState(u2).f === 't', `switching to rung ${md} swaps mc / mt for ${key}: ${u2}`);
    const back = M.mergeSearch(u2, M.KEYS, own(cv, 13)), q3 = M.parseQuery(back);
    ok(M.parseLadder(back) === 13 && q3.mc === '1.5' && q3.mt === '2.7' && !(key in q3), `and back to rung 13 swaps ${key} for mc / mt: ${back}`);
  }
  const bare = M.mergeSearch('?f=k', M.KEYS, M.ownQuery(M.HOME, 13, null, null, null, null, null, null, null, { k: 7, n: 15 }, { k: 1, n: 3 }));
  ok(bare === '?md=13&mc=7.15&mt=1.3&f=k' && JSON.stringify(M.viewFor(bare)) === JSON.stringify(M.tuneView({ k: 7, n: 15 }, { k: 1, n: 3 })), 'a bare ?md=13&mc=7.15&mt=1.3 opens on its copy (−1.9408) with 1/3\'s landing in frame: ' + bare);
  ok(JSON.stringify(M.viewFor('?md=13&mc=3.7')) === JSON.stringify(M.tuneView({ k: 3, n: 7 }, M.TUNE_START)), 'a bare ?md=13&mc=3.7 (no mt) opens on the copy with 1/3 tuned in');
  const closed = M.mergeSearch(url, M.KEYS, own(cv, 0));
  ok(M.parseLadder(closed) === 0 && !('mc' in M.parseQuery(closed)) && !('mt' in M.parseQuery(closed)) && R.parseState(closed).f === 't', 'closing the ladder drops md, mc and mt, keeps the rule state: ' + closed);
  ok(M.parseCopy('?mc=3.7&md=12') !== null && own(cv, 12).indexOf('mc') < 0 && own(cv, 12).indexOf('mt') < 0, 'mc / mt are written only with md=13');
  for (const bad of ['?mc=4.7', '?mc=1.7', '?mc=3.70', '?mc=03.7', '?mc=3.7.', '?mc=a.b', '?mc=3/7', '?mc=3.7 ', '?mc='])
    ok(M.parseCopy(bad) === null, 'bad mc is dropped: ' + bad);
  for (const bad of ['?mt=2.3', '?mt=1.6', '?mt=1.5', '?mt=01.3', '?mt=1.3.', '?mt=1/3', '?mt=', '?mt=4.7'])
    ok(M.parseTune(bad) === null, 'bad mt is dropped: ' + bad);
  ok(M.parseLadder('?md=13') === 13, 'md=13 opens rung 13');
  for (const bad of ['?md=40', '?md=013', '?md=13.0', '?md=1 3', '?md=thirteen', '?md=-13', '?md=131'])
    ok(M.parseLadder(bad) === 0, 'bad md falls back to closed: ' + bad);
  for (let k = 1; k <= 14; k++) ok(M.parseLadder('?md=' + k) === k, `md=${k} still opens rung ${k}`);
  ok(['mc', 'mt'].every((kk) => M.KEYS.includes(kk) && !R.KEYS.includes(kk)) && !M.KEYS.some((kk) => R.KEYS.includes(kk)) && ['f', 'n', 'ta', 'tr', 'fx', 'fy', 'fz', 'd'].every((kk) => R.KEYS.includes(kk) && !M.KEYS.includes(kk)), 'mc / mt are the explorer\'s own keys; no key shared with rule.js (f, n, ta, tr, fx, fy, fz, d)');
}

// --- the explorer's ladder, rung 14: tips of a copy (tune an even-bottom angle: head and block, land on a Misiurewicz point) ---
{
  const gcd = (a, b) => (b ? gcd(b, a % b) : a);
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  ok(M.TIP_LIST.map(M.copyKey).join() === '1.2,1.6,1.4,5.12' && M.copyKey(M.TIP_START) === '1.2', 'rung 14 tunes the even-bottom angles 1/2, 1/6, 1/4, 5/12 into rung 13\'s copies; it opens on 1/2');
  // Brute force: binary digits by doubling, the head (doublings before the angle comes round) and the block.
  const digits = (k, N, n) => { let s = '', x = k; for (let i = 0; i < n; i++) { s += 2 * x >= N ? '1' : '0'; x = (2 * x) % N; } return s; };
  const headBlock = (k, N) => { const seen = new Map(); let x = k, i = 0; while (!seen.has(x)) { seen.set(x, i++); x = (2 * x) % N; } const pre = seen.get(x); return { pre, per: i - pre }; };
  // Brute force on c's orbit: z_{l+d} = z_l, with l and d the fewest (z_1 = c).
  const zs = (c, n) => { let z = [0, 0]; const out = [z]; for (let i = 0; i < n; i++) { z = [z[0] * z[0] - z[1] * z[1] + c[0], 2 * z[0] * z[1] + c[1]]; out.push(z); } return out; };
  const shape = (c) => { const Z = zs(c, 80); for (let l = 1; l < 40; l++) for (let d = 1; d <= 30; d++) if (dist(Z[l], Z[l + d]) < 1e-7) return { l, d }; return null; };
  for (const c of M.COPY_LIST) {
    const W = M.pairing(c), p = headBlock(c.k, c.n).per, A = digits(W.lo[0], W.lo[1], p), B = digits(W.hi[0], W.hi[1], p);
    for (const t of M.TIP_LIST) {
      const tag = `rung 14 copy ${c.k}/${c.n}, angle ${t.k}/${t.n}`, X = M.tipTuning(c, t), O = headBlock(t.k, t.n);
      ok(!!X && O.pre > 0, `${tag}: worked out (an even bottom: a head of ${O.pre})`);
      if (!X) continue;
      // The tuned angle = brute-force digit substitution, head and block, read back as a fraction.
      const sub = (s) => s.split('').map((d) => (d === '1' ? B : A)).join('');
      const H = sub(digits(t.k, t.n, O.pre)), Bl = sub(digits(t.k, t.n, O.pre + O.per).slice(O.pre)), Db = 2 ** Bl.length - 1;
      const num = parseInt(H, 2) * Db + parseInt(Bl, 2), den = 2 ** H.length * Db, g = gcd(num, den);
      ok(X.T.tHead === H && X.T.block === Bl && X.T.k === num / g && X.T.n === den / g && X.T.A === A && X.T.B === B, `${tag}: tuned = .${H} ${Bl}… = ${X.T.k}/${X.T.n} (brute-force substitution, head and block)`);
      // Its head = p × head, its block = p × q (brute-force doubling), and its digits are the substituted ones.
      const O2 = headBlock(X.T.k, X.T.n);
      ok(O2.pre === p * O.pre && O2.per === p * O.per && X.T.pre === p * O.pre && X.T.per === p * O.per && digits(X.T.k, X.T.n, H.length + 2 * Bl.length) === H + Bl + Bl, `${tag}: head ${p} × ${O.pre} = ${O2.pre}, block ${p} × ${O.per} = ${O2.per}`);
      // Its ray: starts far out at its angle, every point escapes, ends within 1 px (tip view, 360 px) of the Misiurewicz point.
      const r = X.ray, s0 = r[0], e = r[r.length - 1], th = Math.atan2(s0[1], s0[0]) / (2 * Math.PI);
      ok(Math.abs(((th - X.T.k / X.T.n) % 1 + 1.5) % 1 - 0.5) < 1e-12 && Math.hypot(...s0) > 50 && r.length > 100 && r.every((z) => isFinite(z[0]) && isFinite(z[1]) && M.escape(z[0], z[1], 20000) !== -1), `${tag}: the tuned ray starts far out at ${X.T.k}/${X.T.n} and every point escapes`);
      const tv = M.tipView(c, t), u = M.unitsPerPx(tv, 360, 360), dpx = dist(e, X.point) / u;
      ok(dpx < 1, `${tag}: the tuned ray ends ${dpx.toFixed(3)} px from its landing point at the tip view (360 px)`);
      // A Misiurewicz point: f^{l+d}(c) = f^l(c), l = p·head + 1, not one sooner (brute force); its loop is p × the big point's.
      const S = shape(X.point), Sb = shape(X.big.point);
      ok(S && Sb && S.l === p * O.pre + 1 && Sb.l === O.pre + 1 && S.d === p * Sb.d && X.hops === S.l - 1 && X.loop === S.d && X.bigHops === Sb.l - 1 && X.bigLoop === Sb.d, `${tag}: c is back on its loop after ${S && S.l - 1} = ${p} × ${O.pre} hops, loop ${S && S.d} = ${p} × ${Sb && Sb.d} (brute force; the big set's point: ${Sb && Sb.l - 1} hops, loop ${Sb && Sb.d})`);
      ok(S && S.d && O2.per % S.d === 0, `${tag}: the point's loop divides the angle's block`);
      const Zp = zs(X.point, 60), mult = S ? Zp.slice(S.l, S.l + S.d).reduce((m, z) => m * 2 * Math.hypot(...z), 1) : 0;
      ok(Zp.every((z) => Math.hypot(...z) <= 2) && mult > 1, `${tag}: the point is on the set (c stays within 2) and the loop c lands on repels (|multiplier| ${mult.toFixed(2)} > 1): a tip or fork, not a component`);
      // In the copy's wake (rung 12's), and not the big set's own point.
      ok(M.inPairWake(c, X.point) && !M.inPairWake(c, [0, 0]) && dist(X.point, X.big.point) > 1e-3, `${tag}: it lands in the copy's wake, not on the big set's ${t.k}/${t.n} point`);
      // The tip view frames the copy's cusp, its heart and the tip, at a phone width and a wide one.
      for (const [w, h] of [[360, 450], [1280, 760]]) {
        const inside = (z, m) => { const q = M.complexToPx(tv, z[0], z[1], w, h); return q.px > m && q.px < w - m && q.py > m && q.py < h - m; };
        ok(inside(W.root, 20) && inside(W.L.nucleus, 20) && inside(X.point, 20), `${tag}: the tip view frames the copy's cusp, heart and the tip (${w}×${h})`);
      }
      // The guesses hold p·head once, smallest first.
      ok(X.choices.filter((v2) => v2 === p * O.pre).length === 1 && X.choices.length >= 3 && X.choices.every((v2, i) => !i || v2 > X.choices[i - 1]), `${tag}: hop guesses ${X.choices} hold ${p * O.pre} once`);
    }
  }
  // The named example: 1/2 = .1 000… into 3/7 & 4/7 → .100 011 011… = 31/56, on the copy's own −2: its far tip on the
  // real line at −1.79033 (where the real period-3 window ends), past its cusp −1.75 and its heart; 3 hops, then loop 3.
  const X14 = M.tipTuning({ k: 3, n: 7 }, { k: 1, n: 2 });
  ok(X14.T.tHead === '100' && X14.T.block === '011' && X14.T.k === 31 && X14.T.n === 56 && Math.abs(X14.point[1]) < 1e-12 && Math.abs(X14.point[0] + 1.790327) < 1e-6 && X14.hops === 3 && X14.loop === 3, '3/7 & 4/7: 1/2 = .1000… tunes to .100 011 011… = 31/56, landing on the copy\'s tip −1.79033 (3 hops, loop 3)');
  ok(X14.point[0] < M.pairing({ k: 3, n: 7 }).L.nucleus[0] && M.escape(X14.point[0] - 1e-4, 0, 20000) === -1, 'the copy\'s tip is on the real line past its heart, and the set goes on past it (the big set\'s antenna to −2)');
  const X6 = M.tipTuning({ k: 3, n: 7 }, { k: 1, n: 6 });
  ok(X6.T.tHead === '011' && X6.T.block === '011100', '1/6 = .0 01 01… tunes to .011 011100 011100… (3/7 & 4/7)');
  // Not offered: refused.
  for (const bad of [[{ k: 1, n: 7 }, { k: 1, n: 2 }], [{ k: 3, n: 7 }, { k: 1, n: 3 }], [null, { k: 1, n: 2 }], [{ k: 3, n: 7 }, null], [{ k: 3, n: 7 }, { k: 1, n: 8 }]])
    ok(M.tipTuning(bad[0], bad[1]) === null, 'pairs not offered are refused: ' + JSON.stringify(bad));
  // URL: md=14&mc=&mt= round-trips beside the rule state, the Julia state and rungs 6..13.
  const tv = M.tipView({ k: 1, n: 5 }, { k: 1, n: 6 });
  const own = (v, md, tuned) => M.ownQuery(v, md, [1, 2, 1, 3], { p: 1, q: 3, b: 2 }, { p: 1, q: 2, b: 3 }, { p: 1, q: 4 }, { p: 2, q: 5 }, { k: 5, n: 12 }, { k: 1, n: 5 }, { k: 1, n: 5 }, tuned);
  const url = M.mergeSearch('?f=t&n=6&ta=40&d=2', M.KEYS, own(tv, 14, { k: 1, n: 6 })), q = M.parseQuery(url);
  ok(M.parseLadder(url) === 14 && q.mc === '1.5' && q.mt === '1.6' && ['mf', 'mb', 'mj', 'mr', 'mw', 'ma', 'mp'].every((kk) => !(kk in q)) && near(M.parseState(url).x, tv.x, M.unitsPerPx(tv, 360, 360) / 10) && R.parseState(url).f === 't' && R.parseState(url).a === 40 && R.parseState(url).d === 2, 'md=14&mc=1.5&mt=1.6 round-trips beside the rule state (no mf / mb / mj / mr / mw / ma / mp): ' + url);
  ok(M.copyKey(M.parseCopy(url)) === '1.5' && M.copyKey(M.parseTip(url)) === '1.6' && M.parseTune(url) === null, 'mc and mt parse back (mt as a tip angle; not one rung 13 tunes)');
  ok(own(tv, 14, { k: 1, n: 3 }).indexOf('mt') < 0 && own(tv, 13, { k: 1, n: 6 }).indexOf('mt') < 0, 'md=14 writes only tip angles, md=13 only rung 13\'s');
  const url2 = M.mergeSearch(url, R.KEYS, R.serializeState(R.parseState('?f=s&n=3&d=1')));
  ok(M.parseLadder(url2) === 14 && M.parseQuery(url2).mc === '1.5' && M.parseQuery(url2).mt === '1.6' && R.parseState(url2).d === 1 && R.parseState(url2).f === 's', 'the rule exhibit rewriting its keys keeps md=14, mc and mt: ' + url2);
  const jv = M.rayView({ p: 1, q: 3 }), urlJ = M.mergeSearch('?f=k&d=1', M.KEYS, own(jv, 14, { k: 1, n: 6 }));
  ok(M.parseLadder(urlJ) === 14 && M.parseQuery(urlJ).mc === '1.5' && M.rayOpen(M.parseState(urlJ), { p: 1, q: 3 }) && R.parseState(urlJ).d === 1, 'md=14 round-trips beside a Julia view (c exact): ' + urlJ);
  for (const [md, key, val] of [[13, 'mt', '2.7'], [12, 'mp', '1.5'], [11, 'ma', '5.12'], [10, 'mw', '2.5'], [9, 'mr', '1.4'], [8, 'mj', '1.2.1.3'], [7, 'mb', '1.3.1.2'], [6, 'mf', '1.2.1.3']]) {
    const u2 = M.mergeSearch(url, M.KEYS, own(md === 8 || md === 9 ? jv : M.HOME, md, md === 13 ? { k: 2, n: 7 } : null)), q2 = M.parseQuery(u2);
    ok(M.parseLadder(u2) === md && q2[key] === val && (md === 13 || (!('mc' in q2) && !('mt' in q2))) && R.parseState(u2).f === 't', `switching to rung ${md} from rung 14 leaves ${key}=${val}: ${u2}`);
    const back = M.mergeSearch(u2, M.KEYS, own(tv, 14, { k: 1, n: 6 })), q3 = M.parseQuery(back);
    ok(M.parseLadder(back) === 14 && q3.mc === '1.5' && q3.mt === '1.6' && (md === 13 || !(key in q3)), `and back to rung 14: ${back}`);
  }
  const bare = M.mergeSearch('?f=k', M.KEYS, M.ownQuery(M.HOME, 14, null, null, null, null, null, null, null, { k: 7, n: 15 }, { k: 5, n: 12 }));
  ok(bare === '?md=14&mc=7.15&mt=5.12&f=k' && JSON.stringify(M.viewFor(bare)) === JSON.stringify(M.tipView({ k: 7, n: 15 }, { k: 5, n: 12 })), 'a bare ?md=14&mc=7.15&mt=5.12 opens on its copy (−1.9408) with its junction in frame: ' + bare);
  ok(JSON.stringify(M.viewFor('?md=14&mc=3.7')) === JSON.stringify(M.tipView({ k: 3, n: 7 }, M.TIP_START)), 'a bare ?md=14&mc=3.7 (no mt) opens on the copy with 1/2 tuned in (its tip)');
  const closed = M.mergeSearch(url, M.KEYS, own(tv, 0, null));
  ok(M.parseLadder(closed) === 0 && !('mc' in M.parseQuery(closed)) && !('mt' in M.parseQuery(closed)) && R.parseState(closed).f === 't', 'closing the ladder drops md, mc and mt, keeps the rule state: ' + closed);
  for (const bad of ['?mt=1.3', '?mt=1.8', '?mt=2.4', '?mt=01.2', '?mt=1.2.', '?mt=1/2', '?mt=', '?mt=7.12'])
    ok(M.parseTip(bad) === null, 'bad tip mt is dropped: ' + bad);
  ok(M.parseLadder('?md=14') === 14, 'md=14 opens rung 14');
  for (const bad of ['?md=40', '?md=014', '?md=14.0', '?md=1 4', '?md=fourteen', '?md=-14', '?md=141', '?md=99'])
    ok(M.parseLadder(bad) === 0, 'bad md falls back to closed: ' + bad);
  ok(!M.KEYS.some((kk) => R.KEYS.includes(kk)) && M.KEYS.length === 16, 'rung 14 adds no URL key (mc / mt reused); no key shared with rule.js (f, n, ta, tr, fx, fy, fz, d)');
}

// --- the explorer's ladder, rung 15: forks of a copy (tune every ray of a fork; they land together on the copy's fork) ---
{
  const gcd = (a, b) => (b ? gcd(b, a % b) : a);
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const digits = (k, N, n) => { let s = '', x = k; for (let i = 0; i < n; i++) { s += 2 * x >= N ? '1' : '0'; x = (2 * x) % N; } return s; };
  const headBlock = (k, N) => { const seen = new Map(); let x = k, i = 0; while (!seen.has(x)) { seen.set(x, i++); x = (2 * x) % N; } const pre = seen.get(x); return { pre, per: i - pre }; };
  const zs = (c, n) => { let z = [0, 0]; const out = [z]; for (let i = 0; i < n; i++) { z = [z[0] * z[0] - z[1] * z[1] + c[0], 2 * z[0] * z[1] + c[1]]; out.push(z); } return out; };
  const shape = (c) => { const Z = zs(c, 80); for (let l = 1; l < 40; l++) for (let d = 1; d <= 30; d++) if (dist(Z[l], Z[l + d]) < 1e-7) return { l, d }; return null; };
  ok(M.FORK_LIST.map(M.copyKey).join() === '1.2,1.3,1.4' && M.copyKey(M.FORK_START) === '1.3', 'rung 15 offers the 1/2, 1/3, 1/4 bulbs\' junctions; it opens on the 1/3 bulb\'s');
  // The big set's forks, by brute force: every angle with a head of q and a block of q (brute-force doubling), traced
  // and landed (rung 11's misiurewicz); exactly those landing on rung 5's junction are the fork's rays.
  const named = { '1.2': '5/12,7/12', '1.3': '9/56,11/56,15/56', '1.4': '17/240,19/240,23/240,31/240' };
  for (const f of M.FORK_LIST) {
    const q = f.n, J = M.bulb(f.k, q).junction, D = 2 ** q * (2 ** q - 1), found = [];
    for (let j = 1; j < D; j++) {
      if (gcd(j, D) !== 1) continue;
      const O = headBlock(j, D); if (O.pre !== q || O.per !== q) continue;
      const r = M.traceParamRay(j, D, M.TIP_DEPTH), c = M.misiurewicz(q, q, r[r.length - 1]);
      if (dist(c, J) < 1e-9) found.push(j + '/' + D);
    }
    const B = M.bigFork(f), S = shape(J);
    ok(B && B.rays.map((r) => r.join('/')).join() === found.join() && found.join() === named[M.copyKey(f)], `rung 15 the 1/${q} bulb's junction: its rays are exactly ${found.join(', ')} (brute force over every angle of head ${q}, block ${q}, traced)`);
    ok(B && found.length === q && S && S.l === q + 1 && S.d === 1 && B.hops === q && B.loop === 1 && dist(B.point, J) < 1e-9, `rung 15 the 1/${q} bulb's junction: ${q} rays, c takes ${q} hops then loop 1 (brute force)`);
  }
  ok(M.landing({ k: 5, n: 12 }).rays.map((r) => r.join('/')).join() === M.bigFork({ k: 1, n: 2 }).rays.map((r) => r.join('/')).join(), 'rung 11\'s rays on 5/12\'s point agree with rung 15\'s 1/2 fork');
  for (const c of M.COPY_LIST) {
    const W = M.pairing(c), p = headBlock(c.k, c.n).per, A = digits(W.lo[0], W.lo[1], p), Bk = digits(W.hi[0], W.hi[1], p);
    const sub = (s) => s.split('').map((d) => (d === '1' ? Bk : A)).join('');
    for (const f of M.FORK_LIST) {
      const tag = `rung 15 copy ${c.k}/${c.n}, the 1/${f.n} bulb's fork`, X = M.forkTuning(c, f), Bf = M.bigFork(f);
      ok(!!X, `${tag}: worked out, every tuned ray on one point`);
      if (!X) continue;
      const fv = M.forkView(c, f), u = M.unitsPerPx(fv, 360, 360);
      ok(X.count === Bf.rays.length && X.Ts.length === Bf.rays.length && X.rays.length === Bf.rays.length, `${tag}: ${X.count} tuned rays, as many as the big fork's ${Bf.rays.length}`);
      X.Ts.forEach((T, i) => {
        const [k, N] = Bf.rays[i], O = headBlock(k, N), rt = `${tag}, ray ${k}/${N}`;
        // Tuned = brute-force digit substitution, head and block; its head p × q and block p × q by brute-force doubling.
        const H = sub(digits(k, N, O.pre)), Bl = sub(digits(k, N, O.pre + O.per).slice(O.pre)), Db = 2 ** Bl.length - 1;
        const num = parseInt(H, 2) * Db + parseInt(Bl, 2), den = 2 ** H.length * Db, g = gcd(num, den), O2 = headBlock(T.k, T.n);
        ok(T.tHead === H && T.block === Bl && T.k === num / g && T.n === den / g && O2.pre === p * O.pre && O2.per === p * O.per, `${rt}: tuned = .${H} ${Bl}… = ${T.k}/${T.n} (brute-force substitution; head ${O2.pre}, block ${O2.per})`);
        // Its ray: starts far out at its angle, every point escapes, ends within 1 px of the copy's fork at the 360-px view.
        const r = X.rays[i], s0 = r[0], e = r[r.length - 1], th = Math.atan2(s0[1], s0[0]) / (2 * Math.PI), dpx = dist(e, X.point) / u;
        ok(Math.abs(((th - T.k / T.n) % 1 + 1.5) % 1 - 0.5) < 1e-12 && Math.hypot(...s0) > 50 && r.length > 100 && r.every((z) => isFinite(z[0]) && isFinite(z[1]) && M.escape(z[0], z[1], 20000) !== -1), `${rt}: starts far out at ${T.k}/${T.n} and every point escapes`);
        ok(dpx < 1, `${rt}: ends ${dpx.toFixed(3)} px from the copy's fork at its 360-px view`);
      });
      // One common Misiurewicz point: c takes p × q hops, then a loop p × the big fork's (brute force), repelling.
      const S = shape(X.point), Zp = zs(X.point, 60), mult = S ? Zp.slice(S.l, S.l + S.d).reduce((m, z) => m * 2 * Math.hypot(...z), 1) : 0;
      ok(S && S.l === p * f.n + 1 && S.d === p * Bf.loop && X.hops === S.l - 1 && X.loop === S.d, `${tag}: c takes ${S && S.l - 1} = ${p} × ${f.n} hops, then loop ${S && S.d} = ${p} × ${Bf.loop} (brute force)`);
      ok(Zp.every((z) => Math.hypot(...z) <= 2) && mult > 1 && M.inPairWake(c, X.point) && dist(X.point, Bf.point) > 1e-3, `${tag}: on the set, repelling (|multiplier| ${mult.toFixed(2)}), in the copy's wake, not the big fork`);
      // The tuned angles keep the big angles' order round the circle.
      const big = Bf.rays.map((r) => r[0] / r[1]), tun = X.Ts.map((T) => T.k / T.n);
      ok(big.every((v, i) => !i || v > big[i - 1]) && tun.every((v, i) => !i || v > tun[i - 1]) && tun.every((v) => v > W.lo[0] / W.lo[1] && v < W.hi[0] / W.hi[1]), `${tag}: tuned angles keep the big fork's order (${Bf.rays.map((r) => r.join('/'))}), all between the copy's rays`);
      // The view frames the copy's cusp, heart and fork; the guesses hold the count once.
      for (const [w, h] of [[360, 450], [1280, 760]]) {
        const inside = (z, m) => { const qq = M.complexToPx(fv, z[0], z[1], w, h); return qq.px > m && qq.px < w - m && qq.py > m && qq.py < h - m; };
        ok(inside(W.root, 20) && inside(W.L.nucleus, 20) && inside(X.point, 20), `${tag}: the fork view frames the copy's cusp, heart and fork (${w}×${h})`);
      }
      ok(X.choices.filter((v) => v === X.count).length === 1 && X.choices.length >= 3 && X.choices.every((v, i) => !i || v > X.choices[i - 1]), `${tag}: ray-count guesses ${X.choices} hold ${X.count} once`);
    }
  }
  // The named example: the 1/3 bulb's fork into 3/7 & 4/7 meets at −1.7577 + 0.0177i, 9 hops then loop 3.
  const X3 = M.forkTuning({ k: 3, n: 7 }, { k: 1, n: 3 });
  ok(X3.count === 3 && Math.abs(X3.point[0] + 1.757694) < 1e-6 && Math.abs(X3.point[1] - 0.017680) < 1e-6 && X3.hops === 9 && X3.loop === 3, '3/7 & 4/7: the 1/3 bulb\'s three rays land together at −1.7577 + 0.0177i (9 hops, loop 3)');
  for (const bad of [[{ k: 1, n: 7 }, { k: 1, n: 3 }], [{ k: 3, n: 7 }, { k: 1, n: 5 }], [{ k: 3, n: 7 }, { k: 2, n: 5 }], [null, { k: 1, n: 3 }], [{ k: 3, n: 7 }, null]])
    ok(M.forkTuning(bad[0], bad[1]) === null, 'forks not offered are refused: ' + JSON.stringify(bad));
  // URL: md=15&mc=&mt= round-trips beside the rule state, the Julia state and rungs 6..14.
  const fv = M.forkView({ k: 1, n: 5 }, { k: 1, n: 4 });
  const own = (v, md, tuned) => M.ownQuery(v, md, [1, 2, 1, 3], { p: 1, q: 3, b: 2 }, { p: 1, q: 2, b: 3 }, { p: 1, q: 4 }, { p: 2, q: 5 }, { k: 5, n: 12 }, { k: 1, n: 5 }, { k: 1, n: 5 }, tuned);
  const url = M.mergeSearch('?f=t&n=6&ta=40&d=2', M.KEYS, own(fv, 15, { k: 1, n: 4 })), q = M.parseQuery(url);
  ok(M.parseLadder(url) === 15 && q.mc === '1.5' && q.mt === '1.4' && ['mf', 'mb', 'mj', 'mr', 'mw', 'ma', 'mp'].every((kk) => !(kk in q)) && near(M.parseState(url).x, fv.x, M.unitsPerPx(fv, 360, 360) / 10) && R.parseState(url).f === 't' && R.parseState(url).a === 40 && R.parseState(url).d === 2, 'md=15&mc=1.5&mt=1.4 round-trips beside the rule state: ' + url);
  ok(M.copyKey(M.parseCopy(url)) === '1.5' && M.copyKey(M.parseFork(url)) === '1.4' && M.parseTune(url) === null && JSON.stringify(M.viewFor(url)) === JSON.stringify(M.parseState(url)), 'mc and mt parse back (mt read as a fork with md=15; the view the URL names wins)');
  ok(own(fv, 15, { k: 1, n: 6 }).indexOf('mt') < 0 && own(fv, 14, { k: 1, n: 3 }).indexOf('mt') < 0 && own(fv, 13, { k: 1, n: 4 }).indexOf('mt') < 0, 'md=15 writes only forks, md=14 only tips, md=13 only rung 13\'s angles');
  const url2 = M.mergeSearch(url, R.KEYS, R.serializeState(R.parseState('?f=s&n=3&d=1')));
  ok(M.parseLadder(url2) === 15 && M.parseQuery(url2).mc === '1.5' && M.parseQuery(url2).mt === '1.4' && R.parseState(url2).d === 1 && R.parseState(url2).f === 's', 'the rule exhibit rewriting its keys keeps md=15, mc and mt: ' + url2);
  const jv = M.rayView({ p: 1, q: 3 }), urlJ = M.mergeSearch('?f=k&d=1', M.KEYS, own(jv, 15, { k: 1, n: 4 }));
  ok(M.parseLadder(urlJ) === 15 && M.parseQuery(urlJ).mc === '1.5' && M.rayOpen(M.parseState(urlJ), { p: 1, q: 3 }) && R.parseState(urlJ).d === 1, 'md=15 round-trips beside a Julia view (c exact): ' + urlJ);
  for (const [md, key, val] of [[14, 'mt', '1.6'], [13, 'mt', '2.7'], [12, 'mp', '1.5'], [11, 'ma', '5.12'], [10, 'mw', '2.5'], [9, 'mr', '1.4'], [8, 'mj', '1.2.1.3'], [7, 'mb', '1.3.1.2'], [6, 'mf', '1.2.1.3']]) {
    const u2 = M.mergeSearch(url, M.KEYS, own(md === 8 || md === 9 ? jv : M.HOME, md, md === 13 ? { k: 2, n: 7 } : md === 14 ? { k: 1, n: 6 } : null)), q2 = M.parseQuery(u2);
    ok(M.parseLadder(u2) === md && q2[key] === val && (md >= 13 || (!('mc' in q2) && !('mt' in q2))) && R.parseState(u2).f === 't', `switching to rung ${md} from rung 15 leaves ${key}=${val}: ${u2}`);
    const back = M.mergeSearch(u2, M.KEYS, own(fv, 15, { k: 1, n: 4 })), q3 = M.parseQuery(back);
    ok(M.parseLadder(back) === 15 && q3.mc === '1.5' && q3.mt === '1.4' && (md >= 13 || !(key in q3)), `and back to rung 15: ${back}`);
  }
  const bare = M.mergeSearch('?f=k', M.KEYS, M.ownQuery(M.HOME, 15, null, null, null, null, null, null, null, { k: 7, n: 15 }, { k: 1, n: 2 }));
  ok(bare === '?md=15&mc=7.15&mt=1.2&f=k' && JSON.stringify(M.viewFor(bare)) === JSON.stringify(M.forkView({ k: 7, n: 15 }, { k: 1, n: 2 })), 'a bare ?md=15&mc=7.15&mt=1.2 opens on its copy with its fork in frame: ' + bare);
  ok(JSON.stringify(M.viewFor('?md=15&mc=3.7')) === JSON.stringify(M.forkView({ k: 3, n: 7 }, M.FORK_START)), 'a bare ?md=15&mc=3.7 (no mt) opens on the copy with the 1/3 bulb\'s fork');
  const closed = M.mergeSearch(url, M.KEYS, own(fv, 0, null));
  ok(M.parseLadder(closed) === 0 && !('mc' in M.parseQuery(closed)) && !('mt' in M.parseQuery(closed)) && R.parseState(closed).f === 't', 'closing the ladder drops md, mc and mt, keeps the rule state: ' + closed);
  for (const bad of ['?mt=1.5', '?mt=2.3', '?mt=1.6', '?mt=01.3', '?mt=1.3.', '?mt=1/3', '?mt=', '?mt=9.56'])
    ok(M.parseFork(bad) === null, 'bad fork mt is dropped: ' + bad);
  ok(M.parseLadder('?md=15') === 15, 'md=15 opens rung 15');
  for (const bad of ['?md=40', '?md=015', '?md=15.0', '?md=1 5', '?md=fifteen', '?md=-15', '?md=151', '?md=99'])
    ok(M.parseLadder(bad) === 0, 'bad md falls back to closed: ' + bad);
  ok(!M.KEYS.some((kk) => R.KEYS.includes(kk)) && M.KEYS.length === 16, 'rung 15 adds no URL key (mc / mt reused); no key shared with rule.js (f, n, ta, tr, fx, fy, fz, d)');
}

// --- the explorer's ladder, rung 16: arms of a copy's fork (zoom in, walk a circle, the fork's rays group the crossings) ---
{
  const TAU = 2 * Math.PI, dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  // Brute force, written again here: the distance estimate, the walk round the circle (rung 5's hysteresis: near
  // under 5% of the widest gap, apart over 40%), and where each ray last comes inside the circle.
  const de = (cx, cy, it) => {
    let x = 0, y = 0, ex = 0, ey = 0;
    for (let i = 0; i < it; i++) {
      const nx = 2 * (x * ex - y * ey) + 1, ny = 2 * (x * ey + y * ex); ex = nx; ey = ny;
      const t = x * x - y * y + cx; y = 2 * x * y + cy; x = t;
      if (x * x + y * y > 1e6) { const r = Math.hypot(x, y); return r * Math.log(r) / Math.hypot(ex, ey); }
    }
    return 0;
  };
  const walk = (P, r, N, it) => {
    const D = []; for (let i = 0; i < N; i++) { const a = TAU * i / N; D.push(de(P[0] + r * Math.cos(a), P[1] + r * Math.sin(a), it)); }
    const mx = Math.max(...D), st = D.findIndex((v) => v > 0.4 * mx), runs = [];
    let cur = null;
    for (let i = 1; i <= N; i++) {
      const j = (st + i) % N;
      if (D[j] < 0.05 * mx) { if (!cur) { cur = []; runs.push(cur); } cur.push(TAU * j / N); } else if (D[j] > 0.4 * mx) cur = null;
    }
    return runs.map((R) => Math.atan2(R.reduce((s, a) => s + Math.sin(a), 0), R.reduce((s, a) => s + Math.cos(a), 0)));
  };
  const cut = (ray, P, r) => {
    let a = null;
    for (let i = 1; i < ray.length; i++) {
      const d0 = dist(ray[i - 1], P), d1 = dist(ray[i], P);
      if (d0 >= r && d1 < r) { const t = (d0 - r) / (d0 - d1); a = Math.atan2(ray[i - 1][1] + t * (ray[i][1] - ray[i - 1][1]) - P[1], ray[i - 1][0] + t * (ray[i][0] - ray[i - 1][0]) - P[0]); }
    }
    return a;
  };
  // Crossings grouped by the arcs the cuts make: how many arcs hold one (each such arc one arm).
  const arcsHeld = (cuts, angles) => {
    const cs = cuts.slice().sort((a, b) => a - b), held = new Set();
    angles.forEach((a) => { let b = a; while (b < cs[0]) b += TAU; while (b >= cs[0] + TAU) b -= TAU; let k = cs.length - 1; while (b < cs[k]) k--; held.add(k); });
    return held.size;
  };
  ok(M.ARM_R === 0.01 && M.ARM_DEPTH > M.FORK_DEPTH, 'rung 16 walks a circle 0.01 × the copy\'s size; its rays are traced deeper than rung 15\'s');
  for (const f of M.FORK_LIST) {
    const q = f.n, G = M.bigArms(f), b = M.bulb(f.k, q), w = G && walk(G.point, 0.05 * b.reach, M.ARM_SAMPLES, M.ARM_ITER);
    ok(G && G.n === q && b.arms === q && w.length === G.walk.n && w.every((a, i) => Math.abs(a - G.walk.angles[i]) < 1e-9) && arcsHeld(G.rays.map((ry) => cut(ry, G.point, G.r)), w) === q, `rung 16 the big set's 1/${q} junction beside it: ${G && G.n} arms, rung 5's ${b.arms} (brute-force walk agrees)`);
  }
  for (const c of M.COPY_LIST) for (const f of M.FORK_LIST) {
    const tag = `rung 16 copy ${c.k}/${c.n}, the 1/${f.n} bulb's fork`, A = M.forkArms(c, f), X = M.forkTuning(c, f);
    ok(!!A, `${tag}: worked out (every ray reaches inside the circle)`);
    if (!A) continue;
    const s = X.C.L.size, r = A.r, q = f.n;
    ok(dist(A.point, X.point) === 0 && Math.abs(r - 0.01 * s) < 1e-18 && A.rays.length === q && A.rays.every((ry) => dist(ry[ry.length - 1], A.point) < r / 10), `${tag}: circle radius 0.01 × the copy's size round rung 15's fork; all ${q} rays end within r/10 of it`);
    // The walk on screen = a brute-force walk; it meets the set more often than there are arms (the hairs).
    const w = walk(A.point, r, M.ARM_SAMPLES, M.ARM_ITER);
    ok(w.length === A.walk.n && A.crossings === w.length && w.every((a, i) => Math.abs(a - A.walk.angles[i]) < 1e-9), `${tag}: the walk round the circle = brute force (${w.length} crossings)`);
    ok(A.crossings > q, `${tag}: the walk meets the set ${A.crossings} times, more than its ${q} arms (hairs cross too): crossings alone do not count arms`);
    // The rays cut the circle into q arcs, each holding at least one crossing: q arms = the fork's ray count.
    const cuts = A.rays.map((ry) => cut(ry, A.point, r)), cs = cuts.slice().sort((a, b) => a - b);
    ok(cuts.every((a) => a !== null) && cs.every((a, i) => Math.abs(a - A.cuts[i]) < 1e-12), `${tag}: the rays' cuts on the circle = brute force`);
    ok(A.n === q && X.count === q && arcsHeld(cuts, w) === q && A.arms.length === q && A.arms.reduce((n, m) => n + m.hits.length, 0) === w.length, `${tag}: ${A.n} arms counted on screen = the fork's ${X.count} rays (every arc between two neighbouring rays holds an arm)`);
    ok(A.arms.every((m) => { let d = m.dir; while (d < m.from) d += TAU; return d < m.to; }), `${tag}: each numbered arm points into its own arc`);
    // Not a lucky radius: half and double the circle count the same arms.
    for (const k of [0.5, 2]) { const B = M.armsAt(A.point, A.rays, k * r); ok(B && B.n === q, `${tag}: at ${k} × the radius still ${B && B.n} arms (${B && B.crossings} crossings)`); }
    // The zoomed view: the fork in the middle, the whole circle and the arm numbers on screen, at 360 and 1280 px, under MAX_ZOOM.
    const v = M.armsView(c, f), vq = M.viewFor(M.mergeSearch('', M.KEYS, M.ownQuery(M.HOME, 16, null, null, null, null, null, null, null, c, f)));
    ok(v.z < M.MAX_ZOOM && v.z > 1e4 && JSON.stringify(vq) === JSON.stringify(v), `${tag}: zoom ${v.z.toExponential(2)} (under MAX_ZOOM 1e12); a bare md=16 link opens on it`);
    for (const [W, H] of [[360, 450], [1280, 760]]) {
      const u = M.unitsPerPx(v, W, H), P = M.complexToPx(v, A.point[0], A.point[1], W, H), R = r / u;
      ok(Math.abs(P.px - W / 2) < 1 && Math.abs(P.py - H / 2) < 1 && R > 60 && P.px - R - 40 > 0 && P.px + R + 40 < W && P.py - R - 40 > 0 && P.py + R + 40 < H, `${tag}: the view frames the fork and its circle with the arm numbers (${W}×${H}, circle ${R.toFixed(0)} px)`);
    }
    ok(A.choices.filter((n) => n === A.n).length === 1 && A.choices.includes(2 * q) && A.choices.length >= 3 && A.choices.every((n, i) => !i || n > A.choices[i - 1]), `${tag}: arm guesses ${A.choices} hold ${A.n} once (and 2 × ${q}, every crossing an arm)`);
  }
  for (const bad of [[{ k: 1, n: 7 }, { k: 1, n: 3 }], [{ k: 3, n: 7 }, { k: 1, n: 5 }], [null, { k: 1, n: 3 }], [{ k: 3, n: 7 }, null]])
    ok(M.forkArms(bad[0], bad[1]) === null && M.armsView(bad[0], bad[1]) === null, 'forks not offered are refused by rung 16: ' + JSON.stringify(bad));
  // URL: md=16&mc=&mt= round-trips beside the rule state, the Julia state and rungs 6..15.
  const av = M.armsView({ k: 7, n: 15 }, { k: 1, n: 4 });
  const own = (v, md, tuned) => M.ownQuery(v, md, [1, 2, 1, 3], { p: 1, q: 3, b: 2 }, { p: 1, q: 2, b: 3 }, { p: 1, q: 4 }, { p: 2, q: 5 }, { k: 5, n: 12 }, { k: 1, n: 5 }, { k: 7, n: 15 }, tuned);
  const url = M.mergeSearch('?f=t&n=6&ta=40&d=2', M.KEYS, own(av, 16, { k: 1, n: 4 })), q = M.parseQuery(url);
  ok(M.parseLadder(url) === 16 && q.mc === '7.15' && q.mt === '1.4' && ['mf', 'mb', 'mj', 'mr', 'mw', 'ma', 'mp'].every((kk) => !(kk in q)) && near(M.parseState(url).x, av.x, M.unitsPerPx(av, 360, 360) / 10) && R.parseState(url).f === 't' && R.parseState(url).a === 40 && R.parseState(url).d === 2, 'md=16&mc=7.15&mt=1.4 round-trips beside the rule state: ' + url);
  ok(M.copyKey(M.parseCopy(url)) === '7.15' && M.copyKey(M.parseFork(url)) === '1.4' && JSON.stringify(M.viewFor(url)) === JSON.stringify(M.parseState(url)), 'mc and mt parse back under md=16 (mt read as a fork; the view the URL names wins)');
  ok(own(av, 16, { k: 1, n: 6 }).indexOf('mt') < 0 && own(av, 16, { k: 1, n: 3 }).indexOf('mt=1.3') > 0, 'md=16 writes only forks to mt');
  const url2 = M.mergeSearch(url, R.KEYS, R.serializeState(R.parseState('?f=s&n=3&d=1')));
  ok(M.parseLadder(url2) === 16 && M.parseQuery(url2).mc === '7.15' && M.parseQuery(url2).mt === '1.4' && R.parseState(url2).d === 1 && R.parseState(url2).f === 's', 'the rule exhibit rewriting its keys keeps md=16, mc and mt: ' + url2);
  const jv = M.rayView({ p: 1, q: 3 }), urlJ = M.mergeSearch('?f=k&d=1', M.KEYS, own(jv, 16, { k: 1, n: 4 }));
  ok(M.parseLadder(urlJ) === 16 && M.parseQuery(urlJ).mc === '7.15' && M.rayOpen(M.parseState(urlJ), { p: 1, q: 3 }) && R.parseState(urlJ).d === 1, 'md=16 round-trips beside a Julia view (c exact): ' + urlJ);
  for (const [md, key, val] of [[15, 'mt', '1.4'], [14, 'mt', '1.6'], [13, 'mt', '2.7'], [12, 'mp', '1.5'], [11, 'ma', '5.12'], [10, 'mw', '2.5'], [9, 'mr', '1.4'], [8, 'mj', '1.2.1.3'], [7, 'mb', '1.3.1.2'], [6, 'mf', '1.2.1.3']]) {
    const u2 = M.mergeSearch(url, M.KEYS, own(md === 8 || md === 9 ? jv : M.HOME, md, md === 13 ? { k: 2, n: 7 } : md === 14 ? { k: 1, n: 6 } : md === 15 ? { k: 1, n: 4 } : null)), q2 = M.parseQuery(u2);
    ok(M.parseLadder(u2) === md && q2[key] === val && (md >= 13 || (!('mc' in q2) && !('mt' in q2))) && R.parseState(u2).f === 't', `switching to rung ${md} from rung 16 leaves ${key}=${val}: ${u2}`);
    const back = M.mergeSearch(u2, M.KEYS, own(av, 16, { k: 1, n: 4 })), q3 = M.parseQuery(back);
    ok(M.parseLadder(back) === 16 && q3.mc === '7.15' && q3.mt === '1.4' && (md >= 13 || !(key in q3)), `and back to rung 16: ${back}`);
  }
  ok(JSON.stringify(M.viewFor('?md=16&mc=3.7')) === JSON.stringify(M.armsView({ k: 3, n: 7 }, M.FORK_START)) && JSON.stringify(M.viewFor('?md=16')) === JSON.stringify(M.HOME), 'a bare ?md=16&mc=3.7 (no mt) opens zoomed on the copy\'s 1/3 fork; ?md=16 alone names no copy');
  const closed = M.mergeSearch(url, M.KEYS, own(av, 0, null));
  ok(M.parseLadder(closed) === 0 && !('mc' in M.parseQuery(closed)) && !('mt' in M.parseQuery(closed)) && R.parseState(closed).f === 't', 'closing the ladder drops md, mc and mt, keeps the rule state: ' + closed);
  ok(M.parseLadder('?md=16') === 16, 'md=16 opens rung 16');
  for (const bad of ['?md=40', '?md=016', '?md=16.0', '?md=1 6', '?md=sixteen', '?md=-16', '?md=161', '?md=99'])
    ok(M.parseLadder(bad) === 0, 'bad md falls back to closed: ' + bad);
  ok(!M.KEYS.some((kk) => R.KEYS.includes(kk)) && M.KEYS.length === 16, 'rung 16 adds no URL key (mc / mt reused); no key shared with rule.js (f, n, ta, tr, fx, fy, fz, d)');
}

// --- the explorer's ladder, rung 17: the set and its Julia set (J_c round z = c at the copy's fork, same arms) ---
{
  const TAU = 2 * Math.PI, dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  // Brute force, written again here: the Julia distance estimate, the walk round the circle (rung 5's hysteresis),
  // where each ray last comes inside the circle, and how many arcs between cuts hold a crossing.
  const jde = (zx, zy, cx, cy, it) => {
    let x = zx, y = zy, dx = 1, dy = 0;
    for (let i = 0; i < it; i++) {
      const nx = 2 * (x * dx - y * dy), ny = 2 * (x * dy + y * dx); dx = nx; dy = ny;
      const t = x * x - y * y + cx; y = 2 * x * y + cy; x = t;
      if (x * x + y * y > 1e6) { const r = Math.hypot(x, y); return r * Math.log(r) / Math.hypot(dx, dy); }
    }
    return 0;
  };
  const walk = (P, r, N, it) => {
    const D = []; for (let i = 0; i < N; i++) { const a = TAU * i / N; D.push(jde(P[0] + r * Math.cos(a), P[1] + r * Math.sin(a), P[0], P[1], it)); }
    const mx = Math.max(...D), st = D.findIndex((v) => v > 0.4 * mx), runs = [];
    let cur = null;
    for (let i = 1; i <= N; i++) {
      const j = (st + i) % N;
      if (D[j] < 0.05 * mx) { if (!cur) { cur = []; runs.push(cur); } cur.push(TAU * j / N); } else if (D[j] > 0.4 * mx) cur = null;
    }
    return runs.map((R) => Math.atan2(R.reduce((s, a) => s + Math.sin(a), 0), R.reduce((s, a) => s + Math.cos(a), 0)));
  };
  const cut = (ray, P, r) => {
    let a = null;
    for (let i = 1; i < ray.length; i++) {
      const d0 = dist(ray[i - 1], P), d1 = dist(ray[i], P);
      if (d0 >= r && d1 < r) { const t = (d0 - r) / (d0 - d1); a = Math.atan2(ray[i - 1][1] + t * (ray[i][1] - ray[i - 1][1]) - P[1], ray[i - 1][0] + t * (ray[i][0] - ray[i - 1][0]) - P[0]); }
    }
    return a;
  };
  const arcsHeld = (cuts, angles) => {
    const cs = cuts.slice().sort((a, b) => a - b), held = new Set();
    angles.forEach((a) => { let b = a; while (b < cs[0]) b += TAU; while (b >= cs[0] + TAU) b -= TAU; let k = cs.length - 1; while (b < cs[k]) k--; held.add(k); });
    return held.size;
  };
  ok(M.RUNGS >= 17 && M.JRAY_LEVELS >= 300, 'rung 17 is on the ladder; the Julia rays are traced 300+ levels deep');
  for (const c of M.COPY_LIST) for (const f of M.FORK_LIST) {
    const tag = `rung 17 copy ${c.k}/${c.n}, the 1/${f.n} bulb's fork`, J = M.juliaArms(c, f), A = M.forkArms(c, f), X = M.forkTuning(c, f);
    ok(!!J && !!A, `${tag}: worked out (every Julia ray reaches inside the circle)`);
    if (!J || !A) continue;
    const P = X.point, r = A.r, q = f.n;
    // Same point, same circle as rung 16; c of the Julia set is the fork itself.
    ok(J.point === P && J.c === P && J.r === r, `${tag}: J_c with c = rung 15's fork, the circle round z = c the same as rung 16's round c`);
    // z = c is in J_c: c's orbit lands on a loop (Misiurewicz: f^(l+d)(c) = f^l(c), brute force), and stays near it for
    // 100 hops (the loop pushes away, so 64-bit rounding drifts off after a few hundred: no longer test than that).
    const zs = [P]; for (let i = 0; i < X.hops + X.loop + 1; i++) { const z = zs[zs.length - 1]; zs.push([z[0] * z[0] - z[1] * z[1] + P[0], 2 * z[0] * z[1] + P[1]]); }
    ok(dist(zs[X.hops], zs[X.hops + X.loop]) < 1e-6 && M.escapeJulia(0, 0, P[0], P[1], 100) === -1 && M.escapeJulia(P[0], P[1], P[0], P[1], 100) === -1, `${tag}: c goes round a loop of ${X.loop} after ${X.hops} hops; z = 0 and z = c stay put 100 hops (c is in J_c)`);
    // The dynamic rays: the tuned angles, starting far out at their angle, every point outside J_c, landing on z = c.
    const v = M.juliaArmsView(c, f), u360 = M.unitsPerPx(v, 360, 450);
    ok(J.rays.length === q && J.rays.every((ry, i) => { const T = X.Ts[i], a = TAU * T.k / T.n, z = ry[0]; return Math.abs(Math.hypot(z[0], z[1]) - 100) < 1e-9 && Math.abs(Math.atan2(z[1], z[0]) - (a > Math.PI ? a - TAU : a)) < 1e-9; }),
      `${tag}: the Julia rays have the parameter rays' angles (${X.Ts.map((T) => T.k + '/' + T.n).join(', ')}), starting at |z| = 100`);
    ok(J.rays.every((ry) => ry.every((z) => isFinite(z[0]) && isFinite(z[1]))) && J.rays.every((ry) => ry.filter((z, i) => i % 40 === 0 && dist(z, P) > r / 50).every((z) => M.escapeJulia(z[0], z[1], P[0], P[1], 20000) !== -1)), `${tag}: every ray point is finite and outside J_c (escapes)`);
    const ends = J.rays.map((ry) => dist(ry[ry.length - 1], P) / u360);
    ok(ends.every((e) => e < 1), `${tag}: every Julia ray ends within 1 px of z = c at the 360-px Julia view (max ${Math.max(...ends).toExponential(1)} px)`);
    // Julia walk: brute force agrees with countPieces' walk (the one on screen); hairs cross too.
    const w = walk(P, r, M.ARM_SAMPLES, M.ARM_ITER), cp = M.countPieces(P[0], P[1], P[0], P[1], r, M.ARM_SAMPLES, M.ARM_ITER);
    ok(w.length === J.walk.n && cp.n === w.length && J.crossings === w.length && w.every((a, i) => Math.abs(a - J.walk.angles[i]) < 1e-9 && Math.abs(a - cp.angles[i]) < 1e-9), `${tag}: the Julia walk round the circle = brute force = countPieces (${w.length} crossings)`);
    ok(J.crossings > q, `${tag}: the walk meets J_c ${J.crossings} times, more than its ${q} arms (hairs)`);
    const cuts = J.rays.map((ry) => cut(ry, P, r)), cs = cuts.slice().sort((a, b) => a - b);
    ok(cuts.every((a) => a !== null) && cs.every((a, i) => Math.abs(a - J.cuts[i]) < 1e-12), `${tag}: the Julia rays' cuts on the circle = brute force`);
    ok(J.n === q && arcsHeld(cuts, w) === q && A.n === q && J.n === A.n && J.arms.reduce((n, m) => n + m.hits.length, 0) === w.length, `${tag}: ${J.n} arms at z = c in J_c = ${A.n} at c in the Mandelbrot set (rung 16) = the fork's ${q} rays`);
    // A finer brute-force walk (twice the samples, twice the hops) still splits into the same q arms.
    ok(arcsHeld(cuts, walk(P, r, 2 * M.ARM_SAMPLES, 2 * M.ARM_ITER)) === q, `${tag}: a finer brute-force walk (2 × samples, 2 × hops) still holds ${q} arms`);
    // Not a lucky radius: half and double count the same.
    for (const k of [0.5, 2]) { const B = M.armsAt(P, J.rays, k * r, M.countPieces(P[0], P[1], P[0], P[1], k * r, M.ARM_SAMPLES, M.ARM_ITER)); ok(B && B.n === q, `${tag}: at ${k} × the radius still ${B && B.n} Julia arms`); }
    // Tan Lei: near c the two pictures match up to one turn: the Julia cuts are the Mandelbrot cuts turned by one angle.
    const spread = Math.min(...A.cuts.map((_, s) => { const d = A.cuts.map((a, i) => ((((A.cuts[(i + s) % q] - J.cuts[i]) % TAU) + TAU) % TAU)); return Math.max(...d) - Math.min(...d); }));
    ok(spread < 0.25, `${tag}: the Julia set's cuts are the Mandelbrot set's turned by one angle (spread ${spread.toFixed(3)} rad < 0.25)`);
    ok(J.choices.filter((n) => n === J.n).length === 1 && J.choices.length >= 3 && J.choices.every((n, i) => !i || n > J.choices[i - 1]), `${tag}: guesses ${J.choices} hold ${J.n} once`);
    // The Julia view: same zoom as rung 16's, centred on z = c, c exact; frames the circle at 360 and 1280 px; under MAX_ZOOM.
    const av = M.armsView(c, f);
    // c and the centre within 1e-10 of the circle, not ===: the view reads REACH_HOME (step 46), a few ulps off another engine's own chain
    const nr = (a, b) => Math.abs(a - b) <= 1e-10 * r;
    ok(v.j === 1 && nr(v.cx, P[0]) && nr(v.cy, P[1]) && nr(v.x, P[0]) && nr(v.y, P[1]) && v.z === av.z && v.z < M.MAX_ZOOM && M.juliaArmsOpen(v, c, f) && !M.juliaArmsOpen(av, c, f), `${tag}: the Julia view is J_c (c exact) on z = c at rung 16's zoom ${v.z.toExponential(2)} (under MAX_ZOOM)`);
    for (const [W, H] of [[360, 450], [1280, 760]]) for (const view of [v, av]) {
      const u = M.unitsPerPx(view, W, H), Q = M.complexToPx(view, P[0], P[1], W, H), Rr = r / u;
      ok(Math.abs(Q.px - W / 2) < 1 && Math.abs(Q.py - H / 2) < 1 && Rr > 60 && Q.px - Rr - 40 > 0 && Q.px + Rr + 40 < W && Q.py - Rr - 40 > 0 && Q.py + Rr + 40 < H, `${tag}: the ${view.j ? 'Julia' : 'Mandelbrot'} view frames its circle with the arm numbers (${W}×${H}, circle ${Rr.toFixed(0)} px)`);
    }
    // The picture: J_c is a dendrite, so at the view's own maxIter no pixel paints as inside (enough iterations).
    let ins = 0; const it = M.maxIterFor(v.z);
    for (let y = 0; y < 450; y += 15) for (let x = 0; x < 360; x += 15) { const p = M.pxToComplex(v, x, y, 360, 450); if (M.escapeJulia(p.re, p.im, P[0], P[1], it) < 0) ins++; }
    ok(ins === 0, `${tag}: at the view's ${it} hops no pixel paints as inside (a dendrite has none): ${ins}`);
  }
  for (const bad of [[{ k: 1, n: 7 }, { k: 1, n: 3 }], [{ k: 3, n: 7 }, { k: 1, n: 5 }], [null, { k: 1, n: 3 }], [{ k: 3, n: 7 }, null]])
    ok(M.juliaArms(bad[0], bad[1]) === null && M.juliaArmsView(bad[0], bad[1]) === null, 'forks not offered are refused by rung 17: ' + JSON.stringify(bad));
  // URL: md=17&mc=&mt= + the Julia view round-trips beside the rule state and rungs 6..16.
  const jv = M.juliaArmsView({ k: 7, n: 15 }, { k: 1, n: 4 });
  const own = (v, md, tuned) => M.ownQuery(v, md, [1, 2, 1, 3], { p: 1, q: 3, b: 2 }, { p: 1, q: 2, b: 3 }, { p: 1, q: 4 }, { p: 2, q: 5 }, { k: 5, n: 12 }, { k: 1, n: 5 }, { k: 7, n: 15 }, tuned);
  const url = M.mergeSearch('?f=t&n=6&ta=40&d=2', M.KEYS, own(jv, 17, { k: 1, n: 4 })), q = M.parseQuery(url), back = M.parseState(url);
  ok(M.parseLadder(url) === 17 && q.mc === '7.15' && q.mt === '1.4' && ['mf', 'mb', 'mj', 'mr', 'mw', 'ma', 'mp'].every((kk) => !(kk in q)) && back.j === 1 && back.cx === jv.cx && back.cy === jv.cy && near(back.x, jv.x, M.unitsPerPx(jv, 360, 360) / 10) && M.juliaArmsOpen(back, { k: 7, n: 15 }, { k: 1, n: 4 }) && R.parseState(url).f === 't' && R.parseState(url).a === 40 && R.parseState(url).d === 2, 'md=17&mc=7.15&mt=1.4 + the Julia view (c exact) round-trips beside the rule state: ' + url);
  ok(M.copyKey(M.parseCopy(url)) === '7.15' && M.copyKey(M.parseFork(url)) === '1.4' && JSON.stringify(M.viewFor(url)) === JSON.stringify(back), 'mc and mt parse back under md=17 (the Julia view the URL names wins)');
  ok(own(jv, 17, { k: 1, n: 6 }).indexOf('mt') < 0 && own(jv, 17, { k: 1, n: 3 }).indexOf('mt=1.3') > 0, 'md=17 writes only forks to mt');
  const url2 = M.mergeSearch(url, R.KEYS, R.serializeState(R.parseState('?f=s&n=3&d=1')));
  ok(M.parseLadder(url2) === 17 && M.parseQuery(url2).mc === '7.15' && M.parseQuery(url2).cx === String(jv.cx) && R.parseState(url2).d === 1 && R.parseState(url2).f === 's', 'the rule exhibit rewriting its keys keeps md=17, mc and the Julia c: ' + url2);
  const mv = M.armsView({ k: 7, n: 15 }, { k: 1, n: 4 }), urlM = M.mergeSearch('?f=k&d=1', M.KEYS, own(mv, 17, { k: 1, n: 4 }));
  ok(M.parseLadder(urlM) === 17 && !M.parseState(urlM).j && M.parseQuery(urlM).mc === '7.15' && R.parseState(urlM).d === 1, 'md=17 round-trips on the Mandelbrot side too: ' + urlM);
  for (const [md, key, val] of [[16, 'mt', '1.4'], [15, 'mt', '1.4'], [14, 'mt', '1.6'], [13, 'mt', '2.7'], [12, 'mp', '1.5'], [11, 'ma', '5.12'], [10, 'mw', '2.5'], [9, 'mr', '1.4'], [8, 'mj', '1.2.1.3'], [7, 'mb', '1.3.1.2'], [6, 'mf', '1.2.1.3']]) {
    const u2 = M.mergeSearch(url, M.KEYS, own(md === 8 || md === 9 ? M.rayView({ p: 1, q: 3 }) : M.HOME, md, md === 13 ? { k: 2, n: 7 } : md === 14 ? { k: 1, n: 6 } : md >= 15 ? { k: 1, n: 4 } : null)), q2 = M.parseQuery(u2);
    ok(M.parseLadder(u2) === md && q2[key] === val && (md >= 13 || (!('mc' in q2) && !('mt' in q2))) && R.parseState(u2).f === 't', `switching to rung ${md} from rung 17 leaves ${key}=${val}: ${u2}`);
    const b2 = M.mergeSearch(u2, M.KEYS, own(jv, 17, { k: 1, n: 4 })), q3 = M.parseQuery(b2);
    ok(M.parseLadder(b2) === 17 && q3.mc === '7.15' && q3.mt === '1.4' && M.parseState(b2).cx === jv.cx && (md >= 13 || !(key in q3)), `and back to rung 17: ${b2}`);
  }
  ok(JSON.stringify(M.viewFor('?md=17&mc=3.7')) === JSON.stringify(M.juliaArmsView({ k: 3, n: 7 }, M.FORK_START)) && JSON.stringify(M.viewFor('?md=17')) === JSON.stringify(M.HOME), 'a bare ?md=17&mc=3.7 (no view) opens the Julia set of the copy\'s 1/3 fork on z = c; ?md=17 alone names no copy');
  const closed = M.mergeSearch(url, M.KEYS, own(M.HOME, 0, null));
  ok(M.parseLadder(closed) === 0 && !('mc' in M.parseQuery(closed)) && !('mt' in M.parseQuery(closed)) && R.parseState(closed).f === 't', 'closing the ladder drops md, mc and mt, keeps the rule state: ' + closed);
  ok(M.parseLadder('?md=17') === 17, 'md=17 opens rung 17');
  for (const bad of ['?md=40', '?md=017', '?md=17.0', '?md=1 7', '?md=seventeen', '?md=-17', '?md=171', '?md=99'])
    ok(M.parseLadder(bad) === 0, 'bad md falls back to closed: ' + bad);
  ok(!M.KEYS.some((kk) => R.KEYS.includes(kk)) && M.KEYS.length === 16, 'rung 17 adds no URL key (mc / mt + the Julia view reused); no key shared with rule.js');
}

// --- the explorer's ladder, rung 18: the turn and the stretch (M − c ≈ λ · (J_c − c), λ = β / α) ----------------
{
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const f = (z, c) => [z[0] * z[0] - z[1] * z[1] + c[0], 2 * z[0] * z[1] + c[1]];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1]], div = (a, b) => { const d = b[0] * b[0] + b[1] * b[1]; return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d]; };
  const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  // Brute force, no derivatives by hand: z_L(c) by hopping; the loop point w(c) by Newton on f^d(w) = w (slopes by
  // finite differences); α = ((z_L − w)(c + h) − (z_L − w)(c − h)) / 2h; β = (f^{L−1}(c + h) − f^{L−1}(c − h)) / 2h
  // with c held, the start moved. λ = β / α.
  const hopN = (z, c, n) => { for (let i = 0; i < n; i++) z = f(z, c); return z; };
  const loopPt = (w, c, d) => { for (let it = 0; it < 60; it++) { const e = 1e-7, g = sub(hopN(w, c, d), w), g2 = sub(hopN([w[0] + e, w[1]], c, d), [w[0] + e, w[1]]), s = div(sub(g2, g), [e, 0]), st = div(g, s); w = sub(w, st); if (Math.hypot(...st) < 1e-15) break; } return w; };
  const bruteLam = (P, hops, loop) => {
    const L = hops + 1, h = 1e-7, w0 = hopN([0, 0], P, L);
    const gap = (c) => sub(hopN([0, 0], c, L), loopPt(w0, c, loop));
    const alpha = div(sub(gap([P[0] + h, P[1]]), gap([P[0] - h, P[1]])), [2 * h, 0]);
    const beta = div(sub(hopN([P[0] + h, P[1]], P, L - 1), hopN([P[0] - h, P[1]], P, L - 1)), [2 * h, 0]);
    return div(beta, alpha);
  };
  ok(M.RUNGS >= 19 && M.TURN_DEPTHS === 3, 'rung 18 is followed by rung 19; three depths');
  for (const c of M.COPY_LIST) for (const fk of M.FORK_LIST) {
    const tag = `rung 18 copy ${c.k}/${c.n}, the 1/${fk.n} bulb's fork`, S = M.turnStretch(c, fk), A = M.forkArms(c, fk), J = M.juliaArms(c, fk);
    ok(!!S, `${tag}: worked out (every ray reaches inside the deepest circle)`);
    if (!S) continue;
    const P = S.point, X = A.X;
    ok(S.point === X.point && S.A === A && S.J === J, `${tag}: the same fork, rung 16's Mandelbrot rays and rung 17's Julia rays`);
    // λ from the derivatives = λ by brute force (finite differences, Newton for the loop point).
    const B = bruteLam(P, X.hops, X.loop), rel = dist(B, S.lam) / S.stretch;
    ok(rel < 1e-5, `${tag}: λ = β / α = ${S.lam[0].toFixed(4)} ${S.lam[1] < 0 ? '−' : '+'} ${Math.abs(S.lam[1]).toFixed(4)}i (|λ| ${S.stretch.toFixed(3)}, turn ${S.deg}°) = brute force (rel ${rel.toExponential(1)})`);
    ok(near(S.stretch, Math.hypot(...S.lam), 1e-12) && near(S.turn, Math.atan2(S.lam[1], S.lam[0]), 1e-12) && S.T.L === X.hops + 1 && dist(S.T.w, hopN([0, 0], P, S.T.L)) < 1e-12 && Math.hypot(...S.T.rho) > 1, `${tag}: stretch = |λ|, turn = arg λ; the loop it lands on repels (|ρ| ${Math.hypot(...S.T.rho).toFixed(2)})`);
    // The depths: rung 16's circle, then 10 and 100 times smaller; cuts by brute force.
    ok(S.depths.length === 3 && S.depths.every((D, d) => near(D.r, A.r * Math.pow(10, -d), A.r * 1e-12)), `${tag}: depths at 1, 1/10, 1/100 of rung 16's circle`);
    S.depths.forEach((D, d) => {
      const mc = A.rays.map((ry) => M.rayCut(ry, P, D.r)), jc = J.rays.map((ry) => M.rayCut(ry, P, D.r / S.stretch));
      const worst = Math.max(...mc.map((m, i) => Math.abs(wrap(m - jc[i] - S.turn))));
      ok(mc.every((a, i) => a === D.mcuts[i]) && jc.every((a, i) => a === D.jcuts[i]) && near(worst, D.mismatch, 1e-15), `${tag}, depth ${d + 1}: cuts (Mandelbrot at r, Julia at r / |λ|) and their worst gap ${(D.mismatch * 180 / Math.PI).toFixed(2)}° = brute force`);
    });
    const D1 = S.depths[0], D3 = S.depths[2];
    ok(D1.mismatch < 0.07 && D3.mismatch < 0.005 && D3.mismatch * 3 < D1.mismatch, `${tag}: turned by arg λ the Julia cuts sit on the Mandelbrot cuts, closer as you zoom (${D1.mismatch.toExponential(1)} → ${D3.mismatch.toExponential(1)} rad)`);
    ok(Math.abs(wrap(D3.read - S.turn)) < 0.002, `${tag}: the turn read off the cuts alone at the deepest circle = arg λ (gap ${Math.abs(wrap(D3.read - S.turn)).toExponential(1)} rad < 0.002; rung 17's spread bound was 0.25)`);
    // The stretch matters where the rays spiral (λ not real): at the same radius (|λ| taken as 1) the cuts miss by
    // more, unless |λ| is already near 1. On the real line nothing spirals, so the cuts' angles cannot see it.
    const unst = Math.max(...A.rays.map((ry, i) => Math.abs(wrap(M.rayCut(ry, P, D3.r) - M.rayCut(J.rays[i], P, D3.r) - S.turn))));
    ok(S.deg === 0 || Math.abs(Math.log(S.stretch)) < 0.1 || unst > D3.mismatch, `${tag}: the stretch matters: at the same radius the gap is ${unst.toExponential(1)} rad`);
    // The guess: arg λ in whole degrees, a quarter turn either way, a half turn; four different, it once.
    ok(S.deg === M.turnDeg(S.turn) && S.deg > -180 && S.deg <= 180 && !Object.is(S.deg, -0) && S.choices.length === 4 && new Set(S.choices).size === 4 && S.choices.filter((g) => g === S.deg).length === 1 && S.choices.every((g, i) => !i || g > S.choices[i - 1]) && S.choices.every((g) => [0, 90, 180, 270].includes(((g - S.deg) % 360 + 360) % 360)), `${tag}: guesses ${S.choices.join('°, ')}° hold ${S.deg}° once`);
    // Painting J_c through λ: pixel p shows J_c at P + (p − P) / λ; carried forward and back is the identity.
    const z0 = [P[0] + 3e-6, P[1] - 1e-6], q0 = M.turnFwd(P, S.lam, z0), z1 = M.turnBack(P, S.lam, q0[0], q0[1]);
    ok(dist(z0, z1) < 1e-14 && near(dist(q0, P) / dist(z0, P), S.stretch, 1e-8) && Math.abs(wrap(Math.atan2(q0[1] - P[1], q0[0] - P[0]) - Math.atan2(z0[1] - P[1], z0[0] - P[0]) - S.turn)) < 1e-9, `${tag}: carried forward by λ (stretched ${S.stretch.toFixed(3)}, turned ${S.deg}°) and back is the identity`);
    // The views: each depth, both sides, frame the circle at 360 and 1280 px, under MAX_ZOOM; the depth reads back.
    for (let d = 0; d < 3; d++) for (const side of ['mandel', 'julia']) {
      const v = M.turnView(c, fk, d, side), r = S.depths[d].r;
      const nr = (a, b) => Math.abs(a - b) <= 1e-10 * S.depths[0].r;  // within 1e-10 of rung 16's circle, not ===: the view reads REACH_HOME (step 46)
      ok(nr(v.x, P[0]) && nr(v.y, P[1]) && v.z < M.MAX_ZOOM && v.z === Number((0.78 / r).toPrecision(3)) && !!v.j === (side === 'julia') && M.turnOpen(v, c, fk) === (side === 'julia') && (side !== 'julia' || (nr(v.cx, P[0]) && nr(v.cy, P[1]))) && M.turnDepth(v, c, fk) === d, `${tag}, depth ${d + 1} ${side}: on c at zoom ${v.z.toExponential(2)} (under MAX_ZOOM), depth reads back`);
      for (const [W, H] of [[360, 450], [1280, 760]]) {
        const u = M.unitsPerPx(v, W, H), Q = M.complexToPx(v, P[0], P[1], W, H), Rr = r / u;
        ok(Math.abs(Q.px - W / 2) < 1 && Math.abs(Q.py - H / 2) < 1 && Rr > 60 && Q.px - Rr - 20 > 0 && Q.px + Rr + 20 < W && Q.py - Rr - 20 > 0 && Q.py + Rr + 20 < H, `${tag}, depth ${d + 1} ${side}: frames its circle and ticks (${W}×${H}, circle ${Rr.toFixed(0)} px)`);
      }
    }
    // The deepest Julia picture through λ: a dendrite still, no pixel inside at the view's maxIter.
    const vj = M.turnView(c, fk, 2, 'julia'), it = M.maxIterFor(vj.z); let ins = 0;
    for (let y = 0; y < 450; y += 30) for (let x = 0; x < 360; x += 30) { const p = M.pxToComplex(vj, x, y, 360, 450), z = M.turnBack(P, S.lam, p.re, p.im); if (M.escapeJulia(z[0], z[1], P[0], P[1], it) < 0) ins++; }
    ok(ins === 0, `${tag}: the deepest Julia picture through λ paints no pixel inside at ${it} hops`);
  }
  ok(M.turnStretch({ k: 3, n: 7 }, { k: 1, n: 2 }).deg === 0 && M.turnStretch({ k: 7, n: 15 }, { k: 1, n: 2 }).deg === 0, 'on the real line (3/7 · 4/7 and 7/15 · 8/15, the 1/2 bulb\'s fork) nothing turns: λ is real, 0°');
  for (const bad of [[{ k: 1, n: 7 }, { k: 1, n: 3 }], [{ k: 3, n: 7 }, { k: 1, n: 5 }], [null, { k: 1, n: 3 }], [{ k: 3, n: 7 }, null]])
    ok(M.turnStretch(bad[0], bad[1]) === null && M.turnView(bad[0], bad[1], 0, 'mandel') === null, 'forks not offered are refused by rung 18: ' + JSON.stringify(bad));
  ok(M.turnView({ k: 3, n: 7 }, { k: 1, n: 3 }, 3, 'mandel') === null && M.turnView({ k: 3, n: 7 }, { k: 1, n: 3 }, -1, 'julia') === null && M.turnView({ k: 3, n: 7 }, { k: 1, n: 3 }, 0.5, 'julia') === null, 'only depths 1, 2, 3 (d = 0, 1, 2)');
  // URL: md=18&mc=&mt= round-trips beside the rule state, the Julia view and rungs 6..17; the depth is the view's zoom.
  const jv = M.turnView({ k: 1, n: 9 }, { k: 1, n: 2 }, 2, 'julia');
  const own = (v, md, tuned) => M.ownQuery(v, md, [1, 2, 1, 3], { p: 1, q: 3, b: 2 }, { p: 1, q: 2, b: 3 }, { p: 1, q: 4 }, { p: 2, q: 5 }, { k: 5, n: 12 }, { k: 1, n: 5 }, { k: 1, n: 9 }, tuned);
  const url = M.mergeSearch('?f=b&n=4&ta=30&d=1', M.KEYS, own(jv, 18, { k: 1, n: 2 })), q = M.parseQuery(url), back = M.parseState(url);
  ok(M.parseLadder(url) === 18 && q.mc === '1.9' && q.mt === '1.2' && ['mf', 'mb', 'mj', 'mr', 'mw', 'ma', 'mp'].every((kk) => !(kk in q)) && back.j === 1 && back.cx === jv.cx && back.cy === jv.cy && back.z === jv.z && M.turnOpen(back, { k: 1, n: 9 }, { k: 1, n: 2 }) && M.turnDepth(back, { k: 1, n: 9 }, { k: 1, n: 2 }) === 2 && R.parseState(url).f === 'b' && R.parseState(url).d === 1, 'md=18&mc=1.9&mt=1.2 + the deepest Julia view (c exact, depth 3) round-trips beside the rule state: ' + url);
  ok(JSON.stringify(M.viewFor(url)) === JSON.stringify(back) && JSON.stringify(M.viewFor('?md=18&mc=3.7')) === JSON.stringify(M.turnView({ k: 3, n: 7 }, M.FORK_START, 0, 'mandel')) && JSON.stringify(M.viewFor('?md=18')) === JSON.stringify(M.HOME), 'the view a md=18 URL names wins; a bare ?md=18&mc=3.7 opens the Mandelbrot set at its 1/3 fork, depth 1; ?md=18 alone names no copy');
  ok(own(jv, 18, { k: 1, n: 6 }).indexOf('mt') < 0 && own(jv, 18, { k: 1, n: 4 }).indexOf('mt=1.4') > 0, 'md=18 writes only forks to mt');
  const url2 = M.mergeSearch(url, R.KEYS, R.serializeState(R.parseState('?f=s&n=3&d=2')));
  ok(M.parseLadder(url2) === 18 && M.parseQuery(url2).mc === '1.9' && M.parseQuery(url2).cx === String(jv.cx) && R.parseState(url2).d === 2, 'the rule exhibit rewriting its keys keeps md=18, mc and the Julia c: ' + url2);
  for (const [md, key, val] of [[17, 'mt', '1.2'], [16, 'mt', '1.2'], [15, 'mt', '1.2'], [14, 'mt', '1.6'], [13, 'mt', '2.7'], [12, 'mp', '1.5'], [11, 'ma', '5.12'], [10, 'mw', '2.5'], [9, 'mr', '1.4'], [8, 'mj', '1.2.1.3'], [7, 'mb', '1.3.1.2'], [6, 'mf', '1.2.1.3']]) {
    const u2 = M.mergeSearch(url, M.KEYS, own(md === 8 || md === 9 ? M.rayView({ p: 1, q: 3 }) : M.HOME, md, md === 13 ? { k: 2, n: 7 } : md === 14 ? { k: 1, n: 6 } : md >= 15 ? { k: 1, n: 2 } : null)), q2 = M.parseQuery(u2);
    ok(M.parseLadder(u2) === md && q2[key] === val && (md >= 13 || (!('mc' in q2) && !('mt' in q2))) && R.parseState(u2).f === 'b', `switching to rung ${md} from rung 18 leaves ${key}=${val}: ${u2}`);
    const b2 = M.mergeSearch(u2, M.KEYS, own(jv, 18, { k: 1, n: 2 })), q3 = M.parseQuery(b2);
    ok(M.parseLadder(b2) === 18 && q3.mc === '1.9' && q3.mt === '1.2' && M.parseState(b2).cx === jv.cx && (md >= 13 || !(key in q3)), `and back to rung 18: ${b2}`);
  }
  const closed = M.mergeSearch(url, M.KEYS, own(M.HOME, 0, null));
  ok(M.parseLadder(closed) === 0 && !('mc' in M.parseQuery(closed)) && !('mt' in M.parseQuery(closed)) && R.parseState(closed).f === 'b', 'closing the ladder drops md, mc and mt, keeps the rule state: ' + closed);
  ok(M.parseLadder('?md=18') === 18, 'md=18 opens rung 18');
  for (const bad of ['?md=40', '?md=018', '?md=18.0', '?md=1 8', '?md=eighteen', '?md=-18', '?md=181', '?md=99'])
    ok(M.parseLadder(bad) === 0, 'bad md falls back to closed: ' + bad);
  ok(!M.KEYS.some((kk) => R.KEYS.includes(kk)) && M.KEYS.length === 16, 'rung 18 adds no URL key (mc / mt + the view reused, the depth is its zoom); no key shared with rule.js');
}

// --- the explorer's ladder, rung 19: the wiggle in the stretch (zoom by the loop's multiplier ρ, the picture repeats) --
{
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const f = (z, c) => [z[0] * z[0] - z[1] * z[1] + c[0], 2 * z[0] * z[1] + c[1]];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1]], div = (a, b) => { const d = b[0] * b[0] + b[1] * b[1]; return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d]; };
  const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  const hopN = (z, c, n) => { for (let i = 0; i < n; i++) z = f(z, c); return z; };
  // Brute force: the gap between two sets of cuts, every pair tried (the loop permutes the rays).
  const bruteGap = (a, b, t) => Math.max(...a.map((x) => Math.min(...b.map((y) => Math.abs(wrap(x + t - y))))));
  ok(M.RUNGS >= 20 && M.WIGGLE_ZOOMS === 3, 'rung 19 is followed by rung 20; zooms ρ, ρ², ρ³');
  const deg = (a) => (a * 180 / Math.PI).toFixed(3) + '°';
  for (const c of M.COPY_LIST) for (const fk of M.FORK_LIST) {
    const tag = `rung 19 copy ${c.k}/${c.n}, the 1/${fk.n} bulb's fork`, W = M.wiggle(c, fk), S = M.turnStretch(c, fk);
    ok(!!W, `${tag}: worked out (every ray reaches inside the circle |ρ|³ times smaller)`);
    if (!W) continue;
    const P = W.point, X = W.X, w = S.T.w;
    ok(W.S === S && P === S.point && W.r0 === S.A.r, `${tag}: rung 18's fork, rays and rung 16's circle`);
    // ρ by brute force: w is on a loop of d hops (f^d(w) = w), and (f^d)'(w) by finite differences.
    const h = 1e-7, rhoB = div(sub(hopN([w[0] + h, w[1]], P, X.loop), hopN([w[0] - h, w[1]], P, X.loop)), [2 * h, 0]);
    ok(dist(hopN(w, P, X.loop), w) < 1e-9 && dist(rhoB, W.rho) / W.size < 1e-6, `${tag}: ρ = (f^${X.loop})'(w) = ${W.rho[0].toFixed(4)} ${W.rho[1] < 0 ? '−' : '+'} ${Math.abs(W.rho[1]).toFixed(4)}i = brute force (finite differences of f^${X.loop} at w)`);
    ok(near(W.size, Math.hypot(...W.rho), 1e-12) && near(W.turn, Math.atan2(W.rho[1], W.rho[0]), 1e-12) && W.size > 1.15 && W.size < 1.75, `${tag}: |ρ| = ${W.size.toFixed(3)} (1.2..1.7: ρ³ stays far under MAX_ZOOM), arg ρ = ${deg(W.turn)}`);
    // arg ρ is about 1/n of a turn: the loop swaps the n rays round the fork; the bit left over is their spiral.
    const n = X.count, slot = 2 * Math.PI / n, left = wrap(W.turn - Math.round(W.turn / slot) * slot);
    ok(Math.abs(left) < 0.02, `${tag}: arg ρ is ${Math.round(W.turn / slot)}/${n} of a turn, ${deg(left)} left over (the rays' spiral)`);
    // The zooms: circles |ρ|^k times smaller; cuts and gaps = brute force.
    ok(W.zooms.length === 4 && W.zooms.every((Z, k) => Z.k === k && near(Z.r, W.r0 / Math.pow(W.size, k), W.r0 * 1e-12)), `${tag}: circles at r, r / |ρ|, r / |ρ|², r / |ρ|³`);
    W.zooms.forEach((Z, k) => {
      const mc = S.A.rays.map((ry) => M.rayCut(ry, P, Z.r)), jc = S.J.rays.map((ry) => M.rayCut(ry, P, Z.r));
      ok(mc.every((a, i) => a === Z.mcuts[i]) && jc.every((a, i) => a === Z.jcuts[i]) && (!k || (near(Z.mgap, bruteGap(mc, W.zooms[k - 1].mcuts, W.turn), 1e-15) && near(Z.jgap, bruteGap(jc, W.zooms[k - 1].jcuts, W.turn), 1e-15))), `${tag}, zoom ρ^${k}: cuts and gaps = brute force`);
    });
    const Z = W.zooms;
    // Julia: zoomed by ρ, the cuts land on the cuts before, turned by arg ρ — the gap shrinks every zoom, as fast as
    // the circle (gap / r stays within 2× over the three zooms), under 1.5° at rung 16's circle.
    ok([1, 2, 3].every((k) => Z[k].jgap < (k > 1 ? Z[k - 1].jgap : Infinity)) && Z[1].jgap < 1.5 * Math.PI / 180, `${tag}: Julia cuts after each ρ-zoom land on the cuts before, turned by arg ρ: ${Z.slice(1).map((q) => deg(q.jgap)).join(', ')}`);
    const per = [1, 2, 3].map((k) => Z[k].jgap / Z[k].r);
    ok(Math.max(...per) / Math.min(...per) < 2, `${tag}: the Julia gap shrinks with the circle (gap / r ${per.map((x) => x.toFixed(1)).join(', ')})`);
    // Without the turn (zoomed by |ρ| alone) the Julia cuts miss, unless arg ρ is a whole number of the rays' slots.
    const noTurn = bruteGap(Z[1].jcuts, Z[0].jcuts, 0);
    ok(Math.abs(left) < 1e-3 || noTurn > Z[1].jgap, `${tag}: the turn matters: zoomed by |ρ| alone the gap is ${deg(noTurn)}`);
    // Mandelbrot: the same ρ-zoom repeats it too, the gap shrinking over ρ, ρ², ρ³ — but staying bigger than the Julia set's.
    ok([1, 2, 3].every((k) => Z[k].mgap < (k > 1 ? Z[k - 1].mgap : Infinity)) && Z[3].mgap < 0.85 * Z[1].mgap, `${tag}: Mandelbrot cuts after each ρ-zoom close in on the cuts before: ${Z.slice(1).map((q) => deg(q.mgap)).join(', ')}`);
    ok([1, 2, 3].every((k) => Z[k].mgap > 2 * Z[k].jgap), `${tag}: the wiggle: the Mandelbrot gap stays over twice the Julia gap at every zoom`);
    // The guess: |ρ| right, |λ|, 2 and |ρ|²; four ids, smallest first.
    ok(W.choices.length === 4 && W.choices.map((q) => q.id).sort().join() === 'lam,rho,rho2,two' && W.choices.every((q, i) => !i || q.v >= W.choices[i - 1].v) && W.choices.find((q) => q.id === 'rho').v === W.size && W.choices.find((q) => q.id === 'lam').v === S.stretch && near(W.choices.find((q) => q.id === 'rho2').v, W.size * W.size, 1e-12), `${tag}: guesses ${W.choices.map((q) => q.id + ' ' + q.v.toFixed(3)).join(', ')}`);
    // The views: each zoom, both sides, centred on c, frame the circle at 360 and 1280 px, under MAX_ZOOM; zoom reads back.
    for (let k = 0; k <= 3; k++) for (const side of ['mandel', 'julia']) {
      const v = M.wiggleView(c, fk, k, side), r = Z[k].r;
      const nr = (a, b) => Math.abs(a - b) <= 1e-10 * Z[0].r;  // within 1e-10 of rung 16's circle, not ===: the view reads REACH_HOME (step 46)
      ok(nr(v.x, P[0]) && nr(v.y, P[1]) && v.z < M.MAX_ZOOM && v.z === Number((0.78 / r).toPrecision(3)) && !!v.j === (side === 'julia') && (side !== 'julia' || (nr(v.cx, P[0]) && nr(v.cy, P[1]))) && M.wiggleStep(v, c, fk) === k, `${tag}, zoom ρ^${k} ${side}: on c at zoom ${v.z.toExponential(2)} (under MAX_ZOOM), the zoom reads back`);
      for (const [Wd, H] of [[360, 450], [1280, 760]]) {
        const u = M.unitsPerPx(v, Wd, H), Q = M.complexToPx(v, P[0], P[1], Wd, H), Rr = r / u;
        ok(Math.abs(Q.px - Wd / 2) < 1 && Math.abs(Q.py - H / 2) < 1 && Rr > 60 && Q.px - Rr - 20 > 0 && Q.px + Rr + 20 < Wd && Q.py - Rr - 20 > 0 && Q.py + Rr + 20 < H, `${tag}, zoom ρ^${k} ${side}: frames its circle and ticks (${Wd}×${H}, circle ${Rr.toFixed(0)} px)`);
      }
    }
    // Painting zoom k turned by k · arg ρ: the turn is a unit number; a cut at angle a on circle r_k shows at a + k arg ρ.
    const L2 = M.wiggleLam(W, 2), q = [P[0] + Z[2].r * Math.cos(Z[2].jcuts[0]), P[1] + Z[2].r * Math.sin(Z[2].jcuts[0])], shown = M.turnFwd(P, L2, q);
    ok(M.wiggleLam(W, 0) === null && near(Math.hypot(...L2), 1, 1e-12) && near(dist(shown, P), Z[2].r, 1e-15) && Math.abs(wrap(Math.atan2(shown[1] - P[1], shown[0] - P[0]) - Z[2].jcuts[0] - 2 * W.turn)) < 1e-9, `${tag}: zoom ρ² is painted turned by 2 arg ρ, nothing stretched`);
    // Panned, pinched or another Julia set: not a zoom of the ladder, nothing turned.
    const v1 = M.wiggleView(c, fk, 1, 'julia');
    ok(M.wiggleStep(M.normalize({ x: v1.x + 0.05 * Z[1].r, y: v1.y, z: v1.z, j: 1, cx: P[0], cy: P[1] }), c, fk) === -1 && M.wiggleStep(M.normalize({ x: v1.x, y: v1.y, z: v1.z * 1.1, j: 1, cx: P[0], cy: P[1] }), c, fk) === -1 && M.wiggleStep(M.normalize({ x: v1.x, y: v1.y, z: v1.z, j: 1, cx: -0.8, cy: 0.156 }), c, fk) === -1, `${tag}: panned, pinched or another Julia set is no ladder zoom`);
  }
  for (const bad of [[{ k: 1, n: 7 }, { k: 1, n: 3 }], [{ k: 3, n: 7 }, { k: 1, n: 5 }], [null, { k: 1, n: 3 }], [{ k: 3, n: 7 }, null]])
    ok(M.wiggle(bad[0], bad[1]) === null && M.wiggleView(bad[0], bad[1], 0, 'mandel') === null && M.wiggleStep(M.HOME, bad[0], bad[1]) === -1, 'forks not offered are refused by rung 19: ' + JSON.stringify(bad));
  ok(M.wiggleView({ k: 3, n: 7 }, { k: 1, n: 3 }, 4, 'mandel') === null && M.wiggleView({ k: 3, n: 7 }, { k: 1, n: 3 }, -1, 'julia') === null && M.wiggleView({ k: 3, n: 7 }, { k: 1, n: 3 }, 0.5, 'julia') === null, 'only zooms ρ⁰..ρ³');
  // URL: md=19&mc=&mt= round-trips beside the rule state, the Julia view and rungs 6..18; the zoom is the view's zoom.
  const jv = M.wiggleView({ k: 1, n: 9 }, { k: 1, n: 4 }, 3, 'julia');
  const own = (v, md, tuned) => M.ownQuery(v, md, [1, 2, 1, 3], { p: 1, q: 3, b: 2 }, { p: 1, q: 2, b: 3 }, { p: 1, q: 4 }, { p: 2, q: 5 }, { k: 5, n: 12 }, { k: 1, n: 5 }, { k: 1, n: 9 }, tuned);
  const url = M.mergeSearch('?f=t&n=6&ta=30&d=2', M.KEYS, own(jv, 19, { k: 1, n: 4 })), q = M.parseQuery(url), back = M.parseState(url);
  ok(M.parseLadder(url) === 19 && q.mc === '1.9' && q.mt === '1.4' && ['mf', 'mb', 'mj', 'mr', 'mw', 'ma', 'mp'].every((kk) => !(kk in q)) && back.j === 1 && back.cx === jv.cx && back.cy === jv.cy && back.z === jv.z && M.wiggleStep(back, { k: 1, n: 9 }, { k: 1, n: 4 }) === 3 && R.parseState(url).f === 't' && R.parseState(url).d === 2, 'md=19&mc=1.9&mt=1.4 + the Julia view zoomed by ρ³ (c exact) round-trips beside the rule state: ' + url);
  ok(JSON.stringify(M.viewFor(url)) === JSON.stringify(back) && JSON.stringify(M.viewFor('?md=19&mc=3.7')) === JSON.stringify(M.wiggleView({ k: 3, n: 7 }, M.FORK_START, 0, 'mandel')) && JSON.stringify(M.viewFor('?md=19')) === JSON.stringify(M.HOME), 'the view a md=19 URL names wins; a bare ?md=19&mc=3.7 opens the Mandelbrot set at its 1/3 fork, zoom ρ⁰; ?md=19 alone names no copy');
  ok(own(jv, 19, { k: 1, n: 6 }).indexOf('mt') < 0 && own(jv, 19, { k: 1, n: 2 }).indexOf('mt=1.2') > 0, 'md=19 writes only forks to mt');
  const url2 = M.mergeSearch(url, R.KEYS, R.serializeState(R.parseState('?f=s&n=3&d=1')));
  ok(M.parseLadder(url2) === 19 && M.parseQuery(url2).mc === '1.9' && M.parseQuery(url2).cx === String(jv.cx) && R.parseState(url2).d === 1, 'the rule exhibit rewriting its keys keeps md=19, mc and the Julia c: ' + url2);
  for (const [md, key, val] of [[18, 'mt', '1.4'], [17, 'mt', '1.4'], [16, 'mt', '1.4'], [15, 'mt', '1.4'], [14, 'mt', '1.6'], [13, 'mt', '2.7'], [12, 'mp', '1.5'], [11, 'ma', '5.12'], [10, 'mw', '2.5'], [9, 'mr', '1.4'], [8, 'mj', '1.2.1.3'], [7, 'mb', '1.3.1.2'], [6, 'mf', '1.2.1.3']]) {
    const u2 = M.mergeSearch(url, M.KEYS, own(md === 8 || md === 9 ? M.rayView({ p: 1, q: 3 }) : M.HOME, md, md === 13 ? { k: 2, n: 7 } : md === 14 ? { k: 1, n: 6 } : md >= 15 ? { k: 1, n: 4 } : null)), q2 = M.parseQuery(u2);
    ok(M.parseLadder(u2) === md && q2[key] === val && (md >= 13 || (!('mc' in q2) && !('mt' in q2))) && R.parseState(u2).f === 't', `switching to rung ${md} from rung 19 leaves ${key}=${val}: ${u2}`);
    const b2 = M.mergeSearch(u2, M.KEYS, own(jv, 19, { k: 1, n: 4 })), q3 = M.parseQuery(b2);
    ok(M.parseLadder(b2) === 19 && q3.mc === '1.9' && q3.mt === '1.4' && M.parseState(b2).cx === jv.cx && (md >= 13 || !(key in q3)), `and back to rung 19: ${b2}`);
  }
  const closed = M.mergeSearch(url, M.KEYS, own(M.HOME, 0, null));
  ok(M.parseLadder(closed) === 0 && !('mc' in M.parseQuery(closed)) && !('mt' in M.parseQuery(closed)) && R.parseState(closed).f === 't', 'closing the ladder drops md, mc and mt, keeps the rule state: ' + closed);
  ok(M.parseLadder('?md=19') === 19, 'md=19 opens rung 19');
  for (const bad of ['?md=40', '?md=019', '?md=19.0', '?md=1 9', '?md=nineteen', '?md=-19', '?md=191', '?md=99'])
    ok(M.parseLadder(bad) === 0, 'bad md falls back to closed: ' + bad);
  ok(!M.KEYS.some((kk) => R.KEYS.includes(kk)) && M.KEYS.length === 16, 'rung 19 adds no URL key (mc / mt + the view reused, the zoom is its zoom); no key shared with rule.js');
}

// --- the explorer's ladder, rung 20: how fast the wiggle dies (each gap against the circle, on a log scale) --
{
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  const bruteGap = (a, b, t) => Math.max(...a.map((x) => Math.min(...b.map((y) => Math.abs(wrap(x + t - y))))));
  // Brute force: where a traced ray last comes inside the circle of radius r round P (scan every segment).
  const bruteCut = (ray, P, r) => {
    let a = null;
    for (let i = 1; i < ray.length; i++) {
      const d0 = dist(ray[i - 1], P), d1 = dist(ray[i], P);
      if (d0 >= r && d1 < r) { const t = (d0 - r) / (d0 - d1); a = Math.atan2(ray[i - 1][1] + t * (ray[i][1] - ray[i - 1][1]) - P[1], ray[i - 1][0] + t * (ray[i][0] - ray[i - 1][0]) - P[0]); }
    }
    return a;
  };
  // Brute-force least squares.
  const slopeOf = (xs, ys) => { const n = xs.length, mx = xs.reduce((s, x) => s + x, 0) / n, my = ys.reduce((s, y) => s + y, 0) / n; let a = 0, b = 0; xs.forEach((x, i) => { a += (x - mx) * (ys[i] - my); b += (x - mx) ** 2; }); return a / b; };
  ok(M.RUNGS >= 21 && M.RATE_DECADES === 4 && M.RATE_TOP === 10 && M.RATE_DEPTH > M.ARM_DEPTH && M.RATE_DEPTH > M.JRAY_LEVELS, 'rung 20 is followed by rung 21; four decades from 10 × rung 16\'s circle, rays traced deeper than rungs 16 / 17');
  const deg = (a) => (a * 180 / Math.PI).toPrecision(3) + '°';
  for (const c of M.COPY_LIST) for (const fk of M.FORK_LIST) {
    const tag = `rung 20 copy ${c.k}/${c.n}, the 1/${fk.n} bulb's fork`, R = M.wiggleRate(c, fk), W = M.wiggle(c, fk);
    ok(!!R, `${tag}: worked out (every ray reaches inside the smallest circle, divided by |ρ|)`);
    if (!R) continue;
    const P = R.point, D = R.decades;
    ok(R.W === W && P === W.point && R.size === W.size && R.turn === W.turn && near(R.top, 10 * W.r0, 1e-20), `${tag}: rung 19's fork and ρ; the biggest circle is 0.1 × the copy's size`);
    ok(D.length === 5 && D.every((q, d) => q.d === d && near(q.r, R.top * Math.pow(10, -d), R.top * 1e-12)), `${tag}: circles 1, 1/10, 1/100, 1/1000, 1/10000 of the biggest`);
    // The rays are the copy's fork's (rung 15's tuned angles), traced to RATE_DEPTH, and land on c.
    ok(R.mrays.length === R.X.count && R.jrays.length === R.X.count && R.mrays.concat(R.jrays).every((ry) => dist(ry[ry.length - 1], P) < D[4].r / R.size), `${tag}: all ${2 * R.X.count} rays (parameter and dynamic) end inside the smallest circle / |ρ|`);
    // Cuts and gaps = brute force, at every decade.
    D.forEach((q) => {
      const cut = (rays, r) => rays.map((ry) => bruteCut(ry, P, r)), r2 = q.r / R.size;
      const mc = cut(R.mrays, q.r), mc2 = cut(R.mrays, r2), jc = cut(R.jrays, q.r), jc2 = cut(R.jrays, r2);
      ok(mc.every((a, i) => a === q.mcuts[i]) && mc2.every((a, i) => a === q.mcuts2[i]) && jc.every((a, i) => a === q.jcuts[i]) && jc2.every((a, i) => a === q.jcuts2[i]) &&
        near(q.mgap, bruteGap(mc2, mc, R.turn), 1e-15) && near(q.jgap, bruteGap(jc2, jc, R.turn), 1e-15), `${tag}, decade ${q.d}: cuts and gaps = brute force (Julia ${deg(q.jgap)}, Mandelbrot ${deg(q.mgap)})`);
    });
    ok(D.every((q) => q.mgap > q.jgap), `${tag}: the Mandelbrot gap is the bigger at every decade (the wiggle)`);
    // The slopes = brute-force least squares of log10(gap) against log10(r).
    const xs = D.map((q) => Math.log10(q.r)), sj = slopeOf(xs, D.map((q) => Math.log10(q.jgap))), sm = slopeOf(xs, D.map((q) => Math.log10(q.mgap)));
    ok(near(R.jslope, sj, 1e-12) && near(R.mslope, sm, 1e-12), `${tag}: slopes = brute-force least squares (Julia ${sj.toFixed(3)}, Mandelbrot ${sm.toFixed(3)})`);
    ok(Math.abs(R.jslope - 1) < 0.05, `${tag}: the Julia slope is 1 within 0.05 (${R.jslope.toFixed(3)}): 10× smaller circle, 10× smaller gap`);
    ok(R.mslope < R.jslope - 0.08 && R.mslope > 0.8 && R.mslope < 0.92, `${tag}: the Mandelbrot slope ${R.mslope.toFixed(3)} is below the Julia slope ${R.jslope.toFixed(3)}`);
    ok(R.about === Math.round(Math.pow(10, R.mslope)) && R.about >= 7 && R.about <= 8, `${tag}: about ${R.about}× per decade (10^${R.mslope.toFixed(3)})`);
    // Not a clean number: decade by decade the ratio creeps up, and gap / r climbs (Julia's stays flat).
    ok(R.mratios.length === 4 && R.mratios[3] > R.mratios[0] && R.mratios.every((x) => x > 5.5 && x < 10), `${tag}: the Mandelbrot ratio per decade creeps up: ${R.mratios.map((x) => x.toFixed(1)).join(', ')}`);
    ok(R.mperR[4] > 2.5 && R.mperR.every((x, i) => !i || x > R.mperR[i - 1] * 0.97) && R.jperR.every((x) => x > 0.6 && x < 1.6), `${tag}: gap / r climbs for the Mandelbrot set (${R.mperR.map((x) => x.toFixed(2)).join(', ')}), stays flat for the Julia set (${R.jperR.map((x) => x.toFixed(2)).join(', ')})`);
    ok(R.choices.map((q) => q.id).join() === 'two,less,ten,hundred' && R.choices.find((q) => q.id === 'less').v === R.about && R.choices.every((q, i) => !i || q.v > R.choices[i - 1].v), `${tag}: guesses 2×, about ${R.about}×, 10×, 100×`);
    // The plot: every point and both fitted lines inside its box, at 360 and 1280 px; height from the width, never stretched.
    for (const w of [360, 1280]) {
      const G = M.ratePlot(R, w), [x0, y0, x1, y1] = G.box, inBox = (p) => p[0] >= x0 - 1e-9 && p[0] <= x1 + 1e-9 && p[1] >= y0 - 1e-9 && p[1] <= y1 + 1e-9;
      ok(G.w === w && G.h >= 200 && G.h <= 340 && x0 > 40 && x1 < w && y0 > 0 && y1 < G.h - 30 && [G.j, G.m].every((s) => s.pts.length === 5 && s.pts.every(inBox) && s.line.every(inBox)) &&
        G.yticks.length >= 2 && G.yticks.every((t) => t.y >= y0 - 1e-9 && t.y <= y1 + 1e-9) && G.xticks.length === 5 && G.xticks[0].x === x0 && G.xticks[4].x === x1, `${tag}: the plot frames at ${w} px (${w}×${G.h}, 10^${G.lo}°..10^${G.hi}°)`);
      // Its lines are the fits: the Julia line drops one power of ten per decade (within 0.05).
      const per = (s) => (s.line[1][1] - s.line[0][1]) / (y1 - y0) * (G.hi - G.lo) / 4;
      ok(near(per(G.j), R.jslope, 1e-9) && near(per(G.m), R.mslope, 1e-9), `${tag}: the plotted lines fall at the fitted slopes (${w} px)`);
    }
    // The views: each decade's circle round c, framed at 360 and 1280 px, under MAX_ZOOM; the decade reads back.
    for (let d = 0; d <= 4; d++) {
      const v = M.rateView(c, fk, d), r = D[d].r;
      // within 1e-12 of R.top, not ===: rateView reads REACH_HOME (step 45), whose numbers another engine's Math may round one ulp apart
      ok(Math.abs(v.x - P[0]) <= 1e-12 * R.top && Math.abs(v.y - P[1]) <= 1e-12 * R.top && !v.j && v.z < M.MAX_ZOOM && M.rateDecade(v, c, fk) === d, `${tag}, decade ${d}: on c at zoom ${v.z.toExponential(2)} (under MAX_ZOOM), the decade reads back`);
      for (const [Wd, H] of [[360, 450], [1280, 760]]) {
        const u = M.unitsPerPx(v, Wd, H), Q = M.complexToPx(v, P[0], P[1], Wd, H), Rr = r / u;
        ok(Math.abs(Q.px - Wd / 2) < 1 && Math.abs(Q.py - H / 2) < 1 && Rr > 60 && Q.px - Rr - 20 > 0 && Q.px + Rr + 20 < Wd && Q.py - Rr - 20 > 0 && Q.py + Rr + 20 < H, `${tag}, decade ${d}: frames its circle (${Wd}×${H}, circle ${Rr.toFixed(0)} px)`);
      }
    }
    const v1 = M.rateView(c, fk, 1);
    ok(M.rateDecade(M.normalize({ x: v1.x + 0.05 * D[1].r, y: v1.y, z: v1.z }), c, fk) === -1 && M.rateDecade(M.normalize({ x: v1.x, y: v1.y, z: v1.z * 1.1 }), c, fk) === -1 && M.rateDecade(M.normalize({ x: v1.x, y: v1.y, z: v1.z, j: 1, cx: P[0], cy: P[1] }), c, fk) === -1, `${tag}: panned, pinched or a Julia set is no decade`);
  }
  for (const bad of [[{ k: 1, n: 7 }, { k: 1, n: 3 }], [{ k: 3, n: 7 }, { k: 1, n: 5 }], [null, { k: 1, n: 3 }], [{ k: 3, n: 7 }, null]])
    ok(M.wiggleRate(bad[0], bad[1]) === null && M.rateView(bad[0], bad[1], 0) === null && M.rateDecade(M.HOME, bad[0], bad[1]) === -1 && M.ratePlot(null, 360) === null, 'forks not offered are refused by rung 20: ' + JSON.stringify(bad));
  ok(M.rateView({ k: 3, n: 7 }, { k: 1, n: 3 }, 5) === null && M.rateView({ k: 3, n: 7 }, { k: 1, n: 3 }, -1) === null && M.rateView({ k: 3, n: 7 }, { k: 1, n: 3 }, 0.5) === null, 'only decades 0..4');
  // URL: md=20&mc=&mt= round-trips beside the rule state, a Julia view and rungs 6..19; the decade is the view's zoom.
  const rv = M.rateView({ k: 1, n: 9 }, { k: 1, n: 4 }, 3), jv = M.normalize({ x: 0.1, y: -0.2, z: 4, j: 1, cx: -0.8, cy: 0.156 });
  const own = (v, md, tuned) => M.ownQuery(v, md, [1, 2, 1, 3], { p: 1, q: 3, b: 2 }, { p: 1, q: 2, b: 3 }, { p: 1, q: 4 }, { p: 2, q: 5 }, { k: 5, n: 12 }, { k: 1, n: 5 }, { k: 1, n: 9 }, tuned);
  const url = M.mergeSearch('?f=t&n=6&ta=30&d=2', M.KEYS, own(rv, 20, { k: 1, n: 4 })), q = M.parseQuery(url), back = M.parseState(url);
  ok(M.parseLadder(url) === 20 && q.mc === '1.9' && q.mt === '1.4' && ['mf', 'mb', 'mj', 'mr', 'mw', 'ma', 'mp'].every((kk) => !(kk in q)) && !back.j && back.z === rv.z && M.rateDecade(back, { k: 1, n: 9 }, { k: 1, n: 4 }) === 3 && R.parseState(url).f === 't' && R.parseState(url).d === 2, 'md=20&mc=1.9&mt=1.4 at decade 3 round-trips beside the rule state: ' + url);
  const jurl = M.mergeSearch(url, M.KEYS, own(jv, 20, { k: 1, n: 4 })), jback = M.parseState(jurl);
  ok(M.parseLadder(jurl) === 20 && M.parseQuery(jurl).mc === '1.9' && jback.j === 1 && jback.cx === -0.8 && jback.cy === 0.156 && R.parseState(jurl).f === 't' && JSON.stringify(M.viewFor(jurl)) === JSON.stringify(jback), 'md=20 beside a Julia view: the Julia view is kept and wins: ' + jurl);
  ok(JSON.stringify(M.viewFor(url)) === JSON.stringify(back) && JSON.stringify(M.viewFor('?md=20&mc=3.7')) === JSON.stringify(M.rateView({ k: 3, n: 7 }, M.FORK_START, 0)) && JSON.stringify(M.viewFor('?md=20')) === JSON.stringify(M.HOME), 'the view a md=20 URL names wins; a bare ?md=20&mc=3.7 opens the Mandelbrot set at its 1/3 fork, decade 0; ?md=20 alone names no copy');
  ok(own(rv, 20, { k: 1, n: 6 }).indexOf('mt') < 0 && own(rv, 20, { k: 1, n: 2 }).indexOf('mt=1.2') > 0, 'md=20 writes only forks to mt');
  const url2 = M.mergeSearch(url, R.KEYS, R.serializeState(R.parseState('?f=s&n=3&d=1')));
  ok(M.parseLadder(url2) === 20 && M.parseQuery(url2).mc === '1.9' && R.parseState(url2).d === 1, 'the rule exhibit rewriting its keys keeps md=20 and mc: ' + url2);
  for (const [md, key, val] of [[19, 'mt', '1.4'], [18, 'mt', '1.4'], [17, 'mt', '1.4'], [16, 'mt', '1.4'], [15, 'mt', '1.4'], [14, 'mt', '1.6'], [13, 'mt', '2.7'], [12, 'mp', '1.5'], [11, 'ma', '5.12'], [10, 'mw', '2.5'], [9, 'mr', '1.4'], [8, 'mj', '1.2.1.3'], [7, 'mb', '1.3.1.2'], [6, 'mf', '1.2.1.3']]) {
    const u2 = M.mergeSearch(url, M.KEYS, own(md === 8 || md === 9 ? M.rayView({ p: 1, q: 3 }) : M.HOME, md, md === 13 ? { k: 2, n: 7 } : md === 14 ? { k: 1, n: 6 } : md >= 15 ? { k: 1, n: 4 } : null)), q2 = M.parseQuery(u2);
    ok(M.parseLadder(u2) === md && q2[key] === val && (md >= 13 || (!('mc' in q2) && !('mt' in q2))) && R.parseState(u2).f === 't', `switching to rung ${md} from rung 20 leaves ${key}=${val}: ${u2}`);
    const b2 = M.mergeSearch(u2, M.KEYS, own(rv, 20, { k: 1, n: 4 })), q3 = M.parseQuery(b2);
    ok(M.parseLadder(b2) === 20 && q3.mc === '1.9' && q3.mt === '1.4' && M.rateDecade(M.parseState(b2), { k: 1, n: 9 }, { k: 1, n: 4 }) === 3 && (md >= 13 || !(key in q3)), `and back to rung 20: ${b2}`);
  }
  const closed = M.mergeSearch(url, M.KEYS, own(M.HOME, 0, null));
  ok(M.parseLadder(closed) === 0 && !('mc' in M.parseQuery(closed)) && !('mt' in M.parseQuery(closed)) && R.parseState(closed).f === 't', 'closing the ladder drops md, mc and mt, keeps the rule state: ' + closed);
  ok(M.parseLadder('?md=20') === 20, 'md=20 opens rung 20');
  for (const bad of ['?md=40', '?md=020', '?md=20.0', '?md=2 0', '?md=twenty', '?md=-20', '?md=201', '?md=99'])
    ok(M.parseLadder(bad) === 0, 'bad md falls back to closed: ' + bad);
  ok(!M.KEYS.some((kk) => R.KEYS.includes(kk)) && M.KEYS.length === 16, 'rung 20 adds no URL key (mc / mt + the view reused, the decade is its zoom); no key shared with rule.js');
}

// --- the explorer's ladder, rung 21: the wiggle's log (rung 20's climb predicted from dρ/dc) ---
{
  const cmul = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
  const cdiv = (a, b) => { const q = b[0] * b[0] + b[1] * b[1]; return [(a[0] * b[0] + a[1] * b[1]) / q, (a[1] * b[0] - a[0] * b[1]) / q]; };
  // Brute force: the loop point of c (Newton on f^d(w) = w, from a nearby start) and its multiplier (f^d)'(w).
  const rhoAt = (c, w0, d) => {
    let w = w0.slice();
    for (let it = 0; it < 60; it++) {
      let u = w, du = [1, 0];
      for (let i = 0; i < d; i++) { du = cmul([2 * u[0], 2 * u[1]], du); u = cmul(u, u); u = [u[0] + c[0], u[1] + c[1]]; }
      const s = cdiv([u[0] - w[0], u[1] - w[1]], [du[0] - 1, du[1]]);
      w = [w[0] - s[0], w[1] - s[1]];
      if (Math.hypot(s[0], s[1]) < 1e-17) break;
    }
    let u = w, r = [1, 0];
    for (let i = 0; i < d; i++) { r = cmul(r, [2 * u[0], 2 * u[1]]); u = cmul(u, u); u = [u[0] + c[0], u[1] + c[1]]; }
    return { w, rho: r };
  };
  const slopeOf = (xs, ys) => { const n = xs.length, mx = xs.reduce((s, x) => s + x, 0) / n, my = ys.reduce((s, y) => s + y, 0) / n; let a = 0, b = 0; xs.forEach((x, i) => { a += (x - mx) * (ys[i] - my); b += (x - mx) ** 2; }); return a / b; };
  ok(M.RUNGS >= 22, 'rung 21 is followed by rung 22');
  const ratios = [], sketch = [];
  for (const c of M.COPY_LIST) {
    const C = M.logChoices(c);
    ok(!!C && C.forks.length === M.FORK_LIST.length && C.ids.join() === M.FORK_LIST.map(M.copyKey).join() + ',same', `rung 21 copy ${c.k}/${c.n}: the guess offers its forks and "the same"`);
    for (const fk of M.FORK_LIST) {
      const tag = `rung 21 copy ${c.k}/${c.n}, the 1/${fk.n} bulb's fork`, L = M.wiggleLog(c, fk), Rr = M.wiggleRate(c, fk), W = M.wiggle(c, fk);
      ok(!!L, `${tag}: worked out`);
      if (!L) continue;
      const P = L.point, d = L.X.loop;
      ok(L.R === Rr && P === Rr.point && L.rho[0] === W.rho[0] && L.rho[1] === W.rho[1], `${tag}: rung 20's circles, rung 19's ρ`);
      // dρ/dc by brute force: central differences, the loop point moved (Newton at c ± h), along x and along y.
      const h = 1e-6, w0 = M.tanLei(P, L.X.hops, d).w;
      const fd = (e) => { const p = rhoAt([P[0] + e[0], P[1] + e[1]], w0, d).rho, m = rhoAt([P[0] - e[0], P[1] - e[1]], w0, d).rho; return [(p[0] - m[0]) / (2 * h), (p[1] - m[1]) / (2 * h)]; };
      const dx = fd([h, 0]), dy = fd([0, h]), dyi = [dy[1], -dy[0]];  // d/dy = i · dρ/dc, so −i · d/dy is dρ/dc again
      const mag = Math.hypot(L.drho[0], L.drho[1]), err = (a) => Math.hypot(a[0] - L.drho[0], a[1] - L.drho[1]) / mag;
      ok(err(dx) < 1e-5 && err(dyi) < 1e-5 && near(rhoAt(P, w0, d).rho[0], L.rho[0], 1e-9 * Math.hypot(...L.rho)), `${tag}: dρ/dc = ${L.drho[0].toFixed(2)} ${L.drho[1] < 0 ? '−' : '+'} ${Math.abs(L.drho[1]).toFixed(2)}i = brute force along x (${err(dx).toExponential(1)}) and along y (${err(dyi).toExponential(1)})`);
      ok(near(L.drift, mag / Math.hypot(...L.rho), 1e-9 * L.drift) && L.drift > 10, `${tag}: |ρ′/ρ| = ${L.drift.toFixed(1)}`);
      // The prediction by brute force, from the brute-force dρ/dc: per decade, the worst over the cuts of
      // |Im(q e^{iφ}) − Im(q e^{i(φ − arg ρ)}) / |ρ||, averaged; times log 10 / log|ρ|; over the first circle's gap / r.
      const q = cdiv(dx, L.rho), im = (a) => cmul(q, [Math.cos(a), Math.sin(a)])[1], D = Rr.decades;
      const B = D.map((Dd) => Math.max(...Dd.mcuts.map((a) => Math.abs(im(a) - im(a - Rr.turn) / Rr.size)))).reduce((s, x) => s + x, 0) / D.length;
      const b = Math.LN10 / Math.log(Rr.size) * B, first = D[0].mgap / D[0].r;
      ok(near(L.b, b, 1e-4 * b) && near(L.predicted, b / first, 1e-4 * b / first) && L.line.every((y, i) => near(y, 1 + i * b / first, 1e-4 * (1 + i))), `${tag}: the predicted climb = brute force: gap / r up ${(b / first).toFixed(3)} per decade (×${(Math.LN10 / Math.log(Rr.size)).toFixed(2)} loops a decade)`);
      // The measured climb is rung 20's: least squares of gap / r against the decade.
      const meas = slopeOf(D.map((Dd) => Dd.d), D.map((Dd) => Dd.mgap / Dd.r));
      ok(near(L.measured, meas, 1e-9 * meas) && L.climb === Rr.climb && near(L.climb, meas / first, 1e-9), `${tag}: the measured climb is rung 20's: ${L.climb.toFixed(3)} per decade`);
      // The agreement bound: predicted within 1.2× of measured, every copy × fork.
      ok(near(L.ratio, L.climb / L.predicted, 1e-12) && L.ratio > 1 / 1.2 && L.ratio < 1.2, `${tag}: measured / predicted = ${L.ratio.toFixed(2)}, within 1.2× (predicted ${L.predicted.toFixed(3)}, measured ${L.climb.toFixed(3)})`);
      ratios.push(L.ratio);
      // The bare sketch (drift × loops, |ρ′/ρ| · log 10 / log|ρ|, without comparing the right two cuts) is not the climb.
      sketch.push(meas / (L.drift * Math.LN10 / Math.log(Rr.size)));
    }
    // The guess: the fork with the biggest predicted climb is also the one with the biggest measured climb.
    const byP = C.forks.reduce((a, L) => (L.predicted > a.predicted ? L : a)), byM = C.forks.reduce((a, L) => (L.climb > a.climb ? L : a));
    ok(C.right === M.copyKey(byP.f) && byP === byM && C.right === '1.4', `rung 21 copy ${c.k}/${c.n}: the 1/4 fork's gap / r climbs fastest, predicted and measured (${C.forks.map((L) => L.predicted.toFixed(2) + '/' + L.climb.toFixed(2)).join(', ')})`);
  }
  ok(ratios.length === 12 && Math.min(...ratios) > 0.85 && Math.max(...ratios) < 1.16, `over all 12 copy × fork, measured / predicted is ${Math.min(...ratios).toFixed(2)}..${Math.max(...ratios).toFixed(2)}`);
  ok(Math.max(...sketch) > 1.5 && Math.min(...sketch) > 1, `the bare sketch (drift × loops) undershoots: measured / sketch ${Math.min(...sketch).toFixed(2)}..${Math.max(...sketch).toFixed(2)}`);
  for (const bad of [[{ k: 1, n: 7 }, { k: 1, n: 3 }], [{ k: 3, n: 7 }, { k: 1, n: 5 }], [null, { k: 1, n: 3 }], [{ k: 3, n: 7 }, null]])
    ok(M.wiggleLog(bad[0], bad[1]) === null, 'forks not offered are refused by rung 21: ' + JSON.stringify(bad));
  ok(M.logChoices({ k: 1, n: 7 }) === null && M.logChoices(null) === null, 'copies not offered get no guess');
  // URL: md=21&mc=&mt= round-trips beside the rule state, a Julia view and rungs 6..20; the decade is the view's zoom.
  const rv = M.rateView({ k: 1, n: 5 }, { k: 1, n: 2 }, 2), jv = M.normalize({ x: 0.1, y: -0.2, z: 4, j: 1, cx: -0.8, cy: 0.156 });
  const own = (v, md, tuned) => M.ownQuery(v, md, [1, 2, 1, 3], { p: 1, q: 3, b: 2 }, { p: 1, q: 2, b: 3 }, { p: 1, q: 4 }, { p: 2, q: 5 }, { k: 5, n: 12 }, { k: 1, n: 5 }, { k: 1, n: 5 }, tuned);
  const url = M.mergeSearch('?f=k&n=4&ta=30&d=1', M.KEYS, own(rv, 21, { k: 1, n: 2 })), q = M.parseQuery(url), back = M.parseState(url);
  ok(M.parseLadder(url) === 21 && q.mc === '1.5' && q.mt === '1.2' && ['mf', 'mb', 'mj', 'mr', 'mw', 'ma', 'mp'].every((kk) => !(kk in q)) && !back.j && back.z === rv.z && M.rateDecade(back, { k: 1, n: 5 }, { k: 1, n: 2 }) === 2 && R.parseState(url).f === 'k' && R.parseState(url).d === 1, 'md=21&mc=1.5&mt=1.2 at decade 2 round-trips beside the rule state: ' + url);
  const jurl = M.mergeSearch(url, M.KEYS, own(jv, 21, { k: 1, n: 2 })), jback = M.parseState(jurl);
  ok(M.parseLadder(jurl) === 21 && M.parseQuery(jurl).mc === '1.5' && jback.j === 1 && jback.cx === -0.8 && R.parseState(jurl).f === 'k' && JSON.stringify(M.viewFor(jurl)) === JSON.stringify(jback), 'md=21 beside a Julia view: the Julia view is kept and wins: ' + jurl);
  ok(JSON.stringify(M.viewFor(url)) === JSON.stringify(back) && JSON.stringify(M.viewFor('?md=21&mc=3.7')) === JSON.stringify(M.rateView({ k: 3, n: 7 }, M.FORK_START, 0)) && JSON.stringify(M.viewFor('?md=21')) === JSON.stringify(M.HOME), 'the view a md=21 URL names wins; a bare ?md=21&mc=3.7 opens the Mandelbrot set at its 1/3 fork, decade 0; ?md=21 alone names no copy');
  ok(own(rv, 21, { k: 1, n: 6 }).indexOf('mt') < 0 && own(rv, 21, { k: 1, n: 4 }).indexOf('mt=1.4') > 0, 'md=21 writes only forks to mt');
  const url2 = M.mergeSearch(url, R.KEYS, R.serializeState(R.parseState('?f=s&n=3&d=2')));
  ok(M.parseLadder(url2) === 21 && M.parseQuery(url2).mc === '1.5' && R.parseState(url2).d === 2, 'the rule exhibit rewriting its keys keeps md=21 and mc: ' + url2);
  for (const [md, key, val] of [[20, 'mt', '1.4'], [19, 'mt', '1.4'], [18, 'mt', '1.4'], [17, 'mt', '1.4'], [16, 'mt', '1.4'], [15, 'mt', '1.4'], [14, 'mt', '1.6'], [13, 'mt', '2.7'], [12, 'mp', '1.5'], [11, 'ma', '5.12'], [10, 'mw', '2.5'], [9, 'mr', '1.4'], [8, 'mj', '1.2.1.3'], [7, 'mb', '1.3.1.2'], [6, 'mf', '1.2.1.3']]) {
    const u2 = M.mergeSearch(url, M.KEYS, own(md === 8 || md === 9 ? M.rayView({ p: 1, q: 3 }) : M.HOME, md, md === 13 ? { k: 2, n: 7 } : md === 14 ? { k: 1, n: 6 } : md >= 15 ? { k: 1, n: 4 } : null)), q2 = M.parseQuery(u2);
    ok(M.parseLadder(u2) === md && q2[key] === val && (md >= 13 || (!('mc' in q2) && !('mt' in q2))) && R.parseState(u2).f === 'k', `switching to rung ${md} from rung 21 leaves ${key}=${val}: ${u2}`);
    const b2 = M.mergeSearch(u2, M.KEYS, own(rv, 21, { k: 1, n: 2 })), q3 = M.parseQuery(b2);
    ok(M.parseLadder(b2) === 21 && q3.mc === '1.5' && q3.mt === '1.2' && M.rateDecade(M.parseState(b2), { k: 1, n: 5 }, { k: 1, n: 2 }) === 2 && (md >= 13 || !(key in q3)), `and back to rung 21: ${b2}`);
  }
  const closed = M.mergeSearch(url, M.KEYS, own(M.HOME, 0, null));
  ok(M.parseLadder(closed) === 0 && !('mc' in M.parseQuery(closed)) && !('mt' in M.parseQuery(closed)) && R.parseState(closed).f === 'k', 'closing the ladder drops md, mc and mt, keeps the rule state: ' + closed);
  ok(M.parseLadder('?md=21') === 21, 'md=21 opens rung 21');
  for (const bad of ['?md=40', '?md=021', '?md=21.0', '?md=2 1', '?md=twentyone', '?md=-21', '?md=211', '?md=99'])
    ok(M.parseLadder(bad) === 0, 'bad md falls back to closed: ' + bad);
  ok(!M.KEYS.some((kk) => R.KEYS.includes(kk)) && M.KEYS.length === 16, 'rung 21 adds no URL key (mc / mt + the view reused); no key shared with rule.js');
}

// --- the explorer's ladder, rung 22: the wiggle's start (the whole Mandelbrot gap predicted, not just its climb) ---
{
  const cmul = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
  const cdiv = (a, b) => { const q = b[0] * b[0] + b[1] * b[1]; return [(a[0] * b[0] + a[1] * b[1]) / q, (a[1] * b[0] - a[0] * b[1]) / q]; };
  const add = (a, b) => [a[0] + b[0], a[1] + b[1]], sub = (a, b) => [a[0] - b[0], a[1] - b[1]], sc = (a, s) => [a[0] * s, a[1] * s];
  const cexp = (a) => sc([Math.cos(a[1]), Math.sin(a[1])], Math.exp(a[0]));
  const f = (z, c) => add(cmul(z, z), c), fn = (z, c, n) => { for (let i = 0; i < n; i++) z = f(z, c); return z; };
  const rel = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) / Math.hypot(b[0], b[1]);
  // Brute force: the loop point of c (Newton on f^d(w) = w, derivative by finite differences: no chain rule used).
  const loopPt = (c, w0, d) => {
    let w = w0.slice();
    for (let it = 0; it < 60; it++) {
      const e = 1e-7, g = sub(fn(w, c, d), w), gp = sub(sub(fn([w[0] + e, w[1]], c, d), [w[0] + e, w[1]]), g), s = cdiv(g, sc(gp, 1 / e));
      w = sub(w, s);
      if (Math.hypot(s[0], s[1]) < 1e-16) break;
    }
    return w;
  };
  // Second derivative of a holomorphic g at x by second differences along x and along y (d²/dy² = −d²/dx²).
  const second = (g, x, h) => {
    const g0 = g(x), gx = sc(add(sub(g([x[0] + h, x[1]]), sc(g0, 2)), g([x[0] - h, x[1]])), 1 / (h * h)), gy = sc(add(sub(g([x[0], x[1] + h]), sc(g0, 2)), g([x[0], x[1] - h])), -1 / (h * h));
    return [gx, gy];
  };
  // Our own cut finder and gap (not rung 16's rayCut / rung 19's cutGap).
  const cutAt = (ray, P, r) => { let a = null; for (let i = 1; i < ray.length; i++) { const d0 = Math.hypot(ray[i - 1][0] - P[0], ray[i - 1][1] - P[1]), d1 = Math.hypot(ray[i][0] - P[0], ray[i][1] - P[1]); if (d0 >= r && d1 < r) { const t = (d0 - r) / (d0 - d1); a = Math.atan2(ray[i - 1][1] + t * (ray[i][1] - ray[i - 1][1]) - P[1], ray[i - 1][0] + t * (ray[i][0] - ray[i - 1][0]) - P[0]); } } return a; };
  const gapOf = (a, b, t) => Math.max(...a.map((x) => Math.min(...b.map((y) => Math.abs(Math.atan2(Math.sin(x + t - y), Math.cos(x + t - y)))))));
  ok(M.RUNGS >= 22 && M.START_STAGES.join() === 'julia,climb,drift,bend', 'rung 22 is followed by rung 23; the prediction is built in four stages');
  const firsts = [], rests = [];
  for (const c of M.COPY_LIST) for (const fk of M.FORK_LIST) {
    const tag = `rung 22 copy ${c.k}/${c.n}, the 1/${fk.n} bulb's fork`, G = M.wiggleStart(c, fk), Rr = M.wiggleRate(c, fk);
    ok(!!G, `${tag}: worked out`);
    if (!G) continue;
    const P = G.point, X = G.X, d = X.loop, T = M.tanLei(P, X.hops, d), L = T.L, size = X.C.L.size;
    ok(G.R === Rr && G.circles.length === 5 && G.circles.every((C, i) => C.r === Rr.decades[i].r && C.mgap === Rr.decades[i].mgap && C.jgap === Rr.decades[i].jgap), `${tag}: rung 20's five circles and measured gaps`);
    // α₂ = ½ d²/dc² (z_L − w): second differences, the loop point moved by Newton, along x and along y.
    const h2 = 1e-3 * size, gz = (cc) => sub(fn([0, 0], cc, L), loopPt(cc, T.w, d)), [ax, ay] = second(gz, P, h2);
    ok(rel(sc(ax, 0.5), G.B.alpha2) < 2e-3 && rel(sc(ay, 0.5), G.B.alpha2) < 2e-3, `${tag}: α₂ = brute force along x (${rel(sc(ax, 0.5), G.B.alpha2).toExponential(1)}) and along y (${rel(sc(ay, 0.5), G.B.alpha2).toExponential(1)}), |α₂/α| = ${Math.hypot(...G.a2a).toFixed(0)}`);
    // β₂ = ½ (f^{L−1})″(c) in z: second differences along x and along y.
    const [bx, by] = second((z) => fn(z, P, L - 1), P, h2);
    ok(rel(sc(bx, 0.5), G.B.beta2) < 2e-3 && rel(sc(by, 0.5), G.B.beta2) < 2e-3, `${tag}: β₂ = brute force along x (${rel(sc(bx, 0.5), G.B.beta2).toExponential(1)}) and along y (${rel(sc(by, 0.5), G.B.beta2).toExponential(1)})`);
    // D = d/dc log ζ where the ray first comes inside the biggest circle: the ray point retraced at c ± h (Newton on the same Böttcher target,
    // derivative by finite differences), ζ = f^{L−1}(z) − w(c) (Newton loop point), central differences along x and y.
    const j = G.R.jrays[0].findIndex((z) => Math.hypot(z[0] - P[0], z[1] - P[1]) < G.circles[0].r), z0 = G.R.jrays[0][j], n = Math.ceil(j / 8), target = fn(z0, P, n);
    const zeta = (cc) => {
      let z = z0.slice();
      for (let it = 0; it < 40; it++) { const e = 1e-9, g = sub(fn(z, cc, n), target), gp = sc(sub(fn([z[0] + e, z[1]], cc, n), fn(z, cc, n)), 1 / e), s = cdiv(g, gp); z = sub(z, s); if (Math.hypot(s[0], s[1]) < 1e-16) break; }
      return sub(fn(z, cc, L - 1), loopPt(cc, T.w, d));
    };
    const hD = 1e-6 * size, z00 = zeta(P), Dx = cdiv(sc(sub(zeta([P[0] + hD, P[1]]), zeta([P[0] - hD, P[1]])), 1 / (2 * hD)), z00), Dy = cdiv(sc(sub(zeta([P[0], P[1] + hD]), zeta([P[0], P[1] - hD])), 1 / (2 * hD)), z00), Dyi = [Dy[1], -Dy[0]];
    const Dm = M.rayDriftAt(P, z0, j / 8, L, G.B.wp, T.w).D;
    ok(rel(Dx, Dm) < 1e-3 && rel(Dyi, Dm) < 1e-3, `${tag}: D = d/dc log ζ ${j / 8} levels down = brute force along x (${rel(Dx, Dm).toExponential(1)}) and along y (${rel(Dyi, Dm).toExponential(1)}), |D| = ${Math.hypot(...Dm).toFixed(0)}`);
    // D climbs by −ρ′/ρ (rung 21's q) per trip round the loop: the drift's climb, on top of a constant part D₀.
    ok(rel(sc(G.dslope, -1), G.q) < 0.05, `${tag}: D climbs −q per trip (within ${(100 * rel(sc(G.dslope, -1), G.q)).toFixed(1)}%), D₀ = ${G.d0[0].toFixed(0)} ${G.d0[1] < 0 ? '−' : '+'} ${Math.abs(G.d0[1]).toFixed(0)}i`);
    // The prediction by brute force: our own predicted rays (brute-force α₂, β₂; D at each point), our own cuts and gaps.
    const lam = cdiv(T.beta, T.alpha), a2a = cdiv(sc(ax, 0.5), T.alpha), b2b = cdiv(sc(bx, 0.5), T.beta);
    const prays = G.R.jrays.map((ry) => { const out = []; let seen = false; for (let k = 0; k < ry.length; k++) { const eta = sub(ry[k], P), le = cmul(lam, eta); if (!k) { out.push(add(P, le)); continue; } let D = M.rayDriftAt(P, ry[k], k / 8, L, G.B.wp, T.w).D; if (!isFinite(D[0]) || !isFinite(D[1])) { if (seen) break; D = [0, 0]; } else seen = true; out.push(add(P, cmul(le, cexp(add(cmul(sub(D, a2a), le), cmul(b2b, eta)))))); } return out; });
    const pg = G.circles.map((C) => { const a = prays.map((ry) => cutAt(ry, P, C.r / Rr.size)), b = prays.map((ry) => cutAt(ry, P, C.r)); return gapOf(a, b, Rr.turn); });
    ok(pg.every((g, i) => Math.abs(g - G.circles[i].pgap) < 1e-3 * g), `${tag}: the predicted gaps = brute force: ${pg.map((g) => (g * 180 / Math.PI).toFixed(3) + '°').join(', ')}`);
    // The agreement: the four smaller circles within 7%, the biggest within 1.4× (first order runs out there).
    const rs = G.circles.map((C) => C.mgap / C.pgap);
    ok(rs.every((x, i) => Math.abs(x - G.circles[i].ratio) < 1e-12) && G.first === rs[0] && rs.slice(1).every((x) => x > 0.93 && x < 1.07), `${tag}: measured / predicted on r/10..r/10⁴ = ${rs.slice(1).map((x) => x.toFixed(3)).join(', ')} (within 7%)`);
    ok(rs[0] > 0.95 && rs[0] < 1.4, `${tag}: on the biggest circle measured / predicted = ${rs[0].toFixed(3)} (within 1.4×)`);
    firsts.push(rs[0]); rests.push(...rs.slice(1));
    // The stages: J_c through λ alone is far too small; + the climb alone overshoots; + D₀ and the bend come closer.
    const S = Object.fromEntries(G.stages.map((s) => [s.id, s.line])), m = G.mline, err = (line) => line.slice(1).reduce((s, y, i) => s + Math.abs(Math.log(y / m[i + 1])), 0);
    ok(S.julia[0] < 0.6 * m[0] && S.climb[0] > m[0] && err(S.bend) < err(S.drift) && err(S.bend) < err(S.climb) && err(S.bend) < err(S.julia) && G.pline.every((y, i) => y === S.bend[i]), `${tag}: on the biggest circle J_c through λ ${S.julia[0].toFixed(2)}, + climb ${S.climb[0].toFixed(2)}, + D₀ ${S.drift[0].toFixed(2)}, + bend ${S.bend[0].toFixed(2)}, measured ${m[0].toFixed(2)} (× the Julia gap / r)`);
    ok(Math.abs(m[0] - G.against) < 1e-12 && Math.abs(G.a.measured - m[0]) < 1e-12 && Math.abs(G.a.predicted - G.pline[0]) < 1e-12, `${tag}: a measured ${G.a.measured.toFixed(2)}, predicted ${G.a.predicted.toFixed(2)} (× the Julia gap / r)`);
    // The guess: the Mandelbrot gap on the biggest circle against the Julia gap there: a few times bigger.
    ok(G.against > 1.5 && G.against < 6 && G.choices.right === 'few' && G.choices.ids.join() === 'less,same,few,ten', `${tag}: the Mandelbrot gap is ${G.against.toFixed(2)}× the Julia gap on the biggest circle: "a few times"`);
  }
  ok(firsts.length === 12 && rests.length === 48, 'all 12 copy × fork predicted');
  ok(Math.min(...rests) > 0.93 && Math.max(...rests) < 1.07 && Math.min(...firsts) > 0.95 && Math.max(...firsts) < 1.4 && Math.max(...firsts) > 1.25, `over all 12: r/10..r/10⁴ measured / predicted ${Math.min(...rests).toFixed(2)}..${Math.max(...rests).toFixed(2)}; the biggest circle ${Math.min(...firsts).toFixed(2)}..${Math.max(...firsts).toFixed(2)} (the mismatch there reported, not hidden)`);
  ok(M.startChoices(0.5).right === 'less' && M.startChoices(1).right === 'same' && M.startChoices(3).right === 'few' && M.startChoices(12).right === 'ten', 'the guess buckets: < 0.7 smaller, 0.7..1.5 the same, 1.5..6 a few times, > 6 ten times or more');
  for (const bad of [[{ k: 1, n: 7 }, { k: 1, n: 3 }], [{ k: 3, n: 7 }, { k: 1, n: 5 }], [null, { k: 1, n: 3 }], [{ k: 3, n: 7 }, null]])
    ok(M.wiggleStart(bad[0], bad[1]) === null, 'forks not offered are refused by rung 22: ' + JSON.stringify(bad));
  // URL: md=22&mc=&mt= round-trips beside the rule state, a Julia view and rungs 6..21; the circle is the view's zoom.
  const rv = M.rateView({ k: 1, n: 5 }, { k: 1, n: 2 }, 3), jv = M.normalize({ x: 0.1, y: -0.2, z: 4, j: 1, cx: -0.8, cy: 0.156 });
  const own = (v, md, tuned) => M.ownQuery(v, md, [1, 2, 1, 3], { p: 1, q: 3, b: 2 }, { p: 1, q: 2, b: 3 }, { p: 1, q: 4 }, { p: 2, q: 5 }, { k: 5, n: 12 }, { k: 1, n: 5 }, { k: 1, n: 5 }, tuned);
  const url = M.mergeSearch('?f=k&n=4&ta=30&d=1', M.KEYS, own(rv, 22, { k: 1, n: 2 })), q = M.parseQuery(url), back = M.parseState(url);
  ok(M.parseLadder(url) === 22 && q.mc === '1.5' && q.mt === '1.2' && ['mf', 'mb', 'mj', 'mr', 'mw', 'ma', 'mp'].every((kk) => !(kk in q)) && !back.j && back.z === rv.z && M.rateDecade(back, { k: 1, n: 5 }, { k: 1, n: 2 }) === 3 && R.parseState(url).f === 'k' && R.parseState(url).d === 1, 'md=22&mc=1.5&mt=1.2 at circle 3 round-trips beside the rule state: ' + url);
  const jurl = M.mergeSearch(url, M.KEYS, own(jv, 22, { k: 1, n: 2 })), jback = M.parseState(jurl);
  ok(M.parseLadder(jurl) === 22 && M.parseQuery(jurl).mc === '1.5' && jback.j === 1 && jback.cx === -0.8 && R.parseState(jurl).f === 'k' && JSON.stringify(M.viewFor(jurl)) === JSON.stringify(jback), 'md=22 beside a Julia view: the Julia view is kept and wins: ' + jurl);
  ok(JSON.stringify(M.viewFor(url)) === JSON.stringify(back) && JSON.stringify(M.viewFor('?md=22&mc=3.7')) === JSON.stringify(M.rateView({ k: 3, n: 7 }, M.FORK_START, 0)) && JSON.stringify(M.viewFor('?md=22')) === JSON.stringify(M.HOME), 'the view a md=22 URL names wins; a bare ?md=22&mc=3.7 opens the Mandelbrot set at its 1/3 fork, the biggest circle; ?md=22 alone names no copy');
  ok(own(rv, 22, { k: 1, n: 6 }).indexOf('mt') < 0 && own(rv, 22, { k: 1, n: 4 }).indexOf('mt=1.4') > 0, 'md=22 writes only forks to mt');
  const url2 = M.mergeSearch(url, R.KEYS, R.serializeState(R.parseState('?f=s&n=3&d=2')));
  ok(M.parseLadder(url2) === 22 && M.parseQuery(url2).mc === '1.5' && R.parseState(url2).d === 2, 'the rule exhibit rewriting its keys keeps md=22 and mc: ' + url2);
  for (const [md, key, val] of [[21, 'mt', '1.4'], [20, 'mt', '1.4'], [19, 'mt', '1.4'], [18, 'mt', '1.4'], [17, 'mt', '1.4'], [16, 'mt', '1.4'], [15, 'mt', '1.4'], [14, 'mt', '1.6'], [13, 'mt', '2.7'], [12, 'mp', '1.5'], [11, 'ma', '5.12'], [10, 'mw', '2.5'], [9, 'mr', '1.4'], [8, 'mj', '1.2.1.3'], [7, 'mb', '1.3.1.2'], [6, 'mf', '1.2.1.3']]) {
    const u2 = M.mergeSearch(url, M.KEYS, own(md === 8 || md === 9 ? M.rayView({ p: 1, q: 3 }) : M.HOME, md, md === 13 ? { k: 2, n: 7 } : md === 14 ? { k: 1, n: 6 } : md >= 15 ? { k: 1, n: 4 } : null)), q2 = M.parseQuery(u2);
    ok(M.parseLadder(u2) === md && q2[key] === val && (md >= 13 || (!('mc' in q2) && !('mt' in q2))) && R.parseState(u2).f === 'k', `switching to rung ${md} from rung 22 leaves ${key}=${val}: ${u2}`);
    const b2 = M.mergeSearch(u2, M.KEYS, own(rv, 22, { k: 1, n: 2 })), q3 = M.parseQuery(b2);
    ok(M.parseLadder(b2) === 22 && q3.mc === '1.5' && q3.mt === '1.2' && M.rateDecade(M.parseState(b2), { k: 1, n: 5 }, { k: 1, n: 2 }) === 3 && (md >= 13 || !(key in q3)), `and back to rung 22: ${b2}`);
  }
  const closed = M.mergeSearch(url, M.KEYS, own(M.HOME, 0, null));
  ok(M.parseLadder(closed) === 0 && !('mc' in M.parseQuery(closed)) && !('mt' in M.parseQuery(closed)) && R.parseState(closed).f === 'k', 'closing the ladder drops md, mc and mt, keeps the rule state: ' + closed);
  ok(M.parseLadder('?md=22') === 22, 'md=22 opens rung 22');
  for (const bad of ['?md=40', '?md=022', '?md=22.0', '?md=2 2', '?md=twentytwo', '?md=-22', '?md=221', '?md=99'])
    ok(M.parseLadder(bad) === 0, 'bad md falls back to closed: ' + bad);
  ok(!M.KEYS.some((kk) => R.KEYS.includes(kk)) && M.KEYS.length === 16, 'rung 22 adds no URL key (mc / mt + the view reused); no key shared with rule.js');
}

// --- the explorer's ladder, rung 23: the wiggle's second order (rung 22's prediction carried to ε²) ---
{
  const cmul = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
  const cdiv = (a, b) => { const q = b[0] * b[0] + b[1] * b[1]; return [(a[0] * b[0] + a[1] * b[1]) / q, (a[1] * b[0] - a[0] * b[1]) / q]; };
  const add = (a, b) => [a[0] + b[0], a[1] + b[1]], sub = (a, b) => [a[0] - b[0], a[1] - b[1]], sc = (a, s) => [a[0] * s, a[1] * s];
  const cexp = (a) => sc([Math.cos(a[1]), Math.sin(a[1])], Math.exp(a[0])), clog = (a) => [Math.log(Math.hypot(a[0], a[1])), Math.atan2(a[1], a[0])];
  const f = (z, c) => add(cmul(z, z), c), fn = (z, c, n) => { for (let i = 0; i < n; i++) z = f(z, c); return z; };
  const rel = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) / Math.hypot(b[0], b[1]);
  const loopPt = (c, w0, d) => {
    let w = w0.slice();
    for (let it = 0; it < 60; it++) {
      const e = 1e-7, g = sub(fn(w, c, d), w), gp = sub(sub(fn([w[0] + e, w[1]], c, d), [w[0] + e, w[1]]), g), s = cdiv(g, sc(gp, 1 / e));
      w = sub(w, s);
      if (Math.hypot(s[0], s[1]) < 1e-16) break;
    }
    return w;
  };
  // Third derivative of a holomorphic g at x by central third differences along x and along y (d³/dy³ = −i d³/dz³).
  const third = (g, x, h) => {
    const along = (u) => { const at = (k) => g([x[0] + k * h * u[0], x[1] + k * h * u[1]]); return sc(add(sub(at(2), sc(at(1), 2)), sub(sc(at(-1), 2), at(-2))), 1 / (2 * h * h * h)); };
    const gy = along([0, 1]);
    return [along([1, 0]), [-gy[1], gy[0]]];
  };
  const cutAt = (ray, P, r) => { let a = null; for (let i = 1; i < ray.length; i++) { const d0 = Math.hypot(ray[i - 1][0] - P[0], ray[i - 1][1] - P[1]), d1 = Math.hypot(ray[i][0] - P[0], ray[i][1] - P[1]); if (d0 >= r && d1 < r) { const t = (d0 - r) / (d0 - d1); a = Math.atan2(ray[i - 1][1] + t * (ray[i][1] - ray[i - 1][1]) - P[1], ray[i - 1][0] + t * (ray[i][0] - ray[i - 1][0]) - P[0]); } } return a; };
  const gapOf = (a, b, t) => Math.max(...a.map((x) => Math.min(...b.map((y) => Math.abs(Math.atan2(Math.sin(x + t - y), Math.cos(x + t - y)))))));
  ok(M.RUNGS >= 24 && M.SECOND_STAGES.join() === 'first,drift,hops,cross', 'rung 23 is followed by rung 24; the second order is built in four stages');
  const bigs = [], firsts = [], all5 = [];
  for (const c of M.COPY_LIST) for (const fk of M.FORK_LIST) {
    const tag = `rung 23 copy ${c.k}/${c.n}, the 1/${fk.n} bulb's fork`, S = M.wiggleSecond(c, fk), G = M.wiggleStart(c, fk);
    ok(!!S, `${tag}: worked out`);
    if (!S) continue;
    const P = S.point, X = S.X, d = X.loop, T = G.T, L = T.L, size = X.C.L.size, J = S.J;
    ok(S.G === G && S.R === G.R && S.circles.every((C, i) => C.r === G.circles[i].r && C.mgap === G.circles[i].mgap && C.gaps.first === G.circles[i].pgap && Math.abs(C.first - G.circles[i].ratio) < 1e-12) && S.rays.first === G.rays.bend, `${tag}: rung 22's circles, measured gaps and first order`);
    // The power series agree with rung 18 / 22's chain rule: α, β, α₂, β₂, the loop point and its first two derivatives.
    ok(rel(J.alpha, T.alpha) < 1e-9 && rel(J.beta, T.beta) < 1e-9 && rel(J.alpha2, G.B.alpha2) < 1e-7 && rel(J.beta2, G.B.beta2) < 1e-9 && rel(J.W[0], T.w) < 1e-12 && rel(J.W[1], G.B.wp) < 1e-9 && rel(sc(J.W[2], 2), G.B.wpp) < 1e-7, `${tag}: the power series give rung 18's α, β and rung 22's α₂, β₂, w′, w″`);
    // α₃ = ⅙ d³/dc³ (z_L − w), β₃ = ⅙ (f^{L−1})‴: third differences along x and along y, Newton loop point.
    const h3 = 2e-3 * size, gz = (cc) => sub(fn([0, 0], cc, L), loopPt(cc, T.w, d)), [ax, ay] = third(gz, P, h3), [bx, by] = third((z) => fn(z, P, L - 1), P, h3);
    ok(rel(sc(ax, 1 / 6), J.alpha3) < 1e-2 && rel(sc(ay, 1 / 6), J.alpha3) < 1e-2, `${tag}: α₃ = brute force along x (${rel(sc(ax, 1 / 6), J.alpha3).toExponential(1)}) and along y (${rel(sc(ay, 1 / 6), J.alpha3).toExponential(1)}), |α₃/α| = ${Math.hypot(...S.a3).toExponential(1)}`);
    ok(rel(sc(bx, 1 / 6), J.beta3) < 1e-2 && rel(sc(by, 1 / 6), J.beta3) < 1e-2, `${tag}: β₃ = brute force along x (${rel(sc(bx, 1 / 6), J.beta3).toExponential(1)}) and along y (${rel(sc(by, 1 / 6), J.beta3).toExponential(1)})`);
    // D and E = d²/dc² log ζ where the ray first comes inside the biggest circle: the ray point retraced at c ± h (Newton on the same
    // Böttcher target), ζ = f^{L−1}(z) − w(c), second differences of log ζ along x and along y.
    const j = G.R.jrays[0].findIndex((z) => Math.hypot(z[0] - P[0], z[1] - P[1]) < S.circles[0].r), z0 = G.R.jrays[0][j], n = Math.ceil(j / 8), target = fn(z0, P, n);
    const zeta = (cc) => {
      let z = z0.slice();
      // Newton on f^n(z) = target in z (c held), the z-slope multiplied out hop by hop.
      for (let it = 0; it < 60; it++) { let x = z, gp = [1, 0]; for (let i = 0; i < n; i++) { gp = cmul(sc(x, 2), gp); x = f(x, cc); } const s = cdiv(sub(x, target), gp); z = sub(z, s); if (Math.hypot(s[0], s[1]) < 1e-17) break; }
      return sub(fn(z, cc, L - 1), loopPt(cc, T.w, d));
    };
    const B = M.rayBendAt(P, z0, j / 8, L, J.W), z00 = zeta(P), lz = (cc) => clog(cdiv(zeta(cc), z00));
    // Second differences of log ζ, h = 3 · 10⁻⁴ of the copy: big enough to stand above rounding (ζ is ~10⁻⁴), small enough that the h² error stays under 1%.
    const d2 = (u, h) => sc(add(lz([P[0] + h * u[0], P[1] + h * u[1]]), lz([P[0] - h * u[0], P[1] - h * u[1]])), 1 / (h * h));
    const hE = 3e-4 * size, Ex = d2([1, 0], hE), Ey = sc(d2([0, 1], hE), -1);
    ok(rel(B.D, M.rayDriftAt(P, z0, j / 8, L, G.B.wp, T.w).D) < 1e-6 && rel(B.zeta, z00) < 1e-6, `${tag}: the power series give rung 22's D and ζ at the ray point`);
    ok(rel(Ex, B.E) < 1e-2 && rel(Ey, B.E) < 1e-2, `${tag}: E = d²/dc² log ζ ${j / 8} levels down = brute force along x (${rel(Ex, B.E).toExponential(1)}) and along y (${rel(Ey, B.E).toExponential(1)}), |E| = ${Math.hypot(...B.E).toExponential(1)}`);
    // The second order by brute force: our own predicted rays (brute-force α₂, α₃, β₂, β₃; D, E at each point), our own cuts and gaps.
    const h2 = 1e-3 * size, second = (g, x) => { const g0 = g(x); return sc(add(sub(g([x[0] + h2, x[1]]), sc(g0, 2)), g([x[0] - h2, x[1]])), 1 / (h2 * h2)); };
    const lam = cdiv(T.beta, T.alpha), a2 = cdiv(sc(second(gz, P), 0.5), T.alpha), b2 = cdiv(sc(second((z) => fn(z, P, L - 1), P), 0.5), T.beta), a3 = cdiv(sc(ax, 1 / 6), T.alpha), b3 = cdiv(sc(bx, 1 / 6), T.beta);
    const prays = G.R.jrays.map((ry) => { const out = []; let seen = false; for (let k = 0; k < ry.length; k++) { const eta = sub(ry[k], P), le = cmul(lam, eta); if (!k) { out.push(add(P, le)); continue; }
      let { D, E } = M.rayBendAt(P, ry[k], k / 8, L, J.W); if (![...D, ...E].every(isFinite)) { if (seen) break; D = [0, 0]; E = [0, 0]; } else seen = true;
      const Da = sub(D, a2), E1 = add(cmul(b2, eta), cmul(Da, le)), le2 = cmul(le, le);
      const ex = add(add(E1, cmul(sc(E, 0.5), le2)), add(add(cmul(sub(b3, sc(cmul(b2, b2), 0.5)), cmul(eta, eta)), cmul(sub(sc(cmul(a2, a2), 0.5), a3), le2)), cmul(cmul(Da, le), E1)));
      out.push(add(P, cmul(le, cexp(ex)))); } return out; });
    const pg = S.circles.map((C) => { const a = prays.map((ry) => cutAt(ry, P, C.r / G.R.size)), b = prays.map((ry) => cutAt(ry, P, C.r)); return gapOf(a, b, G.R.turn); });
    ok(pg.every((g, i) => Math.abs(g - S.circles[i].pgap) < 2e-3 * g), `${tag}: the second-order gaps = brute force: ${pg.map((g) => (g * 180 / Math.PI).toFixed(3) + '°').join(', ')}`);
    // The agreement: within 5% on all five circles; on the biggest circle closer to 1 than the first order (the 1/3 and 1/4 forks).
    const rs = S.circles.map((C) => C.mgap / C.pgap);
    ok(rs.every((x, i) => Math.abs(x - S.circles[i].ratio) < 1e-12) && S.big === rs[0] && rs.every((x) => x > 0.95 && x < 1.05), `${tag}: measured / predicted, second order, ${rs.map((x) => x.toFixed(3)).join(', ')} (within 5% on all five circles)`);
    if (fk.n > 2) ok(Math.abs(rs[0] - 1) < Math.abs(S.firstBig - 1) / 4, `${tag}: on the biggest circle the second order ${rs[0].toFixed(3)} is 4× closer to 1 than the first order ${S.firstBig.toFixed(3)}`);
    // The stages: D's own drift and α₃, β₃ barely move the biggest circle; the cross term does the work.
    const sb = S.stages.map((q) => q.big), mv = (k) => Math.abs(Math.log(sb[k] / sb[k - 1]));
    ok(sb[0] === S.firstBig && sb[3] === S.big && mv(1) < 0.025 && mv(2) < 0.025 && S.stages[3].line.every((y, i) => y === S.pline[i]) && S.fline.every((y, i) => y === G.pline[i]), `${tag}: on the biggest circle first ${sb[0].toFixed(3)}, + D's drift ${sb[1].toFixed(3)}, + α₃, β₃ ${sb[2].toFixed(3)}, + the cross term ${sb[3].toFixed(3)}`);
    ok(S.choices.ids.join() === 'barely,part,close,over' && S.choices.right === M.secondChoices(S.firstBig, S.big).right && S.choices.right === 'close', `${tag}: the guess: the second order closes the gap`);
    bigs.push(rs[0]); firsts.push(S.firstBig); all5.push(...rs);
  }
  ok(bigs.length === 12 && all5.length === 60, 'all 12 copy × fork carried to second order');
  ok(Math.min(...all5) > 0.975 && Math.max(...all5) < 1.05 && Math.max(...firsts) > 1.3 && Math.max(...bigs) < 1.05, `over all 12: the biggest circle ${Math.min(...firsts).toFixed(2)}..${Math.max(...firsts).toFixed(2)} → ${Math.min(...bigs).toFixed(2)}..${Math.max(...bigs).toFixed(2)}; all five circles ${Math.min(...all5).toFixed(2)}..${Math.max(...all5).toFixed(2)}`);
  ok(M.secondChoices(1.33, 1.02).right === 'close' && M.secondChoices(1.33, 0.9).right === 'over' && M.secondChoices(1.33, 1.3).right === 'barely' && M.secondChoices(1.33, 1.15).right === 'part', 'the guess buckets: within 5% closes, below 0.95 overshoots, under a third of the way barely, else closer but off');
  for (const bad of [[{ k: 1, n: 7 }, { k: 1, n: 3 }], [{ k: 3, n: 7 }, { k: 1, n: 5 }], [null, { k: 1, n: 3 }], [{ k: 3, n: 7 }, null]])
    ok(M.wiggleSecond(bad[0], bad[1]) === null, 'forks not offered are refused by rung 23: ' + JSON.stringify(bad));
  // URL: md=23&mc=&mt= round-trips beside the rule state, a Julia view and rungs 6..22; the circle is the view's zoom.
  const rv = M.rateView({ k: 1, n: 5 }, { k: 1, n: 4 }, 2), jv = M.normalize({ x: 0.1, y: -0.2, z: 4, j: 1, cx: -0.8, cy: 0.156 });
  const own = (v, md, tuned) => M.ownQuery(v, md, [1, 2, 1, 3], { p: 1, q: 3, b: 2 }, { p: 1, q: 2, b: 3 }, { p: 1, q: 4 }, { p: 2, q: 5 }, { k: 5, n: 12 }, { k: 1, n: 5 }, { k: 1, n: 5 }, tuned);
  const url = M.mergeSearch('?f=t&n=6&ta=30&d=2', M.KEYS, own(rv, 23, { k: 1, n: 4 })), q = M.parseQuery(url), back = M.parseState(url);
  ok(M.parseLadder(url) === 23 && q.mc === '1.5' && q.mt === '1.4' && ['mf', 'mb', 'mj', 'mr', 'mw', 'ma', 'mp'].every((kk) => !(kk in q)) && !back.j && back.z === rv.z && M.rateDecade(back, { k: 1, n: 5 }, { k: 1, n: 4 }) === 2 && R.parseState(url).f === 't' && R.parseState(url).d === 2, 'md=23&mc=1.5&mt=1.4 at circle 2 round-trips beside the rule state: ' + url);
  const jurl = M.mergeSearch(url, M.KEYS, own(jv, 23, { k: 1, n: 4 })), jback = M.parseState(jurl);
  ok(M.parseLadder(jurl) === 23 && M.parseQuery(jurl).mc === '1.5' && jback.j === 1 && jback.cx === -0.8 && R.parseState(jurl).f === 't' && JSON.stringify(M.viewFor(jurl)) === JSON.stringify(jback), 'md=23 beside a Julia view: the Julia view is kept and wins: ' + jurl);
  ok(JSON.stringify(M.viewFor(url)) === JSON.stringify(back) && JSON.stringify(M.viewFor('?md=23&mc=3.7')) === JSON.stringify(M.rateView({ k: 3, n: 7 }, M.FORK_START, 0)) && JSON.stringify(M.viewFor('?md=23')) === JSON.stringify(M.HOME), 'the view a md=23 URL names wins; a bare ?md=23&mc=3.7 opens the Mandelbrot set at its 1/3 fork, the biggest circle; ?md=23 alone names no copy');
  ok(own(rv, 23, { k: 1, n: 6 }).indexOf('mt') < 0 && own(rv, 23, { k: 1, n: 2 }).indexOf('mt=1.2') > 0, 'md=23 writes only forks to mt');
  const url2 = M.mergeSearch(url, R.KEYS, R.serializeState(R.parseState('?f=s&n=3&d=1')));
  ok(M.parseLadder(url2) === 23 && M.parseQuery(url2).mc === '1.5' && R.parseState(url2).d === 1, 'the rule exhibit rewriting its keys keeps md=23 and mc: ' + url2);
  for (const [md, key, val] of [[22, 'mt', '1.3'], [21, 'mt', '1.3'], [20, 'mt', '1.3'], [19, 'mt', '1.3'], [18, 'mt', '1.3'], [15, 'mt', '1.3'], [14, 'mt', '1.6'], [13, 'mt', '2.7'], [12, 'mp', '1.5'], [11, 'ma', '5.12'], [10, 'mw', '2.5'], [9, 'mr', '1.4'], [8, 'mj', '1.2.1.3'], [7, 'mb', '1.3.1.2'], [6, 'mf', '1.2.1.3']]) {
    const u2 = M.mergeSearch(url, M.KEYS, own(md === 8 || md === 9 ? M.rayView({ p: 1, q: 3 }) : M.HOME, md, md === 13 ? { k: 2, n: 7 } : md === 14 ? { k: 1, n: 6 } : md >= 15 ? { k: 1, n: 3 } : null)), q2 = M.parseQuery(u2);
    ok(M.parseLadder(u2) === md && q2[key] === val && (md >= 13 || (!('mc' in q2) && !('mt' in q2))) && R.parseState(u2).f === 't', `switching to rung ${md} from rung 23 leaves ${key}=${val}: ${u2}`);
    const b2 = M.mergeSearch(u2, M.KEYS, own(rv, 23, { k: 1, n: 4 })), q3 = M.parseQuery(b2);
    ok(M.parseLadder(b2) === 23 && q3.mc === '1.5' && q3.mt === '1.4' && M.rateDecade(M.parseState(b2), { k: 1, n: 5 }, { k: 1, n: 4 }) === 2 && (md >= 13 || !(key in q3)), `and back to rung 23: ${b2}`);
  }
  const closed = M.mergeSearch(url, M.KEYS, own(M.HOME, 0, null));
  ok(M.parseLadder(closed) === 0 && !('mc' in M.parseQuery(closed)) && !('mt' in M.parseQuery(closed)) && R.parseState(closed).f === 't', 'closing the ladder drops md, mc and mt, keeps the rule state: ' + closed);
  ok(M.parseLadder('?md=23') === 23, 'md=23 opens rung 23');
  for (const bad of ['?md=40', '?md=023', '?md=23.0', '?md=2 3', '?md=twentythree', '?md=-23', '?md=231', '?md=99'])
    ok(M.parseLadder(bad) === 0, 'bad md falls back to closed: ' + bad);
  ok(!M.KEYS.some((kk) => R.KEYS.includes(kk)) && M.KEYS.length === 16, 'rung 23 adds no URL key (mc / mt + the view reused); no key shared with rule.js');
}

// --- the explorer's ladder, rung 24: the series' reach (rung 23's second order on circles out to the whole copy) ---
{
  ok(M.RUNGS >= 25 && M.REACH_TOL === 0.05 && M.REACH_LIST[M.REACH_START] === 0.1 && M.REACH_LIST[0] === 0.01 && M.REACH_LIST[M.REACH_LIST.length - 1] === 1 && M.REACH_LIST.every((s, i) => !i || s > M.REACH_LIST[i - 1]), 'rung 24 is followed by rung 25; circles 0.01 … 1 × the copy, starting at 0.1 (rung 20\'s biggest)');
  // Our own cuts, gaps, spacing, edge and reach, from the rays alone.
  const cutAt = (ray, P, r) => { let a = null; for (let i = 1; i < ray.length; i++) { const d0 = Math.hypot(ray[i - 1][0] - P[0], ray[i - 1][1] - P[1]), d1 = Math.hypot(ray[i][0] - P[0], ray[i][1] - P[1]); if (d0 >= r && d1 < r) { const t = (d0 - r) / (d0 - d1); a = Math.atan2(ray[i - 1][1] + t * (ray[i][1] - ray[i - 1][1]) - P[1], ray[i - 1][0] + t * (ray[i][0] - ray[i - 1][0]) - P[0]); } } return a; };
  const gapOf = (a, b, t) => Math.max(...a.map((x) => Math.min(...b.map((y) => Math.abs(Math.atan2(Math.sin(x + t - y), Math.cos(x + t - y)))))));
  const spaceOf = (cs) => { const s = cs.slice().sort((x, y) => x - y); return Math.min(...s.map((x, i) => (i + 1 < s.length ? s[i + 1] : s[0] + 2 * Math.PI) - x)); };
  const gapOn = (rays, P, r, R0) => { const a = rays.map((ry) => cutAt(ry, P, r / R0.size)), b = rays.map((ry) => cutAt(ry, P, r)); return a.concat(b).some((x) => x === null || !isFinite(x)) ? null : gapOf(a, b, R0.turn); };
  // Brute-force reach: walk out, stop at two misses in a row (or a miss on the last circle); log-scale crossing of 5%.
  const reachBF = (qs, ss) => {
    const miss = (q) => q === null || Math.abs(q - 1) >= 0.05;
    for (let k = 0; k < qs.length; k++) if (miss(qs[k]) && (k === qs.length - 1 || miss(qs[k + 1]))) {
      if (!k) return null;
      const e0 = Math.abs(qs[k - 1] - 1), e1 = qs[k] === null ? Infinity : Math.abs(qs[k] - 1), t = isFinite(e1) && e1 > e0 ? Math.min(1, Math.max(0, (0.05 - e0) / (e1 - e0))) : 0.5;
      return Math.exp(Math.log(ss[k - 1]) + t * (Math.log(ss[k]) - Math.log(ss[k - 1])));
    }
    return ss[ss.length - 1];
  };
  const rows = [];
  for (const c of M.COPY_LIST) for (const fk of M.FORK_LIST) {
    const tag = `rung 24 copy ${c.k}/${c.n}, the 1/${fk.n} bulb's fork`, X = M.wiggleReach(c, fk), S = M.wiggleSecond(c, fk);
    ok(!!X, `${tag}: worked out`);
    if (!X) continue;
    const R0 = X.R, P = X.point, copy = R0.W.r0 / M.ARM_R, C10 = X.circles[M.REACH_START];
    // The 0.1 circle is rung 20's biggest: rung 23's measured, first-order and second-order gaps, to the bit.
    ok(X.S === S && Math.abs(C10.r - S.circles[0].r) < 1e-15 * copy && C10.mgap === S.circles[0].mgap && C10.first === S.circles[0].gaps.first && C10.second === S.circles[0].pgap, `${tag}: the 0.1 circle is rung 20's biggest, with rung 23's measured / first / second gaps`);
    // Every circle's gaps = brute force (our own cuts on the measured and both predicted rays), and the spacing.
    let same = true, bad = '';
    X.circles.forEach((C) => {
      const r = C.s * copy, m = gapOn(R0.mrays, P, r, R0), g1 = gapOn(S.rays.first, P, r, R0), g2 = gapOn(S.rays.cross, P, r, R0);
      const mc = R0.mrays.map((ry) => cutAt(ry, P, r)), mc2 = R0.mrays.map((ry) => cutAt(ry, P, r / R0.size)), sp = mc.concat(mc2).includes(null) ? null : Math.min(spaceOf(mc), spaceOf(mc2));
      const eq = (a, b) => a === null ? b === null : b !== null && Math.abs(a - b) < 1e-9;
      if (!(eq(m, C.mgap) && eq(g1, C.first) && eq(g2, C.second) && eq(sp, C.spacing))) { same = false; bad += ' ' + C.s; }
    });
    ok(same, `${tag}: measured, first and second order gaps and the cuts' spacing on all ${X.circles.length} circles = brute force${bad}`);
    ok(X.circles.every((C) => [C.mgap, C.first, C.second, C.r1, C.r2].every((g) => g === null || isFinite(g))), `${tag}: no gap or ratio is NaN (a ray that overflows far out has no cut there)`);
    // The edge = brute force: the first circle whose gap is half the narrowest spacing (or has no cut).
    const edgeBF = X.circles.findIndex((C) => C.mgap === null || !(C.mgap < C.spacing / 2)), edge = edgeBF < 0 ? X.circles.length : edgeBF;
    ok(X.edge === edge && X.circles.every((C, i) => C.past === (i >= edge)) && edge > M.REACH_START, `${tag}: the edge (gap ≥ half the cuts' spacing) = brute force: past ${X.edgeSize === null ? 'none' : X.edgeSize + ' × the copy'}, beyond rung 20's biggest circle`);
    // The reach = brute force, both orders.
    const held = X.circles.slice(0, edge), ss = held.map((C) => C.s), q1 = held.map((C) => C.mgap / C.first), q2 = held.map((C) => C.mgap / C.second);
    const b1 = reachBF(q1, ss), b2 = reachBF(q2, ss);
    ok(Math.abs(X.first.reach - b1) < 1e-12 && Math.abs(X.second.reach - b2) < 1e-12, `${tag}: the reach = brute force: first order ${b1.toFixed(3)}, second order ${b2.toFixed(3)} × the copy`);
    // Inside the reach, every circle holds within 5% (the reach is where it leaves).
    const inR = held.map((C, i) => i).filter((i) => ss[i] <= b2), strays = inR.filter((i) => Math.abs(q2[i] - 1) >= 0.05);
    ok(inR.every((i) => Math.abs(q2[i] - 1) < 0.06) && strays.every((i) => !strays.includes(i + 1)) && (X.second.toEdge || q2[X.second.out] === null || Math.abs(q2[X.second.out] - 1) >= 0.05), `${tag}: up to its reach the second order holds within 6% and leaves 5% only on single stray circles: ${q2.map((q) => q.toFixed(3)).join(', ')}`);
    rows.push({ c, fk, X, copy });
  }
  ok(rows.length === 12, 'all 12 copy × fork measured out to the whole copy');
  // The bound stated: where each order leaves, per fork.
  const fork = (n) => rows.filter((q) => q.fk.n === n).map((q) => q.X);
  ok(fork(3).every((X) => !X.second.toEdge && X.second.reach > 0.17 && X.second.reach < 0.21 && X.first.reach < 0.025), 'the 1/3 forks: the second order leaves 5% at 0.18–0.20 of the copy, the first order below 0.025 (10× nearer)');
  ok(fork(2).every((X) => !X.second.toEdge && X.second.reach > 0.23 && X.second.reach < 0.30 && X.first.reach > X.second.reach && X.edgeSize === null), 'the 1/2 forks: the second order leaves 5% at 0.24–0.29, the first order further out (it leaves first: the mismatch stated); no edge up to the whole copy');
  ok(fork(4).every((X) => X.second.toEdge && X.lastSize === 0.1 && X.edgeSize === 0.15 && X.first.reach < 0.025), 'the 1/4 forks: the second order holds to the edge (0.1 of the copy; past it from 0.15: four arms, the narrowest spacing), the first order leaves below 0.025');
  // How it scales: within a fork with the copy's size; across forks neither cleanly; |D| · ε at the reach stays put.
  const spread = (xs) => Math.max(...xs) / Math.min(...xs), mean = (xs) => xs.reduce((a, b) => a + b, 0) / xs.length;
  const sizes = rows.map((q) => q.copy);
  ok(spread(sizes) > 30 && [2, 3].every((n) => spread(fork(n).map((X) => X.second.reach)) < 1.25), `within a fork the reach goes with the copy's size: copies ${spread(sizes).toFixed(0)}× apart, reach in copy units within ${Math.max(...[2, 3].map((n) => spread(fork(n).map((X) => X.second.reach)))).toFixed(2)}×`);
  const dRatio = mean(fork(3).map((X) => X.dCopy)) / mean(fork(2).map((X) => X.dCopy)), rRatio = mean(fork(2).map((X) => X.second.reach)) / mean(fork(3).map((X) => X.second.reach));
  ok(dRatio > 1.7 && rRatio > 1.2 && rRatio < 1.6, `across forks neither cleanly: |D| at 0.1 × the copy is ${dRatio.toFixed(2)}× bigger on the 1/3 forks, the reach ${rRatio.toFixed(2)}× smaller (1/|D| would say ${dRatio.toFixed(2)}×, the copy's size 1×)`);
  const dr = rows.map((q) => q.X.dReach);
  ok(dr.every((x) => x > 0.08 && x < 0.13), `|D| · ε at the reach: ${Math.min(...dr).toFixed(2)}–${Math.max(...dr).toFixed(2)} on all 12`);
  // The guess.
  ok(rows.every((q) => q.X.choices.ids.join() === 'barely,two,more,edge' && q.X.choices.right === (q.fk.n === 4 ? 'edge' : 'two')), 'the guess: about 2× further on the 1/2 and 1/3 forks, to the edge on the 1/4 forks');
  ok(M.reachChoices({ reach: 0.12, toEdge: false }, 0.1).right === 'barely' && M.reachChoices({ reach: 0.2, toEdge: false }, 0.1).right === 'two' && M.reachChoices({ reach: 0.4, toEdge: false }, 0.1).right === 'more' && M.reachChoices({ reach: 0.1, toEdge: true }, 0.1).right === 'edge', 'the guess buckets: < 1.5× barely, 1.5–3× about 2×, 3×+ more, never leaving: the edge');
  ok(M.reachOf([1, 1.01, 0.94, 1.0, 1.08, 1.1], [1, 2, 3, 4, 5, 6]).out === 4 && M.reachOf([1, 1], [1, 2]).toEdge && M.reachOf([1.2, 1.3], [1, 2]).reach === null && M.reachOf([1, null], [1, 2]).out === 1, 'reachOf: a stray miss is skipped, two in a row leave, a miss on the last circle leaves, missing from the start has no reach');
  for (const bad of [[{ k: 1, n: 7 }, { k: 1, n: 3 }], [{ k: 3, n: 7 }, { k: 1, n: 5 }], [null, { k: 1, n: 3 }], [{ k: 3, n: 7 }, null]])
    ok(M.wiggleReach(bad[0], bad[1]) === null, 'forks not offered are refused by rung 24: ' + JSON.stringify(bad));
  // The views: every circle frames at 360 and 1280 px, under MAX_ZOOM, and reads back.
  const c0 = { k: 7, n: 15 }, f0 = { k: 1, n: 4 };
  const X0 = M.wiggleReach(c0, f0);
  ok(M.REACH_LIST.every((s, i) => { const v = M.reachView(c0, f0, i); return v && near(v.x, X0.point[0], 1e-12 * X0.R.top) && near(v.y, X0.point[1], 1e-12 * X0.R.top) && v.z < M.MAX_ZOOM && M.reachCircle(v, c0, f0) === i && [[360, 450], [1280, 760]].every(([Wd, H]) => { const u = M.unitsPerPx(v, Wd, H), Q = M.complexToPx(v, X0.point[0], X0.point[1], Wd, H), Rr = X0.circles[i].r / u; return Rr > 60 && Q.px - Rr - 20 > 0 && Q.px + Rr + 20 < Wd && Q.py - Rr - 20 > 0 && Q.py + Rr + 20 < H; }); }) && M.reachView(c0, f0, 13) === null && M.reachView(c0, f0, 1.5) === null && M.reachCircle(M.HOME, c0, f0) === -1, 'rung 24 views: each circle under MAX_ZOOM reads back; bad circles refused; any other view is no circle');
  // URL: md=24&mc=&mt= round-trips beside the rule state, a Julia view and rungs 6..23; the circle is the view's zoom.
  const rv = M.reachView({ k: 1, n: 5 }, { k: 1, n: 4 }, 9), jv = M.normalize({ x: 0.1, y: -0.2, z: 4, j: 1, cx: -0.8, cy: 0.156 });
  const own = (v, md, tuned) => M.ownQuery(v, md, [1, 2, 1, 3], { p: 1, q: 3, b: 2 }, { p: 1, q: 2, b: 3 }, { p: 1, q: 4 }, { p: 2, q: 5 }, { k: 5, n: 12 }, { k: 1, n: 5 }, { k: 1, n: 5 }, tuned);
  const url = M.mergeSearch('?f=t&n=6&ta=30&d=2', M.KEYS, own(rv, 24, { k: 1, n: 4 })), q = M.parseQuery(url), back = M.parseState(url);
  ok(M.parseLadder(url) === 24 && q.mc === '1.5' && q.mt === '1.4' && ['mf', 'mb', 'mj', 'mr', 'mw', 'ma', 'mp'].every((kk) => !(kk in q)) && !back.j && back.z === rv.z && M.reachCircle(back, { k: 1, n: 5 }, { k: 1, n: 4 }) === 9 && R.parseState(url).f === 't' && R.parseState(url).d === 2, 'md=24&mc=1.5&mt=1.4 at circle 0.3 round-trips beside the rule state: ' + url);
  const jurl = M.mergeSearch(url, M.KEYS, own(jv, 24, { k: 1, n: 4 })), jback = M.parseState(jurl);
  ok(M.parseLadder(jurl) === 24 && M.parseQuery(jurl).mc === '1.5' && jback.j === 1 && jback.cx === -0.8 && R.parseState(jurl).f === 't' && JSON.stringify(M.viewFor(jurl)) === JSON.stringify(jback), 'md=24 beside a Julia view: the Julia view is kept and wins: ' + jurl);
  ok(JSON.stringify(M.viewFor(url)) === JSON.stringify(back) && JSON.stringify(M.viewFor('?md=24&mc=3.7')) === JSON.stringify(M.reachView({ k: 3, n: 7 }, M.FORK_START, M.REACH_START)) && JSON.stringify(M.viewFor('?md=24')) === JSON.stringify(M.HOME), 'the view a md=24 URL names wins; a bare ?md=24&mc=3.7 opens the Mandelbrot set at its 1/3 fork, the 0.1 circle; ?md=24 alone names no copy');
  ok(own(rv, 24, { k: 1, n: 6 }).indexOf('mt') < 0 && own(rv, 24, { k: 1, n: 2 }).indexOf('mt=1.2') > 0, 'md=24 writes only forks to mt');
  for (const [md, key, val] of [[23, 'mt', '1.3'], [22, 'mt', '1.3'], [20, 'mt', '1.3'], [18, 'mt', '1.3'], [15, 'mt', '1.3'], [14, 'mt', '1.6'], [13, 'mt', '2.7'], [12, 'mp', '1.5'], [11, 'ma', '5.12'], [10, 'mw', '2.5'], [9, 'mr', '1.4'], [8, 'mj', '1.2.1.3'], [7, 'mb', '1.3.1.2'], [6, 'mf', '1.2.1.3']]) {
    const u2 = M.mergeSearch(url, M.KEYS, own(md === 8 || md === 9 ? M.rayView({ p: 1, q: 3 }) : M.HOME, md, md === 13 ? { k: 2, n: 7 } : md === 14 ? { k: 1, n: 6 } : md >= 15 ? { k: 1, n: 3 } : null)), q2 = M.parseQuery(u2);
    ok(M.parseLadder(u2) === md && q2[key] === val && (md >= 13 || (!('mc' in q2) && !('mt' in q2))) && R.parseState(u2).f === 't', `switching to rung ${md} from rung 24 leaves ${key}=${val}: ${u2}`);
    const b2 = M.mergeSearch(u2, M.KEYS, own(rv, 24, { k: 1, n: 4 })), q3 = M.parseQuery(b2);
    ok(M.parseLadder(b2) === 24 && q3.mc === '1.5' && q3.mt === '1.4' && M.reachCircle(M.parseState(b2), { k: 1, n: 5 }, { k: 1, n: 4 }) === 9 && (md >= 13 || !(key in q3)), `and back to rung 24: ${b2}`);
  }
  const closed = M.mergeSearch(url, M.KEYS, own(M.HOME, 0, null));
  ok(M.parseLadder(closed) === 0 && !('mc' in M.parseQuery(closed)) && !('mt' in M.parseQuery(closed)) && R.parseState(closed).f === 't', 'closing the ladder drops md, mc and mt, keeps the rule state: ' + closed);
  ok(M.parseLadder('?md=24') === 24, 'md=24 opens rung 24');
  for (const bad of ['?md=40', '?md=024', '?md=24.0', '?md=2 4', '?md=twentyfour', '?md=-24', '?md=241', '?md=99'])
    ok(M.parseLadder(bad) === 0, 'bad md falls back to closed: ' + bad);
  ok(!M.KEYS.some((kk) => R.KEYS.includes(kk)) && M.KEYS.length === 16, 'rung 24 adds no URL key (mc / mt + the view reused); no key shared with rule.js');
}

// --- the explorer's ladder, rung 25: the third order (rung 23's series carried to ε³, on rung 24's circles) ---
{
  const cmul = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
  const cdiv = (a, b) => { const q = b[0] * b[0] + b[1] * b[1]; return [(a[0] * b[0] + a[1] * b[1]) / q, (a[1] * b[0] - a[0] * b[1]) / q]; };
  const add = (a, b) => [a[0] + b[0], a[1] + b[1]], sub = (a, b) => [a[0] - b[0], a[1] - b[1]], sc = (a, s) => [a[0] * s, a[1] * s];
  const cexp = (a) => sc([Math.cos(a[1]), Math.sin(a[1])], Math.exp(a[0])), clog = (a) => [Math.log(Math.hypot(a[0], a[1])), Math.atan2(a[1], a[0])];
  const f = (z, c) => add(cmul(z, z), c), fn = (z, c, n) => { for (let i = 0; i < n; i++) z = f(z, c); return z; };
  const rel = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) / Math.hypot(b[0], b[1]), ab = (a) => Math.hypot(a[0], a[1]);
  const loopPt = (c, w0, d) => {
    let w = w0.slice();
    for (let it = 0; it < 60; it++) {
      const e = 1e-7, g = sub(fn(w, c, d), w), gp = sub(sub(fn([w[0] + e, w[1]], c, d), [w[0] + e, w[1]]), g), s = cdiv(g, sc(gp, 1 / e));
      w = sub(w, s);
      if (Math.hypot(s[0], s[1]) < 1e-16) break;
    }
    return w;
  };
  // n-th derivative of a holomorphic g at x by central differences along x and along y (d^n/dy^n = i^n d^n/dz^n).
  const second = (g, x, h) => { const g0 = g(x); return sc(add(sub(g([x[0] + h, x[1]]), sc(g0, 2)), g([x[0] - h, x[1]])), 1 / (h * h)); };
  const third = (g, x, h) => {
    const along = (u) => { const at = (k) => g([x[0] + k * h * u[0], x[1] + k * h * u[1]]); return sc(add(sub(at(2), sc(at(1), 2)), sub(sc(at(-1), 2), at(-2))), 1 / (2 * h * h * h)); };
    const gy = along([0, 1]);
    return [along([1, 0]), [-gy[1], gy[0]]];
  };
  const fourth = (g, x, h) => {
    const along = (u) => { const at = (k) => g([x[0] + k * h * u[0], x[1] + k * h * u[1]]); return sc(add(add(at(2), at(-2)), sub(sc(at(0), 6), sc(add(at(1), at(-1)), 4))), 1 / (h ** 4)); };
    return [along([1, 0]), along([0, 1])];
  };
  const cutAt = (ray, P, r) => { let a = null; for (let i = 1; i < ray.length; i++) { const d0 = Math.hypot(ray[i - 1][0] - P[0], ray[i - 1][1] - P[1]), d1 = Math.hypot(ray[i][0] - P[0], ray[i][1] - P[1]); if (d0 >= r && d1 < r) { const t = (d0 - r) / (d0 - d1); a = Math.atan2(ray[i - 1][1] + t * (ray[i][1] - ray[i - 1][1]) - P[1], ray[i - 1][0] + t * (ray[i][0] - ray[i - 1][0]) - P[0]); } } return a; };
  const gapOf = (a, b, t) => Math.max(...a.map((x) => Math.min(...b.map((y) => Math.abs(Math.atan2(Math.sin(x + t - y), Math.cos(x + t - y)))))));
  const gapOn = (rays, P, r, R0) => { const a = rays.map((ry) => cutAt(ry, P, r / R0.size)), b = rays.map((ry) => cutAt(ry, P, r)); return a.concat(b).some((x) => x === null || !isFinite(x)) ? null : gapOf(a, b, R0.turn); };
  const reachBF = (qs, ss) => {
    const miss = (q) => q === null || Math.abs(q - 1) >= 0.05;
    for (let k = 0; k < qs.length; k++) if (miss(qs[k]) && (k === qs.length - 1 || miss(qs[k + 1]))) {
      if (!k) return { reach: null, toEdge: false };
      const e0 = Math.abs(qs[k - 1] - 1), e1 = qs[k] === null ? Infinity : Math.abs(qs[k] - 1), t = isFinite(e1) && e1 > e0 ? Math.min(1, Math.max(0, (0.05 - e0) / (e1 - e0))) : 0.5;
      return { reach: Math.exp(Math.log(ss[k - 1]) + t * (Math.log(ss[k]) - Math.log(ss[k - 1]))), toEdge: false };
    }
    return { reach: ss[ss.length - 1], toEdge: true };
  };
  ok(M.RUNGS >= 26 && M.THIRD_STAGES.join() === 'second,drift3,hops3,cross3', 'rung 25 is followed by rung 26; the third order is built in four stages on the second');
  const rows = [];
  for (const c of M.COPY_LIST) for (const fk of M.FORK_LIST) {
    const tag = `rung 25 copy ${c.k}/${c.n}, the 1/${fk.n} bulb's fork`, T = M.wiggleThird(c, fk), X = M.wiggleReach(c, fk);
    ok(!!T, `${tag}: worked out`);
    if (!T) continue;
    const S = T.S, G = S.G, P = T.point, R0 = T.R, TL = G.T, L = TL.L, d = S.X.loop, size = S.X.C.L.size, J = S.J, copy = R0.W.r0 / M.ARM_R;
    // Rung 24's circles, measured gaps, first and second order, edge: the same, to the bit.
    ok(T.X === X && T.edge === X.edge && T.circles.every((C, i) => C.r === X.circles[i].r && C.mgap === X.circles[i].mgap && C.first === X.circles[i].first && C.second === X.circles[i].second && C.gaps.second === C.second && C.past === X.circles[i].past) && T.rays.second === S.rays.cross, `${tag}: rung 24's circles, measured gaps, first and second orders and edge`);
    // α₄ = 1/24 d⁴/dc⁴ (z_L − w), β₄ = 1/24 (f^{L−1})⁗: fourth differences along x and along y, Newton loop point.
    const h4 = 1e-2 * size, gz = (cc) => sub(fn([0, 0], cc, L), loopPt(cc, TL.w, d)), [ax, ay] = fourth(gz, P, h4), [bx, by] = fourth((z) => fn(z, P, L - 1), P, h4);
    ok(rel(sc(ax, 1 / 24), J.alpha4) < 2e-2 && rel(sc(ay, 1 / 24), J.alpha4) < 2e-2, `${tag}: α₄ = brute force along x (${rel(sc(ax, 1 / 24), J.alpha4).toExponential(1)}) and along y (${rel(sc(ay, 1 / 24), J.alpha4).toExponential(1)}), |α₄/α| = ${ab(T.a4).toExponential(1)}`);
    ok(rel(sc(bx, 1 / 24), J.beta4) < 2e-2 && rel(sc(by, 1 / 24), J.beta4) < 2e-2, `${tag}: β₄ = brute force along x (${rel(sc(bx, 1 / 24), J.beta4).toExponential(1)}) and along y (${rel(sc(by, 1 / 24), J.beta4).toExponential(1)})`);
    // F = d³/dc³ log ζ where the ray first comes inside a tenth of the copy: the ray point retraced at c + h (Newton on
    // the same Böttcher target, c walked there in 16 steps so Newton keeps its root), third differences along x and y.
    const j = R0.jrays[0].findIndex((z) => Math.hypot(z[0] - P[0], z[1] - P[1]) < S.circles[0].r), z0 = R0.jrays[0][j], n = Math.ceil(j / 8), target = fn(z0, P, n);
    const zeta = (cc) => {
      let z = z0.slice();
      for (let st = 1; st <= 16; st++) {
        const cs = add(P, sc(sub(cc, P), st / 16));
        for (let it = 0; it < 60; it++) { let x = z, gp = [1, 0]; for (let i = 0; i < n; i++) { gp = cmul(sc(x, 2), gp); x = f(x, cs); } const s = cdiv(sub(x, target), gp); z = sub(z, s); if (Math.hypot(s[0], s[1]) < 1e-17) break; }
      }
      return sub(fn(z, cc, L - 1), loopPt(cc, TL.w, d));
    };
    const B = M.rayBendAt(P, z0, j / 8, L, J.W), z00 = zeta(P), lz = (cc) => clog(cdiv(zeta(cc), z00)), [Fx, Fy] = third(lz, P, 1e-2 / ab(B.D));
    ok(rel(Fx, B.F) < 1e-2 && rel(Fy, B.F) < 1e-2, `${tag}: F = d³/dc³ log ζ ${j / 8} levels down = brute force along x (${rel(Fx, B.F).toExponential(1)}) and along y (${rel(Fy, B.F).toExponential(1)}), |F| = ${ab(B.F).toExponential(1)}`);
    // The algebra: the series X₃ against the equation it expands (log ε = log u + Bη(η) + g(ε), truncated at ε³), solved by
    // fixed point, at that ray point shrunk by t: X₂ misses by t³, X₃ by t⁴ (halving t: ÷8, ÷16).
    const Dh = B.D, Eh = B.E, Fh = B.F, co = T.co, eta0 = sub(z0, P), u0 = cmul(S.lam, eta0), Kc = sub(sc(Fh, 1 / 6), co.k3), Hc = add(sc(Eh, 0.5), co.ha), Da = sub(Dh, co.a2);
    const miss = (t) => {
      const eta = sc(eta0, t), u = sc(u0, t), Bn = add(add(cmul(co.b2, eta), cmul(co.h2, cmul(eta, eta))), cmul(co.h3, cmul(eta, cmul(eta, eta))));
      let x = [0, 0];
      for (let it = 0; it < 200; it++) { const e = cmul(u, cexp(x)); x = add(Bn, add(cmul(Da, e), add(cmul(Hc, cmul(e, e)), cmul(Kc, cmul(e, cmul(e, e)))))); }
      const Q = M.thirdExponent(co, eta, u, Dh, Eh, Fh);
      return { two: ab(sub(Q.X2, x)), three: ab(sub(Q.c3, x)) };
    };
    const m1 = miss(0.02), m2 = miss(0.01);
    ok(m1.two / m2.two > 6.5 && m1.two / m2.two < 9.5 && m1.three / m2.three > 13 && m1.three / m2.three < 19, `${tag}: the series is the equation's own expansion: halving λη, X₂'s miss falls ${(m1.two / m2.two).toFixed(1)}× (t³), X₃'s ${(m1.three / m2.three).toFixed(1)}× (t⁴)`);
    // The third order and rung 22's equation solved, by brute force: our own rays (brute-force a₂…a₄, b₂…b₄; D, E, F at
    // each point), our own cuts and gaps on every circle before the edge.
    const hh = 1e-3 * size, lam = cdiv(TL.beta, TL.alpha), [a3x] = third(gz, P, 2e-3 * size), [b3x] = third((z) => fn(z, P, L - 1), P, 2e-3 * size);
    const a2 = cdiv(sc(second(gz, P, hh), 0.5), TL.alpha), b2 = cdiv(sc(second((z) => fn(z, P, L - 1), P, hh), 0.5), TL.beta), a3 = cdiv(sc(a3x, 1 / 6), TL.alpha), b3 = cdiv(sc(b3x, 1 / 6), TL.beta);
    const a4 = cdiv(sc(ax, 1 / 24), TL.alpha), b4 = cdiv(sc(bx, 1 / 24), TL.beta);
    const h2 = sub(b3, sc(cmul(b2, b2), 0.5)), ha = sub(sc(cmul(a2, a2), 0.5), a3), h3 = add(sub(b4, cmul(b2, b3)), sc(cmul(b2, cmul(b2, b2)), 1 / 3)), k3 = add(sub(a4, cmul(a2, a3)), sc(cmul(a2, cmul(a2, a2)), 1 / 3));
    const r3 = [], rs = [];
    R0.jrays.forEach((ry) => {
      const o3 = [], os = []; let seen = false, sx = [0, 0];
      for (let k = 0; k < ry.length; k++) {
        const eta = sub(ry[k], P), u = cmul(lam, eta);
        if (!k) { o3.push(add(P, u)); continue; }
        let { D, E, F } = M.rayBendAt(P, ry[k], k / 8, L, J.W);
        if (![...D, ...E, ...F].every(isFinite)) { if (seen) break; D = [0, 0]; E = [0, 0]; F = [0, 0]; } else seen = true;
        const Du = cmul(sub(D, a2), u), H = add(sc(E, 0.5), ha), u2 = cmul(u, u), e2 = cmul(eta, eta);
        const X1 = add(cmul(b2, eta), Du), X2 = add(add(add(X1, cmul(H, u2)), cmul(h2, e2)), cmul(Du, X1));
        const X3 = add(add(add(X2, cmul(sc(F, 1 / 6), cmul(u2, u))), sub(cmul(h3, cmul(e2, eta)), cmul(k3, cmul(u2, u)))), add(cmul(Du, add(sub(X2, X1), sc(cmul(X1, X1), 0.5))), sc(cmul(H, cmul(u2, X1)), 2)));
        o3.push(add(P, cmul(u, cexp(X3))));
        // X = b₂η + (D − a₂) u e^X by Newton from the ray's last root; a point where it will not settle is left out.
        let x = sx, ok2 = false;
        for (let it = 0; it < 60; it++) { const e = cmul(Du, cexp(x)), st = cdiv(sub(sub(x, cmul(b2, eta)), e), sub([1, 0], e)); x = sub(x, st); if (!isFinite(x[0])) break; if (ab(st) < 1e-14) { ok2 = true; break; } }
        if (ok2) { os.push(add(P, cmul(u, cexp(x)))); sx = x; }
      }
      r3.push(o3); rs.push(os);
    });
    const held = T.circles.slice(0, T.edge);
    const g3 = held.map((C) => gapOn(r3, P, C.r, R0)), gs = held.map((C) => gapOn(rs, P, C.r, R0));
    ok(held.every((C, i) => g3[i] !== null && Math.abs(g3[i] - C.third) < 3e-3 * g3[i]), `${tag}: the third-order gaps on the ${held.length} circles before the edge = brute force: ${g3.map((g) => (g * 180 / Math.PI).toFixed(2) + '°').join(', ')}`);
    ok(held.every((C, i) => gs[i] !== null && Math.abs(gs[i] - C.solved) < 3e-3 * gs[i]), `${tag}: rung 22's equation solved, gaps = brute force: ${gs.map((g) => (g * 180 / Math.PI).toFixed(2) + '°').join(', ')}`);
    ok(T.circles.every((C) => [C.third, C.solved, C.r3, C.rs].every((g) => g === null || isFinite(g))), `${tag}: no gap or ratio is NaN`);
    // The reach = brute force (our own walk out over measured / predicted), the third order and the solved equation.
    const ss = held.map((C) => C.s), q3 = held.map((C) => C.mgap / C.third), qs = held.map((C) => C.mgap / C.solved), b3r = reachBF(q3, ss), bsr = reachBF(qs, ss);
    ok(Math.abs(T.third.reach - b3r.reach) < 1e-12 && T.third.toEdge === b3r.toEdge && Math.abs(T.solved.reach - bsr.reach) < 1e-12 && T.solved.toEdge === bsr.toEdge, `${tag}: the reach = brute force: third order ${b3r.toEdge ? 'to the edge, ' : ''}${b3r.reach.toFixed(3)}, solved ${bsr.toEdge ? 'to the edge, ' : ''}${bsr.reach.toFixed(3)} × the copy`);
    ok(Math.abs(T.worst - Math.max(...qs.map((q) => Math.abs(q - 1)))) < 1e-12, `${tag}: the solved equation's worst miss before the edge = brute force: ${(T.worst * 100).toFixed(1)}%`);
    // The stages: D's second drift (F) and α₄, β₄ barely move any circle out to 0.7 of the copy; the cross terms do the work.
    const mv = held.filter((C) => C.s <= 0.7).every((C) => [1, 2].every((k) => Math.abs(Math.log(C.gaps[M.THIRD_STAGES[k]] / C.gaps[M.THIRD_STAGES[k - 1]])) < 0.01));
    ok(mv, `${tag}: + F and + α₄, β₄ each move every circle out to 0.7 of the copy by under 1%`);
    rows.push({ c, fk, T, copy });
  }
  ok(rows.length === 12, 'all 12 copy × fork carried to third order');
  const fork = (n) => rows.filter((q) => q.fk.n === n).map((q) => q.T), rg = (xs, dg) => Math.min(...xs).toFixed(dg) + '–' + Math.max(...xs).toFixed(dg);
  // The bound stated, per fork: does the third order move the reach?
  ok(fork(2).every((T) => !T.third.toEdge && T.third.reach > 0.42 && T.third.reach < 0.54 && T.third.reach > 1.7 * T.second.reach && T.third.reach > T.first.reach), `the 1/2 forks: the third order closes the overshoot, it leaves 5% at ${rg(fork(2).map((T) => T.third.reach), 2)} of the copy (second order ${rg(fork(2).map((T) => T.second.reach), 2)}, first ${rg(fork(2).map((T) => T.first.reach), 2)})`);
  ok(fork(3).every((T) => !T.third.toEdge && T.third.reach > 0.15 && T.third.reach < 0.19 && T.third.reach <= T.second.reach && T.third.reach > 0.85 * T.second.reach), `the 1/3 forks: the third order does not move the 0.2: it leaves at ${rg(fork(3).map((T) => T.third.reach), 2)} (second order ${rg(fork(3).map((T) => T.second.reach), 2)}): a little nearer`);
  const small = (T, k) => Math.max(...T.circles.filter((C) => C.s <= 0.07).map((C) => Math.abs(C[k] - 1)));
  ok(fork(4).every((T) => T.third.toEdge && T.lastSize === 0.1 && small(T, 'r3') < small(T, 'r2')), `the 1/4 forks: the third order holds to the edge (0.1) as the second did, tighter out to 0.07 (worst ${rg(fork(4).map((T) => small(T, 'r3') * 100), 1)}% against ${rg(fork(4).map((T) => small(T, 'r2') * 100), 1)}%)`);
  const dr = rows.map((q) => q.T.dReach);
  ok(dr.every((x) => x >= 0.1 && x < 0.12), `|D| · ε at the third order's reach stays put: ${rg(dr, 2)} on all 12 (the second order's: ${rg(rows.map((q) => q.T.X.dReach), 2)})`);
  // Why: the wall is Lambert W's radius, |(D − a₂)λη| = 1/e; E and F are tiny there.
  const w3 = fork(2).concat(fork(3)).map((T) => T.wall.third), w2 = fork(3).map((T) => T.wall.second), w21 = fork(2).map((T) => T.wall.second), e = 1 / Math.E;
  ok(w3.every((x) => Math.abs(x / e - 1) < 0.1) && w2.every((x) => Math.abs(x / e - 1) < 0.1) && w21.every((x) => x < 0.7 * e), `the wall: where the third order leaves (1/2, 1/3 forks) |(D − a₂)λη| = ${rg(w3, 2)}, 1/e = ${e.toFixed(3)}; the 1/3 forks' second order already there (${rg(w2, 2)}), the 1/2 forks' left early (${rg(w21, 2)})`);
  ok(fork(4).every((T) => Math.abs(T.duAt(0.1) / e - 1) < 0.2), `the 1/4 forks: the edge (0.1) comes at |(D − a₂)λη| = ${rg(fork(4).map((T) => T.duAt(0.1)), 2)}, about 1/e`);
  ok(rows.every((q) => q.T.atReach.e2 < 0.005 && q.T.atReach.f3 < 0.0005 && q.T.atReach.x1 > 0.14), `not the ε³ terms: at the second order's reach ½|E|ε² ≤ ${Math.max(...rows.map((q) => q.T.atReach.e2)).toFixed(4)}, ⅙|F|ε³ ≤ ${Math.max(...rows.map((q) => q.T.atReach.f3)).toFixed(5)}`);
  // Solving instead of expanding: no wall.
  ok(fork(2).every((T) => T.solved.toEdge && T.edgeSize === null && T.solved.reach === 1 && T.worst < 0.031) && fork(3).concat(fork(4)).every((T) => T.solved.toEdge && T.worst < 0.015), `rung 22's equation solved holds to the edge on all 12: within ${(Math.max(...fork(2).map((T) => T.worst)) * 100).toFixed(1)}% out to the whole copy on the 1/2 forks, ${(Math.max(...fork(3).concat(fork(4)).map((T) => T.worst)) * 100).toFixed(1)}% on the 1/3 and 1/4 forks`);
  // The guess.
  ok(rows.every((q) => q.T.choices.ids.join() === 'nearer,same,further' && q.T.choices.right === (q.fk.n === 2 ? 'further' : 'same')), 'the guess: further out on the 1/2 forks, about the same on the 1/3 and 1/4 forks');
  ok(M.thirdChoices({ reach: 0.2, toEdge: false }, { reach: 0.15, toEdge: false }).right === 'nearer' && M.thirdChoices({ reach: 0.2, toEdge: false }, { reach: 0.18, toEdge: false }).right === 'same' && M.thirdChoices({ reach: 0.2, toEdge: false }, { reach: 0.3, toEdge: false }).right === 'further' && M.thirdChoices({ reach: 0.1, toEdge: true }, { reach: 0.1, toEdge: true }).right === 'same' && M.thirdChoices({ reach: 0.2, toEdge: false }, { reach: 0.3, toEdge: true }).right === 'further', 'the guess buckets: < 0.8× nearer, 0.8–1.25× the same (or both to the edge), else further');
  for (const bad of [[{ k: 1, n: 7 }, { k: 1, n: 3 }], [{ k: 3, n: 7 }, { k: 1, n: 5 }], [null, { k: 1, n: 3 }], [{ k: 3, n: 7 }, null]])
    ok(M.wiggleThird(bad[0], bad[1]) === null, 'forks not offered are refused by rung 25: ' + JSON.stringify(bad));
  // URL: md=25&mc=&mt= round-trips beside the rule state, a Julia view and rungs 6..24; the circle is the view's zoom (rung 24's circles).
  const rv = M.reachView({ k: 1, n: 5 }, { k: 1, n: 4 }, 9), jv = M.normalize({ x: 0.1, y: -0.2, z: 4, j: 1, cx: -0.8, cy: 0.156 });
  const own = (v, md, tuned) => M.ownQuery(v, md, [1, 2, 1, 3], { p: 1, q: 3, b: 2 }, { p: 1, q: 2, b: 3 }, { p: 1, q: 4 }, { p: 2, q: 5 }, { k: 5, n: 12 }, { k: 1, n: 5 }, { k: 1, n: 5 }, tuned);
  const url = M.mergeSearch('?f=t&n=6&ta=30&d=2', M.KEYS, own(rv, 25, { k: 1, n: 4 })), q = M.parseQuery(url), back = M.parseState(url);
  ok(M.parseLadder(url) === 25 && q.mc === '1.5' && q.mt === '1.4' && ['mf', 'mb', 'mj', 'mr', 'mw', 'ma', 'mp'].every((kk) => !(kk in q)) && !back.j && back.z === rv.z && M.reachCircle(back, { k: 1, n: 5 }, { k: 1, n: 4 }) === 9 && R.parseState(url).f === 't' && R.parseState(url).d === 2, 'md=25&mc=1.5&mt=1.4 at circle 0.3 round-trips beside the rule state: ' + url);
  const jurl = M.mergeSearch(url, M.KEYS, own(jv, 25, { k: 1, n: 4 })), jback = M.parseState(jurl);
  ok(M.parseLadder(jurl) === 25 && M.parseQuery(jurl).mc === '1.5' && jback.j === 1 && jback.cx === -0.8 && R.parseState(jurl).f === 't' && JSON.stringify(M.viewFor(jurl)) === JSON.stringify(jback), 'md=25 beside a Julia view: the Julia view is kept and wins: ' + jurl);
  ok(JSON.stringify(M.viewFor(url)) === JSON.stringify(back) && JSON.stringify(M.viewFor('?md=25&mc=3.7')) === JSON.stringify(M.reachView({ k: 3, n: 7 }, M.FORK_START, M.REACH_START)) && JSON.stringify(M.viewFor('?md=25')) === JSON.stringify(M.HOME), 'the view a md=25 URL names wins; a bare ?md=25&mc=3.7 opens the Mandelbrot set at its 1/3 fork, the 0.1 circle; ?md=25 alone names no copy');
  ok(own(rv, 25, { k: 1, n: 6 }).indexOf('mt') < 0 && own(rv, 25, { k: 1, n: 2 }).indexOf('mt=1.2') > 0, 'md=25 writes only forks to mt');
  const url2 = M.mergeSearch(url, R.KEYS, R.serializeState(R.parseState('?f=s&n=3&d=1')));
  ok(M.parseLadder(url2) === 25 && M.parseQuery(url2).mc === '1.5' && R.parseState(url2).d === 1, 'the rule exhibit rewriting its keys keeps md=25 and mc: ' + url2);
  for (const [md, key, val] of [[24, 'mt', '1.3'], [23, 'mt', '1.3'], [22, 'mt', '1.3'], [20, 'mt', '1.3'], [18, 'mt', '1.3'], [15, 'mt', '1.3'], [14, 'mt', '1.6'], [13, 'mt', '2.7'], [12, 'mp', '1.5'], [11, 'ma', '5.12'], [10, 'mw', '2.5'], [9, 'mr', '1.4'], [8, 'mj', '1.2.1.3'], [7, 'mb', '1.3.1.2'], [6, 'mf', '1.2.1.3']]) {
    const u2 = M.mergeSearch(url, M.KEYS, own(md === 8 || md === 9 ? M.rayView({ p: 1, q: 3 }) : M.HOME, md, md === 13 ? { k: 2, n: 7 } : md === 14 ? { k: 1, n: 6 } : md >= 15 ? { k: 1, n: 3 } : null)), q2 = M.parseQuery(u2);
    ok(M.parseLadder(u2) === md && q2[key] === val && (md >= 13 || (!('mc' in q2) && !('mt' in q2))) && R.parseState(u2).f === 't', `switching to rung ${md} from rung 25 leaves ${key}=${val}: ${u2}`);
    const b2 = M.mergeSearch(u2, M.KEYS, own(rv, 25, { k: 1, n: 4 })), q3 = M.parseQuery(b2);
    ok(M.parseLadder(b2) === 25 && q3.mc === '1.5' && q3.mt === '1.4' && M.reachCircle(M.parseState(b2), { k: 1, n: 5 }, { k: 1, n: 4 }) === 9 && (md >= 13 || !(key in q3)), `and back to rung 25: ${b2}`);
  }
  const closed = M.mergeSearch(url, M.KEYS, own(M.HOME, 0, null));
  ok(M.parseLadder(closed) === 0 && !('mc' in M.parseQuery(closed)) && !('mt' in M.parseQuery(closed)) && R.parseState(closed).f === 't', 'closing the ladder drops md, mc and mt, keeps the rule state: ' + closed);
  ok(M.parseLadder('?md=25') === 25, 'md=25 opens rung 25');
  for (const bad of ['?md=40', '?md=025', '?md=25.0', '?md=2 5', '?md=twentyfive', '?md=-25', '?md=251', '?md=99'])
    ok(M.parseLadder(bad) === 0, 'bad md falls back to closed: ' + bad);
  ok(!M.KEYS.some((kk) => R.KEYS.includes(kk)) && M.KEYS.length === 16, 'rung 25 adds no URL key (mc / mt + the view reused); no key shared with rule.js');
}

// --- the explorer's ladder, rung 26: past the edge (a gap reader that follows each ray, on rung 24's circles) ---
{
  const cutAt = (ray, P, r) => { let a = null; for (let i = 1; i < ray.length; i++) { const d0 = Math.hypot(ray[i - 1][0] - P[0], ray[i - 1][1] - P[1]), d1 = Math.hypot(ray[i][0] - P[0], ray[i][1] - P[1]); if (d0 >= r && d1 < r) { const t = (d0 - r) / (d0 - d1); a = Math.atan2(ray[i - 1][1] + t * (ray[i][1] - ray[i - 1][1]) - P[1], ray[i - 1][0] + t * (ray[i][0] - ray[i - 1][0]) - P[0]); } } return a; };
  const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  const nearestGap = (a, b, t) => Math.max(...a.map((x) => Math.min(...b.map((y) => Math.abs(wrap(x + t - y))))));
  // Brute force: each ray's partner by exact doubling (BigInt: k · 2^m mod n, fractions compared cross-multiplied).
  const dbl = (k, n, m) => (BigInt(k) * (1n << BigInt(m))) % BigInt(n);
  const partnersBF = (Ts, d) => Ts.map((T) => { const t = dbl(T.k, T.n, T.pre + d); return Ts.findIndex((U) => dbl(U.k, U.n, U.pre) * BigInt(T.n) === t * BigInt(U.n)); });
  // Brute force: the ray-by-ray gaps on every circle, each offset unwrapped against the circle before.
  const readBF = (rays, P, circles, R0, pair) => { let prev = null; return circles.map((C) => {
    const a = rays.map((ry) => cutAt(ry, P, C.r / R0.size)), b = rays.map((ry) => cutAt(ry, P, C.r));
    if (a.concat(b).some((x) => x === null || !isFinite(x))) { prev = null; return null; }
    const o = a.map((x, i) => { let v = wrap(x + R0.turn - b[pair[i]]); if (prev) v = prev[i] + wrap(v - prev[i]); return v; });
    prev = o; return Math.max(...o.map(Math.abs)); }); };
  const reachBF = (qs, ss) => {
    const miss = (q) => q === null || Math.abs(q - 1) >= 0.05;
    for (let k = 0; k < qs.length; k++) if (miss(qs[k]) && (k === qs.length - 1 || miss(qs[k + 1]))) {
      if (!k) return { reach: null, toEdge: false };
      const e0 = Math.abs(qs[k - 1] - 1), e1 = qs[k] === null ? Infinity : Math.abs(qs[k] - 1), t = isFinite(e1) && e1 > e0 ? Math.min(1, Math.max(0, (0.05 - e0) / (e1 - e0))) : 0.5;
      return { reach: Math.exp(Math.log(ss[k - 1]) + t * (Math.log(ss[k]) - Math.log(ss[k - 1]))), toEdge: false };
    }
    return { reach: ss[ss.length - 1], toEdge: true };
  };
  ok(M.RUNGS >= 26 && M.PAST_ORDERS.join() === 'first,second,third,solved', 'rung 26 is the ladder\'s last rung; it reads the first, second, third orders and the solved equation');
  ok(M.doubleMod(1, 7, 1) === 2 && M.doubleMod(1, 7, 3) === 1 && M.doubleMod(5, 12, 2) === 8, 'doubleMod doubles an exact fraction mod 1');
  const rows = [];
  for (const c of M.COPY_LIST) for (const fk of M.FORK_LIST) {
    const tag = `rung 26 copy ${c.k}/${c.n}, the 1/${fk.n} bulb's fork`, V = M.wigglePast(c, fk), T = M.wiggleThird(c, fk), X = M.wiggleReach(c, fk);
    ok(!!V && V.T === T && V.X === X, `${tag}: worked out on top of rungs 24 and 25`);
    if (!V) continue;
    const R0 = V.R, P = V.point, F = R0.X, pair = partnersBF(F.Ts, F.loop);
    ok(V.pair.join() === pair.join() && pair.every((j) => j >= 0) && new Set(pair).size === pair.length, `${tag}: each ray's partner (2^l θ′ = 2^(l+d) θ) = brute-force doubling, one partner each: ${pair.join('')}`);
    ok(V.circles.length === X.circles.length && V.circles.every((C, i) => C.r === X.circles[i].r && C.past === X.circles[i].past && C.cutGap === X.circles[i].mgap) && V.edge === X.edge, `${tag}: rung 24's circles and edge to the bit`);
    // Before the edge the ray-followed gap = rung 24's nearest-cut gap (to rounding), circle by circle.
    const before = V.circles.slice(0, V.edge);
    ok(before.every((C) => C.mgap !== null && Math.abs(C.mgap - C.cutGap) < 1e-12 && Math.abs(C.mgap - nearestGap(C.mcuts2, C.mcuts, R0.turn)) < 1e-12), `${tag}: before the edge (${before.length} circles) the ray-by-ray gap = rung 24's cutGap`);
    // On every circle (past the edge too) the measured and predicted gaps = brute force (own cuts, own pairing, own unwrapping).
    const sets = { mgap: R0.mrays, first: V.S.rays.first, second: V.S.rays.cross, third: T.rays.cross3, solved: T.rays.solved };
    for (const [k, rs] of Object.entries(sets)) {
      const bf = readBF(rs, P, V.circles, R0, pair);
      ok(V.circles.every((C, i) => (C[k] === null && bf[i] === null) || (C[k] !== null && bf[i] !== null && Math.abs(C[k] - bf[i]) < 1e-12)), `${tag}: ${k} on all 13 circles = brute force, ray by ray`);
    }
    ok(V.circles.every((C) => C.mgap !== null), `${tag}: the measured gap is read on every circle out to the whole copy`);
    // Past the edge nearest-cut pairing reads less than the ray's own gap (it pairs with a neighbour): the edge was real.
    // On the 1/4 forks from half the copy on it does (offsets past 90°); on the 1/3 forks the nearest cut is still the
    // ray's own out to the whole copy (rung 24's edge was a caution there, not an error).
    if (fk.n === 4) ok(V.circles.slice(10).every((C) => C.cutGap !== null && C.mgap > C.cutGap * 1.1) && V.circles.slice(0, 10).every((C) => Math.abs(C.mgap - C.cutGap) < 1e-12), `${tag}: nearest-cut pairing agrees out to 0.3 of the copy, then undercounts (the ray's own offset passes 90°)`);
    if (fk.n === 3) ok(V.circles.every((C) => Math.abs(C.mgap - C.cutGap) < 1e-12), `${tag}: on the 1/3 forks the nearest cut stays the ray's own out to the whole copy`);
    // Each order's reach over all 13 circles = brute force.
    const ss = V.circles.map((C) => C.s);
    for (const k of M.PAST_ORDERS) {
      const qs = V.circles.map((C) => C.mgap && C[k] ? C.mgap / C[k] : null), b = reachBF(qs, ss), r = V.reach[k];
      ok(r.toEdge === b.toEdge && (r.reach === null ? b.reach === null : Math.abs(r.reach - b.reach) < 1e-9 * b.reach), `${tag}: where ${k} leaves 5% over all 13 circles = brute force (${b.toEdge ? 'holds to the whole copy' : b.reach && b.reach.toFixed(3)})`);
    }
    ok(V.worstBefore < 0.031, `${tag}: before the edge the solved equation is within 3.1% (${(V.worstBefore * 100).toFixed(1)}%), as rung 25 found`);
    ok(V.within, `${tag}: on every circle the solved equation's miss (measured cut against solved cut) is within what it drops (1.5× |h₂η² + h₃η³ + Hε² + Kε³| + 0.3°)`);
    ok(V.choices.right === (V.solved.toEdge ? 'whole' : V.solved.reach >= 0.5 ? 'most' : 'soon') && M.pastChoices(V.solved).ids.join() === 'whole,most,soon', `${tag}: the guess buckets (${V.choices.right})`);
    rows.push(V);
  }
  const by = (n) => rows.filter((V) => V.f.n === n);
  // The bound, stated and tested: the solved equation holds within 5% to the whole copy on the 1/2 and 1/3 forks;
  // on the 1/4 forks it leaves at 0.55–0.85 of the copy, or (1/9 · 8/63) holds at 5.0%; worst 7.6%.
  ok(rows.length === 12 && by(2).every((V) => V.solved.toEdge && V.worst < 0.031), '1/2 forks: the solved equation holds to the whole copy, within 3.1%: ' + by(2).map((V) => (V.worst * 100).toFixed(1) + '%').join(' '));
  ok(by(3).every((V) => V.solved.toEdge && V.worst < 0.03 && V.edge < 13), '1/3 forks: past the edge (0.3) it still holds to the whole copy, within 3%: ' + by(3).map((V) => (V.worstPast * 100).toFixed(1) + '%').join(' '));
  ok(by(4).every((V) => V.edge === 7 && V.worstPast > 0.045 && V.worstPast < 0.076 && (V.solved.toEdge || (V.solved.reach > 0.55 && V.solved.reach < 0.85))), '1/4 forks: past the edge (0.1) it holds out to 0.55–0.85 of the copy, worst 4.5–7.6% at the whole copy: ' + by(4).map((V) => (V.solved.toEdge ? 'whole' : V.solved.reach.toFixed(2)) + ' / ' + (V.worstPast * 100).toFixed(1) + '%').join(' '));
  ok(by(4).every((V) => V.leave.drop > 1.5 * V.leave.cut), '1/4 forks: where it leaves, the terms it drops are bigger than its miss (the equation, not other rays): ' + by(4).map((V) => (V.leave.cut * 180 / Math.PI).toFixed(1) + '° / ' + (V.leave.drop * 180 / Math.PI).toFixed(1) + '°').join(' '));
  ok(by(4).every((V) => !V.reach.third.toEdge && V.reach.third.reach < 0.13), '1/4 forks: read past the edge, the third order leaves 5% just past it (under 0.13 of the copy)');
  ok(rows.every((V) => M.wigglePast(V.c, V.f) === V), 'rung 26 is worked out once per copy × fork (cached)');
  for (const bad of [[{ k: 1, n: 3 }, { k: 1, n: 3 }], [{ k: 3, n: 7 }, { k: 2, n: 5 }]])
    ok(M.wigglePast(bad[0], bad[1]) === null, 'forks not offered are refused by rung 26: ' + JSON.stringify(bad));
  // URL: md=26&mc=&mt= round-trips beside the rule state, a Julia view and rungs 6..25; the circle is the view's zoom (rung 24's circles).
  const rv = M.reachView({ k: 7, n: 15 }, { k: 1, n: 4 }, 11), jv = M.normalize({ x: 0.1, y: -0.2, z: 4, j: 1, cx: -0.8, cy: 0.156 });
  const own = (v, md, tuned) => M.ownQuery(v, md, [1, 2, 1, 3], { p: 1, q: 3, b: 2 }, { p: 1, q: 2, b: 3 }, { p: 1, q: 4 }, { p: 2, q: 5 }, { k: 5, n: 12 }, { k: 1, n: 5 }, { k: 7, n: 15 }, tuned);
  const url = M.mergeSearch('?f=k&n=4&d=1', M.KEYS, own(rv, 26, { k: 1, n: 4 })), q = M.parseQuery(url), back = M.parseState(url);
  ok(M.parseLadder(url) === 26 && q.mc === '7.15' && q.mt === '1.4' && !back.j && back.z === rv.z && M.reachCircle(back, { k: 7, n: 15 }, { k: 1, n: 4 }) === 11 && R.parseState(url).f === 'k' && R.parseState(url).d === 1, 'md=26&mc=7.15&mt=1.4 at circle 0.7 round-trips beside the rule state: ' + url);
  const jurl = M.mergeSearch(url, M.KEYS, own(jv, 26, { k: 1, n: 4 })), jback = M.parseState(jurl);
  ok(M.parseLadder(jurl) === 26 && jback.j === 1 && jback.cx === -0.8 && JSON.stringify(M.viewFor(jurl)) === JSON.stringify(jback), 'md=26 beside a Julia view: the Julia view is kept and wins: ' + jurl);
  ok(JSON.stringify(M.viewFor(url)) === JSON.stringify(back) && JSON.stringify(M.viewFor('?md=26&mc=3.7')) === JSON.stringify(M.reachView({ k: 3, n: 7 }, M.FORK_START, M.REACH_START)) && JSON.stringify(M.viewFor('?md=26')) === JSON.stringify(M.HOME), 'the view a md=26 URL names wins; a bare ?md=26&mc=3.7 opens at its 1/3 fork, the 0.1 circle; ?md=26 alone names no copy');
  for (const [md, key, val] of [[25, 'mt', '1.3'], [24, 'mt', '1.3'], [20, 'mt', '1.3'], [15, 'mt', '1.3'], [13, 'mt', '2.7'], [12, 'mp', '1.5'], [11, 'ma', '5.12'], [10, 'mw', '2.5'], [9, 'mr', '1.4'], [8, 'mj', '1.2.1.3'], [7, 'mb', '1.3.1.2'], [6, 'mf', '1.2.1.3']]) {
    const u2 = M.mergeSearch(url, M.KEYS, own(md === 8 || md === 9 ? M.rayView({ p: 1, q: 3 }) : M.HOME, md, md === 13 ? { k: 2, n: 7 } : md >= 15 ? { k: 1, n: 3 } : null)), q2 = M.parseQuery(u2);
    ok(M.parseLadder(u2) === md && q2[key] === val && R.parseState(u2).f === 'k', `switching to rung ${md} from rung 26 leaves ${key}=${val}: ${u2}`);
    const b2 = M.mergeSearch(u2, M.KEYS, own(rv, 26, { k: 1, n: 4 })), q3 = M.parseQuery(b2);
    ok(M.parseLadder(b2) === 26 && q3.mc === '7.15' && q3.mt === '1.4' && M.reachCircle(M.parseState(b2), { k: 7, n: 15 }, { k: 1, n: 4 }) === 11, `and back to rung 26: ${b2}`);
  }
  ok(M.parseLadder('?md=26') === 26, 'md=26 opens rung 26');
  for (const bad of ['?md=40', '?md=026', '?md=26.0', '?md=2 6', '?md=twentysix', '?md=-26', '?md=261', '?md=99'])
    ok(M.parseLadder(bad) === 0, 'bad md falls back to closed: ' + bad);
  ok(!M.KEYS.some((kk) => R.KEYS.includes(kk)) && M.KEYS.length === 16, 'rung 26 adds no URL key (mc / mt + the view reused); no key shared with rule.js');
}

// --- the explorer's ladder, rung 27: the whole equation (log A and log ζ worked out whole at each c + ε) ---
{
  const cm = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]], cd = (a, b) => { const d = b[0] * b[0] + b[1] * b[1]; return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d]; };
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1]], ab = (a) => Math.hypot(a[0], a[1]), sq = (z, c) => { const s = cm(z, z); return [s[0] + c[0], s[1] + c[1]]; };
  const cutAt = (ray, P, r) => { let a = null; for (let i = 1; i < ray.length; i++) { const d0 = Math.hypot(ray[i - 1][0] - P[0], ray[i - 1][1] - P[1]), d1 = Math.hypot(ray[i][0] - P[0], ray[i][1] - P[1]); if (d0 >= r && d1 < r) { const t = (d0 - r) / (d0 - d1); a = Math.atan2(ray[i - 1][1] + t * (ray[i][1] - ray[i - 1][1]) - P[1], ray[i - 1][0] + t * (ray[i][0] - ray[i - 1][0]) - P[0]); } } return a; };
  const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  const readBF = (rays, P, circles, R0, pair) => { let prev = null; return circles.map((C) => {
    const a = rays.map((ry) => cutAt(ry, P, C.r / R0.size)), b = rays.map((ry) => cutAt(ry, P, C.r));
    if (a.concat(b).some((x) => x === null || !isFinite(x))) { prev = null; return null; }
    const o = a.map((x, i) => { let v = wrap(x + R0.turn - b[pair[i]]); if (prev) v = prev[i] + wrap(v - prev[i]); return v; });
    prev = o; return Math.max(...o.map(Math.abs)); }); };
  const reachBF = (qs, ss) => {
    const miss = (q) => q === null || Math.abs(q - 1) >= 0.05;
    for (let k = 0; k < qs.length; k++) if (miss(qs[k]) && (k === qs.length - 1 || miss(qs[k + 1]))) {
      if (!k) return { reach: null, toEdge: false };
      const e0 = Math.abs(qs[k - 1] - 1), e1 = qs[k] === null ? Infinity : Math.abs(qs[k] - 1), t = isFinite(e1) && e1 > e0 ? Math.min(1, Math.max(0, (0.05 - e0) / (e1 - e0))) : 0.5;
      return { reach: Math.exp(Math.log(ss[k - 1]) + t * (Math.log(ss[k]) - Math.log(ss[k - 1]))), toEdge: false };
    }
    return { reach: ss[ss.length - 1], toEdge: true };
  };
  // Brute force: c′'s loop point by plain Newton from w, z_L(c′) by plain iteration, A = z_L − w.
  const loopBF = (cp, d, w0) => { let W = w0; for (let it = 0; it < 80; it++) { let u = W, du = [1, 0]; for (let i = 0; i < d; i++) { du = cm([2 * u[0], 2 * u[1]], du); u = sq(u, cp); } W = sub(W, cd(sub(u, W), [du[0] - 1, du[1]])); } return W; };
  const ABF = (cp, L, d, w0) => { let z = [0, 0]; for (let i = 0; i < L; i++) z = sq(z, cp); return sub(z, loopBF(cp, d, w0)); };
  // Brute force: the ray point at c′ retraced by Newton on f^n(z) = its target at c, c walked from c to c′ in 256 steps (64 lose the deepest points).
  const retrace = (P, z0, n, cp) => {
    let t0 = z0; for (let i = 0; i < n; i++) t0 = sq(t0, P);
    let z = z0;
    for (let s = 1; s <= 256; s++) {
      const c = [P[0] + (cp[0] - P[0]) * s / 256, P[1] + (cp[1] - P[1]) * s / 256];
      for (let it = 0; it < 60; it++) { let x = z, d = [1, 0]; for (let i = 0; i < n; i++) { d = cm([2 * x[0], 2 * x[1]], d); x = sq(x, c); } const st = cd(sub(x, t0), d); z = sub(z, st); if (ab(st) < 1e-16 * Math.max(1, ab(z))) break; }
    }
    return z;
  };
  // Brute force: a parameter ray traced 8 points a level all the way (no 2% steps past depth 16), down to rIn round P.
  const dense = (k, N, P, rIn) => {
    const R = 100; let c = [R * Math.cos(2 * Math.PI * k / N), R * Math.sin(2 * Math.PI * k / N)]; const pts = [c];
    for (let j = 1; j < 8 * 4000; j++) {
      const t = j / 8, n = Math.ceil(t - 1e-12); let kn = k; for (let i = 0; i < n; i++) kn = (2 * kn) % N;
      const r = Math.pow(R, Math.pow(2, n - t)), an = 2 * Math.PI * kn / N, w = [r * Math.cos(an), r * Math.sin(an)];
      for (let it = 0; it < 64; it++) {
        let x = c, d = [1, 0];
        for (let i = 0; i < n; i++) { d = cm([2 * x[0], 2 * x[1]], d); d[0] += 1; x = sq(x, c); }
        const st = cd(sub(x, w), d); c = sub(c, st);
        if (ab(st) < 1e-15 * Math.max(1, ab(c))) break;
      }
      if (!isFinite(c[0])) break;
      pts.push(c);
      if (Math.hypot(c[0] - P[0], c[1] - P[1]) < rIn) break;
    }
    return pts;
  };
  ok(M.RUNGS >= 27 && M.WHOLE_ORDERS.join() === 'solved,hops,ray,whole', 'rung 27 is on the ladder; it reads the series pieces solved, A whole, ζ whole and both whole');
  const rows = [];
  for (const c of M.COPY_LIST) for (const fk of M.FORK_LIST) {
    const tag = `rung 27 copy ${c.k}/${c.n}, the 1/${fk.n} bulb's fork`, W = M.wiggleWhole(c, fk), V = M.wigglePast(c, fk);
    ok(!!W && W.V === V && W.T === V.T, `${tag}: worked out on top of rung 26`);
    if (!W) continue;
    const R0 = W.R, P = W.point, K = W.K, X = W.X;
    ok(W.circles.length === 13 && W.circles.every((C, i) => C.r === V.circles[i].r && C.mgap === V.circles[i].mgap && C.solved === V.circles[i].solved), `${tag}: rung 24's circles and rung 26's measured and solved gaps to the bit`);
    // The overlay (drawOver, rungs 20–27) ticks each circle's measured cuts: a rung 27 circle must carry them (a missing
    // pair once threw on open and left the whole ladder blank).
    ok(W.circles.every((C, i) => Array.isArray(C.mcuts) && Array.isArray(C.mcuts2) && C.mcuts === V.circles[i].mcuts && C.mcuts2 === V.circles[i].mcuts2), `${tag}: every circle carries its measured cuts for the overlay`);
    // The whole equation's pieces at c + ε = brute force, at the first ray's points nearest 0.1 and 1 × the copy.
    for (const sz of [0.1, 1]) {
      const p = W.points.filter((q) => q.Q.whole).reduce((b, q) => !b || Math.abs(Math.log(ab(q.Q.whole) / (sz * X.copy))) < Math.abs(Math.log(ab(b.Q.whole) / (sz * X.copy))) ? q : b, null), e = p.Q.whole, cp = [P[0] + e[0], P[1] + e[1]];
      const Lw = M.loopAt(cp, K.loop, p.Q.w), H = M.hopsWhole(cp, K.L, Lw), h = 1e-6 * ab(e);
      const Ax = sub(ABF([cp[0] + h, cp[1]], K.L, K.loop, Lw.w), ABF([cp[0] - h, cp[1]], K.L, K.loop, Lw.w)), Ay = sub(ABF([cp[0], cp[1] + h], K.L, K.loop, Lw.w), ABF([cp[0], cp[1] - h], K.L, K.loop, Lw.w));
      const al = [Ax[0] / (2 * h), Ax[1] / (2 * h)], alY = cd([Ay[0] / (2 * h), Ay[1] / (2 * h)], [0, 1]);
      ok(ab(sub(al, H.dA)) < 2e-5 * ab(H.dA) && ab(sub(alY, H.dA)) < 2e-5 * ab(H.dA) && ab(sub(H.A, ABF(cp, K.L, K.loop, Lw.w))) < 1e-12, `${tag}: at ${sz} × the copy, c + ε's own A and α = brute force (central differences along x and y)`);
      // β(c + ε): the slope of f^{L−1} in z at z = c′, by central differences.
      const fL = (z) => { for (let i = 1; i < K.L; i++) z = sq(z, cp); return z; }, hz = 1e-7 * ab(cp), bz = sub(fL([cp[0] + hz, cp[1]]), fL([cp[0] - hz, cp[1]])), be = M.betaAt(cp, K.L);
      ok(ab(sub([bz[0] / (2 * hz), bz[1] / (2 * hz)], be)) < 1e-5 * ab(be), `${tag}: at ${sz} × the copy, c + ε's own β = brute force`);
      // log ζ(c + ε): the ray point retraced at c′ by Newton (c walked there in 256 steps), L − 1 hops on, minus w(c′).
      const z0 = R0.jrays[0][p.j], n = Math.ceil(p.s - 1e-12), zr = retrace(P, z0, n, cp), Y = M.rayWhole(cp, (() => { const xs = [z0]; let x = z0; for (let i = 0; i < n; i++) { x = sq(x, P); xs.push(x); } return xs; })(), K.L, Lw.w, Lw.wp);
      const zeta = sub(fL(zr), Lw.w);
      ok(ab(sub(zr, Y.z)) < 1e-10 * Math.max(1, ab(zr)) && ab(sub(zeta, Y.zeta)) < 1e-7 * ab(zeta), `${tag}: at ${sz} × the copy, ζ(c + ε) = brute force (the ray point retraced at c + ε)`);
      ok(ab(sub(zr, cp)) < 1e-8 * ab(e), `${tag}: at ${sz} × the copy, the whole root's own ray point at c + ε is c + ε (the parameter ray's definition)`);
    }
    // Every root solves its own equation: |log A − log ζ| < 1e-10 beyond the rounding of A = z_L − w itself (64 ulps of
    // |z_L| + |w| over |A|: deep in, where A is 10⁻⁷ of z_L, that floor is 10⁻⁹), on every point of the first ray (Newton may stop short of a root only in the margin past the smallest circle / |ρ|).
    let worstRes = 0, worstFloor = 0;
    for (const p of W.points) for (const k of ['hops', 'ray', 'whole']) if (p.Q[k]) {
      const cp = [P[0] + p.Q[k][0], P[1] + p.Q[k][1]], Lw = M.loopAt(cp, K.loop, p.Q.w), H = M.hopsWhole(cp, K.L, Lw), floor = 64 * 2.2e-16 * (ab(H.zL) + ab(Lw.w)) / ab(H.A);
      worstRes = Math.max(worstRes, ab(p.Q.sides(k, p.Q[k]).g) - floor); worstFloor = Math.max(worstFloor, floor);
    }
    ok(worstRes < 1e-10 && W.points.length > 200 && W.points.every((p) => p.Q.whole || p.u < 1.5 * X.circles[0].r / R0.size / 3), `${tag}: every root solves its equation (residual beyond rounding ${worstRes.toExponential(1)}, rounding floor up to ${worstFloor.toExponential(1)}, ${W.points.length} points)`);
    ok(W.self < 1e-8, `${tag}: every whole root's own ray point is c + ε (worst ${W.self.toExponential(1)} relative)`);
    // The gaps of every order = brute force (rung 26's reader: own cuts, own pairing, own unwrapping).
    for (const [k, rs] of Object.entries({ solved: W.T.rays.solved, hops: W.rays.hops, ray: W.rays.ray, whole: W.rays.whole })) {
      const bf = readBF(rs, P, W.circles, R0, V.pair);
      ok(W.circles.every((C, i) => (C[k] === null && bf[i] === null) || (C[k] !== null && bf[i] !== null && Math.abs(C[k] - bf[i]) < 1e-12)), `${tag}: ${k} on all 13 circles = brute force, ray by ray`);
    }
    // The whole line = the parameter rays traced 8 points a level (brute force), to < 0.05% on every circle; the measured
    // rays (2% steps past depth 16) differ from both by what the whole line differs from them.
    const drays = R0.X.Ts.map((T) => dense(T.k, T.n, P, X.circles[0].r / R0.size / 3)), dg = readBF(drays, P, W.circles, R0, V.pair);
    const wd = Math.max(...W.circles.map((C, i) => Math.abs(C.whole / dg[i] - 1))), md = Math.max(...W.circles.map((C, i) => Math.abs(C.mgap / dg[i] - 1)));
    ok(wd < 5e-4 && Math.abs(md - W.worst.whole) < 0.003, `${tag}: the whole line's gaps = a parameter ray traced 8 points a level (worst ${(wd * 100).toFixed(3)}%); the measured rays' own steps differ by ${(md * 100).toFixed(2)}%`);
    const ss = W.circles.map((C) => C.s);
    for (const k of M.WHOLE_ORDERS) {
      const b = reachBF(W.circles.map((C) => C.mgap && C[k] ? C.mgap / C[k] : null), ss), r = W.reach[k];
      ok(r.toEdge === b.toEdge && (r.reach === null ? b.reach === null : Math.abs(r.reach - b.reach) < 1e-9 * b.reach), `${tag}: where ${k} leaves 5% = brute force (${b.toEdge ? 'holds to the whole copy' : b.reach && b.reach.toFixed(3)})`);
    }
    ok(W.reach.solved.toEdge === V.reach.solved.toEdge && W.reach.solved.reach === V.reach.solved.reach, `${tag}: the series pieces' reach is rung 26's`);
    ok(W.choices.right === M.wholeChoices(W.reach.solved, W.reach.whole).right && M.wholeChoices(W.reach.solved, W.reach.whole).ids.join() === 'whole,further,same', `${tag}: the guess buckets (${W.choices.right})`);
    rows.push(W);
  }
  ok(M.wholeChoices({ toEdge: false, reach: 0.6 }, { toEdge: false, reach: 0.8 }).right === 'further' && M.wholeChoices({ toEdge: false, reach: 0.6 }, { toEdge: false, reach: 0.65 }).right === 'same' && M.wholeChoices({ toEdge: true, reach: 1 }, { toEdge: false, reach: 0.9 }).right === 'same', 'the guess buckets: further (≥ 1.25×), same, whole');
  const by = (n) => rows.filter((W) => W.f.n === n);
  // The bound, stated and tested.
  ok(rows.length === 12 && rows.every((W) => W.reach.whole.toEdge && W.worst.whole < 0.025 && W.choices.right === 'whole'), 'the whole equation holds within 5% to the whole copy on all 12 (worst < 2.5%: the measured rays\' own steps): ' + rows.map((W) => (W.worst.whole * 100).toFixed(2) + '%').join(' '));
  ok(by(4).every((W) => !W.reach.solved.toEdge || W.worst.solved > 0.045), 'the 1/4 forks\' series pieces leave (or hold at 5.0%), as rung 26 found');
  ok(by(4).every((W) => W.reach.hops.toEdge && W.worst.hops < 0.035), '1/4 forks: A whole alone already holds to the whole copy (worst < 3.5%): ' + by(4).map((W) => (W.worst.hops * 100).toFixed(1) + '%').join(' '));
  ok(by(3).every((W) => !W.reach.ray.toEdge && !W.reach.hops.toEdge) && by(2).filter((W) => !W.reach.ray.toEdge).length >= 3, '1/2 and 1/3 forks: one side whole alone is worse (ζ whole leaves on all 1/3 and three 1/2 forks; A whole leaves on all 1/3): the two truncations had cancelled');
  ok(rows.every((W) => W.far && W.far.e > 0.95 && W.far.e < 1.05 && W.far.stretch > 0.75 && W.far.stretch < 0.92 && Math.abs(W.far.turn) < 12 * Math.PI / 180), 'at the whole copy c + ε\'s own λ is 0.75–0.92 of λ at c, turned under 12°');
  ok(rows.every((W) => M.wiggleWhole(W.c, W.f) === W), 'rung 27 is worked out once per copy × fork (cached)');
  for (const bad of [[{ k: 1, n: 3 }, { k: 1, n: 3 }], [{ k: 3, n: 7 }, { k: 2, n: 5 }]])
    ok(M.wiggleWhole(bad[0], bad[1]) === null, 'forks not offered are refused by rung 27: ' + JSON.stringify(bad));
  // URL: md=27&mc=&mt= round-trips beside the rule state, a Julia view and rungs 6..26.
  const rv = M.reachView({ k: 1, n: 9 }, { k: 1, n: 4 }, 12), jv = M.normalize({ x: 0.1, y: -0.2, z: 4, j: 1, cx: -0.8, cy: 0.156 });
  const own = (v, md, tuned) => M.ownQuery(v, md, [1, 2, 1, 3], { p: 1, q: 3, b: 2 }, { p: 1, q: 2, b: 3 }, { p: 1, q: 4 }, { p: 2, q: 5 }, { k: 5, n: 12 }, { k: 1, n: 5 }, { k: 1, n: 9 }, tuned);
  const url = M.mergeSearch('?f=s&n=3&d=2', M.KEYS, own(rv, 27, { k: 1, n: 4 })), q = M.parseQuery(url), back = M.parseState(url);
  ok(M.parseLadder(url) === 27 && q.mc === '1.9' && q.mt === '1.4' && !back.j && back.z === rv.z && M.reachCircle(back, { k: 1, n: 9 }, { k: 1, n: 4 }) === 12 && R.parseState(url).f === 's' && R.parseState(url).d === 2, 'md=27&mc=1.9&mt=1.4 at the whole-copy circle round-trips beside the rule state: ' + url);
  const jurl = M.mergeSearch(url, M.KEYS, own(jv, 27, { k: 1, n: 4 })), jback = M.parseState(jurl);
  ok(M.parseLadder(jurl) === 27 && jback.j === 1 && jback.cx === -0.8 && JSON.stringify(M.viewFor(jurl)) === JSON.stringify(jback), 'md=27 beside a Julia view: the Julia view is kept and wins: ' + jurl);
  ok(JSON.stringify(M.viewFor(url)) === JSON.stringify(back) && JSON.stringify(M.viewFor('?md=27&mc=3.7')) === JSON.stringify(M.reachView({ k: 3, n: 7 }, M.FORK_START, M.REACH_START)) && JSON.stringify(M.viewFor('?md=27')) === JSON.stringify(M.HOME), 'the view a md=27 URL names wins; a bare ?md=27&mc=3.7 opens at its 1/3 fork, the 0.1 circle; ?md=27 alone names no copy');
  for (const [md, key, val] of [[26, 'mt', '1.3'], [25, 'mt', '1.3'], [20, 'mt', '1.3'], [13, 'mt', '2.7'], [12, 'mp', '1.5'], [11, 'ma', '5.12'], [10, 'mw', '2.5'], [9, 'mr', '1.4'], [8, 'mj', '1.2.1.3'], [7, 'mb', '1.3.1.2'], [6, 'mf', '1.2.1.3']]) {
    const u2 = M.mergeSearch(url, M.KEYS, own(md === 8 || md === 9 ? M.rayView({ p: 1, q: 3 }) : M.HOME, md, md === 13 ? { k: 2, n: 7 } : md >= 15 ? { k: 1, n: 3 } : null)), q2 = M.parseQuery(u2);
    ok(M.parseLadder(u2) === md && q2[key] === val && R.parseState(u2).f === 's', `switching to rung ${md} from rung 27 leaves ${key}=${val}: ${u2}`);
    const b2 = M.mergeSearch(u2, M.KEYS, own(rv, 27, { k: 1, n: 4 })), q3 = M.parseQuery(b2);
    ok(M.parseLadder(b2) === 27 && q3.mc === '1.9' && q3.mt === '1.4' && M.reachCircle(M.parseState(b2), { k: 1, n: 9 }, { k: 1, n: 4 }) === 12, `and back to rung 27: ${b2}`);
  }
  ok(M.parseLadder('?md=27') === 27, 'md=27 opens rung 27');
  for (const bad of ['?md=40', '?md=027', '?md=27.0', '?md=2 7', '?md=twentyseven', '?md=-27', '?md=271', '?md=99'])
    ok(M.parseLadder(bad) === 0, 'bad md falls back to closed: ' + bad);
  ok(!M.KEYS.some((kk) => R.KEYS.includes(kk)) && M.KEYS.length === 16, 'rung 27 adds no URL key (mc / mt + the view reused); no key shared with rule.js');
}

// --- the explorer's ladder, rung 28: a finer ruler (the Mandelbrot rays traced 8 points a level all the way) ---
{
  const cm = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]], cd = (a, b) => { const d = b[0] * b[0] + b[1] * b[1]; return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d]; };
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1]], ab = (a) => Math.hypot(a[0], a[1]), sq = (z, c) => { const s = cm(z, z); return [s[0] + c[0], s[1] + c[1]]; };
  const cutAt = (ray, P, r) => { let a = null; for (let i = 1; i < ray.length; i++) { const d0 = Math.hypot(ray[i - 1][0] - P[0], ray[i - 1][1] - P[1]), d1 = Math.hypot(ray[i][0] - P[0], ray[i][1] - P[1]); if (d0 >= r && d1 < r) { const t = (d0 - r) / (d0 - d1); a = Math.atan2(ray[i - 1][1] + t * (ray[i][1] - ray[i - 1][1]) - P[1], ray[i - 1][0] + t * (ray[i][0] - ray[i - 1][0]) - P[0]); } } return a; };
  const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  const readBF = (rays, P, circles, R0, pair) => { let prev = null; return circles.map((C) => {
    const a = rays.map((ry) => cutAt(ry, P, C.r / R0.size)), b = rays.map((ry) => cutAt(ry, P, C.r));
    if (a.concat(b).some((x) => x === null || !isFinite(x))) { prev = null; return null; }
    const o = a.map((x, i) => { let v = wrap(x + R0.turn - b[pair[i]]); if (prev) v = prev[i] + wrap(v - prev[i]); return v; });
    prev = o; return Math.max(...o.map(Math.abs)); }); };
  // Nearest-cut reader (rungs 20, 24), brute force.
  const nearBF = (rays, P, r, R0) => { const a = rays.map((ry) => cutAt(ry, P, r / R0.size)), b = rays.map((ry) => cutAt(ry, P, r)); return Math.max(...a.map((x) => Math.min(...b.map((y) => Math.abs(wrap(x + R0.turn - y)))))); };
  const reachBF = (qs, ss) => {
    const miss = (q) => q === null || Math.abs(q - 1) >= 0.05;
    for (let k = 0; k < qs.length; k++) if (miss(qs[k]) && (k === qs.length - 1 || miss(qs[k + 1]))) {
      if (!k) return { reach: null, toEdge: false };
      const e0 = Math.abs(qs[k - 1] - 1), e1 = qs[k] === null ? Infinity : Math.abs(qs[k] - 1), t = isFinite(e1) && e1 > e0 ? Math.min(1, Math.max(0, (0.05 - e0) / (e1 - e0))) : 0.5;
      return { reach: Math.exp(Math.log(ss[k - 1]) + t * (Math.log(ss[k]) - Math.log(ss[k - 1]))), toEdge: false };
    }
    return { reach: ss[ss.length - 1], toEdge: true };
  };
  const sameReach = (r, b) => r.toEdge === b.toEdge && (r.reach === null ? b.reach === null : Math.abs(r.reach - b.reach) < 1e-9 * b.reach);
  const fitBF = (xs, ys) => { const n = xs.length, mx = xs.reduce((s, x) => s + x, 0) / n, my = ys.reduce((s, y) => s + y, 0) / n; let a = 0, b = 0; for (let i = 0; i < n; i++) { a += (xs[i] - mx) * (ys[i] - my); b += (xs[i] - mx) ** 2; } return a / b; };
  // Brute force: a parameter ray, Newton per point on z_n(c) = its Böttcher target, 8 points a level all the way, down to rIn round P.
  const dense = (k, N, P, rIn, S = 8) => {
    const R = 100; let c = [R * Math.cos(2 * Math.PI * k / N), R * Math.sin(2 * Math.PI * k / N)]; const pts = [c];
    for (let j = 1; j <= S * 4000; j++) {
      const t = j / S, n = Math.ceil(t - 1e-12); let kn = k; for (let i = 0; i < n; i++) kn = (2 * kn) % N;
      const r = Math.pow(R, Math.pow(2, n - t)), an = 2 * Math.PI * kn / N, w = [r * Math.cos(an), r * Math.sin(an)];
      for (let it = 0; it < 64; it++) {
        let x = c, d = [1, 0];
        for (let i = 0; i < n; i++) { d = cm([2 * x[0], 2 * x[1]], d); d[0] += 1; x = sq(x, c); }
        const st = cd(sub(x, w), d); c = sub(c, st);
        if (ab(st) < 1e-15 * Math.max(1, ab(c))) break;
      }
      if (!isFinite(c[0])) break;
      pts.push(c);
      if (Math.hypot(c[0] - P[0], c[1] - P[1]) < rIn) break;
    }
    return pts;
  };
  ok(M.RUNGS >= 29 && M.FINE_ORDERS.join() === 'first,second,third,solved,hops,ray,whole', 'rung 28 is followed by rung 29; it re-reads the first, second, third orders, the series pieces solved, A whole, ζ whole and both whole');
  const rows = [];
  for (const c of M.COPY_LIST) for (const fk of M.FORK_LIST) {
    const tag = `rung 28 copy ${c.k}/${c.n}, the 1/${fk.n} bulb's fork`, F = M.wiggleFine(c, fk), W = M.wiggleWhole(c, fk), V = M.wigglePast(c, fk);
    ok(!!F && F.W === W && F.V === V && M.fineReady(c, fk), `${tag}: worked out on top of rungs 26 and 27`);
    if (!F) continue;
    const R0 = F.R, P = F.point, X = F.X;
    ok(F.circles.length === 13 && F.circles.every((C, i) => C.r === X.circles[i].r && C.mgap === V.circles[i].mgap && Array.isArray(C.mcuts) && C.mcuts === X.circles[i].mcuts && C.mcuts2 === X.circles[i].mcuts2), `${tag}: rung 24's circles, rung 26's measured gaps and cuts to the bit`);
    // The fine rays = brute force (Newton per point, 8 a level), point by point, down past rung 20's smallest circle / |ρ|.
    const drays = R0.X.Ts.map((T) => dense(T.k, T.n, P, F.rIn));
    let worstPt = 0;
    F.rays.forEach((ry, i) => { ry.forEach((z, j) => { const q = drays[i][j]; worstPt = Math.max(worstPt, q ? ab(sub(z, q)) / Math.max(1e-300, ab(sub(q, P))) : Infinity); }); });
    ok(F.rays.every((ry, i) => ry.length === drays[i].length) && worstPt < 1e-9, `${tag}: the fine rays = brute force, 8 points a level (${F.rays.map((r) => r.length).join(', ')} points, worst ${worstPt.toExponential(1)} of the distance to c)`);
    ok(F.rIn < R0.decades[M.RATE_DECADES].r / R0.size / 2.9 && F.rays.every((ry) => Math.hypot(ry[ry.length - 1][0] - P[0], ry[ry.length - 1][1] - P[1]) < F.rIn), `${tag}: every fine ray reaches inside a third of rung 20's smallest circle / |ρ| (and rung 24's)`);
    // The fine gaps on all 13 circles = brute force (rung 26's reader on the brute-force rays).
    const fg = readBF(drays, P, F.circles, R0, F.pair);
    ok(F.circles.every((C, i) => C.fgap !== null && fg[i] !== null && Math.abs(C.fgap / fg[i] - 1) < 1e-9), `${tag}: the fine gaps on all 13 circles = brute force, ray by ray`);
    // The fine ruler has converged: 16 points a level reads the same gaps within 0.05%.
    const r16 = R0.X.Ts.map((T) => M.traceFineRay(T.k, T.n, P, F.rIn, 16)), g16 = readBF(r16, P, F.circles, R0, F.pair), conv = Math.max(...F.circles.map((C, i) => Math.abs(C.fgap / g16[i] - 1)));
    ok(conv < 1.5e-3, `${tag}: 16 points a level reads the fine gaps within 0.15% (${(conv * 100).toFixed(3)}%): the fine ruler has converged`);
    // Rung 27's whole line = the fine ruler, < 0.05% on every circle.
    ok(F.worst.fine.whole < 5e-4 && F.circles.every((C) => Math.abs(C.fwhole - 1) < 5e-4), `${tag}: rung 27's whole line = the fine ruler (worst ${(F.worst.fine.whole * 100).toFixed(4)}%)`);
    // The ruler's own noise: coarse / fine on each circle.
    const nz = Math.max(...F.circles.map((C) => Math.abs(C.mgap / C.fgap - 1)));
    ok(Math.abs(F.noise - nz) < 1e-15 && F.noise < 0.025, `${tag}: the coarse ruler's own noise, worst ${(F.noise * 100).toFixed(2)}%`);
    // Every re-read reach = brute force; the coarse reaches are rungs 26 and 27's.
    const ss = F.circles.map((C) => C.s);
    for (const k of M.FINE_ORDERS) {
      const qf = F.circles.map((C, i) => fg[i] && C[k] ? fg[i] / C[k] : null), qc = F.circles.map((C) => C.mgap && C[k] ? C.mgap / C[k] : null), bf = reachBF(qf, ss), bc = reachBF(qc, ss);
      ok(sameReach(F.fine[k], bf) && sameReach(F.coarse[k], bc) && F.coarse[k] === (['hops', 'ray', 'whole'].includes(k) ? W.reach[k] : V.reach[k]), `${tag}: ${k}: coarse ${bc.toEdge ? 'whole copy' : bc.reach && bc.reach.toFixed(3)} → fine ${bf.toEdge ? 'whole copy' : bf.reach && bf.reach.toFixed(3)} = brute force`);
      ok(Math.abs(F.move[k] - (M.reachNum(F.fine[k]) - M.reachNum(F.coarse[k]))) < 1e-15, `${tag}: ${k}: the move is fine − coarse`);
    }
    // Rung 24's own reader (nearest cut, before its edge) for the first and second orders = brute force.
    const held = X.circles.slice(0, X.edge), hs = held.map((C) => C.s);
    for (const k of ['first', 'second']) {
      const b = reachBF(held.map((C) => C[k] ? nearBF(drays, P, C.r, R0) / C[k] : null), hs);
      ok(sameReach(F.r24.fine[k], b) && F.r24.coarse[k] === X[k], `${tag}: rung 24's ${k} order, read before the edge: coarse ${X[k].toEdge ? 'to the edge' : X[k].reach.toFixed(3)} → fine ${b.toEdge ? 'to the edge' : b.reach.toFixed(3)} = brute force`);
    }
    // Rung 20's slope and climb, rung 21's measured / predicted, on the fine rays = brute force.
    const dec = R0.decades.map((D) => nearBF(drays, P, D.r, R0)), sl = fitBF(R0.decades.map((D) => Math.log10(D.r)), dec.map(Math.log10));
    const cl = fitBF(R0.decades.map((D) => D.d), dec.map((g, i) => (g / R0.decades[i].r) / (dec[0] / R0.decades[0].r))), Lg = M.wiggleLog(c, fk);
    ok(Math.abs(F.rate.slope.fine - sl) < 1e-9 && Math.abs(F.rate.climb.fine - cl) < 1e-9 && Math.abs(F.rate.ratio.fine - cl / (Lg.b / (dec[0] / R0.decades[0].r))) < 1e-9 && F.rate.slope.coarse === R0.mslope && F.rate.climb.coarse === R0.climb && F.rate.ratio.coarse === Lg.ratio,
      `${tag}: rung 20's slope ${R0.mslope.toFixed(4)} → ${sl.toFixed(4)}, climb ${R0.climb.toFixed(3)} → ${cl.toFixed(3)}, rung 21's measured / predicted ${Lg.ratio.toFixed(3)} → ${F.rate.ratio.fine.toFixed(3)} = brute force`);
    ok(F.choices.right === M.fineChoices(F.coarse.solved, F.fine.solved).right && M.fineChoices(F.coarse.solved, F.fine.solved).ids.join() === 'out,stays,in', `${tag}: the guess buckets (${F.choices.right})`);
    rows.push(F);
  }
  ok(M.fineChoices({ toEdge: false, reach: 0.6 }, { toEdge: false, reach: 0.66 }).right === 'out' && M.fineChoices({ toEdge: false, reach: 0.6 }, { toEdge: false, reach: 0.64 }).right === 'stays' && M.fineChoices({ toEdge: true, reach: 1 }, { toEdge: false, reach: 0.9 }).right === 'in' && M.fineChoices({ toEdge: false, reach: 0.97 }, { toEdge: true, reach: 1 }).right === 'stays', 'the guess buckets: out / in past 0.05 of the copy, stays within it (to the whole copy reads 1)');
  const by = (n) => rows.filter((F) => F.f.n === n), all = (fn) => rows.every(fn);
  // The moved numbers, stated and tested.
  ok(rows.length === 12 && all((F) => F.noise > 0.001 && F.noise < 0.025) && Math.max(...rows.map((F) => F.noise)) > 0.02, 'the coarse ruler\'s noise: 0.1–2.4% at worst per copy × fork: ' + rows.map((F) => (F.noise * 100).toFixed(2) + '%').join(' '));
  ok(all((F) => M.FINE_ORDERS.every((k) => Math.abs(F.move[k]) < 0.05)) && all((F) => F.choices.right === 'stays'), 'no reach of any order moves by 0.05 of the copy on the fine ruler; the guess is "stays" on all 12');
  const big = rows.reduce((b, F) => M.FINE_ORDERS.reduce((bb, k) => Math.abs(F.move[k]) > bb.m ? { m: Math.abs(F.move[k]), F, k } : bb, b), { m: 0 });
  ok(big.F.c.n === 9 && big.F.f.n === 2 && big.k === 'first' && big.m > 0.02 && big.m < 0.05, `the biggest move: 1/9 · 8/63's 1/2 fork's first order, ${M.reachNum(big.F.coarse.first).toFixed(2)} → ${M.reachNum(big.F.fine.first).toFixed(2)} (the noisiest ruler, 2.4%)`);
  ok(by(4).every((F) => F.coarse.solved.toEdge === F.fine.solved.toEdge && (F.fine.solved.toEdge || (F.fine.solved.reach > 0.59 && F.fine.solved.reach < 0.8))), '1/4 forks: the solved equation still leaves 5% at 0.60–0.79 of the copy on the fine ruler (1/9 · 8/63\'s holds): ' + by(4).map((F) => (F.fine.solved.toEdge ? 'whole' : F.coarse.solved.reach.toFixed(3) + '→' + F.fine.solved.reach.toFixed(3))).join(' '));
  ok(all((F) => Math.abs(F.worst.fine.solved - F.worst.coarse.solved) < 0.004) && by(2).every((F) => F.worst.fine.solved > 0.02 && F.worst.fine.solved < 0.032) && by(4).every((F) => F.worst.fine.solved > 0.049 && F.worst.fine.solved < 0.076), 'the solved equation\'s worst miss moves by under 0.4 points: 1/2 forks 2.3–3.1%, 1/4 forks 5.0–7.5% on the fine ruler');
  ok(all((F) => F.worst.coarse.whole > 0.001 && F.worst.fine.whole < 1e-7), 'rung 27\'s whole equation: 0.1–2.4% on the coarse ruler, under 10⁻⁷ on the fine one on all 12: the same points (the 2.4% was the ruler)');
  ok(all((F) => Math.abs(F.rate.slope.fine - F.rate.slope.coarse) < 0.002 && F.rate.slope.fine > 0.85 && F.rate.slope.fine < 0.88), 'rung 20\'s slopes move by under 0.002 (still 0.85–0.88, about 7× a decade): ' + rows.map((F) => F.rate.slope.fine.toFixed(3)).join(' '));
  ok(all((F) => Math.abs(F.rate.climb.fine - F.rate.climb.coarse) < 0.015 && F.rate.climb.fine > 0.5) && all((F) => Math.abs(F.rate.ratio.fine - F.rate.ratio.coarse) < 0.02 && F.rate.ratio.fine > 0.85 && F.rate.ratio.fine < 1.15), 'rung 21\'s climb moves by under 0.015, its measured / predicted by under 0.02 (still within 15%): the noise hid no trend and invented none');
  ok(all((F) => ['first', 'second'].every((k) => F.r24.coarse[k].toEdge === F.r24.fine[k].toEdge && Math.abs(M.reachNum(F.r24.fine[k]) - M.reachNum(F.r24.coarse[k])) < 0.05)), 'rung 24\'s own reaches (before the edge) move by under 0.05 too');
  ok(all((F) => M.wiggleFine(F.c, F.f) === F), 'rung 28 is worked out once per copy × fork (cached)');
  for (const bad of [[{ k: 1, n: 3 }, { k: 1, n: 3 }], [{ k: 3, n: 7 }, { k: 2, n: 5 }]])
    ok(M.wiggleFine(bad[0], bad[1]) === null && !M.fineReady(bad[0], { k: 9, n: 9 }), 'forks not offered are refused by rung 28: ' + JSON.stringify(bad));
  // URL: md=28&mc=&mt= round-trips beside the rule state, a Julia view and rungs 6..27.
  const rv = M.reachView({ k: 1, n: 5 }, { k: 1, n: 4 }, 11), jv = M.normalize({ x: 0.1, y: -0.2, z: 4, j: 1, cx: -0.8, cy: 0.156 });
  const own = (v, md, tuned) => M.ownQuery(v, md, [1, 2, 1, 3], { p: 1, q: 3, b: 2 }, { p: 1, q: 2, b: 3 }, { p: 1, q: 4 }, { p: 2, q: 5 }, { k: 5, n: 12 }, { k: 1, n: 5 }, { k: 1, n: 5 }, tuned);
  const url = M.mergeSearch('?f=t&n=6&d=1&ta=40', M.KEYS, own(rv, 28, { k: 1, n: 4 })), q = M.parseQuery(url), back = M.parseState(url);
  ok(M.parseLadder(url) === 28 && q.mc === '1.5' && q.mt === '1.4' && !back.j && back.z === rv.z && M.reachCircle(back, { k: 1, n: 5 }, { k: 1, n: 4 }) === 11 && R.parseState(url).f === 't' && R.parseState(url).d === 1 && q.ta === '40', 'md=28&mc=1.5&mt=1.4 at circle 0.7 round-trips beside the rule state: ' + url);
  const jurl = M.mergeSearch(url, M.KEYS, own(jv, 28, { k: 1, n: 4 })), jback = M.parseState(jurl);
  ok(M.parseLadder(jurl) === 28 && jback.j === 1 && jback.cx === -0.8 && JSON.stringify(M.viewFor(jurl)) === JSON.stringify(jback), 'md=28 beside a Julia view: the Julia view is kept and wins: ' + jurl);
  ok(JSON.stringify(M.viewFor(url)) === JSON.stringify(back) && JSON.stringify(M.viewFor('?md=28&mc=3.7')) === JSON.stringify(M.reachView({ k: 3, n: 7 }, M.FORK_START, M.REACH_START)) && JSON.stringify(M.viewFor('?md=28')) === JSON.stringify(M.HOME), 'the view a md=28 URL names wins; a bare ?md=28&mc=3.7 opens at its 1/3 fork, the 0.1 circle; ?md=28 alone names no copy');
  for (const [md, key, val] of [[27, 'mt', '1.3'], [26, 'mt', '1.3'], [25, 'mt', '1.3'], [24, 'mt', '1.3'], [20, 'mt', '1.3'], [13, 'mt', '2.7'], [12, 'mp', '1.5'], [11, 'ma', '5.12'], [10, 'mw', '2.5'], [9, 'mr', '1.4'], [8, 'mj', '1.2.1.3'], [7, 'mb', '1.3.1.2'], [6, 'mf', '1.2.1.3']]) {
    const u2 = M.mergeSearch(url, M.KEYS, own(md === 8 || md === 9 ? M.rayView({ p: 1, q: 3 }) : M.HOME, md, md === 13 ? { k: 2, n: 7 } : md >= 15 ? { k: 1, n: 3 } : null)), q2 = M.parseQuery(u2);
    ok(M.parseLadder(u2) === md && q2[key] === val && R.parseState(u2).f === 't', `switching to rung ${md} from rung 28 leaves ${key}=${val}: ${u2}`);
    const b2 = M.mergeSearch(u2, M.KEYS, own(rv, 28, { k: 1, n: 4 })), q3 = M.parseQuery(b2);
    ok(M.parseLadder(b2) === 28 && q3.mc === '1.5' && q3.mt === '1.4' && M.reachCircle(M.parseState(b2), { k: 1, n: 5 }, { k: 1, n: 4 }) === 11, `and back to rung 28: ${b2}`);
  }
  ok(M.parseLadder('?md=28') === 28, 'md=28 opens rung 28');
  for (const bad of ['?md=40', '?md=028', '?md=28.0', '?md=2 8', '?md=twentyeight', '?md=-28', '?md=281', '?md=99'])
    ok(M.parseLadder(bad) === 0, 'bad md falls back to closed: ' + bad);
  ok(!M.KEYS.some((kk) => R.KEYS.includes(kk)) && M.KEYS.length === 16, 'rung 28 adds no URL key (mc / mt + the view reused); no key shared with rule.js');
}

// --- the explorer's ladder, rung 29: where the series leaves, predicted (from J_c alone, before measuring) ---
{
  const cm = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]], cd = (a, b) => { const d = b[0] * b[0] + b[1] * b[1]; return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d]; };
  const ad = (a, b) => [a[0] + b[0], a[1] + b[1]], sc = (a, k) => [a[0] * k, a[1] * k], ab = (a) => Math.hypot(a[0], a[1]);
  const clg = (a) => [Math.log(ab(a)), Math.atan2(a[1], a[0])];
  const reachBF = (qs, ss) => {
    const miss = (q) => q === null || Math.abs(q - 1) >= 0.05;
    for (let k = 0; k < qs.length; k++) if (miss(qs[k]) && (k === qs.length - 1 || miss(qs[k + 1]))) {
      if (!k) return { reach: null, toEdge: false };
      const e0 = Math.abs(qs[k - 1] - 1), e1 = qs[k] === null ? Infinity : Math.abs(qs[k] - 1), t = isFinite(e1) && e1 > e0 ? Math.min(1, Math.max(0, (0.05 - e0) / (e1 - e0))) : 0.5;
      return { reach: Math.exp(Math.log(ss[k - 1]) + t * (Math.log(ss[k]) - Math.log(ss[k - 1]))), toEdge: false };
    }
    return { reach: ss[ss.length - 1], toEdge: true };
  };
  const sameReach = (r, b) => r.toEdge === b.toEdge && (r.reach === null ? b.reach === null : Math.abs(r.reach - b.reach) < 1e-9 * b.reach);
  const num = (r) => r.toEdge ? 1 : r.reach === null ? 0 : r.reach;
  ok(M.RUNGS >= 30 && typeof M.wiggleSign === 'function', 'rung 29 is followed by rung 30 (its sign)');
  const rows = [];
  for (const c of M.COPY_LIST) for (const fk of M.FORK_LIST) {
    const tag = `rung 29 copy ${c.k}/${c.n}, the 1/${fk.n} bulb's fork`, Q = M.wiggleLeave(c, fk), F = M.wiggleFine(c, fk);
    ok(!!Q && Q.F === F && Q.measured === F.fine.solved && M.fineReady(c, fk), `${tag}: worked out on top of rung 28 (the measured reach is the fine ruler's)`);
    if (!Q) continue;
    const V = F.V, T = V.T, S = V.S, R0 = F.R, P = F.point, J = S.J, lam = S.lam, co = T.co, jr = R0.jrays[0];
    // Brute force: the dropped terms at every point of the first Julia ray (h₂η² + h₃η³ + Hu² + Ku³, u = λη, H and K from E, F there).
    const bf = [];
    for (let j = 1; j < jr.length; j++) {
      const eta = [jr[j][0] - P[0], jr[j][1] - P[1]], u = cm(lam, eta), B = M.rayBendAt(P, jr[j], j / 8, J.L, J.W);
      if (![B.E[0], B.E[1], B.F[0], B.F[1]].every(isFinite)) continue;
      const H = ad(sc(B.E, 0.5), co.ha), K = ad(sc(B.F, 1 / 6), sc(co.k3, -1)), hop = ad(cm(co.h2, cm(eta, eta)), cm(co.h3, cm(cm(eta, eta), eta)));
      bf.push({ u: ab(u), eta, z: jr[j], zeta: B.zeta, hop, d: ad(hop, ad(cm(H, cm(u, u)), cm(K, cm(cm(u, u), u)))) });
    }
    ok(Q.drops.length === bf.length && Q.drops.every((p, i) => p.u === bf[i].u && ab(ad(p.d, sc(bf[i].d, -1))) <= 1e-12 * Math.max(1e-300, ab(bf[i].d))), `${tag}: the dropped terms along the first Julia ray = brute force at all ${bf.length} points`);
    // The hops' dropped terms are what rung 22's βη e^{b₂η} leaves out of the Julia side itself: log(ζ / βη) − b₂η, ζ = f^{L−1}(z) − w at the ray point, to O(η⁴).
    const small = bf.filter((p) => p.u < 0.05 * F.X.copy && p.u > 0.005 * F.X.copy), bad = small.filter((p) => { const ex = ad(clg(cd(p.zeta, cm(J.beta, p.eta))), sc(cm(co.b2, p.eta), -1)); ex[1] = Math.atan2(Math.sin(ex[1]), Math.cos(ex[1])); return ab(ad(ex, sc(p.hop, -1))) > 0.25 * ab(p.hop); });
    ok(small.length > 8 && bad.length === 0, `${tag}: h₂η² + h₃η³ = log(ζ / βη) − b₂η on the Julia ray (to O(η⁴), ${small.length} points from 0.005 to 0.05 of the copy)`);
    // The prediction on each circle = brute force: nearest point (log distance, full scan) on r and on r / |ρ|, their difference over the solved gap.
    const near = (r) => bf.reduce((b, p) => !b || Math.abs(Math.log(p.u / r)) < Math.abs(Math.log(b.u / r)) ? p : b, null).d;
    const pred = F.circles.map((C) => { const dd = ab(ad(near(C.r), sc(near(C.r / R0.size), -1))); return C.solved ? dd / C.solved : null; });
    ok(Q.circles.length === 13 && Q.circles.every((C, i) => C.r === F.circles[i].r && C.solved === F.circles[i].solved && Math.abs(C.pred - pred[i]) <= 1e-12 * pred[i] && C.meas === Math.abs(F.circles[i].fsolved - 1)), `${tag}: the predicted miss on all 13 circles = brute force (|δ(r) − δ(r / |ρ|)| over the solved gap); the measured one is rung 28's fine ruler`);
    const ss = F.circles.map((C) => C.s), bp = reachBF(pred.map((p) => p === null ? null : 1 + p), ss), bn = reachBF(F.circles.map((C) => C.solved ? 1 + ab(near(C.r)) / C.solved : null), ss);
    ok(sameReach(Q.predicted, bp) && sameReach(Q.naive, bn), `${tag}: the predicted reach = brute force (${bp.toEdge ? 'holds' : bp.reach.toFixed(3)}; one circle alone: ${bn.toEdge ? 'holds' : bn.reach.toFixed(3)})`);
    ok(Math.abs(Q.off - (num(F.fine.solved) - num(bp))) < 1e-15 && Q.choices.right === (Math.abs(Q.off) <= 0.1 ? 'close' : Q.off > 0 ? 'further' : 'nearer') && Q.choices.ids.join() === 'further,close,nearer', `${tag}: off by ${Q.off.toFixed(3)} (measured − predicted), the guess "${Q.choices.right}"`);
    rows.push(Q);
  }
  ok(M.leaveChoices({ toEdge: false, reach: 0.6 }, { toEdge: false, reach: 0.71 }).right === 'further' && M.leaveChoices({ toEdge: false, reach: 0.6 }, { toEdge: false, reach: 0.69 }).right === 'close' && M.leaveChoices({ toEdge: false, reach: 0.8 }, { toEdge: false, reach: 0.6 }).right === 'nearer' && M.leaveChoices({ toEdge: true, reach: 1 }, { toEdge: true, reach: 1 }).right === 'close' && M.leaveChoices({ toEdge: false, reach: 0.75 }, { toEdge: true, reach: 1 }).right === 'further', 'the guess buckets: further / nearer past 0.1 of the copy, close within it (holding reads 1)');
  const by = (n) => rows.filter((Q) => Q.f.n === n), rg = (xs, d) => Math.min(...xs).toFixed(d) + '–' + Math.max(...xs).toFixed(d), pcs = (xs) => rg(xs.map((x) => x * 100), 1);
  // The stated bounds.
  ok(rows.length === 12 && by(2).concat(by(3)).every((Q) => Q.predicted.toEdge && Q.measured.toEdge && Q.choices.right === 'close'), 'on all eight 1/2 and 1/3 forks the dropped terms say "holds" and the solved equation holds');
  ok(pcs(by(2).map((Q) => Q.worst.pred)) === '2.1–2.4' && pcs(by(2).map((Q) => Q.worst.meas)) === '2.3–3.1' && pcs(by(3).map((Q) => Q.worst.pred)) === '3.4–4.5' && pcs(by(3).map((Q) => Q.worst.meas)) === '1.1–2.9', 'worst miss, predicted against measured: 1/2 forks 2.1–2.4% against 2.3–3.1%, 1/3 forks 3.4–4.5% against 1.1–2.9%');
  const p4 = by(4), l4 = p4.filter((Q) => !Q.measured.toEdge);
  ok(p4.every((Q) => !Q.predicted.toEdge) && rg(p4.map((Q) => Q.predicted.reach), 2) === '0.62–0.82' && rg(l4.map((Q) => Q.measured.reach), 2) === '0.60–0.79' && l4.length === 3 && p4.find((Q) => Q.measured.toEdge).c.n === 9, '1/4 forks: predicted to leave at 0.62–0.82 of the copy, measured 0.60–0.79 (1/9 · 8/63\'s holds): ' + p4.map((Q) => Q.predicted.reach.toFixed(3) + '/' + num(Q.measured).toFixed(3)).join(' '));
  ok(p4.filter((Q) => Math.abs(Q.off) <= 0.1).map((Q) => Q.c.k + '/' + Q.c.n).join() === '3/7' && Math.max(...p4.map((Q) => Math.abs(Q.off))).toFixed(2) === '0.25' && p4.map((Q) => Math.abs(Q.off).toFixed(2)).join() === '0.10,0.17,0.23,0.25', 'per copy only 3/7 · 4/7\'s 1/4 fork is within 0.1; the others are 0.17, 0.23, 0.25 off');
  const w3 = p4.filter((Q) => Q.c.n !== 9);
  ok(pcs(w3.map((Q) => Q.worst.pred)) === '6.9–8.6' && pcs(w3.map((Q) => Q.worst.meas)) === '6.6–7.5', 'the size at the whole copy is right on three of the four 1/4 forks: 6.9–8.6% predicted, 6.6–7.5% measured');
  // A size has no sign: the measured miss swings through zero between 0.3 and 0.5 of the copy on the 1/4 forks.
  const q = (Q, s) => Q.circles.find((C) => C.s === s).q - 1, s7 = p4.find((Q) => Q.c.n === 15);
  ok(p4.every((Q) => q(Q, 0.3) > 0.01 && q(Q, 0.5) < -0.01) && q(s7, 0.3).toFixed(3) === '0.028' && q(s7, 0.5).toFixed(3) === '-0.032', 'the 1/4 forks\' measured miss changes sign between 0.3 and 0.5 of the copy (7/15 · 8/15: +2.8% → −3.2%)');
  // Read on one circle (rung 26's size), the same terms leave far too soon.
  ok(by(3).every((Q) => !Q.naive.toEdge) && rg(by(3).map((Q) => Q.naive.reach), 2) === '0.75–0.88' && rg(p4.map((Q) => Q.naive.reach), 2) === '0.34–0.41' && by(2).every((Q) => Q.naive.toEdge) && rows.every((Q) => num(Q.naive) <= num(Q.predicted)), 'read on one circle the dropped terms say the 1/3 forks leave at 0.75–0.88 and the 1/4 forks at 0.34–0.41: always sooner than read between the two circles');
  ok(p4.every((Q) => { const C = Q.circles[12], k = C.dOut / C.solved / C.meas; return k > 1.9 && k < 4; }), 'on one circle the dropped terms are about 2–4× the miss (the 1/4 forks at the whole copy): ' + p4.map((Q) => (Q.circles[12].dOut / Q.circles[12].solved / Q.circles[12].meas).toFixed(2)).join(' '));
  ok(rows.every((Q) => M.wiggleLeave(Q.c, Q.f) === Q), 'rung 29 is worked out once per copy × fork (cached)');
  for (const bad of [[{ k: 1, n: 3 }, { k: 1, n: 3 }], [{ k: 3, n: 7 }, { k: 2, n: 5 }]])
    ok(M.wiggleLeave(bad[0], bad[1]) === null, 'forks not offered are refused by rung 29: ' + JSON.stringify(bad));
  // URL: md=29&mc=&mt= round-trips beside the rule state, a Julia view and rungs 6..28.
  const rv = M.reachView({ k: 7, n: 15 }, { k: 1, n: 4 }, 10), jv = M.normalize({ x: 0.1, y: -0.2, z: 4, j: 1, cx: -0.8, cy: 0.156 });
  const own = (v, md, tuned) => M.ownQuery(v, md, [1, 2, 1, 3], { p: 1, q: 3, b: 2 }, { p: 1, q: 2, b: 3 }, { p: 1, q: 4 }, { p: 2, q: 5 }, { k: 5, n: 12 }, { k: 1, n: 5 }, { k: 7, n: 15 }, tuned);
  const url = M.mergeSearch('?f=k&n=4&d=2&ta=40', M.KEYS, own(rv, 29, { k: 1, n: 4 })), uq = M.parseQuery(url), back = M.parseState(url);
  ok(M.parseLadder(url) === 29 && uq.mc === '7.15' && uq.mt === '1.4' && !back.j && back.z === rv.z && M.reachCircle(back, { k: 7, n: 15 }, { k: 1, n: 4 }) === 10 && R.parseState(url).f === 'k' && R.parseState(url).d === 2 && uq.ta === '40', 'md=29&mc=7.15&mt=1.4 at circle 0.5 round-trips beside the rule state: ' + url);
  const jurl = M.mergeSearch(url, M.KEYS, own(jv, 29, { k: 1, n: 4 })), jback = M.parseState(jurl);
  ok(M.parseLadder(jurl) === 29 && jback.j === 1 && jback.cx === -0.8 && JSON.stringify(M.viewFor(jurl)) === JSON.stringify(jback), 'md=29 beside a Julia view: the Julia view is kept and wins: ' + jurl);
  ok(JSON.stringify(M.viewFor(url)) === JSON.stringify(back) && JSON.stringify(M.viewFor('?md=29&mc=3.7')) === JSON.stringify(M.reachView({ k: 3, n: 7 }, M.FORK_START, M.REACH_START)) && JSON.stringify(M.viewFor('?md=29')) === JSON.stringify(M.HOME), 'the view a md=29 URL names wins; a bare ?md=29&mc=3.7 opens at its 1/3 fork, the 0.1 circle; ?md=29 alone names no copy');
  for (const [md, key, val] of [[28, 'mt', '1.3'], [27, 'mt', '1.3'], [26, 'mt', '1.3'], [25, 'mt', '1.3'], [24, 'mt', '1.3'], [22, 'mt', '1.3'], [20, 'mt', '1.3'], [13, 'mt', '2.7'], [12, 'mp', '1.5'], [11, 'ma', '5.12'], [10, 'mw', '2.5'], [9, 'mr', '1.4'], [8, 'mj', '1.2.1.3'], [7, 'mb', '1.3.1.2'], [6, 'mf', '1.2.1.3']]) {
    const u2 = M.mergeSearch(url, M.KEYS, own(md === 8 || md === 9 ? M.rayView({ p: 1, q: 3 }) : M.HOME, md, md === 13 ? { k: 2, n: 7 } : md >= 15 ? { k: 1, n: 3 } : null)), q2 = M.parseQuery(u2);
    ok(M.parseLadder(u2) === md && q2[key] === val && R.parseState(u2).f === 'k', `switching to rung ${md} from rung 29 leaves ${key}=${val}: ${u2}`);
    const b2 = M.mergeSearch(u2, M.KEYS, own(rv, 29, { k: 1, n: 4 })), q3 = M.parseQuery(b2);
    ok(M.parseLadder(b2) === 29 && q3.mc === '7.15' && q3.mt === '1.4' && M.reachCircle(M.parseState(b2), { k: 7, n: 15 }, { k: 1, n: 4 }) === 10, `and back to rung 29: ${b2}`);
  }
  ok(M.parseLadder('?md=29') === 29, 'md=29 opens rung 29');
  for (const bad of ['?md=40', '?md=029', '?md=29.0', '?md=2 9', '?md=twentynine', '?md=-29', '?md=291', '?md=99'])
    ok(M.parseLadder(bad) === 0, 'bad md falls back to closed: ' + bad);
  ok(!M.KEYS.some((kk) => R.KEYS.includes(kk)) && M.KEYS.length === 16, 'rung 29 adds no URL key (mc / mt + the view reused); no key shared with rule.js');
}

// --- the explorer's ladder, rung 30: which way the series leaves (the dropped terms with their sign) ---
{
  const cm = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]], cd = (a, b) => { const d = b[0] * b[0] + b[1] * b[1]; return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d]; };
  const ad = (a, b) => [a[0] + b[0], a[1] + b[1]], sb = (a, b) => [a[0] - b[0], a[1] - b[1]], sc = (a, k) => [a[0] * k, a[1] * k], ab = (a) => Math.hypot(a[0], a[1]);
  const ce = (a) => { const m = Math.exp(a[0]); return [m * Math.cos(a[1]), m * Math.sin(a[1])]; }, wr = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  const reachBF = (qs, ss) => {
    const miss = (q) => q === null || Math.abs(q - 1) >= 0.05;
    for (let k = 0; k < qs.length; k++) if (miss(qs[k]) && (k === qs.length - 1 || miss(qs[k + 1]))) {
      if (!k) return { reach: null, toEdge: false };
      const e0 = Math.abs(qs[k - 1] - 1), e1 = qs[k] === null ? Infinity : Math.abs(qs[k] - 1), t = isFinite(e1) && e1 > e0 ? Math.min(1, Math.max(0, (0.05 - e0) / (e1 - e0))) : 0.5;
      return { reach: Math.exp(Math.log(ss[k - 1]) + t * (Math.log(ss[k]) - Math.log(ss[k - 1]))), toEdge: false };
    }
    return { reach: ss[ss.length - 1], toEdge: true };
  };
  const sameReach = (r, b) => r.toEdge === b.toEdge && (r.reach === null ? b.reach === null : Math.abs(r.reach - b.reach) < 1e-9 * b.reach);
  const num = (r) => r.toEdge ? 1 : r.reach === null ? 0 : r.reach;
  // The last inward crossing of circle r by a polyline round P (brute force: every segment).
  const crossing = (pts, P, r) => { let k = -1; for (let i = 1; i < pts.length; i++) if (ab(sb(pts[i - 1], P)) >= r && ab(sb(pts[i], P)) < r) k = i; return k; };
  // Rung 26's reader, written out: each ray's cut on r / |ρ| turned by arg ρ against its partner's on r, unwrapped circle by circle.
  const readGaps = (rays, P, X, R0, pair) => { let prev = null; return X.circles.map((C) => {
    const a = rays.map((ry) => M.rayCut(ry, P, C.r / R0.size)), b = rays.map((ry) => M.rayCut(ry, P, C.r));
    if (a.concat(b).some((x) => x === null)) { prev = null; return null; }
    const offs = a.map((x, i) => { const v = wr(x + R0.turn - b[pair[i]]); return prev ? prev[i] + wr(v - prev[i]) : v; });
    prev = offs; return { offs, gap: Math.max(...offs.map(Math.abs)) };
  }); };
  ok(M.RUNGS >= 31 && typeof M.wiggleCurve === 'function', 'rung 30 is followed by rung 31 (the cut\'s own curvature)');
  const rows = [], brutes = [];
  for (const c of M.COPY_LIST) for (const fk of M.FORK_LIST) {
    const tag = `rung 30 copy ${c.k}/${c.n}, the 1/${fk.n} bulb's fork`, G = M.wiggleSign(c, fk), Lv = M.wiggleLeave(c, fk), F = M.wiggleFine(c, fk);
    ok(!!G && G.L === Lv && G.F === F && G.measured === F.fine.solved && G.was === Lv.predicted && M.signReady(c, fk), `${tag}: worked out on top of rung 29 (the measured reach is rung 28's fine ruler, rung 29's prediction kept beside it)`);
    if (!G) continue;
    const T = G.T, S = G.S, R0 = G.R, X = G.X, P = G.point, J = S.J, co = T.co, pair = G.V.pair;
    ok(pair.join() === M.rayPartners(R0.X.Ts, R0.X.loop).join(), `${tag}: each ray's partner is rung 26's (the ρ-zoom's doubling)`);
    // Brute force: rung 22's root on every Julia ray point (Newton from the ray's previous root) and the dropped terms there, at ε, over the slope.
    let same = true, count = 0;
    R0.jrays.forEach((ry, i) => {
      const bf = []; let sx = [0, 0], seen = false, dead = false;
      for (let j = 1; j < ry.length && !dead; j++) {
        const B = M.rayBendAt(P, ry[j], j / 8, J.L, J.W);
        if (![...B.D, ...B.E, ...B.F].every(isFinite)) { if (seen) dead = true; continue; }
        seen = true;
        const eta = sb(ry[j], P), u = cm(S.lam, eta), Du = cm(sb(B.D, co.a2), u), b2e = cm(co.b2, eta);
        let x = sx, dx = Infinity;
        for (let it = 0; it < 60 && dx > 1e-14; it++) { const e = cm(Du, ce(x)), st = cd(sb(sb(x, b2e), e), [1 - e[0], -e[1]]); if (!isFinite(st[0]) || !isFinite(st[1])) { dx = Infinity; break; } x = sb(x, st); dx = ab(st); }
        if (!(dx < 1e-10)) continue;
        sx = x;
        const e = cm(u, ce(x)), e2 = cm(e, e), n2 = cm(eta, eta), H = ad(sc(B.E, 0.5), co.ha), K = ad(sc(B.F, 1 / 6), sc(co.k3, -1));
        const raw = ad(ad(cm(co.h2, n2), cm(co.h3, cm(n2, eta))), ad(cm(H, e2), cm(K, cm(e2, e)))), slope = sb([1, 0], cm(Du, ce(x)));
        bf.push({ p: ad(P, e), e, raw, d: cd(raw, slope) });
      }
      const L = G.lists[i];
      count += bf.length;
      if (L.length !== bf.length || !L.every((q, k) => ab(sb(q.p, bf[k].p)) <= 1e-12 * ab(bf[k].e) && ab(sb(q.d, bf[k].d)) <= 1e-9 * Math.max(1e-300, ab(bf[k].d)) && ab(sb(q.raw, bf[k].raw)) <= 1e-9 * Math.max(1e-300, ab(bf[k].raw)))) same = false;
    });
    ok(same && count > 100, `${tag}: rung 22's root and δ̃ = δ / (1 − (D − a₂)ε) at every solved point of every Julia ray = brute force (${count} points, ${R0.jrays.length} rays)`);
    // The rebuilt solved rays read the same solved gaps as rung 25 / 26 / 28 (to the bit).
    ok(G.circles.every((C, i) => C.solved === F.circles[i].solved), `${tag}: the solved rays rebuilt read rung 26's solved gaps on all 13 circles, to the bit`);
    // Each cut's shift = brute force: δ̃ linear between the two points straddling the circle, winding off the same chord.
    let shiftOk = true;
    G.lists.forEach((L, i) => X.circles.forEach((C) => [C.r, C.r / R0.size].forEach((r) => {
      const pts = L.map((q) => q.p), k = crossing(pts, P, r), got = M.signShift(L, P, r);
      if (k < 0) { if (got !== null) shiftOk = false; return; }
      const d0 = ab(sb(pts[k - 1], P)), d1 = ab(sb(pts[k], P)), t = (d0 - r) / (d0 - d1), d = ad(L[k - 1].d, sc(sb(L[k].d, L[k - 1].d), t));
      const wind = wr(Math.atan2(pts[k][1] - P[1], pts[k][0] - P[0]) - Math.atan2(pts[k - 1][1] - P[1], pts[k - 1][0] - P[0])) / Math.log(d1 / d0);
      if (!got || Math.abs(got.shift - (d[1] - d[0] * wind)) > 1e-12 + 1e-9 * Math.abs(got.shift)) shiftOk = false;
    })));
    ok(shiftOk, `${tag}: every cut's shift (Im δ̃ − Re δ̃ · dθ/d log r) on r and r / |ρ| = brute force`);
    // The signed prediction: the solved offsets moved ray by ray (a ray's shift on r / |ρ| minus its partner's on r), worst over the solved gap.
    const sv = readGaps(G.rays, P, X, R0, pair);
    const pred = X.circles.map((C, i) => {
      if (!sv[i]) return null;
      const offs = sv[i].offs.map((o, k) => o + M.signShift(G.lists[k], P, C.r / R0.size).shift - M.signShift(G.lists[pair[k]], P, C.r).shift);
      return Math.max(...offs.map(Math.abs)) / sv[i].gap;
    });
    ok(G.circles.every((C, i) => C.pred === null ? pred[i] === null : Math.abs(C.pred - pred[i]) <= 1e-12) && G.circles.every((C, i) => C.meas === F.circles[i].fsolved), `${tag}: the signed prediction on all 13 circles = brute force; the measured miss is rung 28's fine ruler`);
    // Brute force against the shift: every solved point moved by e^δ̃, the gaps re-read.
    const moved = G.lists.map((L) => L.map((q) => ad(P, cm(q.e, ce(q.d)))).filter((p) => isFinite(p[0]) && isFinite(p[1]))), mg = readGaps(moved, P, X, R0, pair), bq = mg.map((g, i) => g && sv[i] ? g.gap / sv[i].gap : null);
    const dev = Math.max(...G.circles.map((C, i) => C.pred === null || bq[i] === null ? Infinity : Math.abs(C.pred - bq[i])));
    ok(dev <= 0.013 && G.moved.every((ry, i) => ry.length === moved[i].length && ry.every((p, k) => ab(sb(p, moved[i][k])) <= 1e-15 * Math.max(1, ab(p)))), `${tag}: the signed prediction = brute force (solved points moved by e^δ̃, re-read) within 1.3 points on every circle (${(dev * 100).toFixed(2)}); the moved rays drawn are those`);
    // Without the slope (moved by e^δ): what the reach would be.
    const rawq = readGaps(G.lists.map((L) => L.map((q) => ad(P, cm(q.e, ce(q.raw)))).filter((p) => isFinite(p[0]) && isFinite(p[1]))), P, X, R0, pair).map((g, i) => g && sv[i] ? g.gap / sv[i].gap : null);
    const ss = X.circles.map((C) => C.s), bp = reachBF(pred, ss);
    ok(sameReach(G.predicted, bp), `${tag}: the signed prediction's reach = brute force (${bp.toEdge ? 'holds' : bp.reach.toFixed(3)})`);
    const past = G.circles.filter((C) => C.s > 0.2), sg = past.filter((C) => (C.pred - 1) * (C.meas - 1) > 0).length;
    ok(past.length === 4 && G.signs === sg && G.of === 4, `${tag}: the sign on the circles past 0.2 of the copy = brute force (${sg} of 4)`);
    ok(Math.abs(G.off - (num(F.fine.solved) - num(bp))) < 1e-15 && G.wasOff === Lv.off && G.choices.right === (Math.abs(G.off) <= 0.1 ? 'close' : Math.abs(G.off) < Math.abs(Lv.off) ? 'better' : 'worse') && G.choices.ids.join() === 'close,better,worse', `${tag}: off by ${G.off.toFixed(3)} (rung 29: ${Lv.off.toFixed(3)}), the guess "${G.choices.right}"`);
    rows.push(G); brutes.push({ G, b: reachBF(bq, ss), raw: reachBF(rawq, ss), dev });
  }
  ok(M.signChoices(0.2, 0.05).right === 'close' && M.signChoices(0.2, -0.1).right === 'close' && M.signChoices(0.2, 0.15).right === 'better' && M.signChoices(-0.2, 0.25).right === 'worse' && M.signChoices(0.1, 0.2).right === 'worse', 'the guess buckets: within 0.1 / closer than rung 29 but more than 0.1 off / no closer');
  const by = (n) => rows.filter((G) => G.f.n === n), rg = (xs, d) => Math.min(...xs).toFixed(d) + '–' + Math.max(...xs).toFixed(d), p4 = by(4);
  // The stated bounds.
  ok(rows.length === 12 && rows.every((G) => G.signs === 4 && G.of === 4), 'the sign is right on every circle past 0.2 of the copy, all 12 copy × fork (48 of 48)');
  ok(rows.every((G) => G.worst < 0.01) && rg(by(2).map((G) => G.worst * 100), 2) === '0.06–0.09' && rg(by(3).map((G) => G.worst * 100), 2) === '0.09–0.67' && rg(p4.map((G) => G.worst * 100), 2) === '0.72–0.98', 'predicted and measured miss within 1 point everywhere: 0.06–0.09 on the 1/2 forks, 0.09–0.67 on the 1/3, 0.72–0.98 on the 1/4');
  ok(by(2).concat(by(3)).every((G) => G.predicted.toEdge && G.measured.toEdge && G.choices.right === 'close'), 'on all eight 1/2 and 1/3 forks the signed prediction says "holds" and it holds');
  ok(p4.map((G) => num(G.predicted).toFixed(2)).join() === '0.79,0.86,0.58,1.00' && p4.map((G) => num(G.measured).toFixed(2)).join() === '0.70,0.79,0.60,1.00' && p4[3].predicted.toEdge && p4[3].measured.toEdge, '1/4 forks: signed prediction 0.79, 0.86, 0.58, holds against measured 0.70, 0.79, 0.60, holds: ' + p4.map((G) => num(G.predicted).toFixed(3) + '/' + num(G.measured).toFixed(3)).join(' '));
  ok(p4.every((G) => Math.abs(G.off) <= 0.1 && G.choices.right === 'close') && Math.max(...p4.map((G) => Math.abs(G.off))).toFixed(2) === '0.09' && p4.filter((G) => Math.abs(G.wasOff) <= 0.1).length === 1 && p4.map((G) => Math.abs(G.wasOff).toFixed(2)).join() === '0.10,0.17,0.23,0.25', 'all four 1/4 forks within 0.1 (furthest 0.09 off), where rung 29 had 1 of 4 (0.10, 0.17, 0.23, 0.25)');
  const s7 = p4.find((G) => G.c.n === 15), at = (G, s) => G.circles.find((C) => C.s === s);
  ok(at(s7, 0.3).pred > 1.02 && at(s7, 0.5).pred < 0.98 && ((at(s7, 0.5).pred - 1) * 100).toFixed(1) === '-3.2' && ((at(s7, 0.5).meas - 1) * 100).toFixed(1) === '-3.2', 'the swing through zero is predicted: 7/15 · 8/15\'s 1/4 fork +2.6% at 0.3 of the copy, −3.2% at 0.5 (measured +2.8%, −3.2%)');
  // Is a first-order shift still enough? Through the slope, yes; without it, no.
  const b4 = brutes.filter((x) => x.G.f.n === 4);
  ok(b4.map((x) => num(x.b).toFixed(2)).join() === '0.66,0.79,0.58,0.96' && b4.every((x) => Math.abs(num(x.b) - num(x.G.measured)) <= 0.05) && Math.max(...brutes.map((x) => x.dev)) < 0.013, 'moving the solved points themselves by e^δ̃ lands 0.66, 0.79, 0.58, 0.96 (all within 0.05) and within 1.3 points of the shift everywhere');
  ok(rg(b4.map((x) => num(x.raw)), 2) === '0.34–0.57' && b4.filter((x) => Math.abs(num(x.raw) - num(x.G.measured)) > 0.1).length === 3, 'without the slope (moved by e^δ) the 1/4 forks leave at 0.34–0.57: three of four too soon by more than 0.1');
  ok(rows.every((G) => M.wiggleSign(G.c, G.f) === G), 'rung 30 is worked out once per copy × fork (cached)');
  for (const bad of [[{ k: 1, n: 3 }, { k: 1, n: 3 }], [{ k: 3, n: 7 }, { k: 2, n: 5 }]])
    ok(M.wiggleSign(bad[0], bad[1]) === null, 'forks not offered are refused by rung 30: ' + JSON.stringify(bad));
  // URL: md=30&mc=&mt= round-trips beside the rule state, a Julia view and rungs 6..29.
  const rv = M.reachView({ k: 1, n: 5 }, { k: 1, n: 4 }, 11), jv = M.normalize({ x: 0.1, y: -0.2, z: 4, j: 1, cx: -0.8, cy: 0.156 });
  const own = (v, md, tuned) => M.ownQuery(v, md, [1, 2, 1, 3], { p: 1, q: 3, b: 2 }, { p: 1, q: 2, b: 3 }, { p: 1, q: 4 }, { p: 2, q: 5 }, { k: 5, n: 12 }, { k: 1, n: 5 }, { k: 1, n: 5 }, tuned);
  const url = M.mergeSearch('?f=t&n=6&d=1&ta=40', M.KEYS, own(rv, 30, { k: 1, n: 4 })), uq = M.parseQuery(url), back = M.parseState(url);
  ok(M.parseLadder(url) === 30 && uq.mc === '1.5' && uq.mt === '1.4' && !back.j && back.z === rv.z && M.reachCircle(back, { k: 1, n: 5 }, { k: 1, n: 4 }) === 11 && R.parseState(url).f === 't' && R.parseState(url).d === 1 && uq.ta === '40', 'md=30&mc=1.5&mt=1.4 at circle 0.7 round-trips beside the rule state: ' + url);
  const jurl = M.mergeSearch(url, M.KEYS, own(jv, 30, { k: 1, n: 4 })), jback = M.parseState(jurl);
  ok(M.parseLadder(jurl) === 30 && jback.j === 1 && jback.cx === -0.8 && JSON.stringify(M.viewFor(jurl)) === JSON.stringify(jback), 'md=30 beside a Julia view: the Julia view is kept and wins: ' + jurl);
  ok(JSON.stringify(M.viewFor(url)) === JSON.stringify(back) && JSON.stringify(M.viewFor('?md=30&mc=3.7')) === JSON.stringify(M.reachView({ k: 3, n: 7 }, M.FORK_START, M.REACH_START)) && JSON.stringify(M.viewFor('?md=30')) === JSON.stringify(M.HOME), 'the view a md=30 URL names wins; a bare ?md=30&mc=3.7 opens at its 1/3 fork, the 0.1 circle; ?md=30 alone names no copy');
  for (const [md, key, val] of [[29, 'mt', '1.3'], [28, 'mt', '1.3'], [27, 'mt', '1.3'], [26, 'mt', '1.3'], [25, 'mt', '1.3'], [24, 'mt', '1.3'], [22, 'mt', '1.3'], [20, 'mt', '1.3'], [13, 'mt', '2.7'], [12, 'mp', '1.5'], [11, 'ma', '5.12'], [10, 'mw', '2.5'], [9, 'mr', '1.4'], [8, 'mj', '1.2.1.3'], [7, 'mb', '1.3.1.2'], [6, 'mf', '1.2.1.3']]) {
    const u2 = M.mergeSearch(url, M.KEYS, own(md === 8 || md === 9 ? M.rayView({ p: 1, q: 3 }) : M.HOME, md, md === 13 ? { k: 2, n: 7 } : md >= 15 ? { k: 1, n: 3 } : null)), q2 = M.parseQuery(u2);
    ok(M.parseLadder(u2) === md && q2[key] === val && R.parseState(u2).f === 't', `switching to rung ${md} from rung 30 leaves ${key}=${val}: ${u2}`);
    const b2 = M.mergeSearch(u2, M.KEYS, own(rv, 30, { k: 1, n: 4 })), q3 = M.parseQuery(b2);
    ok(M.parseLadder(b2) === 30 && q3.mc === '1.5' && q3.mt === '1.4' && M.reachCircle(M.parseState(b2), { k: 1, n: 5 }, { k: 1, n: 4 }) === 11, `and back to rung 30: ${b2}`);
  }
  ok(M.parseLadder('?md=30') === 30, 'md=30 opens rung 30');
  for (const bad of ['?md=40', '?md=030', '?md=30.0', '?md=3 0', '?md=thirty', '?md=-30', '?md=301', '?md=99'])
    ok(M.parseLadder(bad) === 0, 'bad md falls back to closed: ' + bad);
  ok(!M.KEYS.some((kk) => R.KEYS.includes(kk)) && M.KEYS.length === 16, 'rung 30 adds no URL key (mc / mt + the view reused); no key shared with rule.js');
}

// --- the explorer's ladder, rung 31: the cut's own curvature (rung 30's signed shift to second order) ---
{
  const cm = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]], sb = (a, b) => [a[0] - b[0], a[1] - b[1]], ad = (a, b) => [a[0] + b[0], a[1] + b[1]], ab = (a) => Math.hypot(a[0], a[1]);
  const ce = (a) => { const m = Math.exp(a[0]); return [m * Math.cos(a[1]), m * Math.sin(a[1])]; }, wr = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  const reachBF = (qs, ss) => {
    const miss = (q) => q === null || Math.abs(q - 1) >= 0.05;
    for (let k = 0; k < qs.length; k++) if (miss(qs[k]) && (k === qs.length - 1 || miss(qs[k + 1]))) {
      if (!k) return { reach: null, toEdge: false };
      const e0 = Math.abs(qs[k - 1] - 1), e1 = qs[k] === null ? Infinity : Math.abs(qs[k] - 1), t = isFinite(e1) && e1 > e0 ? Math.min(1, Math.max(0, (0.05 - e0) / (e1 - e0))) : 0.5;
      return { reach: Math.exp(Math.log(ss[k - 1]) + t * (Math.log(ss[k]) - Math.log(ss[k - 1]))), toEdge: false };
    }
    return { reach: ss[ss.length - 1], toEdge: true };
  };
  const sameReach = (r, b) => r.toEdge === b.toEdge && (r.reach === null ? b.reach === null : Math.abs(r.reach - b.reach) < 1e-9 * b.reach);
  const num = (r) => r.toEdge ? 1 : r.reach === null ? 0 : r.reach;
  const readGaps = (rays, P, X, R0, pair) => { let prev = null; return X.circles.map((C) => {
    const a = rays.map((ry) => M.rayCut(ry, P, C.r / R0.size)), b = rays.map((ry) => M.rayCut(ry, P, C.r));
    if (a.concat(b).some((x) => x === null)) { prev = null; return null; }
    const offs = a.map((x, i) => { const v = wr(x + R0.turn - b[pair[i]]); return prev ? prev[i] + wr(v - prev[i]) : v; });
    prev = offs; return { offs, gap: Math.max(...offs.map(Math.abs)) };
  }); };
  // Brute force for one cut: the ray near circle r as three points (the crossing chord and the next point in; the one
  // before at the inner end), θ, Re δ̃, Im δ̃ each the parabola in ℓ = log r through them (Vandermonde, solved by Cramer).
  // Every point moved by t·δ̃: the cut on r is θ(ℓ_t) + t·b(ℓ_t) − θ(L), ℓ_t + t·a(ℓ_t) = L (bisection). Its slope and
  // curvature in t at 0 by central differences: first order = c₁, second order = c₁ + c₂; all orders = the cut at t = 1.
  const cutBF = (L0, P, r) => {
    const Lg = Math.log(r), ls = L0.map((q) => Math.log(ab(sb(q.p, P))));
    let k = -1; for (let i = 1; i < L0.length; i++) if (ls[i - 1] >= Lg && ls[i] < Lg) k = i;
    if (k < 0) return null;
    const ids = k + 1 < L0.length ? [k - 1, k, k + 1] : [k - 2, k - 1, k], xs = ids.map((j) => ls[j]);
    const th = []; ids.forEach((j, n) => { const p = sb(L0[j].p, P); let t = Math.atan2(p[1], p[0]); if (n) t = th[n - 1] + wr(t - th[n - 1]); th.push(t); });
    const fit = (ys) => { const det = (m) => m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);
      const V = xs.map((x) => [1, x - Lg, (x - Lg) * (x - Lg)]), D = det(V), c = [0, 1, 2].map((col) => det(V.map((row, i) => row.map((v, j) => j === col ? ys[i] : v))) / D); return (x) => c[0] + c[1] * (x - Lg) + c[2] * (x - Lg) * (x - Lg); };
    const T = fit(th), A = fit(ids.map((j) => L0[j].d[0])), B = fit(ids.map((j) => L0[j].d[1]));
    const cut = (t) => { let lo = Lg - 3, hi = Lg + 3; for (let it = 0; it < 200; it++) { const m = (lo + hi) / 2; if (m + t * A(m) - Lg > 0) hi = m; else lo = m; } const l = (lo + hi) / 2; return T(l) + t * B(l) - T(Lg); };
    const h = 1e-3, cp = cut(h), cn = cut(-h), c1 = (cp - cn) / (2 * h), c2 = (cp + cn) / (2 * h * h);
    return { first: c1, shift: c1 + c2, whole: cut(1) };
  };
  ok(M.RUNGS >= 32 && typeof M.wiggleFiner === 'function', 'rung 31 is followed by rung 32 (a finer solved ray)');
  ok(M.parab([0, 1, 3], [1, 2, 10], 2)[0] === 5 && M.parab([0, 1, 3], [1, 2, 10], 2)[1] === 4 && M.parab([0, 1, 3], [1, 2, 10], 2)[2] === 2, 'the parabola through three points (1 + x²): value, slope and curvature');
  const rows = [], extra = [];
  for (const c of M.COPY_LIST) for (const fk of M.FORK_LIST) {
    const tag = `rung 31 copy ${c.k}/${c.n}, the 1/${fk.n} bulb's fork`, Q = M.wiggleCurve(c, fk), G = M.wiggleSign(c, fk), F = M.wiggleFine(c, fk);
    ok(!!Q && Q.G === G && Q.F === F && Q.measured === F.fine.solved && Q.was === G.predicted && Q.wasOff === G.off && M.curveReady(c, fk), `${tag}: worked out on top of rung 30 (the measured reach is rung 28's fine ruler, rung 30's prediction kept beside it)`);
    if (!Q) continue;
    const P = Q.point, R0 = Q.R, X = Q.X, pair = Q.V.pair;
    // Every cut's second-order shift = brute force (finite differences of the moved cut along the ray), ray by ray.
    let shiftOk = true, firstOk = true, wholeOk = true, nCuts = 0, worstFD = 0;
    Q.lists.forEach((L0) => X.circles.forEach((C) => [C.r, C.r / R0.size].forEach((r) => {
      const got = M.curveShift(L0, P, r), bf = cutBF(L0, P, r);
      if (!bf) { if (got !== null) shiftOk = false; return; }
      nCuts++; worstFD = Math.max(worstFD, Math.abs(got.shift - bf.shift));
      if (!got || Math.abs(got.shift - bf.shift) > 1e-6) shiftOk = false;
      if (!got || Math.abs(got.first - bf.first) > 1e-6) firstOk = false;
      if (!got || Math.abs(got.whole - bf.whole) > 1e-9) wholeOk = false;
    })));
    ok(shiftOk && nCuts >= 50, `${tag}: every cut's second-order shift (b − θ'a + θ'aa' + ½θ''a² − b'a) on r and r / |ρ| = brute force (finite differences of the cut along the ray, ${nCuts} cuts, worst ${worstFD.toExponential(1)})`);
    ok(firstOk && wholeOk, `${tag}: its first order is the moved cut's slope, its whole (ℓ* + Re δ̃(ℓ*) = log r solved) the moved cut itself`);
    // The prediction: the solved offsets moved ray by ray (a ray's shift on r / |ρ| minus its partner's on r).
    const sv = readGaps(Q.rays, P, X, R0, pair), ss = X.circles.map((C) => C.s);
    const predOf = (key) => X.circles.map((C, i) => {
      if (!sv[i]) return null;
      const offs = sv[i].offs.map((o, k) => { const a = cutBF(Q.lists[k], P, C.r / R0.size), b = cutBF(Q.lists[pair[k]], P, C.r); return a && b ? o + a[key] - b[key] : NaN; });
      return offs.some(isNaN) ? null : Math.max(...offs.map(Math.abs)) / sv[i].gap;
    });
    const p2 = predOf('shift'), pw = predOf('whole');
    ok(Q.circles.every((C, i) => C.pred === null ? p2[i] === null : Math.abs(C.pred - p2[i]) <= 1e-6) && Q.circles.every((C, i) => C.whole === null ? pw[i] === null : Math.abs(C.whole - pw[i]) <= 1e-9) && Q.circles.every((C, i) => C.meas === F.circles[i].fsolved && C.first === G.circles[i].pred), `${tag}: the second-order and all-orders predictions on all 13 circles = brute force; the measured miss is rung 28's fine ruler, the first order rung 30's`);
    const b2 = reachBF(Q.circles.map((C) => C.pred), ss);
    ok(sameReach(Q.predicted, b2) && sameReach(Q.whole, reachBF(Q.circles.map((C) => C.whole), ss)), `${tag}: the second-order reach = brute force (${b2.toEdge ? 'holds' : b2.reach.toFixed(3)})`);
    // Against the solved points themselves moved by e^δ̃ and re-read (rung 30's brute force).
    const bq = readGaps(G.moved, P, X, R0, pair).map((g, i) => g && sv[i] ? g.gap / sv[i].gap : null);
    const dev = (k) => Math.max(...Q.circles.map((C, i) => C[k] === null || bq[i] === null ? Infinity : Math.abs(C[k] - bq[i])));
    const past = Q.circles.filter((C) => C.s > 0.2), sg = past.filter((C) => (C.pred - 1) * (C.meas - 1) > 0).length;
    ok(past.length === 4 && Q.signs === sg && Q.of === 4, `${tag}: the sign on the circles past 0.2 of the copy = brute force (${sg} of 4)`);
    ok(Math.abs(Q.off - (num(F.fine.solved) - num(b2))) < 1e-15 && Q.choices.right === (Math.abs(Q.off) <= 0.05 ? 'close' : Math.abs(Q.off) < Math.abs(G.off) ? 'better' : 'worse') && Q.choices.ids.join() === 'close,better,worse', `${tag}: off by ${Q.off.toFixed(3)} (rung 30: ${G.off.toFixed(3)}), the guess "${Q.choices.right}"`);
    rows.push(Q); extra.push({ Q, moved: reachBF(bq, ss), d1: dev('first'), d2: dev('pred'), dw: dev('whole') });
  }
  ok(M.curveChoices(0.1, 0.04).right === 'close' && M.curveChoices(0.1, -0.05).right === 'close' && M.curveChoices(0.1, 0.07).right === 'better' && M.curveChoices(0, 0.06).right === 'worse' && M.curveChoices(-0.06, 0.08).right === 'worse', 'the guess buckets: within 0.05 / closer than rung 30 but more than 0.05 off / no closer');
  const by = (n) => rows.filter((Q) => Q.f.n === n), p4 = by(4), e4 = extra.filter((x) => x.Q.f.n === 4), f2 = (xs) => xs.map((x) => x.toFixed(2)).join();
  // The stated bounds.
  ok(rows.length === 12 && rows.every((Q) => Q.signs === 4 && Q.of === 4), 'the sign stays right on every circle past 0.2 of the copy, all 12 copy × fork (48 of 48)');
  ok(by(2).concat(by(3)).every((Q) => Q.predicted.toEdge && Q.whole.toEdge && Q.measured.toEdge && Q.choices.right === 'close'), 'on all eight 1/2 and 1/3 forks the second order says "holds" and it holds');
  ok(f2(p4.map((Q) => num(Q.predicted))) === '0.65,0.77,0.57,0.94' && f2(p4.map((Q) => num(Q.measured))) === '0.70,0.79,0.60,1.00' && p4[3].measured.toEdge && f2(p4.map((Q) => num(Q.was))) === '0.79,0.86,0.58,1.00', '1/4 forks: second order 0.65, 0.77, 0.57, 0.94 against measured 0.70, 0.79, 0.60, holds (rung 30: 0.79, 0.86, 0.58, holds): ' + p4.map((Q) => num(Q.predicted).toFixed(3) + '/' + num(Q.measured).toFixed(3)).join(' '));
  ok(f2(p4.map((Q) => Math.abs(Q.off))) === '0.05,0.02,0.03,0.06' && p4.filter((Q) => Math.abs(Q.off) <= 0.05).length === 3 && p4.map((Q) => Q.choices.right).join() === 'close,close,close,worse', 'three of four 1/4 forks within 0.05 (0.049, 0.022, 0.029); 1/9 · 8/63\'s leaves at 0.94, 0.06 early');
  const edge = p4[3].circles[12];
  ok(((edge.meas - 1) * 100).toFixed(2) === '-4.97' && ((edge.pred - 1) * 100).toFixed(1) === '-6.1' && ((edge.first - 1) * 100).toFixed(1) === '-4.4', '1/9 · 8/63\'s 1/4 fork holds by 0.03 points: measured −4.97% at the copy\'s edge, second order −6.1% (rung 30 −4.4%)');
  // How much of rung 30's 0.07–0.09 closes (3/7 · 4/7, 1/5 · 4/15), against the points moved by e^δ̃.
  const long = e4.slice(0, 2), lin = long.map((x) => num(x.Q.was) - num(x.moved)), two = long.map((x) => num(x.Q.predicted) - num(x.moved));
  ok(f2(e4.map((x) => num(x.moved))) === '0.66,0.79,0.58,0.96' && f2(lin) === '0.13,0.07' && f2(two.map(Math.abs)) === '0.01,0.02' && two.every((d) => d < 0) && long.map((x, i) => Math.round(100 * (1 - Math.abs(two[i]) / lin[i]))).join() === '92,76', 'on 3/7 · 4/7 and 1/5 · 4/15 rung 30 ran 0.13 and 0.07 past the moved points; the second order is 0.01 and 0.02 short of them: 92% and 76% closed');
  ok(f2(long.map((x) => Math.abs(x.Q.wasOff))) === '0.09,0.07' && f2(long.map((x) => Math.abs(x.Q.off))) === '0.05,0.02', 'against the fine ruler 0.09 and 0.07 off become 0.05 and 0.02');
  const s15 = e4[2];
  ok(extra.every((x) => x.d2 < 0.005) && extra.filter((x) => x.d2 < x.d1).length === 11 && s15.d2 > s15.d1 && (s15.d1 * 100).toFixed(2) === '0.34' && (s15.d2 * 100).toFixed(2) === '0.45' && (Math.max(...extra.map((x) => x.d1)) * 100).toFixed(1) === '1.2' && (Math.max(...extra.map((x) => x.d2)) * 100).toFixed(2) === '0.49', 'the second order is within 0.5 points of the moved points on every circle (rung 30\'s first order: up to 1.2), closer on 11 of 12; on 7/15 · 8/15\'s 1/4 fork, where the first order was already close, 0.45 against 0.34');
  ok(f2(p4.map((Q) => num(Q.whole))) === '0.67,0.79,0.57,0.95' && extra.every((x) => x.dw < 0.005), 'all orders (ℓ* + Re δ̃(ℓ*) = log r solved on the parabola) land 0.67, 0.79, 0.57, 0.95, within 0.5 points of the moved points');
  ok(rows.every((Q) => M.wiggleCurve(Q.c, Q.f) === Q), 'rung 31 is worked out once per copy × fork (cached)');
  for (const bad of [[{ k: 1, n: 3 }, { k: 1, n: 3 }], [{ k: 3, n: 7 }, { k: 2, n: 5 }]])
    ok(M.wiggleCurve(bad[0], bad[1]) === null, 'forks not offered are refused by rung 31: ' + JSON.stringify(bad));
  // URL: md=31&mc=&mt= round-trips beside the rule state, a Julia view and rungs 6..30.
  const rv = M.reachView({ k: 3, n: 7 }, { k: 1, n: 4 }, 10), jv = M.normalize({ x: 0.1, y: -0.2, z: 4, j: 1, cx: -0.8, cy: 0.156 });
  const own = (v, md, tuned) => M.ownQuery(v, md, [1, 2, 1, 3], { p: 1, q: 3, b: 2 }, { p: 1, q: 2, b: 3 }, { p: 1, q: 4 }, { p: 2, q: 5 }, { k: 5, n: 12 }, { k: 1, n: 5 }, { k: 3, n: 7 }, tuned);
  const url = M.mergeSearch('?f=k&n=4&d=2&ta=40', M.KEYS, own(rv, 31, { k: 1, n: 4 })), uq = M.parseQuery(url), back = M.parseState(url);
  ok(M.parseLadder(url) === 31 && uq.mc === '3.7' && uq.mt === '1.4' && !back.j && back.z === rv.z && M.reachCircle(back, { k: 3, n: 7 }, { k: 1, n: 4 }) === 10 && R.parseState(url).f === 'k' && R.parseState(url).d === 2 && uq.ta === '40', 'md=31&mc=3.7&mt=1.4 at circle 0.5 round-trips beside the rule state: ' + url);
  const jurl = M.mergeSearch(url, M.KEYS, own(jv, 31, { k: 1, n: 4 })), jback = M.parseState(jurl);
  ok(M.parseLadder(jurl) === 31 && jback.j === 1 && jback.cx === -0.8 && JSON.stringify(M.viewFor(jurl)) === JSON.stringify(jback), 'md=31 beside a Julia view: the Julia view is kept and wins: ' + jurl);
  ok(JSON.stringify(M.viewFor(url)) === JSON.stringify(back) && JSON.stringify(M.viewFor('?md=31&mc=1.5')) === JSON.stringify(M.reachView({ k: 1, n: 5 }, M.FORK_START, M.REACH_START)) && JSON.stringify(M.viewFor('?md=31')) === JSON.stringify(M.HOME), 'the view a md=31 URL names wins; a bare ?md=31&mc=1.5 opens at its 1/3 fork, the 0.1 circle; ?md=31 alone names no copy');
  for (const [md, key, val] of [[30, 'mt', '1.3'], [29, 'mt', '1.3'], [28, 'mt', '1.3'], [27, 'mt', '1.3'], [26, 'mt', '1.3'], [25, 'mt', '1.3'], [24, 'mt', '1.3'], [22, 'mt', '1.3'], [20, 'mt', '1.3'], [13, 'mt', '2.7'], [12, 'mp', '1.5'], [11, 'ma', '5.12'], [10, 'mw', '2.5'], [9, 'mr', '1.4'], [8, 'mj', '1.2.1.3'], [7, 'mb', '1.3.1.2'], [6, 'mf', '1.2.1.3']]) {
    const u2 = M.mergeSearch(url, M.KEYS, own(md === 8 || md === 9 ? M.rayView({ p: 1, q: 3 }) : M.HOME, md, md === 13 ? { k: 2, n: 7 } : md >= 15 ? { k: 1, n: 3 } : null)), q2 = M.parseQuery(u2);
    ok(M.parseLadder(u2) === md && q2[key] === val && R.parseState(u2).f === 'k', `switching to rung ${md} from rung 31 leaves ${key}=${val}: ${u2}`);
    const b2 = M.mergeSearch(u2, M.KEYS, own(rv, 31, { k: 1, n: 4 })), q3 = M.parseQuery(b2);
    ok(M.parseLadder(b2) === 31 && q3.mc === '3.7' && q3.mt === '1.4' && M.reachCircle(M.parseState(b2), { k: 3, n: 7 }, { k: 1, n: 4 }) === 10, `and back to rung 31: ${b2}`);
  }
  ok(M.parseLadder('?md=31') === 31, 'md=31 opens rung 31');
  for (const bad of ['?md=40', '?md=031', '?md=31.0', '?md=3 1', '?md=thirtyone', '?md=-31', '?md=311', '?md=99'])
    ok(M.parseLadder(bad) === 0, 'bad md falls back to closed: ' + bad);
  ok(!M.KEYS.some((kk) => R.KEYS.includes(kk)) && M.KEYS.length === 16, 'rung 31 adds no URL key (mc / mt + the view reused); no key shared with rule.js');
}

// --- the explorer's ladder, rung 32: a finer solved ray (rung 31 re-read on Julia rays traced 16 points a level) ---
{
  const cm = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]], sb = (a, b) => [a[0] - b[0], a[1] - b[1]], ab = (a) => Math.hypot(a[0], a[1]);
  const ce = (a) => { const m = Math.exp(a[0]); return [m * Math.cos(a[1]), m * Math.sin(a[1])]; }, wr = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  const reachBF = (qs, ss) => {
    const miss = (q) => q === null || Math.abs(q - 1) >= 0.05;
    for (let k = 0; k < qs.length; k++) if (miss(qs[k]) && (k === qs.length - 1 || miss(qs[k + 1]))) {
      if (!k) return { reach: null, toEdge: false };
      const e0 = Math.abs(qs[k - 1] - 1), e1 = qs[k] === null ? Infinity : Math.abs(qs[k] - 1), t = isFinite(e1) && e1 > e0 ? Math.min(1, Math.max(0, (0.05 - e0) / (e1 - e0))) : 0.5;
      return { reach: Math.exp(Math.log(ss[k - 1]) + t * (Math.log(ss[k]) - Math.log(ss[k - 1]))), toEdge: false };
    }
    return { reach: ss[ss.length - 1], toEdge: true };
  };
  const sameReach = (r, b) => r.toEdge === b.toEdge && (r.reach === null ? b.reach === null : Math.abs(r.reach - b.reach) < 1e-9 * b.reach);
  const num = (r) => r.toEdge ? 1 : r.reach === null ? 0 : r.reach;
  const readGaps = (rays, P, X, R0, pair) => { let prev = null; return X.circles.map((C) => {
    const a = rays.map((ry) => M.rayCut(ry, P, C.r / R0.size)), b = rays.map((ry) => M.rayCut(ry, P, C.r));
    if (a.concat(b).some((x) => x === null)) { prev = null; return null; }
    const offs = a.map((x, i) => { const v = wr(x + R0.turn - b[pair[i]]); return prev ? prev[i] + wr(v - prev[i]) : v; });
    prev = offs; return { offs, gap: Math.max(...offs.map(Math.abs)) };
  }); };
  // The parabola through three (x, y) by Cramer (Vandermonde), as a function.
  const fit3 = (xs, ys, x0) => { const det = (m) => m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);
    const V = xs.map((x) => [1, x - x0, (x - x0) * (x - x0)]), D = det(V), c = [0, 1, 2].map((col) => det(V.map((row, i) => row.map((v, j) => j === col ? ys[i] : v))) / D); return (x) => c[0] + c[1] * (x - x0) + c[2] * (x - x0) * (x - x0); };
  // One list's ℓ, unwrapped θ; the three indices round a crossing.
  const lt = (L0, P) => { const ls = L0.map((q) => Math.log(ab(sb(q.p, P)))), th = []; L0.forEach((q, n) => { const p = sb(q.p, P); let t = Math.atan2(p[1], p[0]); if (n) t = th[n - 1] + wr(t - th[n - 1]); th.push(t); }); return { ls, th }; };
  const three = (k, n) => k + 1 < n ? [k - 1, k, k + 1] : [k - 2, k - 1, k];
  // Rung 31's cut by brute force (as rung 31's test): every point moved by t·δ̃ on the parabola round the crossing, the cut by bisection.
  const cutBF = (L0, P, r) => {
    const Lg = Math.log(r), { ls, th } = lt(L0, P);
    let k = -1; for (let i = 1; i < L0.length; i++) if (ls[i - 1] >= Lg && ls[i] < Lg) k = i;
    if (k < 0) return null;
    const ids = three(k, L0.length), xs = ids.map((j) => ls[j]);
    const T = fit3(xs, ids.map((j) => th[j]), Lg), A = fit3(xs, ids.map((j) => L0[j].d[0]), Lg), B = fit3(xs, ids.map((j) => L0[j].d[1]), Lg);
    const cut = (t) => { let lo = Lg - 3, hi = Lg + 3; for (let it = 0; it < 200; it++) { const m = (lo + hi) / 2; if (m + t * A(m) - Lg > 0) hi = m; else lo = m; } const l = (lo + hi) / 2; return T(l) + t * B(l) - T(Lg); };
    const h = 1e-3, cp = cut(h), cn = cut(-h), c1 = (cp - cn) / (2 * h), c2 = (cp + cn) / (2 * h * h);
    return { shift: c1 + c2, whole: cut(1) };
  };
  // All orders on the ray by brute force: the last index where ℓ + Re δ̃ − log r goes from ≥ 0 to < 0, the parabolas
  // (Cramer) through the three points there, ℓ* by bisection; against the unmoved parabola at log r.
  const walkBF = (L0, P, r) => {
    const Lg = Math.log(r), { ls, th } = lt(L0, P), g = (j) => ls[j] + L0[j].d[0] - Lg;
    let k = -1, m = -1;
    for (let i = 1; i < L0.length; i++) { if (ls[i - 1] >= Lg && ls[i] < Lg) k = i; if (isFinite(g(i - 1)) && isFinite(g(i)) && g(i - 1) >= 0 && g(i) < 0) m = i; }
    if (k < 0 || m < 0) return null;
    const i0 = three(k, L0.length), base = fit3(i0.map((j) => ls[j]), i0.map((j) => th[j]), Lg)(Lg);
    const ids = three(m, L0.length), xs = ids.map((j) => ls[j]), A = fit3(xs, ids.map((j) => L0[j].d[0]), Lg), Bm = fit3(xs, ids.map((j) => th[j] + L0[j].d[1]), Lg);
    let lo = Math.min(ls[m], ls[m - 1]) - 0.5, hi = Math.max(ls[m], ls[m - 1]) + 0.5;
    for (let it = 0; it < 200; it++) { const x = (lo + hi) / 2; if (x + A(x) - Lg > 0) hi = x; else lo = x; }
    return { shift: wr(Bm((lo + hi) / 2) - base) };
  };
  ok(M.RUNGS >= 32, 'rung 32 is on the ladder');
  ok(M.FINER_S === 16 && M.FINER_PAST === 8 && M.threeAt(5, 10).join() === '4,5,6' && M.threeAt(9, 10).join() === '7,8,9', 'rays 16 points a level, 8 levels past the smallest circle; three points round a crossing (the one before at the inner end)');
  const rows = [], times = [];
  let bruteRays = 0, brutePts = 0;
  for (const c of M.COPY_LIST) for (const fk of M.FORK_LIST) {
    const tag = `rung 32 copy ${c.k}/${c.n}, the 1/${fk.n} bulb's fork`, Cv = M.wiggleCurve(c, fk);
    const t0 = Date.now(), Q = M.wiggleFiner(c, fk); times.push(Date.now() - t0);
    ok(!!Q && Q.Cv === Cv && M.finerReady(c, fk) && Q.was.measured === Cv.measured && Q.was.predicted === Cv.predicted, `${tag}: worked out on top of rung 31 (its reaches kept beside)`);
    if (!Q) continue;
    const P = Q.point, R0 = Q.R, X = Q.X, pair = Q.V.pair, T = Q.T, Sx = T.S, J = Sx.J, lam = Sx.lam, co = T.co, rIn = Math.min(...X.circles.map((C) => C.r / R0.size)) / 2;
    // The finer rays, point by point: every point solves f^n(z) = the Böttcher target (z → z² + c from scratch); every
    // second point is the 8-a-level ray's point; each ray goes 8 levels past where the coarse one comes inside rIn, and ends inside it.
    let tgtOk = true, coarseOk = true, worstT = 0;
    Q.jrays.forEach((ry, i) => {
      const Tk = R0.X.Ts[i], co8 = R0.jrays[i];
      let j8 = 1; while (j8 < co8.length && ab(sb(co8[j8], P)) >= rIn) j8++;
      if (Q.levels[i] !== Math.min(M.RATE_DEPTH, Math.ceil(j8 / 8) + 8) || ry.length !== Q.levels[i] * 16 + 1 || ab(sb(ry[ry.length - 1], P)) >= rIn) tgtOk = false;
      for (let j = 1; j < ry.length; j += (bruteRays % 3) + 1) {
        const t = j / 16, n = Math.ceil(t);
        let kn = Tk.k; for (let s = 0; s < n; s++) kn = (2 * kn) % Tk.n;
        const rr = Math.pow(100, Math.pow(2, n - t)), an = 2 * Math.PI * kn / Tk.n;
        let z = ry[j]; for (let s = 0; s < n; s++) z = [z[0] * z[0] - z[1] * z[1] + P[0], 2 * z[0] * z[1] + P[1]];
        const e = ab(sb(z, [rr * Math.cos(an), rr * Math.sin(an)])) / rr; worstT = Math.max(worstT, e); brutePts++;
        if (!(e < 1e-6)) tgtOk = false;
        if (j % 2 === 0 && j / 2 < co8.length && !(ab(sb(ry[j], co8[j / 2])) <= 1e-9 * Math.max(1e-300, ab(sb(co8[j / 2], P))))) coarseOk = false;
      }
      bruteRays++;
    });
    ok(tgtOk && coarseOk, `${tag}: every finer ray point solves f^n(z) = R^(2^(n−t))·e^(2πi·2^n·k/N) (worst ${worstT.toExponential(1)} of R), every second one is the 8-a-level ray's, each ray ends inside half the smallest circle (${Q.levels.join(', ')} levels)`);
    // The solved points, point by point: ε = λη·e^(b₂η + (D − a₂)ε) at the ray point it came from; δ̃·(1 − (D − a₂)ε) = δ.
    let solOk = true, nSol = 0;
    Q.lists.forEach((L0, i) => L0.forEach((q, n) => {
      if (n % 7) return;
      const z = Q.jrays[i][q.j], eta = sb(z, P), u = cm(lam, eta), B = M.rayBendAt(P, z, q.j / 16, J.L, J.W), Da = sb(B.D, co.a2);
      const rhs = cm(u, ce([co.b2[0] * eta[0] - co.b2[1] * eta[1] + cm(Da, q.e)[0], co.b2[0] * eta[1] + co.b2[1] * eta[0] + cm(Da, q.e)[1]]));
      const back = cm(q.d, sb([1, 0], cm(Da, q.e))); nSol++;
      if (!(ab(sb(rhs, q.e)) <= 1e-9 * ab(q.e)) || !(ab(sb(back, q.raw)) <= 1e-9 * Math.max(ab(q.raw), 1e-300)) || ab(sb(q.p, [P[0] + q.e[0], P[1] + q.e[1]])) > 1e-15) solOk = false;
    }));
    ok(solOk && nSol > 100, `${tag}: rung 22's root re-solved on the finer rays = brute force at ${nSol} points (ε = λη·e^(b₂η + (D − a₂)ε), δ̃ = δ / (1 − (D − a₂)ε))`);
    // Every cut re-read on the finer rays = brute force: rung 31's second order and all orders, and all orders on the ray.
    let cutOk = true, walkOk = true, nCuts = 0;
    Q.lists.forEach((L0) => X.circles.forEach((C) => [C.r, C.r / R0.size].forEach((r) => {
      const got = M.curveShift(L0, P, r), bf = cutBF(L0, P, r), gw = M.walkShift(L0, P, r), bw = walkBF(L0, P, r);
      if (!bf) { if (got) cutOk = false; } else { nCuts++; if (!got || Math.abs(got.shift - bf.shift) > 1e-6 || Math.abs(got.whole - bf.whole) > 1e-9) cutOk = false; }
      if (!bw) { if (gw) walkOk = false; } else if (!gw || Math.abs(gw.shift - bw.shift) > 1e-9) walkOk = false;
    })));
    ok(cutOk && walkOk && nCuts >= 50, `${tag}: every cut on the finer rays (${nCuts}): rung 31's second order and all orders, and all orders walked along the ray = brute force`);
    // The re-read: the solved gaps, the measured miss (rung 28's fine gap over the finer solved gap), the predictions.
    const sv = readGaps(Q.rays, P, X, R0, pair), mv = readGaps(Q.moved, P, X, R0, pair), ss = X.circles.map((C) => C.s);
    const predOf = (fn, key) => X.circles.map((C, i) => {
      if (!sv[i]) return null;
      const offs = sv[i].offs.map((o, k) => { const a = fn(Q.lists[k], P, C.r / R0.size), b = fn(Q.lists[pair[k]], P, C.r); return a && b ? o + a[key] - b[key] : NaN; });
      return offs.some(isNaN) ? null : Math.max(...offs.map(Math.abs)) / sv[i].gap;
    });
    const p2 = predOf(cutBF, 'shift'), pw = predOf(cutBF, 'whole'), pk = predOf(walkBF, 'shift');
    const meas = X.circles.map((C, i) => sv[i] ? Q.F.circles[i].fgap / sv[i].gap : null), mq = X.circles.map((C, i) => mv[i] && sv[i] ? mv[i].gap / sv[i].gap : null);
    const same = (a, b, e) => a === null ? b === null : Math.abs(a - b) <= e;
    ok(Q.circles.every((C, i) => same(C.solved, sv[i] && sv[i].gap, 1e-15) && same(C.meas, meas[i], 1e-12) && same(C.pred, p2[i], 1e-6) && same(C.whole, pw[i], 1e-9) && same(C.walk, pk[i], 1e-9) && same(C.moved, mq[i], 1e-12) && C.was.meas === Cv.circles[i].meas && C.was.pred === Cv.circles[i].pred), `${tag}: on all 13 circles the finer solved gap, the measured miss, the second order, all orders (parabola and on the ray) and the moved points = brute force`);
    const rq = (k) => reachBF(Q.circles.map((C) => C[k]), ss);
    ok(sameReach(Q.measured, rq('meas')) && sameReach(Q.predicted, rq('pred')) && sameReach(Q.whole, rq('whole')) && sameReach(Q.walk, rq('walk')) && sameReach(Q.movedReach, rq('moved')) && Math.abs(num(Q.predicted) - num(reachBF(p2, ss))) < 1e-4 && Math.abs(num(Q.walk) - num(reachBF(pk, ss))) < 1e-6, `${tag}: every reach = brute force (measured ${num(Q.measured).toFixed(3)}, second order ${num(Q.predicted).toFixed(3)}, on the ray ${num(Q.walk).toFixed(3)})`);
    const past = Q.circles.filter((C) => C.s > 0.2), sg = past.filter((C) => (C.pred - 1) * (C.meas - 1) > 0).length;
    const ruler = Math.max(...Q.circles.map((C, i) => Math.abs(sv[i].gap / Cv.circles[i].solved - 1))), dv = (k) => Math.max(...Q.circles.map((C) => Math.abs(C[k] - C.moved)));
    ok(Q.signs === sg && Q.of === 4 && Math.abs(Q.ruler - ruler) < 1e-15 && Math.abs(Q.chord.whole - dv('whole')) < 1e-15 && Math.abs(Q.chord.walk - dv('walk')) < 1e-15, `${tag}: the sign past 0.2 (${sg} of 4), the ruler's move (${(ruler * 100).toFixed(3)}%) and how far the parabola and the walk sit from the moved points = brute force`);
    const E = Q.circles[12], was = Cv.circles[12].pred - Cv.circles[12].meas, now = E.pred - E.meas, d = Math.abs(now) - Math.abs(was);
    ok(Q.edge.meas === E.meas && Q.edge.pred === E.pred && Math.abs(Q.choices.move - d) < 1e-15 && Q.choices.right === (Math.abs(d) <= 0.001 ? 'stays' : d < 0 ? 'shrinks' : 'grows') && Q.choices.ids.join() === 'shrinks,stays,grows', `${tag}: the edge's difference ${(was * 100).toFixed(2)} → ${(now * 100).toFixed(2)} points, the guess "${Q.choices.right}"`);
    rows.push({ Q, Cv, bq: readGaps(Cv.G.moved, P, X, R0, pair).map((g, i) => g && Cv.circles[i].solved ? g.gap / Cv.circles[i].solved : null) });
  }
  ok(bruteRays === 36 && brutePts > 20000, `every finer ray checked point by point (${bruteRays} rays, ${brutePts} points)`);
  ok(M.finerChoices(0.0113, 0.0112).right === 'stays' && M.finerChoices(0.0113, 0.009).right === 'shrinks' && M.finerChoices(-0.0113, 0.0125).right === 'grows' && M.finerChoices(0.02, -0.0105).right === 'shrinks', 'the guess buckets: shrinks / stays within 0.1 points / grows, by the size of the difference');
  const Qs = rows.map((x) => x.Q), by = (n) => Qs.filter((Q) => Q.f.n === n), p4 = by(4), f2 = (xs) => xs.map((x) => x.toFixed(2)).join(), pc = (q) => ((q - 1) * 100).toFixed(2);
  // The stated bounds.
  ok(Qs.length === 12 && Math.max(...Qs.map((Q) => Q.ruler)) < 0.001 && Math.max(...Qs.map((Q) => Q.measMove)) < 0.001, `the ruler holds still: the solved gaps move by under 0.1% (at most ${(Math.max(...Qs.map((Q) => Q.ruler)) * 100).toFixed(3)}%), every measured miss by under 0.1 points`);
  ok(Qs.every((Q) => ['measured', 'predicted', 'whole'].every((k) => Math.abs(num(Q[k]) - num(Q.was[k])) < 0.003)), 'no reach (measured, second order, all orders on the parabola) moves by 0.003 of the copy');
  ok(Qs.every((Q) => Q.signs === 4 && Q.of === 4), 'the sign stays right on all 48 circles past 0.2 of the copy');
  ok(by(2).concat(by(3)).every((Q) => Q.predicted.toEdge && Q.walk.toEdge && Q.measured.toEdge), 'on all eight 1/2 and 1/3 forks the second order and all orders on the ray say "holds", and it holds');
  ok(f2(p4.map((Q) => num(Q.predicted))) === '0.65,0.77,0.57,0.94' && f2(p4.map((Q) => num(Q.measured))) === '0.70,0.79,0.60,1.00' && p4[3].measured.toEdge && p4.filter((Q) => Math.abs(Q.off) <= 0.05).length === 3 && Math.abs(p4[3].off) > 0.05, '1/4 forks on the finer rays: second order 0.65, 0.77, 0.57, 0.94 against 0.70, 0.79, 0.60, holds: 3 of 4 within 0.05, as on rung 31');
  const e9 = p4[3].edge;
  ok(pc(e9.meas) === '-4.97' && pc(e9.was.meas) === '-4.97' && pc(e9.pred).slice(0, 4) === '-6.1' && pc(e9.walk) === '-5.61' && pc(e9.moved) === '-5.61' && (Math.abs(e9.pred - e9.meas) * 100).toFixed(2) === '1.13' && (Math.abs(e9.pred - e9.walk) * 100).toFixed(2) === '0.49' && (Math.abs(e9.walk - e9.meas) * 100).toFixed(2) === '0.64', `1/9 · 8/63's edge on the finer rays: measured −4.97% again, second order ${pc(e9.pred)}%, all orders on the ray −5.61% (the moved points too): of 1.13 points, 0.49 higher orders, 0.64 δ̃'s own`);
  ok(Qs.every((Q) => Q.choices.right === 'stays'), 'on every copy × fork the edge\'s difference stays within 0.1 points: it is the prediction\'s, not the ruler\'s');
  const coarse = rows.map((x) => Math.max(...x.Cv.circles.map((C, i) => Math.abs(C.whole - x.bq[i])))), w7 = rows.findIndex((x) => x.Q.c.n === 15 && x.Q.f.n === 4);
  ok((coarse[w7] * 100).toFixed(2) === '0.46' && (Qs[w7].chord.whole * 100).toFixed(2) === '0.55' && Math.max(...Qs.map((Q) => Q.chord.whole)) === Qs[w7].chord.whole, 'the parabola does not come to the moved points on the finer ray: 7/15 · 8/15\'s 1/4 fork 0.46 points apart at 8 a level, 0.55 at 16 (the worst)');
  const far = Qs.map((Q) => Q.lists.map((L0) => Q.X.circles.map((C) => { const w = M.walkShift(L0, Q.point, C.r); return w ? w.from - w.to : 0; })).flat()).flat();
  ok(Math.max(...far.map(Math.abs)) >= 20 && p4.every((Q) => Q.lists.some((L0) => Q.X.circles.some((C) => { const w = M.walkShift(L0, Q.point, C.r); return w && Math.abs(w.from - w.to) >= 10; }))), `why: the stretch carries the cut 10–30 points along the ray on every 1/4 fork (up to ${Math.max(...far.map(Math.abs))}), far outside the parabola's three`);
  ok(Qs.every((Q) => Q.chord.walk < 1e-4), `walked along the ray, all orders sits within 0.01 points of the moved points on every circle of all 12 (at most ${(Math.max(...Qs.map((Q) => Q.chord.walk)) * 100).toFixed(4)})`);
  ok(Math.max(...times) < 3000, `each copy × fork re-reads in under 3 s on top of rung 31 (at most ${Math.max(...times)} ms): no Web Worker needed`);
  ok(Qs.every((Q, i) => M.wiggleFiner(Q.c, Q.f) === Q), 'rung 32 is worked out once per copy × fork (cached)');
  for (const bad of [[{ k: 1, n: 3 }, { k: 1, n: 3 }], [{ k: 3, n: 7 }, { k: 2, n: 5 }]])
    ok(M.wiggleFiner(bad[0], bad[1]) === null, 'forks not offered are refused by rung 32: ' + JSON.stringify(bad));
  // URL: md=32&mc=&mt= round-trips beside the rule state, a Julia view and rungs 6..31.
  const rv = M.reachView({ k: 3, n: 7 }, { k: 1, n: 4 }, 10), jv = M.normalize({ x: 0.1, y: -0.2, z: 4, j: 1, cx: -0.8, cy: 0.156 });
  const own = (v, md, tuned) => M.ownQuery(v, md, [1, 2, 1, 3], { p: 1, q: 3, b: 2 }, { p: 1, q: 2, b: 3 }, { p: 1, q: 4 }, { p: 2, q: 5 }, { k: 5, n: 12 }, { k: 1, n: 5 }, { k: 3, n: 7 }, tuned);
  const url = M.mergeSearch('?f=k&n=4&d=2&ta=40', M.KEYS, own(rv, 32, { k: 1, n: 4 })), uq = M.parseQuery(url), back = M.parseState(url);
  ok(M.parseLadder(url) === 32 && uq.mc === '3.7' && uq.mt === '1.4' && !back.j && back.z === rv.z && M.reachCircle(back, { k: 3, n: 7 }, { k: 1, n: 4 }) === 10 && R.parseState(url).f === 'k' && R.parseState(url).d === 2 && uq.ta === '40', 'md=32&mc=3.7&mt=1.4 at circle 0.5 round-trips beside the rule state: ' + url);
  const jurl = M.mergeSearch(url, M.KEYS, own(jv, 32, { k: 1, n: 4 })), jback = M.parseState(jurl);
  ok(M.parseLadder(jurl) === 32 && jback.j === 1 && jback.cx === -0.8 && JSON.stringify(M.viewFor(jurl)) === JSON.stringify(jback), 'md=32 beside a Julia view: the Julia view is kept and wins: ' + jurl);
  ok(JSON.stringify(M.viewFor(url)) === JSON.stringify(back) && JSON.stringify(M.viewFor('?md=32&mc=1.5')) === JSON.stringify(M.reachView({ k: 1, n: 5 }, M.FORK_START, M.REACH_START)) && JSON.stringify(M.viewFor('?md=32')) === JSON.stringify(M.HOME), 'the view a md=32 URL names wins; a bare ?md=32&mc=1.5 opens at its 1/3 fork, the 0.1 circle; ?md=32 alone names no copy');
  for (const [md, key, val] of [[31, 'mt', '1.3'], [30, 'mt', '1.3'], [29, 'mt', '1.3'], [28, 'mt', '1.3'], [27, 'mt', '1.3'], [26, 'mt', '1.3'], [25, 'mt', '1.3'], [24, 'mt', '1.3'], [22, 'mt', '1.3'], [20, 'mt', '1.3'], [13, 'mt', '2.7'], [12, 'mp', '1.5'], [11, 'ma', '5.12'], [10, 'mw', '2.5'], [9, 'mr', '1.4'], [8, 'mj', '1.2.1.3'], [7, 'mb', '1.3.1.2'], [6, 'mf', '1.2.1.3']]) {
    const u2 = M.mergeSearch(url, M.KEYS, own(md === 8 || md === 9 ? M.rayView({ p: 1, q: 3 }) : M.HOME, md, md === 13 ? { k: 2, n: 7 } : md >= 15 ? { k: 1, n: 3 } : null)), q2 = M.parseQuery(u2);
    ok(M.parseLadder(u2) === md && q2[key] === val && R.parseState(u2).f === 'k', `switching to rung ${md} from rung 32 leaves ${key}=${val}: ${u2}`);
    const b2 = M.mergeSearch(u2, M.KEYS, own(rv, 32, { k: 1, n: 4 })), q3 = M.parseQuery(b2);
    ok(M.parseLadder(b2) === 32 && q3.mc === '3.7' && q3.mt === '1.4' && M.reachCircle(M.parseState(b2), { k: 3, n: 7 }, { k: 1, n: 4 }) === 10, `and back to rung 32: ${b2}`);
  }
  ok(M.parseLadder('?md=32') === 32, 'md=32 opens rung 32');
  for (const bad of ['?md=40', '?md=032', '?md=32.0', '?md=3 2', '?md=thirtytwo', '?md=-32', '?md=321', '?md=99'])
    ok(M.parseLadder(bad) === 0, 'bad md falls back to closed: ' + bad);
  ok(!M.KEYS.some((kk) => R.KEYS.includes(kk)) && M.KEYS.length === 16, 'rung 32 adds no URL key (mc / mt + the view reused); no key shared with rule.js');
}

// --- the explorer's ladder, rung 33: the dropped terms solved in (rung 22's equation solved with δ inside it) ---
{
  const cm = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]], sb = (a, b) => [a[0] - b[0], a[1] - b[1]], ad = (a, b) => [a[0] + b[0], a[1] + b[1]], ab = (a) => Math.hypot(a[0], a[1]);
  const cd = (a, b) => { const d = b[0] * b[0] + b[1] * b[1]; return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d]; }, sc = (a, k) => [a[0] * k, a[1] * k];
  const clog = (a) => [Math.log(ab(a)), Math.atan2(a[1], a[0])], wr = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  const reachBF = (qs, ss) => {
    const miss = (q) => q === null || Math.abs(q - 1) >= 0.05;
    for (let k = 0; k < qs.length; k++) if (miss(qs[k]) && (k === qs.length - 1 || miss(qs[k + 1]))) {
      if (!k) return { reach: null, toEdge: false };
      const e0 = Math.abs(qs[k - 1] - 1), e1 = qs[k] === null ? Infinity : Math.abs(qs[k] - 1), t = isFinite(e1) && e1 > e0 ? Math.min(1, Math.max(0, (0.05 - e0) / (e1 - e0))) : 0.5;
      return { reach: Math.exp(Math.log(ss[k - 1]) + t * (Math.log(ss[k]) - Math.log(ss[k - 1]))), toEdge: false };
    }
    return { reach: ss[ss.length - 1], toEdge: true };
  };
  const sameReach = (r, b) => r.toEdge === b.toEdge && (r.reach === null ? b.reach === null : Math.abs(r.reach - b.reach) < 1e-9 * b.reach);
  const num = (r) => r.toEdge ? 1 : r.reach === null ? 0 : r.reach;
  const readGaps = (rays, P, X, R0, pair) => { let prev = null; return X.circles.map((C) => {
    const a = rays.map((ry) => M.rayCut(ry, P, C.r / R0.size)), b = rays.map((ry) => M.rayCut(ry, P, C.r));
    if (a.concat(b).some((x) => x === null)) { prev = null; return null; }
    const offs = a.map((x, i) => { const v = wr(x + R0.turn - b[pair[i]]); return prev ? prev[i] + wr(v - prev[i]) : v; });
    prev = offs; return { offs, gap: Math.max(...offs.map(Math.abs)) };
  }); };
  ok(M.RUNGS >= 34, 'rung 33 is followed by rung 34');
  ok(M.SOLVED_TOL === 0.005, 'rung 33 asks whether the edge lands within 0.5 points of the measured');
  const rows = [], times = [];
  let nPts = 0, nLeft = 0, nAll = 0, worstRes = 0, worstE = 0;
  for (const c of M.COPY_LIST) for (const fk of M.FORK_LIST) {
    const tag = `rung 33 copy ${c.k}/${c.n}, the 1/${fk.n} bulb's fork`, Fr = M.wiggleFiner(c, fk);
    const t0 = Date.now(), Q = M.wiggleSolved(c, fk); times.push(Date.now() - t0);
    ok(!!Q && Q.Fr === Fr && M.solvedReady(c, fk) && Q.lists === Fr.lists && Q.measured === Fr.measured && Q.moved === Fr.movedReach, `${tag}: worked out on top of rung 32's finer rays (its measured and δ̃-moved reaches kept beside)`);
    if (!Q) continue;
    const P = Q.point, R0 = Q.R, X = Q.X, pair = Q.V.pair, co = Q.T.co, J = Q.T.S.J, lam = Q.T.S.lam, rOut = Math.max(...X.circles.map((C) => C.r));
    // Every third solved-in root against an independent Newton in ε itself, the whole equation written out from scratch
    // (rayBendAt's D, E, F and the copy's coefficients): log(ε / λη) − b₂η − (D − a₂)ε − δ(ε, η) = 0, δ = h₂η² + h₃η³ + Hε² + Kε³,
    // H = E/2 + h_a, K = F/6 − k₃, from rung 22's root; X on rung 22's root's branch. Every left-out point lies past 3× the copy's edge.
    let rootOk = true, leftOk = true, raysOk = true;
    Q.lists.forEach((L0, i) => {
      const kept = [];
      L0.forEach((q, n) => {
        const s = Q.roots[i][n]; nAll++;
        if (!s) { nLeft++; if (!(ab(q.e) > 3 * rOut)) leftOk = false; return; }
        kept.push(ad(P, s.e));
        if (n % 2 || ab(q.e) > 2 * rOut) return;  // the cuts are read inside the copy's edge; past twice it nothing is read
        const z = Q.Fr.jrays[i][q.j], eta = sb(z, P), u = cm(lam, eta), B = M.rayBendAt(P, z, q.j / 16, J.L, J.W), Da = sb(B.D, co.a2);
        const H = ad(sc(B.E, 0.5), co.ha), K = sb(sc(B.F, 1 / 6), co.k3), n2 = cm(eta, eta), h = ad(cm(co.h2, n2), cm(co.h3, cm(n2, eta)));
        const G = (e) => { const Xe = ad(q.x, clog(cd(e, q.e))), e2 = cm(e, e); return sb(sb(sb(sb(sb(Xe, cm(co.b2, eta)), cm(Da, e)), h), cm(H, e2)), cm(K, cm(e2, e))); };
        const dG = (e) => { const e2 = cm(e, e); return sb(sb(sb(cd([1, 0], e), Da), sc(cm(H, e), 2)), sc(cm(K, e2), 3)); };
        let e = q.e;
        for (let it = 0; it < 80; it++) { const st = cd(G(e), dG(e)); e = sb(e, st); if (ab(st) < 1e-15 * ab(e)) break; }
        // X really is log(ε / λη) on the branch: ε = λη·e^X
        const back = cm(u, [Math.exp(s.x[0]) * Math.cos(s.x[1]), Math.exp(s.x[0]) * Math.sin(s.x[1])]), rel = ab(sb(e, s.e)) / ab(s.e), res = ab(G(s.e));
        worstE = Math.max(worstE, rel); worstRes = Math.max(worstRes, res); nPts++;
        if (!(rel < 1e-9) || !(res < 1e-11) || !(ab(sb(back, s.e)) <= 1e-12 * ab(s.e))) rootOk = false;
      });
      if (kept.length !== Q.rays[i].length || kept.some((p, k) => p[0] !== Q.rays[i][k][0] || p[1] !== Q.rays[i][k][1])) raysOk = false;
    });
    ok(rootOk && leftOk && raysOk, `${tag}: every second solved-in root inside twice the copy's edge = an independent Newton in ε on the whole equation (rays = P + ε of every root kept; left-out points all past 3× the copy's edge)`);
    // The gaps, the measured miss and the reaches re-read by brute force.
    const sv = readGaps(Q.rays, P, X, R0, pair), ss = X.circles.map((C) => C.s);
    const pred = X.circles.map((C, i) => sv[i] && Q.circles[i].solved ? sv[i].gap / Q.circles[i].solved : null), same = (a, b, e) => a === null ? b === null : Math.abs(a - b) <= e;
    ok(Q.circles.every((C, i) => same(C.gap, sv[i] && sv[i].gap, 1e-15) && same(C.pred, pred[i], 1e-12) && C.meas === Fr.circles[i].meas && C.moved === Fr.circles[i].moved && C.solved === Fr.circles[i].solved), `${tag}: on all 13 circles the solved-in gap (rayCut / rayGap) over rung 32's solved gap = brute force, beside the measured miss and δ̃ added`);
    ok(sameReach(Q.predicted, reachBF(pred, ss)) && sameReach(Q.measured, reachBF(Q.circles.map((C) => C.meas), ss)), `${tag}: the solved-in reach (${num(Q.predicted).toFixed(3)}) and the measured one (${num(Q.measured).toFixed(3)}) = brute force`);
    const past = Q.circles.filter((C) => C.s > 0.2), sg = past.filter((C) => (C.pred - 1) * (C.meas - 1) > 0).length, E = Q.circles[12];
    const now = E.pred - E.meas, was = E.moved - E.meas;
    ok(Q.signs === sg && Q.ofSign === 4 && Q.edge.pred === E.pred && Q.edge.moved === E.moved && Q.edge.meas === E.meas && Q.closer === (Math.abs(now) < Math.abs(was)) &&
      Q.choices.right === (Math.abs(now) <= 0.005 ? 'close' : Math.abs(now) < Math.abs(was) ? 'better' : 'worse') && Q.choices.ids.join() === 'close,better,worse', `${tag}: the sign past 0.2 (${sg} of 4), the edge ${(was * 100).toFixed(2)} → ${(now * 100).toFixed(2)} points off, the guess "${Q.choices.right}"`);
    rows.push(Q);
  }
  ok(nPts > 20000, `solved-in roots checked against the independent Newton at ${nPts} points (worst ε ${worstE.toExponential(1)} relative, residual ${worstRes.toExponential(1)})`);
  ok(M.solvedChoices(-0.0064, -0.0087).right === 'worse' && M.solvedChoices(-0.0064, 0.004).right === 'close' && M.solvedChoices(0.0064, -0.0055).right === 'better' && M.solvedChoices(0.01, null).right === 'worse', 'the guess buckets: within 0.5 points / closer but more than 0.5 off / no closer');
  const by = (n) => rows.filter((Q) => Q.f.n === n), p4 = by(4), f2 = (xs) => xs.map((x) => x.toFixed(2)).join(), pc = (q) => ((q - 1) * 100).toFixed(2);
  // The stated numbers.
  const e9 = p4[3].edge;
  ok(pc(e9.pred) === '-5.84' && pc(e9.moved) === '-5.61' && pc(e9.meas) === '-4.97' && (Math.abs(e9.pred - e9.meas) * 100).toFixed(2) === '0.87' && Math.abs(e9.pred - e9.meas) > 0.005 && p4[3].choices.right === 'worse', `1/9 · 8/63's edge, δ solved in: ${pc(e9.pred)}% against δ̃ added −5.61% and measured −4.97%: 0.87 points off, not within 0.5, no closer`);
  ok(rows.length === 12 && rows.filter((Q) => Q.closer).length === 6, `the solved-in edge lands nearer the measured than δ̃ added on 6 of 12 (${rows.filter((Q) => Q.closer).length})`);
  ok(f2(p4.map((Q) => num(Q.predicted))) === '0.67,0.78,0.58,0.94' && f2(p4.map((Q) => num(Q.measured))) === '0.70,0.79,0.60,1.00' && p4[3].measured.toEdge && p4.filter((Q) => Math.abs(Q.off) <= 0.05).length === 3 && Math.abs(p4[3].off) > 0.05, '1/4 forks, δ solved in: 0.67, 0.78, 0.58, 0.94 against 0.70, 0.79, 0.60, holds: 3 of 4 within 0.05');
  ok(by(2).concat(by(3)).every((Q) => Q.predicted.toEdge && Q.measured.toEdge), 'on all eight 1/2 and 1/3 forks δ solved in says "holds", and it holds');
  const lost = rows.flatMap((Q) => Q.circles.filter((C) => C.s > 0.2 && !C.sign).map((C) => `${Q.c.k}/${Q.c.n}·1/${Q.f.n}@${C.s}:${pc(C.pred)}/${pc(C.meas)}`));
  ok(rows.reduce((a, Q) => a + Q.signs, 0) === 46 && rows.reduce((a, Q) => a + Q.ofSign, 0) === 48 && lost.join() === '1/9·1/3@1:0.12/-0.76,1/9·1/4@0.7:0.98/-0.46', 'the sign stays right on 46 of 48 circles past 0.2; the two lost are 1/9 · 8/63\'s 1/3 edge (+0.12% vs −0.76%) and 1/4 fork at 0.7 (+0.98% vs −0.46%): ' + lost.join());
  ok(nLeft === 74 && nAll === 64746, `Newton settles on all but 74 of 64,746 points (${nLeft} of ${nAll})`);
  ok(Math.max(...times) < 3000, `the solve adds under 3 s per copy × fork on top of rung 32 (at most ${Math.max(...times)} ms): no Web Worker needed`);
  ok(rows.every((Q) => M.wiggleSolved(Q.c, Q.f) === Q), 'rung 33 is worked out once per copy × fork (cached)');
  for (const bad of [[{ k: 1, n: 3 }, { k: 1, n: 3 }], [{ k: 3, n: 7 }, { k: 2, n: 5 }]])
    ok(M.wiggleSolved(bad[0], bad[1]) === null, 'forks not offered are refused by rung 33: ' + JSON.stringify(bad));
  // URL: md=33&mc=&mt= round-trips beside the rule state, a Julia view and rungs 6..32.
  const rv = M.reachView({ k: 1, n: 9 }, { k: 1, n: 4 }, 12), jv = M.normalize({ x: 0.1, y: -0.2, z: 4, j: 1, cx: -0.8, cy: 0.156 });
  const own = (v, md, tuned) => M.ownQuery(v, md, [1, 2, 1, 3], { p: 1, q: 3, b: 2 }, { p: 1, q: 2, b: 3 }, { p: 1, q: 4 }, { p: 2, q: 5 }, { k: 5, n: 12 }, { k: 1, n: 5 }, { k: 1, n: 9 }, tuned);
  const url = M.mergeSearch('?f=k&n=4&d=2&ta=40', M.KEYS, own(rv, 33, { k: 1, n: 4 })), uq = M.parseQuery(url), back = M.parseState(url);
  ok(M.parseLadder(url) === 33 && uq.mc === '1.9' && uq.mt === '1.4' && !back.j && back.z === rv.z && M.reachCircle(back, { k: 1, n: 9 }, { k: 1, n: 4 }) === 12 && R.parseState(url).f === 'k' && R.parseState(url).d === 2 && uq.ta === '40', 'md=33&mc=1.9&mt=1.4 at the copy\'s edge round-trips beside the rule state: ' + url);
  const jurl = M.mergeSearch(url, M.KEYS, own(jv, 33, { k: 1, n: 4 })), jback = M.parseState(jurl);
  ok(M.parseLadder(jurl) === 33 && jback.j === 1 && jback.cx === -0.8 && JSON.stringify(M.viewFor(jurl)) === JSON.stringify(jback), 'md=33 beside a Julia view: the Julia view is kept and wins: ' + jurl);
  ok(JSON.stringify(M.viewFor(url)) === JSON.stringify(back) && JSON.stringify(M.viewFor('?md=33&mc=1.5')) === JSON.stringify(M.reachView({ k: 1, n: 5 }, M.FORK_START, M.REACH_START)) && JSON.stringify(M.viewFor('?md=33')) === JSON.stringify(M.HOME), 'the view a md=33 URL names wins; a bare ?md=33&mc=1.5 opens at its 1/3 fork, the 0.1 circle; ?md=33 alone names no copy');
  for (const [md, key, val] of [[32, 'mt', '1.3'], [31, 'mt', '1.3'], [30, 'mt', '1.3'], [28, 'mt', '1.3'], [24, 'mt', '1.3'], [22, 'mt', '1.3'], [20, 'mt', '1.3'], [13, 'mt', '2.7'], [12, 'mp', '1.5'], [11, 'ma', '5.12'], [10, 'mw', '2.5'], [9, 'mr', '1.4'], [8, 'mj', '1.2.1.3'], [7, 'mb', '1.3.1.2'], [6, 'mf', '1.2.1.3']]) {
    const u2 = M.mergeSearch(url, M.KEYS, own(md === 8 || md === 9 ? M.rayView({ p: 1, q: 3 }) : M.HOME, md, md === 13 ? { k: 2, n: 7 } : md >= 15 ? { k: 1, n: 3 } : null)), q2 = M.parseQuery(u2);
    ok(M.parseLadder(u2) === md && q2[key] === val && R.parseState(u2).f === 'k', `switching to rung ${md} from rung 33 leaves ${key}=${val}: ${u2}`);
    const b2 = M.mergeSearch(u2, M.KEYS, own(rv, 33, { k: 1, n: 4 })), q3 = M.parseQuery(b2);
    ok(M.parseLadder(b2) === 33 && q3.mc === '1.9' && q3.mt === '1.4' && M.reachCircle(M.parseState(b2), { k: 1, n: 9 }, { k: 1, n: 4 }) === 12, `and back to rung 33: ${b2}`);
  }
  ok(M.parseLadder('?md=33') === 33, 'md=33 opens rung 33');
  for (const bad of ['?md=40', '?md=033', '?md=33.0', '?md=3 3', '?md=thirtythree', '?md=-33', '?md=331', '?md=99'])
    ok(M.parseLadder(bad) === 0, 'bad md falls back to closed: ' + bad);
  ok(!M.KEYS.some((kk) => R.KEYS.includes(kk)) && M.KEYS.length === 16, 'rung 33 adds no URL key (mc / mt + the view reused); no key shared with rule.js');
}

// --- the explorer's ladder, rung 34: the dropped terms' own next order (δ carried to fourth order, solved in) ---
{
  const cm = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]], sb = (a, b) => [a[0] - b[0], a[1] - b[1]], ad = (a, b) => [a[0] + b[0], a[1] + b[1]], ab = (a) => Math.hypot(a[0], a[1]);
  const cd = (a, b) => { const d = b[0] * b[0] + b[1] * b[1]; return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d]; }, sc = (a, k) => [a[0] * k, a[1] * k];
  const clog = (a) => [Math.log(ab(a)), Math.atan2(a[1], a[0])], wr = (a) => Math.atan2(Math.sin(a), Math.cos(a)), rel = (a, b) => ab(sb(a, b)) / ab(b);
  const f = (z, c) => ad(cm(z, z), c), orbit = (z, c, n) => { const xs = [z]; for (let i = 0; i < n; i++) xs.push(z = f(z, c)); return xs; };
  // δ after n hops along reference orbit xs, started at δ0, the parameter moved by ε; the derivative in δ0, scaled by 1e100^E.
  const dOrb = (xs, d0, eps, n) => {
    let dd = d0, g = [1, 0], E = 0;
    for (let i = 0; i < n; i++) { g = cm(sc(ad(xs[i], dd), 2), g); dd = ad(ad(cm(sc(xs[i], 2), dd), cm(dd, dd)), eps); if (ab(g) > 1e100) { g = sc(g, 1e-100); E++; } }
    return { d: dd, g, E };
  };
  // δw, the loop point's move at c + ε (us: the loop orbit at c, period dd), Newton from δ0.
  const dLoop = (us, dd, eps, d0 = [0, 0]) => {
    let dw = d0;
    for (let it = 0; it < 80; it++) { const r = dOrb(us, dw, eps, dd), F = ad(sb(us[dd], us[0]), sb(r.d, dw)), s = cd(F, sb(r.g, [1, 0])); dw = sb(dw, s); if (ab(s) <= 1e-17 * ab(dw) || ab(s) === 0) break; }
    return dw;
  };
  // An independent series: the Taylor coefficients 0..K of a holomorphic g of an offset, as Cauchy sums on |offset| = ρ (N points).
  const taylor = (g, rho, K, N = 64) => {
    const vals = []; for (let m = 0; m < N; m++) { const t = 2 * Math.PI * m / N; vals.push(g([rho * Math.cos(t), rho * Math.sin(t)])); }
    const out = [];
    for (let k = 0; k <= K; k++) {
      let s = [0, 0];
      for (let m = 0; m < N; m++) { const t = -2 * Math.PI * m * k / N; s = ad(s, cm(vals[m], [Math.cos(t), Math.sin(t)])); }
      out.push(sc(s, 1 / (N * rho ** k)));
    }
    return out;
  };
  const reachBF = (qs, ss) => {
    const miss = (q) => q === null || Math.abs(q - 1) >= 0.05;
    for (let k = 0; k < qs.length; k++) if (miss(qs[k]) && (k === qs.length - 1 || miss(qs[k + 1]))) {
      if (!k) return { reach: null, toEdge: false };
      const e0 = Math.abs(qs[k - 1] - 1), e1 = qs[k] === null ? Infinity : Math.abs(qs[k] - 1), t = isFinite(e1) && e1 > e0 ? Math.min(1, Math.max(0, (0.05 - e0) / (e1 - e0))) : 0.5;
      return { reach: Math.exp(Math.log(ss[k - 1]) + t * (Math.log(ss[k]) - Math.log(ss[k - 1]))), toEdge: false };
    }
    return { reach: ss[ss.length - 1], toEdge: true };
  };
  const sameReach = (r, b) => r.toEdge === b.toEdge && (r.reach === null ? b.reach === null : Math.abs(r.reach - b.reach) < 1e-9 * b.reach);
  const num = (r) => r.toEdge ? 1 : r.reach === null ? 0 : r.reach;
  const readGaps = (rays, P, X, R0, pair) => { let prev = null; return X.circles.map((C) => {
    const a = rays.map((ry) => M.rayCut(ry, P, C.r / R0.size)), b = rays.map((ry) => M.rayCut(ry, P, C.r));
    if (a.concat(b).some((x) => x === null)) { prev = null; return null; }
    const offs = a.map((x, i) => { const v = wr(x + R0.turn - b[pair[i]]); return prev ? prev[i] + wr(v - prev[i]) : v; });
    prev = offs; return { offs, gap: Math.max(...offs.map(Math.abs)) };
  }); };
  ok(M.RUNGS >= 35, 'rung 34 is followed by rung 35');
  ok(M.FOURTH_TOL === 0.005, 'rung 34 asks whether the edge lands within 0.5 points of the measured');
  const rows = [], times = [];
  let nPts = 0, nLeft = 0, nAll = 0, worstRes = 0, worstE = 0, minLeft = Infinity, worstCo = 0, worstG = 0;
  for (const c of M.COPY_LIST) for (const fk of M.FORK_LIST) {
    const tag = `rung 34 copy ${c.k}/${c.n}, the 1/${fk.n} bulb's fork`, Sv = M.wiggleSolved(c, fk);
    const t0 = Date.now(), Q = M.wiggleFourth(c, fk); times.push(Date.now() - t0);
    ok(!!Q && Q.Sv === Sv && M.fourthReady(c, fk) && Q.lists === Sv.lists && Q.measured === Sv.measured && Q.third === Sv.predicted, `${tag}: worked out on top of rung 33 (its rays, measured and third-order reaches kept beside)`);
    if (!Q) continue;
    const P = Q.point, R0 = Q.R, X = Q.X, pair = Q.V.pair, T = Q.T, co = T.co, S = T.S, J = S.J, L = S.G.T.L, d = S.X.loop, size = S.X.C.L.size, lam = S.lam;
    const rOut = Math.max(...X.circles.map((C) => C.r));
    // Brute force by perturbation (delta-orbit) arithmetic: every map is evaluated as an exact offset from a reference orbit
    // at c, so a sample c + ε a tenth of a deep copy away keeps its digits (c + ε in floating point would lose half of them).
    // α₁…α₅, β₁…β₅: Cauchy sums of A(ε) = z_L(c + ε) − w(c + ε) (the loop point re-solved by Newton at every sample) and of
    // f_c^{L−1}(c + η) − w round c, at 0.1 and 0.05 of the copy.
    const zs = orbit([0, 0], P, L), us = orbit(J.W[0], P, d), ys = orbit(P, P, L - 1), A0 = sb(zs[L], us[0]), Z0 = sb(ys[L - 1], us[0]);
    const A = (e) => ad(A0, sb(dOrb(zs, [0, 0], e, L).d, dLoop(us, d, e))), Bf = (eta) => ad(Z0, dOrb(ys, eta, [0, 0], L - 1).d);
    let eA = 0, eB = 0;
    for (const rho of [0.1, 0.05]) {
      const tA = taylor(A, rho * size, 5), tB = taylor(Bf, rho * size, 5);
      eA = Math.max(eA, rel(tA[5], J.alpha5), rel(tA[4], J.alpha4), rel(tA[1], J.alpha)); eB = Math.max(eB, rel(tB[5], J.beta5), rel(tB[4], J.beta4), rel(tB[1], J.beta));
    }
    ok(eA < 1e-5 && eB < 1e-5, `${tag}: α₅ and β₅ (with α₄, β₄, α, β) = an independent series (Cauchy sums at 0.1 and 0.05 of the copy; worst ${Math.max(eA, eB).toExponential(1)} relative)`);
    // h₂, h₃, h₄ = the Taylor coefficients of log(ζ₀(η) / βη); −h_a, k₃, k₄ those of log(A(ε) / αε). No algebra shared with
    // mandel.js: the logs are taken of the maps themselves.
    const th = taylor((eta) => clog(cd(Bf(eta), cm(J.beta, eta))), 0.05 * size, 4), tk = taylor((e) => clog(cd(A(e), cm(J.alpha, e))), 0.05 * size, 4);
    const eh = Math.max(rel(th[1], co.b2), rel(th[2], co.h2), rel(th[3], co.h3), rel(th[4], co.h4)), ek = Math.max(rel(tk[1], co.a2), rel(tk[2], sc(co.ha, -1)), rel(tk[3], co.k3), rel(tk[4], co.k4));
    worstCo = Math.max(worstCo, eA, eB, eh, ek);
    ok(eh < 1e-6 && ek < 1e-6, `${tag}: h₄ = the η⁴ coefficient of log(ζ₀ / βη) and k₄ = the ε⁴ coefficient of log(A / αε), by Cauchy sums (b₂, h₂, h₃ and a₂, −h_a, k₃ too; worst ${Math.max(eh, ek).toExponential(1)}): |h₄| ${ab(co.h4).toExponential(1)}, |k₄| ${ab(co.k4).toExponential(1)}`);
    // G = d⁴/dc⁴ log ζ where the ray first comes inside a tenth of the copy: the ray point retraced at c + ε by Newton in δz
    // on f^n(z) = the same Böttcher target (ε walked there in 64 steps, each guessed on the line through the last two), the
    // loop point moved with it, ζ = f^{L−1}(z) − w; a Cauchy sum of log ζ round c (radius 0.03 / |D|); D, E/2, F/6 beside it.
    const j = R0.jrays[0].findIndex((z) => ab(sb(z, P)) < S.circles[0].r), z0 = R0.jrays[0][j], n = Math.ceil(j / 8), xs = orbit(z0, P, n), vs = orbit(z0, P, L - 1), V0 = sb(vs[L - 1], us[0]);
    const zeta = (e) => {
      let dz = [0, 0], dp = [0, 0], dw = [0, 0];
      for (let st = 1; st <= 64; st++) {
        const es = sc(e, st / 64), was = dz;
        dz = st > 1 ? sb(sc(dz, 2), dp) : dz; dp = was;
        for (let it = 0; it < 60; it++) { const r = dOrb(xs, dz, es, n), s = sc(cd(r.d, r.g), Math.pow(1e-100, r.E)); dz = sb(dz, s); if (ab(s) <= 1e-17 * Math.max(ab(dz), 1e-300) || ab(s) === 0) break; }
        dw = dLoop(us, d, es, dw);
      }
      return ad(V0, sb(dOrb(vs, dz, e, L - 1).d, dw));
    };
    const B = M.rayBendAt(P, z0, j / 8, L, J.W), z00 = zeta([0, 0]), tz = taylor((e) => clog(cd(zeta(e), z00)), 0.03 / ab(B.D), 4, 32);
    const eG = rel(sc(tz[4], 24), B.G), eDEF = Math.max(rel(tz[1], B.D), rel(sc(tz[2], 2), B.E), rel(sc(tz[3], 6), B.F));
    worstG = Math.max(worstG, eG);
    ok(eG < 1e-6 && eDEF < 1e-6, `${tag}: G = d⁴/dc⁴ log ζ ${j / 8} levels down = a Cauchy sum of log ζ, the ray point retraced at every sample (${eG.toExponential(1)}; D, E, F ${eDEF.toExponential(1)}), |G| = ${ab(B.G).toExponential(1)}`);
    // Every second fourth-order root inside twice the copy's edge against an independent Newton in ε itself:
    // log(ε / λη) − b₂η − (D − a₂)ε − h₂η² − h₃η³ − h₄η⁴ − Hε² − Kε³ − Qε⁴ = 0, H = E/2 + h_a, K = F/6 − k₃, Q = G/24 − k₄,
    // written out from rayBendAt and the copy's coefficients; signAlong's h4 and Q at the point checked beside it.
    let rootOk = true, leftOk = true, raysOk = true, termOk = true;
    Q.lists.forEach((L0, i) => {
      const kept = [];
      L0.forEach((q, k) => {
        const s = Q.roots[i][k]; nAll++;
        if (!s) { nLeft++; minLeft = Math.min(minLeft, ab(q.e) / rOut); if (!(ab(q.e) > 2.4 * rOut)) leftOk = false; return; }
        kept.push(ad(P, s.e));
        if (k % 2 || ab(q.e) > 2 * rOut) return;
        const z = Q.Fr.jrays[i][q.j], eta = sb(z, P), u = cm(lam, eta), Bq = M.rayBendAt(P, z, q.j / 16, L, J.W), Da = sb(Bq.D, co.a2);
        const H = ad(sc(Bq.E, 0.5), co.ha), K = sb(sc(Bq.F, 1 / 6), co.k3), Qc = sb(sc(Bq.G, 1 / 24), co.k4), n2 = cm(eta, eta), n4 = cm(n2, n2);
        const h = ad(ad(cm(co.h2, n2), cm(co.h3, cm(n2, eta))), cm(co.h4, n4));
        if (!(rel(q.h4, cm(co.h4, n4)) < 1e-12) || !(rel(q.Q, Qc) < 1e-12)) termOk = false;
        const G = (e) => { const e2 = cm(e, e); return sb(sb(sb(sb(sb(sb(clog(cd(e, u)), cm(co.b2, eta)), cm(Da, e)), h), cm(H, e2)), cm(K, cm(e2, e))), cm(Qc, cm(e2, e2))); };
        const dG = (e) => { const e2 = cm(e, e); return sb(sb(sb(sb(cd([1, 0], e), Da), sc(cm(H, e), 2)), sc(cm(K, e2), 3)), sc(cm(Qc, cm(e2, e)), 4)); };
        let e = q.e;
        for (let it = 0; it < 80; it++) { const st = cd(G(e), dG(e)); e = sb(e, st); if (ab(st) < 1e-15 * ab(e)) break; }
        // G uses the principal log; the root's X (s.x) may sit 2πk off it, so compare the residual modulo 2πi.
        const g = G(s.e), res = Math.hypot(g[0], wr(g[1])), re = ab(sb(e, s.e)) / ab(s.e), back = cm(u, [Math.exp(s.x[0]) * Math.cos(s.x[1]), Math.exp(s.x[0]) * Math.sin(s.x[1])]);
        worstE = Math.max(worstE, re); worstRes = Math.max(worstRes, res); nPts++;
        if (!(re < 1e-9) || !(res < 1e-11) || !(ab(sb(back, s.e)) <= 1e-12 * ab(s.e))) rootOk = false;
      });
      if (kept.length !== Q.rays[i].length || kept.some((p, k) => p[0] !== Q.rays[i][k][0] || p[1] !== Q.rays[i][k][1])) raysOk = false;
    });
    ok(rootOk && leftOk && raysOk && termOk, `${tag}: every second fourth-order root inside twice the copy's edge = an independent Newton in ε on the whole equation (h₄η⁴ and Q at the point = brute force; rays = P + ε of every root kept; left-out points all past 2.4× the copy's edge)`);
    // The gaps, the measured miss, the reaches, the signs and δ's terms at the edge re-read by brute force.
    const sv = readGaps(Q.rays, P, X, R0, pair), ss = X.circles.map((C) => C.s);
    const pred = X.circles.map((C, i) => sv[i] && Q.circles[i].solved ? sv[i].gap / Q.circles[i].solved : null), same = (a, b, e) => a === null ? b === null : Math.abs(a - b) <= e;
    ok(Q.circles.every((C, i) => same(C.gap, sv[i] && sv[i].gap, 1e-15) && same(C.pred, pred[i], 1e-12) && C.meas === Sv.circles[i].meas && C.third === Sv.circles[i].pred && C.solved === Sv.circles[i].solved), `${tag}: on all 13 circles the fourth-order gap (rayCut / rayGap) over rung 32's solved gap = brute force, beside the measured miss and the third order`);
    ok(sameReach(Q.predicted, reachBF(pred, ss)) && sameReach(Q.measured, reachBF(Q.circles.map((C) => C.meas), ss)), `${tag}: the fourth-order reach (${num(Q.predicted).toFixed(3)}) and the measured one (${num(Q.measured).toFixed(3)}) = brute force`);
    const terms = Q.lists.map((L0, i) => {
      let best = null; const rE = Q.circles[12].r;
      L0.forEach((q, k) => { const s = Sv.roots[i][k], e = s ? s.e : q.e, dd = Math.abs(Math.log(ab(e) / rE)); if (isFinite(dd) && (!best || dd < best.dd)) best = { dd, q, e }; });
      const e2 = cm(best.e, best.e);
      return { eta: ab(best.q.h4) / ab(best.q.h3), eps: ab(cm(best.q.Q, cm(e2, e2))) / ab(cm(best.q.K, cm(e2, best.e))) };
    });
    const etaW = Math.max(...terms.map((t) => t.eta)), epsW = Math.max(...terms.map((t) => t.eps));
    ok(Math.abs(Q.etaRatio - etaW) <= 1e-12 * etaW && Math.abs(Q.epsRatio - epsW) <= 1e-12 * epsW && Q.shrinks === (etaW < 1 && epsW < 1), `${tag}: δ's terms at the edge = brute force: worst |h₄η⁴| / |h₃η³| ${etaW.toFixed(2)}, |Qε⁴| / |Kε³| ${epsW.toFixed(2)} (shrinks: ${Q.shrinks})`);
    const past = Q.circles.filter((C) => C.s > 0.2), sg = past.filter((C) => (C.pred - 1) * (C.meas - 1) > 0).length, E = Q.circles[12];
    const now = E.pred - E.meas, was = E.third - E.meas;
    ok(Q.signs === sg && Q.ofSign === 4 && Q.edge.pred === E.pred && Q.edge.third === E.third && Q.edge.meas === E.meas && Q.closer === (Math.abs(now) < Math.abs(was)) &&
      Q.choices.right === (Math.abs(now) <= 0.005 ? 'close' : Math.abs(now) < Math.abs(was) ? 'better' : 'worse') && Q.choices.ids.join() === 'close,better,worse', `${tag}: the sign past 0.2 (${sg} of 4), the edge ${(was * 100).toFixed(2)} → ${(now * 100).toFixed(2)} points off, the guess "${Q.choices.right}"`);
    rows.push(Q);
  }
  ok(nPts > 20000, `fourth-order roots checked against the independent Newton at ${nPts} points (worst ε ${worstE.toExponential(1)} relative, residual ${worstRes.toExponential(1)}); coefficients within ${worstCo.toExponential(1)}, G within ${worstG.toExponential(1)}`);
  ok(M.fourthChoices(-0.0119, -0.0032).right === 'close' && M.fourthChoices(-0.0119, 0.0167).right === 'worse' && M.fourthChoices(0.0119, -0.006).right === 'better' && M.fourthChoices(0.01, null).right === 'worse', 'the guess buckets: within 0.5 points / closer but more than 0.5 off / no closer');
  const by = (n) => rows.filter((Q) => Q.f.n === n), p4 = by(4), f2 = (xs) => xs.map((x) => x.toFixed(2)).join(), pc = (q) => ((q - 1) * 100).toFixed(2);
  // The stated numbers.
  const e9 = p4[3].edge;
  ok(pc(e9.pred) === '-4.65' && pc(e9.third) === '-5.84' && pc(e9.meas) === '-4.97' && (Math.abs(e9.pred - e9.meas) * 100).toFixed(2) === '0.32' && p4[3].choices.right === 'close', `1/9 · 8/63's edge, δ to fourth order: ${pc(e9.pred)}% against the third order's −5.84% and measured −4.97%: 0.32 points off, within 0.5`);
  ok(p4.map((Q) => pc(Q.edge.third) + '>' + pc(Q.edge.pred) + '/' + pc(Q.edge.meas)).join() === '-7.16>-5.37/-7.04,-7.83>-4.84/-7.54,-6.96>-4.56/-6.32,-5.84>-4.65/-4.97' && p4.slice(0, 3).every((Q) => Q.choices.right === 'worse'), 'the other three 1/4 forks swing past the measured at the edge: −7.16 → −5.37 (−7.04), −7.83 → −4.84 (−7.54), −6.96 → −4.56 (−6.32)');
  ok(f2(p4.map((Q) => Q.etaRatio)) === '1.14,1.64,1.42,2.02' && p4.every((Q) => !Q.shrinks && Q.etaRatio > 1 && Q.epsRatio < 1) && Math.max(...p4.map((Q) => Q.epsRatio)).toFixed(2) === '0.87', 'at the edge the η series\' fourth term outgrows its third on all four 1/4 forks (1.14, 1.64, 1.42, 2.02); the ε series still shrinks (at most 0.87)');
  ok(f2(p4.map((Q) => num(Q.predicted))) === '0.85,1.00,1.00,1.00' && f2(p4.map((Q) => num(Q.measured))) === '0.70,0.79,0.60,1.00' && p4.filter((Q) => Math.abs(Q.off) <= 0.05).length === 1 && Math.abs(p4[3].off) <= 0.05, '1/4 forks, δ to fourth order: 0.85, holds, holds, holds against 0.70, 0.79, 0.60, holds: 1 of 4 within 0.05');
  ok(by(2).concat(by(3)).every((Q) => Q.predicted.toEdge && Q.measured.toEdge && Q.choices.right === 'close'), 'on all eight 1/2 and 1/3 forks the fourth order holds, as measured, and lands within 0.5 points at the edge');
  ok(rows.reduce((a, Q) => a + Q.signs, 0) === 48 && rows.reduce((a, Q) => a + Q.ofSign, 0) === 48, 'the sign is right on all 48 circles past 0.2');
  ok(nLeft === 657 && nAll === 64746 && minLeft > 2.4, `Newton settles on all but 657 of 64,746 points, every one left out past 2.4× the copy's edge (${nLeft} of ${nAll}, nearest ${minLeft.toFixed(2)}×)`);
  ok(Math.max(...times) < 3000, `the solve adds under 3 s per copy × fork on top of rung 33 (at most ${Math.max(...times)} ms): no Web Worker needed`);
  ok(rows.every((Q) => M.wiggleFourth(Q.c, Q.f) === Q), 'rung 34 is worked out once per copy × fork (cached)');
  for (const bad of [[{ k: 1, n: 3 }, { k: 1, n: 3 }], [{ k: 3, n: 7 }, { k: 2, n: 5 }]])
    ok(M.wiggleFourth(bad[0], bad[1]) === null, 'forks not offered are refused by rung 34: ' + JSON.stringify(bad));
  // URL: md=34&mc=&mt= round-trips beside the rule state, a Julia view and rungs 6..33.
  const rv = M.reachView({ k: 1, n: 9 }, { k: 1, n: 4 }, 12), jv = M.normalize({ x: 0.1, y: -0.2, z: 4, j: 1, cx: -0.8, cy: 0.156 });
  const own = (v, md, tuned) => M.ownQuery(v, md, [1, 2, 1, 3], { p: 1, q: 3, b: 2 }, { p: 1, q: 2, b: 3 }, { p: 1, q: 4 }, { p: 2, q: 5 }, { k: 5, n: 12 }, { k: 1, n: 5 }, { k: 1, n: 9 }, tuned);
  const url = M.mergeSearch('?f=k&n=4&d=2&ta=40', M.KEYS, own(rv, 34, { k: 1, n: 4 })), uq = M.parseQuery(url), back = M.parseState(url);
  ok(M.parseLadder(url) === 34 && uq.mc === '1.9' && uq.mt === '1.4' && !back.j && back.z === rv.z && M.reachCircle(back, { k: 1, n: 9 }, { k: 1, n: 4 }) === 12 && R.parseState(url).f === 'k' && R.parseState(url).d === 2 && uq.ta === '40', 'md=34&mc=1.9&mt=1.4 at the copy\'s edge round-trips beside the rule state: ' + url);
  const jurl = M.mergeSearch(url, M.KEYS, own(jv, 34, { k: 1, n: 4 })), jback = M.parseState(jurl);
  ok(M.parseLadder(jurl) === 34 && jback.j === 1 && jback.cx === -0.8 && JSON.stringify(M.viewFor(jurl)) === JSON.stringify(jback), 'md=34 beside a Julia view: the Julia view is kept and wins: ' + jurl);
  ok(JSON.stringify(M.viewFor(url)) === JSON.stringify(back) && JSON.stringify(M.viewFor('?md=34&mc=1.5')) === JSON.stringify(M.reachView({ k: 1, n: 5 }, M.FORK_START, M.REACH_START)) && JSON.stringify(M.viewFor('?md=34')) === JSON.stringify(M.HOME), 'the view a md=34 URL names wins; a bare ?md=34&mc=1.5 opens at its 1/3 fork, the 0.1 circle; ?md=34 alone names no copy');
  for (const [md, key, val] of [[33, 'mt', '1.3'], [32, 'mt', '1.3'], [30, 'mt', '1.3'], [28, 'mt', '1.3'], [24, 'mt', '1.3'], [22, 'mt', '1.3'], [20, 'mt', '1.3'], [13, 'mt', '2.7'], [12, 'mp', '1.5'], [11, 'ma', '5.12'], [10, 'mw', '2.5'], [9, 'mr', '1.4'], [8, 'mj', '1.2.1.3'], [7, 'mb', '1.3.1.2'], [6, 'mf', '1.2.1.3']]) {
    const u2 = M.mergeSearch(url, M.KEYS, own(md === 8 || md === 9 ? M.rayView({ p: 1, q: 3 }) : M.HOME, md, md === 13 ? { k: 2, n: 7 } : md >= 15 ? { k: 1, n: 3 } : null)), q2 = M.parseQuery(u2);
    ok(M.parseLadder(u2) === md && q2[key] === val && R.parseState(u2).f === 'k', `switching to rung ${md} from rung 34 leaves ${key}=${val}: ${u2}`);
    const b2 = M.mergeSearch(u2, M.KEYS, own(rv, 34, { k: 1, n: 4 })), q3 = M.parseQuery(b2);
    ok(M.parseLadder(b2) === 34 && q3.mc === '1.9' && q3.mt === '1.4' && M.reachCircle(M.parseState(b2), { k: 1, n: 9 }, { k: 1, n: 4 }) === 12, `and back to rung 34: ${b2}`);
  }
  ok(M.parseLadder('?md=34') === 34, 'md=34 opens rung 34');
  for (const bad of ['?md=40', '?md=034', '?md=34.0', '?md=3 4', '?md=thirtyfour', '?md=-34', '?md=341', '?md=99'])
    ok(M.parseLadder(bad) === 0, 'bad md falls back to closed: ' + bad);
  ok(!M.KEYS.some((kk) => R.KEYS.includes(kk)) && M.KEYS.length === 16, 'rung 34 adds no URL key (mc / mt + the view reused); no key shared with rule.js');
}

// --- the explorer's ladder, rung 35: the η side whole (log(ζ₀ / βη) read exactly, the ε side at fourth order, solved in) ---
{
  const cm = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]], sb = (a, b) => [a[0] - b[0], a[1] - b[1]], ad = (a, b) => [a[0] + b[0], a[1] + b[1]], ab = (a) => Math.hypot(a[0], a[1]);
  const cd = (a, b) => { const d = b[0] * b[0] + b[1] * b[1]; return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d]; }, sc = (a, k) => [a[0] * k, a[1] * k];
  const clog = (a) => [Math.log(ab(a)), Math.atan2(a[1], a[0])], wr = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  const f = (z, c) => ad(cm(z, z), c), orbit = (z, c, n) => { const xs = [z]; for (let i = 0; i < n; i++) xs.push(z = f(z, c)); return xs; };
  // δ after n hops along reference orbit xs, started at δ0 (the parameter fixed): delta-orbit arithmetic, no c + η rounding.
  const dOrb = (xs, d0, n) => { let dd = d0; for (let i = 0; i < n; i++) dd = ad(cm(sc(xs[i], 2), dd), cm(dd, dd)); return dd; };
  const reachBF = (qs, ss) => {
    const miss = (q) => q === null || Math.abs(q - 1) >= 0.05;
    for (let k = 0; k < qs.length; k++) if (miss(qs[k]) && (k === qs.length - 1 || miss(qs[k + 1]))) {
      if (!k) return { reach: null, toEdge: false };
      const e0 = Math.abs(qs[k - 1] - 1), e1 = qs[k] === null ? Infinity : Math.abs(qs[k] - 1), t = isFinite(e1) && e1 > e0 ? Math.min(1, Math.max(0, (0.05 - e0) / (e1 - e0))) : 0.5;
      return { reach: Math.exp(Math.log(ss[k - 1]) + t * (Math.log(ss[k]) - Math.log(ss[k - 1]))), toEdge: false };
    }
    return { reach: ss[ss.length - 1], toEdge: true };
  };
  const sameReach = (r, b) => r.toEdge === b.toEdge && (r.reach === null ? b.reach === null : Math.abs(r.reach - b.reach) < 1e-9 * b.reach);
  const num = (r) => r.toEdge ? 1 : r.reach === null ? 0 : r.reach;
  const readGaps = (rays, P, X, R0, pair) => { let prev = null; return X.circles.map((C) => {
    const a = rays.map((ry) => M.rayCut(ry, P, C.r / R0.size)), b = rays.map((ry) => M.rayCut(ry, P, C.r));
    if (a.concat(b).some((x) => x === null)) { prev = null; return null; }
    const offs = a.map((x, i) => { const v = wr(x + R0.turn - b[pair[i]]); return prev ? prev[i] + wr(v - prev[i]) : v; });
    prev = offs; return { offs, gap: Math.max(...offs.map(Math.abs)) };
  }); };
  ok(M.RUNGS >= 36, 'rung 35 is followed by rung 36');
  ok(M.ETA_TOL === 0.005, 'rung 35 asks whether the edge lands within 0.5 points of the measured');
  const rows = [], times = [];
  let nPts = 0, nW = 0, nLeft = 0, nAll = 0, worstRes = 0, worstE = 0, worstW = 0, minLeft = Infinity, worstFit = 0;
  for (const c of M.COPY_LIST) for (const fk of M.FORK_LIST) {
    const tag = `rung 35 copy ${c.k}/${c.n}, the 1/${fk.n} bulb's fork`, Fo = M.wiggleFourth(c, fk);
    const t0 = Date.now(), Q = M.wiggleEta(c, fk); times.push(Date.now() - t0);
    ok(!!Q && Q.Fo === Fo && M.etaReady(c, fk) && Q.lists === Fo.lists && Q.measured === Fo.measured && Q.fourth === Fo.predicted, `${tag}: worked out on top of rung 34 (its rays, measured and fourth-order reaches kept beside)`);
    if (!Q) continue;
    const P = Q.point, R0 = Q.R, X = Q.X, pair = Q.V.pair, co = Q.T.co, S = Q.S, J = S.J, L = S.G.T.L, d = S.X.loop, size = S.X.C.L.size, lam = S.lam;
    const rOut = Math.max(...X.circles.map((C) => C.r));
    // Brute force: ζ₀(η) = f_c^{L−1}(c + η) − w by delta-orbit arithmetic round the reference orbit of c (w = the loop
    // point, Newton on its own orbit), and its log over βη; nothing of mandel.js's jets or rayBendAt used.
    let w0 = J.W[0];
    for (let it = 0; it < 60; it++) { let u = w0, du = [1, 0]; for (let i = 0; i < d; i++) { du = cm(sc(u, 2), du); u = f(u, P); } const st = cd(sb(u, w0), sb(du, [1, 0])); w0 = sb(w0, st); if (ab(st) < 1e-17) break; }
    const ys = orbit(P, P, L - 1), Z0 = sb(ys[L - 1], w0), zeta = (eta) => ad(Z0, dOrb(ys, eta, L - 1)), logW = (eta) => clog(cd(zeta(eta), cm(J.beta, eta)));
    // (1) The exact η side = brute force at every point, modulo 2πi; the branch followed: anchored principal at the tip,
    // each point within π of its neighbour; and (2) = rung 34's series to O(η⁵): (whole − b₂η − h₂η² − h₃η³ − h₄η⁴) / η⁵ the
    // same number at the two points nearest 0.16 and 0.08 of the copy (the η⁵ coefficient, within 10%; much nearer c the η⁵ term sinks under rounding).
    let wOk = true, branchOk = true, fitOk = true;
    Q.lists.forEach((L0, i) => {
      const ws = Q.ws[i]; let tip = -1, prev = null, tipM = Infinity;
      L0.forEach((q, k) => {
        if (!ws[k]) return;
        if (k % 3 === 0) { const b = logW(q.eta), dv = Math.hypot(ws[k][0] - b[0], wr(ws[k][1] - b[1])); worstW = Math.max(worstW, dv); nW++; if (!(dv < 1e-9)) wOk = false; }
        if (ab(q.eta) < tipM) { tipM = ab(q.eta); tip = k; }
      });
      if (tip < 0 || !(Math.abs(ws[tip][1]) < 0.5)) branchOk = false;
      L0.forEach((q, k) => { if (!ws[k]) return; if (prev && !(Math.abs(ws[k][1] - prev[1]) < Math.PI)) branchOk = false; prev = ws[k]; });
      const fit = (s) => {
        let best = null; L0.forEach((q, k) => { if (!ws[k]) return; const dd = Math.abs(Math.log(ab(q.eta) / (s * size))); if (!best || dd < best.dd) best = { dd, q, w: ws[k] }; });
        const q = best.q, ser = ad(ad(ad(cm(co.b2, q.eta), q.h2), q.h3), q.h4), n5 = cm(cm(cm(q.eta, q.eta), cm(q.eta, q.eta)), q.eta);
        return cd(sb(best.w, ser), n5);
      };
      const a = fit(0.16), b = fit(0.08), dv = ab(sb(a, b)) / ab(b);
      worstFit = Math.max(worstFit, dv); if (!(dv < 0.1)) fitOk = false;
    });
    ok(wOk && branchOk && fitOk, `${tag}: the η side whole = log(ζ₀ / βη) by brute force (delta orbits) at every third point, the branch followed from the tip; minus rung 34's series it is O(η⁵) (the η⁵ coefficient at 0.16 and 0.08 of the copy agrees within ${(worstFit * 100).toFixed(1)}%)`);
    // (3) Every second root inside twice the copy's edge = an independent Newton in ε on the whole equation:
    // log(ε / λη) − log(ζ₀ / βη) − (D − a₂)ε − Hε² − Kε³ − Qε⁴ = 0 (mod 2πi), ζ₀ by brute force, D…G from rayBendAt.
    let rootOk = true, leftOk = true, raysOk = true;
    Q.lists.forEach((L0, i) => {
      const kept = [];
      L0.forEach((q, k) => {
        const s = Q.roots[i][k]; nAll++;
        if (!s) { nLeft++; minLeft = Math.min(minLeft, ab(q.e) / rOut); if (!(ab(q.e) > 2 * rOut)) leftOk = false; return; }
        kept.push(ad(P, s.e));
        if (k % 2 || ab(q.e) > 2 * rOut) return;
        const z = Q.Fr.jrays[i][q.j], eta = sb(z, P), u = cm(lam, eta), Bq = M.rayBendAt(P, z, q.j / 16, L, J.W), Da = sb(Bq.D, co.a2);
        const H = ad(sc(Bq.E, 0.5), co.ha), K = sb(sc(Bq.F, 1 / 6), co.k3), Qc = sb(sc(Bq.G, 1 / 24), co.k4), lw = logW(eta);
        const G = (e) => { const e2 = cm(e, e), g = sb(sb(sb(sb(sb(clog(cd(e, u)), lw), cm(Da, e)), cm(H, e2)), cm(K, cm(e2, e))), cm(Qc, cm(e2, e2))); return [g[0], wr(g[1])]; };  // mod 2πi: the brute log may sit on another branch
        const dG = (e) => { const e2 = cm(e, e); return sb(sb(sb(sb(cd([1, 0], e), Da), sc(cm(H, e), 2)), sc(cm(K, e2), 3)), sc(cm(Qc, cm(e2, e)), 4)); };
        let e = q.e;
        for (let it = 0; it < 80; it++) { const st = cd(G(e), dG(e)); e = sb(e, st); if (ab(st) < 1e-15 * ab(e)) break; }
        const g = G(s.e), res = Math.hypot(g[0], wr(g[1])), re = ab(sb(e, s.e)) / ab(s.e), back = cm(u, [Math.exp(s.x[0]) * Math.cos(s.x[1]), Math.exp(s.x[0]) * Math.sin(s.x[1])]);
        worstE = Math.max(worstE, re); worstRes = Math.max(worstRes, res); nPts++;
        if (!(re < 1e-8) || !(res < 1e-9) || !(ab(sb(back, s.e)) <= 1e-12 * ab(s.e))) rootOk = false;
      });
      if (kept.length !== Q.rays[i].length || kept.some((p, k) => p[0] !== Q.rays[i][k][0] || p[1] !== Q.rays[i][k][1])) raysOk = false;
    });
    ok(rootOk && leftOk && raysOk, `${tag}: every second root inside twice the copy's edge = an independent Newton in ε on the whole equation, ζ₀ by brute force (rays = P + ε of every root kept; left-out points all past 2× the copy's edge)`);
    // (4) Gaps, reaches, signs and the edge's terms re-read by brute force.
    const sv = readGaps(Q.rays, P, X, R0, pair), ss = X.circles.map((C) => C.s);
    const pred = X.circles.map((C, i) => sv[i] && Q.circles[i].solved ? sv[i].gap / Q.circles[i].solved : null), same = (a, b, e) => a === null ? b === null : Math.abs(a - b) <= e;
    ok(Q.circles.every((C, i) => same(C.gap, sv[i] && sv[i].gap, 1e-15) && same(C.pred, pred[i], 1e-12) && C.meas === Fo.circles[i].meas && C.fourth === Fo.circles[i].pred && C.solved === Fo.circles[i].solved), `${tag}: on all 13 circles the η-whole gap (rayCut / rayGap) over rung 32's solved gap = brute force, beside the measured miss and the fourth order`);
    ok(sameReach(Q.predicted, reachBF(pred, ss)) && sameReach(Q.measured, reachBF(Q.circles.map((C) => C.meas), ss)), `${tag}: the η-whole reach (${num(Q.predicted).toFixed(3)}) and the measured one (${num(Q.measured).toFixed(3)}) = brute force`);
    const terms = Q.lists.map((L0, i) => {
      let best = null; const rE = Q.circles[12].r;
      L0.forEach((q, k) => { const s = Q.roots[i][k]; if (!s || !Q.ws[i][k]) return; const dd = Math.abs(Math.log(ab(s.e) / rE)); if (!best || dd < best.dd) best = { dd, q, k, e: s.e }; });
      // the whole η side on the followed branch (= the brute-force log modulo 2πi, checked above) against rung 34's series
      const q = best.q, e2 = cm(best.e, best.e), bw = logW(q.eta), fw = Q.ws[i][best.k], lw = [bw[0], bw[1] + 2 * Math.PI * Math.round((fw[1] - bw[1]) / (2 * Math.PI))];
      const whole = sb(lw, cm(co.b2, q.eta)), ser = ad(ad(q.h2, q.h3), q.h4);
      return { miss: ab(sb(whole, ser)) / ab(whole), eps: ab(cm(q.Q, cm(e2, e2))) / ab(cm(q.K, cm(e2, best.e))) };
    });
    const missW = Math.max(...terms.map((t) => t.miss)), epsW = Math.max(...terms.map((t) => t.eps));
    ok(Math.abs(Q.seriesMiss - missW) <= 1e-6 * missW && Math.abs(Q.epsRatio - epsW) <= 1e-12 * epsW && Q.shrinks === (epsW < 1), `${tag}: at the edge rung 34's η series misses the whole by ${(missW * 100).toFixed(0)}% (brute force); the ε series' |Qε⁴| / |Kε³| ${epsW.toFixed(2)} (shrinks: ${Q.shrinks})`);
    const past = Q.circles.filter((C) => C.s > 0.2), sg = past.filter((C) => (C.pred - 1) * (C.meas - 1) > 0).length, E = Q.circles[12];
    const now = E.pred - E.meas, was = E.fourth - E.meas;
    ok(Q.signs === sg && Q.ofSign === 4 && Q.edge.pred === E.pred && Q.edge.fourth === E.fourth && Q.edge.meas === E.meas && Q.closer === (Math.abs(now) < Math.abs(was)) &&
      Q.choices.right === (Math.abs(now) <= 0.005 ? 'close' : Math.abs(now) < Math.abs(was) ? 'better' : 'worse') && Q.choices.ids.join() === 'close,better,worse', `${tag}: the sign past 0.2 (${sg} of 4), the edge ${(was * 100).toFixed(2)} → ${(now * 100).toFixed(2)} points off, the guess "${Q.choices.right}"`);
    rows.push(Q);
  }
  ok(nPts > 20000 && nW > 15000, `η-whole roots checked against the independent Newton at ${nPts} points (worst ε ${worstE.toExponential(1)} relative, residual ${worstRes.toExponential(1)}); the η side against brute force at ${nW} points (worst ${worstW.toExponential(1)})`);
  ok(M.etaChoices(-0.0179, -0.0002).right === 'close' && M.etaChoices(-0.0032, 0.0167).right === 'worse' && M.etaChoices(0.0119, -0.006).right === 'better' && M.etaChoices(0.01, null).right === 'worse', 'the guess buckets: within 0.5 points / closer but more than 0.5 off / no closer');
  const by = (n) => rows.filter((Q) => Q.f.n === n), p4 = by(4), f2 = (xs) => xs.map((x) => x.toFixed(2)).join(), pc = (q) => ((q - 1) * 100).toFixed(2);
  // The stated numbers.
  ok(p4.map((Q) => pc(Q.edge.fourth) + '>' + pc(Q.edge.pred) + '/' + pc(Q.edge.meas)).join() === '-5.37>-7.04/-7.04,-4.84>-7.52/-7.54,-4.56>-6.22/-6.32,-4.65>-4.87/-4.97' && p4.every((Q) => Q.choices.right === 'close'), 'with the η side whole all four 1/4 forks land within 0.5 points at the edge: −7.04 (−7.04), −7.52 (−7.54), −6.22 (−6.32), −4.87 (−4.97)');
  ok(Math.max(...p4.map((Q) => Math.abs(Q.edge.pred - Q.edge.meas))) <= 0.0011 && Math.max(...rows.map((Q) => Q.worst)) <= 0.0011, 'at most 0.11 points off at the edge on the 1/4 forks, and on every circle of every copy × fork');
  ok(f2(p4.map((Q) => num(Q.predicted))) === '0.71,0.79,0.60,1.00' && f2(p4.map((Q) => num(Q.measured))) === '0.70,0.79,0.60,1.00' && p4.every((Q) => Math.abs(Q.off) <= 0.005), '1/4 forks, the η side whole: 0.71, 0.79, 0.60, holds against 0.70, 0.79, 0.60, holds: all 4 within 0.05 (within 0.005)');
  ok(f2(p4.map((Q) => Q.seriesMiss)) === '0.42,0.72,0.36,0.44' && p4.every((Q) => Q.shrinks) && Math.max(...rows.map((Q) => Q.epsRatio)).toFixed(2) === '0.87', 'at the edge rung 34\'s η series misses the whole η side by 36–72% on the 1/4 forks; the ε series still shrinks everywhere (at most 0.87)');
  ok(by(2).concat(by(3)).every((Q) => Q.predicted.toEdge && Q.measured.toEdge && Q.choices.right === 'close'), 'on all eight 1/2 and 1/3 forks the η side whole holds, as measured, and lands within 0.5 points at the edge');
  ok(rows.reduce((a, Q) => a + Q.signs, 0) === 48 && rows.reduce((a, Q) => a + Q.ofSign, 0) === 48, 'the sign is right on all 48 circles past 0.2');
  ok(nLeft === 643 && nAll === 64746 && minLeft > 2.2, `Newton settles on all but 643 of 64,746 points, every one left out past 2.2× the copy's edge (${nLeft} of ${nAll}, nearest ${minLeft.toFixed(2)}×)`);
  ok(Math.max(...times) < 3000, `the solve adds under 3 s per copy × fork on top of rung 34 (at most ${Math.max(...times)} ms): no Web Worker needed`);
  ok(rows.every((Q) => M.wiggleEta(Q.c, Q.f) === Q), 'rung 35 is worked out once per copy × fork (cached)');
  for (const bad of [[{ k: 1, n: 3 }, { k: 1, n: 3 }], [{ k: 3, n: 7 }, { k: 2, n: 5 }]])
    ok(M.wiggleEta(bad[0], bad[1]) === null, 'forks not offered are refused by rung 35: ' + JSON.stringify(bad));
  // URL: md=35&mc=&mt= round-trips beside the rule state, a Julia view and rungs 6..34.
  const rv = M.reachView({ k: 1, n: 9 }, { k: 1, n: 4 }, 12), jv = M.normalize({ x: 0.1, y: -0.2, z: 4, j: 1, cx: -0.8, cy: 0.156 });
  const own = (v, md, tuned) => M.ownQuery(v, md, [1, 2, 1, 3], { p: 1, q: 3, b: 2 }, { p: 1, q: 2, b: 3 }, { p: 1, q: 4 }, { p: 2, q: 5 }, { k: 5, n: 12 }, { k: 1, n: 5 }, { k: 1, n: 9 }, tuned);
  const url = M.mergeSearch('?f=k&n=4&d=2&ta=40', M.KEYS, own(rv, 35, { k: 1, n: 4 })), uq = M.parseQuery(url), back = M.parseState(url);
  ok(M.parseLadder(url) === 35 && uq.mc === '1.9' && uq.mt === '1.4' && !back.j && back.z === rv.z && M.reachCircle(back, { k: 1, n: 9 }, { k: 1, n: 4 }) === 12 && R.parseState(url).f === 'k' && R.parseState(url).d === 2 && uq.ta === '40', 'md=35&mc=1.9&mt=1.4 at the copy\'s edge round-trips beside the rule state: ' + url);
  const jurl = M.mergeSearch(url, M.KEYS, own(jv, 35, { k: 1, n: 4 })), jback = M.parseState(jurl);
  ok(M.parseLadder(jurl) === 35 && jback.j === 1 && jback.cx === -0.8 && JSON.stringify(M.viewFor(jurl)) === JSON.stringify(jback), 'md=35 beside a Julia view: the Julia view is kept and wins: ' + jurl);
  ok(JSON.stringify(M.viewFor(url)) === JSON.stringify(back) && JSON.stringify(M.viewFor('?md=35&mc=1.5')) === JSON.stringify(M.reachView({ k: 1, n: 5 }, M.FORK_START, M.REACH_START)) && JSON.stringify(M.viewFor('?md=35')) === JSON.stringify(M.HOME), 'the view a md=35 URL names wins; a bare ?md=35&mc=1.5 opens at its 1/3 fork, the 0.1 circle; ?md=35 alone names no copy');
  for (const [md, key, val] of [[34, 'mt', '1.3'], [33, 'mt', '1.3'], [32, 'mt', '1.3'], [30, 'mt', '1.3'], [28, 'mt', '1.3'], [24, 'mt', '1.3'], [22, 'mt', '1.3'], [20, 'mt', '1.3'], [13, 'mt', '2.7'], [12, 'mp', '1.5'], [11, 'ma', '5.12'], [10, 'mw', '2.5'], [9, 'mr', '1.4'], [8, 'mj', '1.2.1.3'], [7, 'mb', '1.3.1.2'], [6, 'mf', '1.2.1.3']]) {
    const u2 = M.mergeSearch(url, M.KEYS, own(md === 8 || md === 9 ? M.rayView({ p: 1, q: 3 }) : M.HOME, md, md === 13 ? { k: 2, n: 7 } : md >= 15 ? { k: 1, n: 3 } : null)), q2 = M.parseQuery(u2);
    ok(M.parseLadder(u2) === md && q2[key] === val && R.parseState(u2).f === 'k', `switching to rung ${md} from rung 35 leaves ${key}=${val}: ${u2}`);
    const b2 = M.mergeSearch(u2, M.KEYS, own(rv, 35, { k: 1, n: 4 })), q3 = M.parseQuery(b2);
    ok(M.parseLadder(b2) === 35 && q3.mc === '1.9' && q3.mt === '1.4' && M.reachCircle(M.parseState(b2), { k: 1, n: 9 }, { k: 1, n: 4 }) === 12, `and back to rung 35: ${b2}`);
  }
  ok(M.parseLadder('?md=35') === 35, 'md=35 opens rung 35');
  for (const bad of ['?md=40', '?md=035', '?md=35.0', '?md=3 5', '?md=thirtyfive', '?md=-35', '?md=351', '?md=99'])
    ok(M.parseLadder(bad) === 0, 'bad md falls back to closed: ' + bad);
  ok(!M.KEYS.some((kk) => R.KEYS.includes(kk)) && M.KEYS.length === 16, 'rung 35 adds no URL key (mc / mt + the view reused); no key shared with rule.js');
}

// --- the explorer's ladder, rung 36: the ε side whole (log ζ(c + ε) / ζ(c) and log(A / αε) read exactly, the η side whole, solved in) ---
{
  const cm = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]], sb = (a, b) => [a[0] - b[0], a[1] - b[1]], ad = (a, b) => [a[0] + b[0], a[1] + b[1]], ab = (a) => Math.hypot(a[0], a[1]);
  const cd = (a, b) => { const d = b[0] * b[0] + b[1] * b[1]; return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d]; }, sc = (a, k) => [a[0] * k, a[1] * k];
  const clog = (a) => [Math.log(ab(a)), Math.atan2(a[1], a[0])], wr = (a) => Math.atan2(Math.sin(a), Math.cos(a)), cex = (x) => [Math.exp(x[0]) * Math.cos(x[1]), Math.exp(x[0]) * Math.sin(x[1])];
  const f = (z, c) => ad(cm(z, z), c), orbit = (z, c, n) => { const xs = [z]; for (let i = 0; i < n; i++) xs.push(z = f(z, c)); return xs; };
  const sqrtNear = (a, r0) => { const m = ab(a), r = Math.sqrt((m + Math.abs(a[0])) / 2), q = !r ? [0, 0] : a[0] >= 0 ? [r, a[1] / (2 * r)] : [Math.abs(a[1]) / (2 * r), a[1] >= 0 ? r : -r]; return q[0] * r0[0] + q[1] * r0[1] < 0 ? sc(q, -1) : q; };
  // n hops of the offset orbit round reference xs with the parameter moved by e: d → 2x d + d² + e (delta-orbit arithmetic).
  const dOrbE = (xs, d0, n, e) => { let d = d0; for (let i = 0; i < n; i++) d = ad(ad(cm(sc(xs[i], 2), d), cm(d, d)), e); return d; };
  // Brute force, nothing of mandel.js's rung 36 used: c + ε's loop point by its own Newton on the offset (a numeric slope),
  // A = f^{L−1}(c + ε) − w(c + ε) as 0's offset orbit, the ray point retraced at c + ε by √ on its orbit's branch and its
  // offset carried as (δZ′ − ε) / (Z + Z′), then L − 1 hops on; log(ζ(c + ε) / ζ₀) − log(A / αε).
  const bruteSide = (P, L, loop, W, alpha, z, s, zeta0) => {
    const vs = orbit(W, P, loop), zs = orbit([0, 0], P, L), n = Math.ceil(s - 1e-12), xs = orbit(z, P, n), ys = orbit(z, P, L - 1);
    return (e) => {
      let dw = [0, 0];
      for (let it = 0; it < 50; it++) {
        const g = (x) => sb(dOrbE(vs, x, loop, e), x), h = 1e-7 * Math.max(ab(dw), ab(e)), g0 = g(dw), st = cd(g0, cd(sb(g(ad(dw, [h, 0])), g0), [h, 0]));
        dw = sb(dw, st); if (ab(st) <= 1e-17 * ab(dw)) break;
      }
      const A = sb(dOrbE(zs, [0, 0], L, e), dw), cp = ad(P, e);
      let Zp = xs[n], dZ = [0, 0];
      for (let i = n - 1; i >= 0; i--) { const nz = sqrtNear(sb(Zp, cp), xs[i]); dZ = cd(sb(dZ, e), ad(xs[i], nz)); Zp = nz; }
      const zr = ad(zeta0, sb(dOrbE(ys, dZ, L - 1, e), dw));
      return sb(clog(cd(zr, zeta0)), clog(cd(A, cm(alpha, e))));
    };
  };
  const reachBF = (qs, ss) => {
    const miss = (q) => q === null || Math.abs(q - 1) >= 0.05;
    for (let k = 0; k < qs.length; k++) if (miss(qs[k]) && (k === qs.length - 1 || miss(qs[k + 1]))) {
      if (!k) return { reach: null, toEdge: false };
      const e0 = Math.abs(qs[k - 1] - 1), e1 = qs[k] === null ? Infinity : Math.abs(qs[k] - 1), t = isFinite(e1) && e1 > e0 ? Math.min(1, Math.max(0, (0.05 - e0) / (e1 - e0))) : 0.5;
      return { reach: Math.exp(Math.log(ss[k - 1]) + t * (Math.log(ss[k]) - Math.log(ss[k - 1]))), toEdge: false };
    }
    return { reach: ss[ss.length - 1], toEdge: true };
  };
  const sameReach = (r, b) => r.toEdge === b.toEdge && (r.reach === null ? b.reach === null : Math.abs(r.reach - b.reach) < 1e-9 * b.reach);
  const num = (r) => r.toEdge ? 1 : r.reach === null ? 0 : r.reach;
  const readGaps = (rays, P, X, R0, pair) => { let prev = null; return X.circles.map((C) => {
    const a = rays.map((ry) => M.rayCut(ry, P, C.r / R0.size)), b = rays.map((ry) => M.rayCut(ry, P, C.r));
    if (a.concat(b).some((x) => x === null)) { prev = null; return null; }
    const offs = a.map((x, i) => { const v = wr(x + R0.turn - b[pair[i]]); return prev ? prev[i] + wr(v - prev[i]) : v; });
    prev = offs; return { offs, gap: Math.max(...offs.map(Math.abs)) };
  }); };
  ok(M.RUNGS >= 37, 'rung 36 is followed by rung 37');
  ok(M.EPS_TOL === 0.0005, 'rung 36 asks whether the worst circle drops under 0.05 points of the measured');
  const rows = [], times = [];
  let nPts = 0, nSide = 0, n27 = 0, nLeft = 0, nAll = 0, worstRes = 0, worstE = 0, worstSide = 0, worst27 = 0, minLeft = Infinity, ordLo = Infinity, ordHi = 0;
  for (const c of M.COPY_LIST) for (const fk of M.FORK_LIST) {
    const tag = `rung 36 copy ${c.k}/${c.n}, the 1/${fk.n} bulb's fork`, Et = M.wiggleEta(c, fk);
    const t0 = Date.now(), Q = M.wiggleEps(c, fk); times.push(Date.now() - t0);
    ok(!!Q && Q.Et === Et && M.epsReady(c, fk) && Q.lists === Et.lists && Q.ws === Et.ws && Q.measured === Et.measured && Q.eta === Et.predicted, `${tag}: worked out on top of rung 35 (its rays, whole η side, measured and η-whole reaches kept beside)`);
    if (!Q) continue;
    const P = Q.point, R0 = Q.R, X = Q.X, pair = Q.V.pair, J = Q.S.J, L = J.L, loop = R0.X.loop, copy = X.copy, lam = Q.S.lam;
    const rOut = Math.max(...X.circles.map((C) => C.r)), mk = M.epsSideOf(P, L, loop, J.W[0], J.W[1], J.alpha);
    const zetaAt = (i, k, q) => cm(cm(J.beta, q.eta), cex(Q.ws[i][k]));
    // (1) The exact ε side at every fifth root = brute force (mod 2πi), and where |ε| is 0.3–1.5 of the copy (no
    // cancellation to fear) = rung 27's whole pieces in plain arithmetic (loopAt, hopsWhole, rayWhole); (2) minus rung 35's
    // ε series it is O(ε⁵): at the root nearest 0.1 of the copy, halving ε shrinks the difference 2^order times, order ≈ 5.
    let sideOk = true, ordOk = true;
    Q.lists.forEach((L0, i) => {
      L0.forEach((q, k) => {
        const s = Q.roots[i][k]; if (!s || k % 5) return;
        const z = ad(P, q.eta), zeta0 = zetaAt(i, k, q), b = bruteSide(P, L, loop, J.W[0], J.alpha, z, q.j / 16, zeta0)(s.e);
        const dv = Math.hypot(s.v[0] - b[0], wr(s.v[1] - b[1])); worstSide = Math.max(worstSide, dv); nSide++;
        if (!(dv < 1e-10)) sideOk = false;
        if (ab(s.e) > 0.3 * copy && ab(s.e) < 1.5 * copy) {
          const cp = ad(P, s.e), Lw = M.loopAt(cp, loop, J.W[0]), H = M.hopsWhole(cp, L, Lw), Y = M.rayWhole(cp, orbit(z, P, Math.ceil(q.j / 16 - 1e-12)), L, Lw.w, Lw.wp);
          const v27 = sb(clog(cd(Y.zeta, zeta0)), clog(cd(H.A, cm(J.alpha, s.e)))), d27 = Math.hypot(s.v[0] - v27[0], wr(s.v[1] - v27[1]));
          worst27 = Math.max(worst27, d27); n27++; if (!(d27 < 1e-9)) sideOk = false;
        }
      });
      let best = null;
      L0.forEach((q, k) => { const s = Q.roots[i][k]; if (!s) return; const dd = Math.abs(Math.log(ab(s.e) / (0.1 * copy))); if (!best || dd < best.dd) best = { dd, q, k, s }; });
      const q = best.q, side = mk(ad(P, q.eta), q.j / 16, zetaAt(i, best.k, q));
      const diff = (e) => { const S = side(e, M.epsSeries(q, e)); return ab(sb(S.v, M.epsSeries(q, e))); };
      const ord = Math.log2(diff(best.s.e) / diff(sc(best.s.e, 0.5)));
      ordLo = Math.min(ordLo, ord); ordHi = Math.max(ordHi, ord); if (!(ord > 4.7 && ord < 5.3)) ordOk = false;
    });
    ok(sideOk && ordOk, `${tag}: the ε side whole = brute force (own delta-orbit loop point, ζ retraced at c + ε) at every fifth root (worst ${worstSide.toExponential(1)}) and = rung 27's whole pieces at 0.3–1.5 of the copy; minus rung 35's ε series it is O(ε⁵) (order ${ordLo.toFixed(2)}–${ordHi.toFixed(2)} so far)`);
    // (3) Every fourth root inside twice the copy's edge = an independent Newton in ε (a numeric slope) on the whole
    // equation, both sides brute force: log(ε / λη) − log(ζ₀ / βη) − [log(ζ(c + ε) / ζ₀) − log(A / αε)] = 0 (mod 2πi).
    let rootOk = true, leftOk = true, raysOk = true;
    Q.lists.forEach((L0, i) => {
      const kept = [];
      L0.forEach((q, k) => {
        const s = Q.roots[i][k]; nAll++;
        if (!s) { nLeft++; minLeft = Math.min(minLeft, ab(q.e) / rOut); if (!(ab(q.e) > 2 * rOut)) leftOk = false; return; }
        kept.push(ad(P, s.e));
        if (k % 4 || ab(q.e) > 2 * rOut) return;
        const u = cm(lam, q.eta), w = Q.ws[i][k], side = bruteSide(P, L, loop, J.W[0], J.alpha, ad(P, q.eta), q.j / 16, zetaAt(i, k, q));
        const G = (e) => { const g = sb(sb(clog(cd(e, u)), w), side(e)); return [g[0], wr(g[1])]; };
        let e = q.e;
        for (let it = 0; it < 60; it++) { const h = 1e-7 * ab(e), g0 = G(e), st = cd(g0, cd(sb(G(ad(e, [h, 0])), g0), [h, 0])); e = sb(e, st); if (ab(st) < 1e-14 * ab(e)) break; }
        const g = G(s.e), res = ab(g), re = ab(sb(e, s.e)) / ab(s.e), back = cm(u, cex(s.x));
        worstE = Math.max(worstE, re); worstRes = Math.max(worstRes, res); nPts++;
        if (!(re < 1e-8) || !(res < 1e-9) || !(ab(sb(back, s.e)) <= 1e-12 * ab(s.e))) rootOk = false;
      });
      if (kept.length !== Q.rays[i].length || kept.some((p, k) => p[0] !== Q.rays[i][k][0] || p[1] !== Q.rays[i][k][1])) raysOk = false;
    });
    ok(rootOk && leftOk && raysOk, `${tag}: every fourth root inside twice the copy's edge = an independent Newton in ε on the whole equation, both sides brute force (rays = P + ε of every root kept; left-out points all past 2× the copy's edge)`);
    // (4) Gaps, reaches, signs, the worst circle and the edge's series miss re-read by brute force.
    const sv = readGaps(Q.rays, P, X, R0, pair), ss = X.circles.map((C) => C.s);
    const pred = X.circles.map((C, i) => sv[i] && Q.circles[i].solved ? sv[i].gap / Q.circles[i].solved : null), same = (a, b, e) => a === null ? b === null : Math.abs(a - b) <= e;
    ok(Q.circles.every((C, i) => same(C.gap, sv[i] && sv[i].gap, 1e-15) && same(C.pred, pred[i], 1e-12) && C.meas === Et.circles[i].meas && C.eta === Et.circles[i].pred && C.solved === Et.circles[i].solved), `${tag}: on all 13 circles the both-sides-whole gap (rayCut / rayGap) over rung 32's solved gap = brute force, beside the measured miss and the η side whole`);
    ok(sameReach(Q.predicted, reachBF(pred, ss)) && sameReach(Q.measured, reachBF(Q.circles.map((C) => C.meas), ss)), `${tag}: the both-whole reach (${num(Q.predicted).toFixed(3)}) and the measured one (${num(Q.measured).toFixed(3)}) = brute force`);
    const worstBF = Math.max(...Q.circles.map((C, i) => pred[i] === null || C.meas === null ? Infinity : Math.abs(pred[i] - C.meas))), wasBF = Math.max(...Et.circles.map((C) => C.pred === null || C.meas === null ? Infinity : Math.abs(C.pred - C.meas)));
    const terms = Q.lists.map((L0, i) => {
      let best = null; const rE = Q.circles[12].r;
      L0.forEach((q, k) => { const s = Q.roots[i][k]; if (!s) return; const dd = Math.abs(Math.log(ab(s.e) / rE)); if (!best || dd < best.dd) best = { dd, q, k, s }; });
      const q = best.q, e = best.s.e, e2 = cm(e, e), b = bruteSide(P, L, loop, J.W[0], J.alpha, ad(P, q.eta), q.j / 16, zetaAt(i, best.k, q))(e);
      const v = [b[0], b[1] + 2 * Math.PI * Math.round((best.s.v[1] - b[1]) / (2 * Math.PI))];
      const ser = ad(ad(ad(cm(q.Dm, e), cm(q.H, e2)), cm(q.K, cm(e2, e))), cm(q.Q, cm(e2, e2)));
      return ab(sb(v, ser)) / ab(v);
    });
    const missW = Math.max(...terms);
    ok(Math.abs(Q.worst - worstBF) <= 1e-12 && Math.abs(Q.was - wasBF) <= 1e-12 && Math.abs(Q.seriesMiss - missW) <= 1e-6 * missW, `${tag}: the worst circle ${(worstBF * 100).toFixed(3)} points (η side whole: ${(wasBF * 100).toFixed(3)}), at the edge rung 35's ε series ${(missW * 100).toFixed(2)}% off the whole ε side (brute force)`);
    const past = Q.circles.filter((C) => C.s > 0.2), sg = past.filter((C) => (C.pred - 1) * (C.meas - 1) > 0).length, E = Q.circles[12];
    ok(Q.signs === sg && Q.ofSign === 4 && Q.edge.pred === E.pred && Q.edge.eta === E.eta && Q.edge.meas === E.meas &&
      Q.choices.right === (worstBF <= 0.0005 ? 'under' : worstBF <= wasBF ? 'stays' : 'grows') && Q.choices.ids.join() === 'under,stays,grows', `${tag}: the sign past 0.2 (${sg} of 4), the worst circle ${(wasBF * 100).toFixed(3)} → ${(worstBF * 100).toFixed(3)} points, the guess "${Q.choices.right}"`);
    rows.push(Q);
  }
  ok(nSide > 10000 && n27 > 1000 && nPts > 10000 && ordLo > 4.7 && ordHi < 5.3, `the ε side against brute force at ${nSide} roots (worst ${worstSide.toExponential(1)}), against rung 27's pieces at ${n27} (worst ${worst27.toExponential(1)}); O(ε⁵) off rung 35's series (order ${ordLo.toFixed(2)}–${ordHi.toFixed(2)}); roots against the independent Newton at ${nPts} points (worst ε ${worstE.toExponential(1)} relative, residual ${worstRes.toExponential(1)})`);
  ok(M.epsChoices(0.0010, 0.0003).right === 'under' && M.epsChoices(0.0010, 0.0009).right === 'stays' && M.epsChoices(0.0010, 0.0012).right === 'grows' && M.epsChoices(0.0010, 0.0005).right === 'under', 'the guess buckets: under 0.05 points / stays over 0.05, no bigger / grows');
  const by = (n) => rows.filter((Q) => Q.f.n === n), p4 = by(4), f2 = (xs) => xs.map((x) => x.toFixed(2)).join(), pc = (q) => ((q - 1) * 100).toFixed(2), pt = (x) => (x * 100).toFixed(3);
  // The stated numbers.
  ok(p4.map((Q) => pc(Q.edge.eta) + '>' + pc(Q.edge.pred) + '/' + pc(Q.edge.meas)).join() === '-7.04>-7.04/-7.04,-7.52>-7.54/-7.54,-6.22>-6.31/-6.32,-4.87>-4.97/-4.97', 'with both sides whole the four 1/4 forks land at the edge on the measured: −7.04 (−7.04), −7.54 (−7.54), −6.31 (−6.32), −4.97 (−4.97)');
  ok(p4.map((Q) => pt(Q.was) + '>' + pt(Q.worst)).join() === '0.021>0.015,0.023>0.009,0.100>0.003,0.103>0.007' && Math.max(...p4.map((Q) => Q.worst)) < 0.0002, 'on the 1/4 forks the worst circle drops from up to 0.103 points to at most 0.015');
  ok(pt(Math.max(...rows.map((Q) => Q.worst))) === '0.094' && pt(Math.max(...rows.map((Q) => Q.was))) === '0.103' && rows.filter((Q) => Q.choices.right === 'under').length === 11 && rows.filter((Q) => Q.choices.right === 'stays').map((Q) => Q.c.n + '.' + Q.f.n).join() === '5.2' && rows.every((Q) => Q.worst <= Q.was + 1e-9), 'every circle of all 12 within 0.094 points (was 0.103); 11 of 12 under 0.05; the one over, 1/5 · 4/15\'s 1/2 fork (0.094 at 0.01×), did not move: none grew');
  ok(by(2).every((Q) => Math.abs(Q.worst - Q.was) < 0.00001) && Math.max(...rows.map((Q) => Q.worst)) < 0.0013, 'on the four 1/2 forks the worst circle moves by under 0.001 points: what is left is no series but the ruler, inside rung 28\'s own 0.13%');
  ok(f2(p4.map((Q) => num(Q.predicted))) === '0.70,0.79,0.60,1.00' && f2(p4.map((Q) => num(Q.measured))) === '0.70,0.79,0.60,1.00' && p4.every((Q) => Math.abs(Q.off) <= 0.001), '1/4 forks, both sides whole: 0.70, 0.79, 0.60, holds against 0.70, 0.79, 0.60, holds (each within 0.001)');
  ok(by(2).concat(by(3)).every((Q) => Q.predicted.toEdge && Q.measured.toEdge), 'on all eight 1/2 and 1/3 forks both sides whole holds to the whole copy, as measured');
  ok(Math.max(...rows.map((Q) => Q.seriesMiss)).toFixed(4) === '0.0033', 'at the edge rung 35\'s ε series is at most 0.33% off the whole ε side, yet that moved the 1/4 forks\' edge by up to 0.10 points');
  ok(rows.reduce((a, Q) => a + Q.signs, 0) === 48 && rows.reduce((a, Q) => a + Q.ofSign, 0) === 48, 'the sign is right on all 48 circles past 0.2');
  ok(nLeft === 4281 && nAll === 64746 && minLeft > 2.1, `Newton settles on all but 4,281 of 64,746 points, every one left out past 2.1× the copy's edge (${nLeft} of ${nAll}, nearest ${minLeft.toFixed(2)}×)`);
  ok(Math.max(...times) < 3000, `the solve adds under 3 s per copy × fork on top of rung 35 (at most ${Math.max(...times)} ms): no Web Worker needed`);
  ok(rows.every((Q) => M.wiggleEps(Q.c, Q.f) === Q), 'rung 36 is worked out once per copy × fork (cached)');
  for (const bad of [[{ k: 1, n: 3 }, { k: 1, n: 3 }], [{ k: 3, n: 7 }, { k: 2, n: 5 }]])
    ok(M.wiggleEps(bad[0], bad[1]) === null, 'forks not offered are refused by rung 36: ' + JSON.stringify(bad));
  // URL: md=36&mc=&mt= round-trips beside the rule state, a Julia view and rungs 6..35.
  const rv = M.reachView({ k: 1, n: 9 }, { k: 1, n: 4 }, 12), jv = M.normalize({ x: 0.1, y: -0.2, z: 4, j: 1, cx: -0.8, cy: 0.156 });
  const own = (v, md, tuned) => M.ownQuery(v, md, [1, 2, 1, 3], { p: 1, q: 3, b: 2 }, { p: 1, q: 2, b: 3 }, { p: 1, q: 4 }, { p: 2, q: 5 }, { k: 5, n: 12 }, { k: 1, n: 5 }, { k: 1, n: 9 }, tuned);
  const url = M.mergeSearch('?f=k&n=4&d=2&ta=40', M.KEYS, own(rv, 36, { k: 1, n: 4 })), uq = M.parseQuery(url), back = M.parseState(url);
  ok(M.parseLadder(url) === 36 && uq.mc === '1.9' && uq.mt === '1.4' && !back.j && back.z === rv.z && M.reachCircle(back, { k: 1, n: 9 }, { k: 1, n: 4 }) === 12 && R.parseState(url).f === 'k' && R.parseState(url).d === 2 && uq.ta === '40', 'md=36&mc=1.9&mt=1.4 at the copy\'s edge round-trips beside the rule state: ' + url);
  const jurl = M.mergeSearch(url, M.KEYS, own(jv, 36, { k: 1, n: 4 })), jback = M.parseState(jurl);
  ok(M.parseLadder(jurl) === 36 && jback.j === 1 && jback.cx === -0.8 && JSON.stringify(M.viewFor(jurl)) === JSON.stringify(jback), 'md=36 beside a Julia view: the Julia view is kept and wins: ' + jurl);
  ok(JSON.stringify(M.viewFor(url)) === JSON.stringify(back) && JSON.stringify(M.viewFor('?md=36&mc=1.5')) === JSON.stringify(M.reachView({ k: 1, n: 5 }, M.FORK_START, M.REACH_START)) && JSON.stringify(M.viewFor('?md=36')) === JSON.stringify(M.HOME), 'the view a md=36 URL names wins; a bare ?md=36&mc=1.5 opens at its 1/3 fork, the 0.1 circle; ?md=36 alone names no copy');
  for (const [md, key, val] of [[35, 'mt', '1.3'], [34, 'mt', '1.3'], [33, 'mt', '1.3'], [32, 'mt', '1.3'], [30, 'mt', '1.3'], [28, 'mt', '1.3'], [24, 'mt', '1.3'], [22, 'mt', '1.3'], [20, 'mt', '1.3'], [13, 'mt', '2.7'], [12, 'mp', '1.5'], [11, 'ma', '5.12'], [10, 'mw', '2.5'], [9, 'mr', '1.4'], [8, 'mj', '1.2.1.3'], [7, 'mb', '1.3.1.2'], [6, 'mf', '1.2.1.3']]) {
    const u2 = M.mergeSearch(url, M.KEYS, own(md === 8 || md === 9 ? M.rayView({ p: 1, q: 3 }) : M.HOME, md, md === 13 ? { k: 2, n: 7 } : md >= 15 ? { k: 1, n: 3 } : null)), q2 = M.parseQuery(u2);
    ok(M.parseLadder(u2) === md && q2[key] === val && R.parseState(u2).f === 'k', `switching to rung ${md} from rung 36 leaves ${key}=${val}: ${u2}`);
    const b2 = M.mergeSearch(u2, M.KEYS, own(rv, 36, { k: 1, n: 4 })), q3 = M.parseQuery(b2);
    ok(M.parseLadder(b2) === 36 && q3.mc === '1.9' && q3.mt === '1.4' && M.reachCircle(M.parseState(b2), { k: 1, n: 9 }, { k: 1, n: 4 }) === 12, `and back to rung 36: ${b2}`);
  }
  ok(M.parseLadder('?md=36') === 36, 'md=36 opens rung 36');
  for (const bad of ['?md=036', '?md=36.0', '?md=3 6', '?md=thirtysix', '?md=-36', '?md=361', '?md=99'])
    ok(M.parseLadder(bad) === 0, 'bad md falls back to closed: ' + bad);
  ok(!M.KEYS.some((kk) => R.KEYS.includes(kk)) && M.KEYS.length === 16, 'rung 36 adds no URL key (mc / mt + the view reused); no key shared with rule.js');
}

// --- the explorer's ladder, rung 37: the ruler checked (rung 36's gaps against Mandelbrot rays traced 8, 16 and 32 points a level) ---
{
  const ab = (a) => Math.hypot(a[0], a[1]), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  // Brute force, nothing of mandel.js's tracer used: the parameter ray of angle k/N, S points a level, Newton per point on
  // z_n(c) = the Böttcher target (scalar arithmetic, the angle doubled from scratch at every point), down to rIn round P.
  const dense = (k, N, P, rIn, S) => {
    const R = 100; let cx = R * Math.cos(2 * Math.PI * k / N), cy = R * Math.sin(2 * Math.PI * k / N); const pts = [[cx, cy]];
    for (let j = 1; j <= S * 4000; j++) {
      const t = j / S, n = Math.ceil(t - 1e-12); let kn = k; for (let i = 0; i < n; i++) kn = (2 * kn) % N;
      const r = Math.pow(R, Math.pow(2, n - t)), an = 2 * Math.PI * kn / N, wx = r * Math.cos(an), wy = r * Math.sin(an);
      for (let it = 0; it < 64; it++) {
        let x = cx, y = cy, dx = 1, dy = 0;
        for (let i = 0; i < n; i++) { const ndx = 2 * (x * dx - y * dy) + 1, ndy = 2 * (x * dy + y * dx); dx = ndx; dy = ndy; const nx = x * x - y * y + cx; y = 2 * x * y + cy; x = nx; }
        const ex = x - wx, ey = y - wy, dd = dx * dx + dy * dy, sx = (ex * dx + ey * dy) / dd, sy = (ey * dx - ex * dy) / dd;
        cx -= sx; cy -= sy;
        if (Math.hypot(sx, sy) < 1e-15 * Math.max(1, Math.hypot(cx, cy))) break;
      }
      if (!isFinite(cx) || !isFinite(cy)) break;
      pts.push([cx, cy]);
      if (Math.hypot(cx - P[0], cy - P[1]) < rIn) break;
    }
    return pts;
  };
  // Rung 26's reader written out: each ray's last chord crossing of a circle, its cut on r / |ρ| turned by arg ρ against its
  // partner's on r, offsets carried circle to circle; the gap = the largest offset.
  const cutAt = (ray, P, r) => { let a = null; for (let i = 1; i < ray.length; i++) { const d0 = Math.hypot(ray[i - 1][0] - P[0], ray[i - 1][1] - P[1]), d1 = Math.hypot(ray[i][0] - P[0], ray[i][1] - P[1]); if (d0 >= r && d1 < r) { const t = (d0 - r) / (d0 - d1); a = Math.atan2(ray[i - 1][1] + t * (ray[i][1] - ray[i - 1][1]) - P[1], ray[i - 1][0] + t * (ray[i][0] - ray[i - 1][0]) - P[0]); } } return a; };
  const readBF = (rays, P, circles, R0, pair) => { let prev = null; return circles.map((C) => {
    const a = rays.map((ry) => cutAt(ry, P, C.r / R0.size)), b = rays.map((ry) => cutAt(ry, P, C.r));
    if (a.concat(b).some((x) => x === null || !isFinite(x))) { prev = null; return null; }
    const o = a.map((x, i) => { let v = wrap(x + R0.turn - b[pair[i]]); if (prev) v = prev[i] + wrap(v - prev[i]); return v; });
    prev = o; return Math.max(...o.map(Math.abs)); }); };
  const reachBF = (qs, ss) => {
    const miss = (q) => q === null || Math.abs(q - 1) >= 0.05;
    for (let k = 0; k < qs.length; k++) if (miss(qs[k]) && (k === qs.length - 1 || miss(qs[k + 1]))) {
      if (!k) return { reach: null, toEdge: false };
      const e0 = Math.abs(qs[k - 1] - 1), e1 = qs[k] === null ? Infinity : Math.abs(qs[k] - 1), t = isFinite(e1) && e1 > e0 ? Math.min(1, Math.max(0, (0.05 - e0) / (e1 - e0))) : 0.5;
      return { reach: Math.exp(Math.log(ss[k - 1]) + t * (Math.log(ss[k]) - Math.log(ss[k - 1]))), toEdge: false };
    }
    return { reach: ss[ss.length - 1], toEdge: true };
  };
  const sameReach = (r, b) => r.toEdge === b.toEdge && (r.reach === null ? b.reach === null : Math.abs(r.reach - b.reach) < 1e-9 * b.reach);
  const num = (r) => r.toEdge ? 1 : r.reach === null ? 0 : r.reach;
  ok(M.RUNGS >= 38, 'rung 37 is followed by rung 38');
  ok(M.RULER_SS.join() === '8,16,32' && M.RULER_TOL === 0.0003, 'rung 37 reads rung 36 against 8, 16 and 32 points a level and asks whether the worst circle drops under 0.03 points');
  const rows = [];
  let nRays = 0, nPts = 0, worstPt = 0, nRoot = 0, worstRoot = 0;
  for (const c of M.COPY_LIST) for (const fk of M.FORK_LIST) {
    const tag = `rung 37 copy ${c.k}/${c.n}, the 1/${fk.n} bulb's fork`, Q = M.wiggleEps(c, fk), F = M.wiggleFine(c, fk);
    const Ru = M.wiggleRuler(c, fk);
    ok(!!Ru && Ru.Q === Q && Ru.F === F && M.rulerReady(c, fk) && Ru.rays[8] === F.rays && Ru.predicted === Q.predicted, `${tag}: worked out on top of rung 36 (its rays and both-whole reach) and rung 28 (its 8-a-level rays kept as the 8-a-level ruler)`);
    if (!Ru) continue;
    const P = Ru.point, R0 = Ru.R, X = Ru.X, pair = Ru.V.pair, rOut = Math.max(...X.circles.map((C) => C.r));
    // (1) The 16- and 32-a-level rays = brute force point by point, to the same inner circle.
    let rayOk = true;
    for (const S of [16, 32]) {
      const br = R0.X.Ts.map((T) => dense(T.k, T.n, P, F.rIn, S));
      Ru.rays[S].forEach((ry, i) => {
        if (ry.length !== br[i].length) rayOk = false;
        ry.forEach((z, j) => { const q = br[i][j]; const d = q ? ab([z[0] - q[0], z[1] - q[1]]) / Math.max(1e-300, ab([q[0] - P[0], q[1] - P[1]])) : Infinity; worstPt = Math.max(worstPt, d); if (!(d < 1e-9)) rayOk = false; nPts++; });
        if (!(ab([ry[ry.length - 1][0] - P[0], ry[ry.length - 1][1] - P[1]]) < F.rIn)) rayOk = false;
        nRays++;
      });
      // (2) The gaps on each ruler = brute force (the reader written out, on the brute-force rays).
      const g = readBF(br, P, X.circles, R0, pair);
      if (!Ru.circles.every((C, i) => (g[i] === null ? C['g' + S] === null : Math.abs(C['g' + S] / g[i] - 1) < 1e-9))) rayOk = false;
    }
    ok(rayOk, `${tag}: the 16- and 32-a-level Mandelbrot rays = brute force point by point (${Ru.pts.join(' / ')} points at 8 / 16 / 32), each ending inside rung 28's rIn, and their gaps on all 13 circles = brute force`);
    // (3) At 16 a level the measured rays are rung 36's rays point for point: each root inside twice the copy's edge is the
    // 16-a-level ray's own point at its level j.
    let rootOk = true;
    Q.lists.forEach((L0, i) => L0.forEach((q, k) => {
      const s = Q.roots[i][k]; if (!s || ab(s.e) > 2 * rOut) return;
      const m = Ru.rays[16][i][q.j]; if (!m) { rootOk = false; return; }
      const d = ab([P[0] + s.e[0] - m[0], P[1] + s.e[1] - m[1]]) / ab(s.e); worstRoot = Math.max(worstRoot, d); nRoot++;
      if (!(d < 1e-8)) rootOk = false;
    }));
    ok(rootOk, `${tag}: every root of rung 36 inside twice the copy's edge is the 16-a-level Mandelbrot ray's own point at its level (worst ${worstRoot.toExponential(1)} of the distance to c so far)`);
    // (4) Each circle's prediction minus the measured on each ruler, the worst circle, where it sits and each ruler's reach = brute force.
    const ss = X.circles.map((C) => C.s);
    let readOk = true;
    for (const S of [8, 16, 32]) {
      const ms = Ru.circles.map((C) => C['g' + S] === null || !C.solved ? null : C['g' + S] / C.solved), ds = Ru.circles.map((C, i) => ms[i] === null || C.pred === null ? null : C.pred - ms[i]);
      const w = Math.max(...ds.map((d) => d === null ? Infinity : Math.abs(d)));
      if (!Ru.circles.every((C, i) => C['m' + S] === ms[i] && C['d' + S] === ds[i] && C.pred === Q.circles[i].pred && C.solved === Q.circles[i].solved)) readOk = false;
      if (Ru.worst[S] !== w || Ru.at[S] !== ss[ds.findIndex((d) => d !== null && Math.abs(d) === w)] || !sameReach(Ru.measured[S], reachBF(ms, ss))) readOk = false;
    }
    if (!Ru.circles.every((C, i) => C.g8 === F.circles[i].fgap && C.m8 === Q.circles[i].meas)) readOk = false;
    const mv = Math.max(...[8, 16, 32].map((S) => Math.abs(num(Ru.measured[S]) - num(Ru.measured[8]))));
    ok(readOk && Math.abs(Ru.move - mv) < 1e-15 && Ru.choices.right === (Ru.worst[16] <= 0.0003 ? 'under' : Ru.worst[16] <= Ru.worst[8] ? 'stays' : 'grows') && Ru.choices.ids.join() === 'under,stays,grows',
      `${tag}: on all 13 circles predicted − measured on each ruler (8 a level = rung 36's own miss), the worst circle ${(Ru.worst[8] * 100).toFixed(3)} / ${(Ru.worst[16] * 100).toExponential(1)} / ${(Ru.worst[32] * 100).toFixed(3)} points, where it sits and each ruler's reach = brute force; the guess "${Ru.choices.right}"`);
    rows.push(Ru);
  }
  ok(nRays === 72 && nPts > 300000 && worstPt < 1e-9 && nRoot > 50000 && worstRoot < 1e-8, `every 16- and 32-a-level ray checked point by point (${nRays} rays, ${nPts} points, worst ${worstPt.toExponential(1)}); ${nRoot} roots of rung 36 on the 16-a-level rays (worst ${worstRoot.toExponential(1)})`);
  ok(M.rulerChoices(0.0009, 0.0002).right === 'under' && M.rulerChoices(0.0009, 0.0003).right === 'under' && M.rulerChoices(0.0009, 0.0005).right === 'stays' && M.rulerChoices(0.0009, 0.0010).right === 'grows', 'the guess buckets: under 0.03 points / stays over 0.03, no bigger / grows');
  // The stated numbers.
  const mx = (S) => Math.max(...rows.map((Ru) => Ru.worst[S])), pt = (x) => (x * 100).toFixed(3), w52 = rows.find((Ru) => Ru.c.n === 5 && Ru.f.n === 2);
  ok(pt(mx(8)) === '0.094' && rows.every((Ru) => Math.abs(Ru.worst[8] - M.wiggleEps(Ru.c, Ru.f).worst) < 1e-15), 'against 8 points a level the worst circle is rung 36\'s own: 0.094 points at worst');
  ok(mx(16) < 1e-7 && rows.every((Ru) => Ru.choices.right === 'under'), `against 16 points a level every circle of all 12 is under 0.00001 points (worst ${(mx(16) * 100).toExponential(1)}): 12 of 12 under 0.03`);
  ok(pt(mx(32)) === '0.031' && w52.worst[32] === mx(32) && w52.at[32] === 0.01 && w52.at[8] === 0.01 && w52.worst[32] < w52.worst[8] / 2.9 && Math.max(...rows.filter((Ru) => Ru.f.n === 4).map((Ru) => Ru.worst[32])) < 0.00002, 'against 32 points a level the worst circle is 0.031 points, 1/5 · 4/15\'s 1/2 fork at 0.01× again, a third of its 8-a-level miss; the 1/4 forks at most 0.002');
  ok(Math.max(...rows.map((Ru) => Ru.move)) < 0.001 && rows.every((Ru) => [8, 16, 32].every((S) => Ru.measured[S].toEdge === Ru.measured[8].toEdge)), 'no measured reach moves by 0.001 of the copy on any ruler');
  // Traced 64 a level, 1/5 · 4/15's 1/2 fork reads 0.035 at 0.01×: what 32 a level shows is rung 36's own 16-a-level chord, not the Mandelbrot ruler.
  const r64 = w52.R.X.Ts.map((T) => M.traceFineRay(T.k, T.n, w52.point, w52.F.rIn, 64)), g64 = readBF(r64, w52.point, w52.X.circles, w52.R, w52.V.pair);
  const d64 = w52.circles.map((C, i) => g64[i] === null || C.pred === null ? Infinity : Math.abs(C.pred - g64[i] / C.solved)), w64 = Math.max(...d64);
  ok(pt(w64) === '0.035' && d64.indexOf(w64) === 0 && Math.abs(w64 - w52.worst[32]) < 0.0001, `traced 64 points a level, 1/5 · 4/15's 1/2 fork reads ${pt(w64)} points at 0.01× (32 a level: ${pt(w52.worst[32])}): the rest is the predicted rays' own chord`);
  ok(rows.every((Ru) => Ru.ms[16] + Ru.ms[32] < 3000), `the 16- and 32-a-level traces take under 3 s per copy × fork (at most ${Math.max(...rows.map((Ru) => Ru.ms[16] + Ru.ms[32]))} ms): no Web Worker needed`);
  ok(rows.every((Ru) => M.wiggleRuler(Ru.c, Ru.f) === Ru), 'rung 37 is worked out once per copy × fork (cached)');
  for (const bad of [[{ k: 1, n: 3 }, { k: 1, n: 3 }], [{ k: 3, n: 7 }, { k: 2, n: 5 }]])
    ok(M.wiggleRuler(bad[0], bad[1]) === null, 'forks not offered are refused by rung 37: ' + JSON.stringify(bad));
  // URL: md=37&mc=&mt= round-trips beside the rule state, a Julia view and rungs 6..36.
  const rv = M.reachView({ k: 1, n: 5 }, { k: 1, n: 2 }, 0), jv = M.normalize({ x: 0.1, y: -0.2, z: 4, j: 1, cx: -0.8, cy: 0.156 });
  const own = (v, md, tuned) => M.ownQuery(v, md, [1, 2, 1, 3], { p: 1, q: 3, b: 2 }, { p: 1, q: 2, b: 3 }, { p: 1, q: 4 }, { p: 2, q: 5 }, { k: 5, n: 12 }, { k: 1, n: 5 }, { k: 1, n: 5 }, tuned);
  const url = M.mergeSearch('?f=k&n=4&d=2&ta=40', M.KEYS, own(rv, 37, { k: 1, n: 2 })), uq = M.parseQuery(url), back = M.parseState(url);
  ok(M.parseLadder(url) === 37 && uq.mc === '1.5' && uq.mt === '1.2' && !back.j && back.z === rv.z && M.reachCircle(back, { k: 1, n: 5 }, { k: 1, n: 2 }) === 0 && R.parseState(url).f === 'k' && R.parseState(url).d === 2 && uq.ta === '40', 'md=37&mc=1.5&mt=1.2 at the 0.01 circle round-trips beside the rule state: ' + url);
  const jurl = M.mergeSearch(url, M.KEYS, own(jv, 37, { k: 1, n: 2 })), jback = M.parseState(jurl);
  ok(M.parseLadder(jurl) === 37 && jback.j === 1 && jback.cx === -0.8 && JSON.stringify(M.viewFor(jurl)) === JSON.stringify(jback), 'md=37 beside a Julia view: the Julia view is kept and wins: ' + jurl);
  ok(JSON.stringify(M.viewFor(url)) === JSON.stringify(back) && JSON.stringify(M.viewFor('?md=37&mc=1.5')) === JSON.stringify(M.reachView({ k: 1, n: 5 }, M.FORK_START, M.REACH_START)) && JSON.stringify(M.viewFor('?md=37')) === JSON.stringify(M.HOME), 'the view a md=37 URL names wins; a bare ?md=37&mc=1.5 opens at its 1/3 fork, the 0.1 circle; ?md=37 alone names no copy');
  for (const [md, key, val] of [[36, 'mt', '1.3'], [35, 'mt', '1.3'], [34, 'mt', '1.3'], [33, 'mt', '1.3'], [32, 'mt', '1.3'], [30, 'mt', '1.3'], [28, 'mt', '1.3'], [24, 'mt', '1.3'], [22, 'mt', '1.3'], [20, 'mt', '1.3'], [13, 'mt', '2.7'], [12, 'mp', '1.5'], [11, 'ma', '5.12'], [10, 'mw', '2.5'], [9, 'mr', '1.4'], [8, 'mj', '1.2.1.3'], [7, 'mb', '1.3.1.2'], [6, 'mf', '1.2.1.3']]) {
    const u2 = M.mergeSearch(url, M.KEYS, own(md === 8 || md === 9 ? M.rayView({ p: 1, q: 3 }) : M.HOME, md, md === 13 ? { k: 2, n: 7 } : md >= 15 ? { k: 1, n: 3 } : null)), q2 = M.parseQuery(u2);
    ok(M.parseLadder(u2) === md && q2[key] === val && R.parseState(u2).f === 'k', `switching to rung ${md} from rung 37 leaves ${key}=${val}: ${u2}`);
    const b2 = M.mergeSearch(u2, M.KEYS, own(rv, 37, { k: 1, n: 2 })), q3 = M.parseQuery(b2);
    ok(M.parseLadder(b2) === 37 && q3.mc === '1.5' && q3.mt === '1.2' && M.reachCircle(M.parseState(b2), { k: 1, n: 5 }, { k: 1, n: 2 }) === 0, `and back to rung 37: ${b2}`);
  }
  ok(M.parseLadder('?md=37') === 37, 'md=37 opens rung 37');
  for (const bad of ['?md=40', '?md=037', '?md=37.0', '?md=3 7', '?md=thirtyseven', '?md=-37', '?md=371', '?md=99'])
    ok(M.parseLadder(bad) === 0, 'bad md falls back to closed: ' + bad);
  ok(!M.KEYS.some((kk) => R.KEYS.includes(kk)) && M.KEYS.length === 16, 'rung 37 adds no URL key (mc / mt + the view reused); no key shared with rule.js');
}

// --- the explorer's ladder, rung 38: the ruler's limit (every circle's measured gap at 8, 16, 32 and 64 points a level, carried to no chord; rungs 28–36 re-read) ---
{
  const ab = (a) => Math.hypot(a[0], a[1]), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  // Brute force, nothing of mandel.js's tracer used: the point at level j / S of the parameter ray k/N, by Newton on
  // z_n(c) = the Böttcher target (scalar arithmetic, the angle doubled from scratch), started from the point before it.
  const newtonAt = (c0, k, N, j, S) => {
    const R = 100, t = j / S, n = Math.ceil(t - 1e-12); let kn = k; for (let i = 0; i < n; i++) kn = (2 * kn) % N;
    const r = Math.pow(R, Math.pow(2, n - t)), an = 2 * Math.PI * kn / N, wx = r * Math.cos(an), wy = r * Math.sin(an);
    let cx = c0[0], cy = c0[1];
    for (let it = 0; it < 64; it++) {
      let x = cx, y = cy, dx = 1, dy = 0;
      for (let i = 0; i < n; i++) { const ndx = 2 * (x * dx - y * dy) + 1, ndy = 2 * (x * dy + y * dx); dx = ndx; dy = ndy; const nx = x * x - y * y + cx; y = 2 * x * y + cy; x = nx; }
      const ex = x - wx, ey = y - wy, dd = dx * dx + dy * dy, sx = (ex * dx + ey * dy) / dd, sy = (ey * dx - ex * dy) / dd;
      cx -= sx; cy -= sy;
      if (Math.hypot(sx, sy) < 1e-15 * Math.max(1, Math.hypot(cx, cy))) break;
    }
    return [cx, cy];
  };
  // Rung 26's reader written out (as rung 37's tests): last chord crossing, r / |ρ| turned by arg ρ against the partner on r.
  const cutAt = (ray, P, r) => { let a = null; for (let i = 1; i < ray.length; i++) { const d0 = Math.hypot(ray[i - 1][0] - P[0], ray[i - 1][1] - P[1]), d1 = Math.hypot(ray[i][0] - P[0], ray[i][1] - P[1]); if (d0 >= r && d1 < r) { const t = (d0 - r) / (d0 - d1); a = Math.atan2(ray[i - 1][1] + t * (ray[i][1] - ray[i - 1][1]) - P[1], ray[i - 1][0] + t * (ray[i][0] - ray[i - 1][0]) - P[0]); } } return a; };
  const readBF = (rays, P, circles, R0, pair) => { let prev = null; return circles.map((C) => {
    const a = rays.map((ry) => cutAt(ry, P, C.r / R0.size)), b = rays.map((ry) => cutAt(ry, P, C.r));
    if (a.concat(b).some((x) => x === null || !isFinite(x))) { prev = null; return null; }
    const o = a.map((x, i) => { let v = wrap(x + R0.turn - b[pair[i]]); if (prev) v = prev[i] + wrap(v - prev[i]); return v; });
    prev = o; return Math.max(...o.map(Math.abs)); }); };
  const reachBF = (qs, ss) => {
    const miss = (q) => q === null || Math.abs(q - 1) >= 0.05;
    for (let k = 0; k < qs.length; k++) if (miss(qs[k]) && (k === qs.length - 1 || miss(qs[k + 1]))) {
      if (!k) return { reach: null, toEdge: false };
      const e0 = Math.abs(qs[k - 1] - 1), e1 = qs[k] === null ? Infinity : Math.abs(qs[k] - 1), t = isFinite(e1) && e1 > e0 ? Math.min(1, Math.max(0, (0.05 - e0) / (e1 - e0))) : 0.5;
      return { reach: Math.exp(Math.log(ss[k - 1]) + t * (Math.log(ss[k]) - Math.log(ss[k - 1]))), toEdge: false };
    }
    return { reach: ss[ss.length - 1], toEdge: true };
  };
  const num = (r) => r.toEdge ? 1 : r.reach === null ? 0 : r.reach;
  // Each rung's verdict rule written out (its tolerance and buckets), on measured ratios m8 (rungs 28–31: the fine gap over
  // the 8-a-level solved gap) and m16 (rungs 32–36: over the 16-a-level solved gap).
  const verdictsBF = (Li, k) => {
    const Ep = Li.Q, Et = Ep.Et, Fo = Et.Fo, Sv = Et.Sv, Fr = Et.Fr, Cv = Fr.Cv, Sg = Cv.G, L = Cv.L, F = Ep.F, n = F.circles.length, e = n - 1, ss = F.circles.map((C) => C.s);
    const m8 = F.circles.map((C, i) => C.fsolved === null ? null : C.fsolved * k[i]), m16 = Fr.circles.map((C, i) => C.meas === null ? null : C.meas * k[i]);
    const mn = num(reachBF(m8, ss)), three = (was, now, tol) => now === null ? 'worse' : Math.abs(now) <= tol ? 'close' : was !== null && Math.abs(now) < Math.abs(was) ? 'better' : 'worse';
    const at = (v) => v === null || v === undefined || m16[e] === null ? null : v - m16[e];
    const mx = (cs, key) => Math.max(...cs.map((C, i) => C[key] === null || m16[i] === null ? -1 : Math.abs(C[key] - m16[i])));
    const d28 = mn - num(F.coarse.solved), d29 = mn - num(L.predicted), o30 = mn - num(Sg.predicted), o31 = mn - num(Cv.predicted);
    const e32 = Fr.circles[e], d32 = Math.abs(e32.pred - m16[e]) - Math.abs(e32.was.pred - e32.was.meas * k[e]);
    const w36 = mx(Ep.circles, 'pred'), was36 = mx(Ep.circles, 'eta');
    return { 28: Math.abs(d28) <= 0.05 ? 'stays' : d28 > 0 ? 'out' : 'in', 29: Math.abs(d29) <= 0.1 ? 'close' : d29 > 0 ? 'further' : 'nearer',
      30: Math.abs(o30) <= 0.1 ? 'close' : Math.abs(o30) < Math.abs(d29) ? 'better' : 'worse', 31: Math.abs(o31) <= 0.05 ? 'close' : Math.abs(o31) < Math.abs(o30) ? 'better' : 'worse',
      32: Math.abs(d32) <= 0.001 ? 'stays' : d32 < 0 ? 'shrinks' : 'grows', 33: three(at(Sv.circles[e].moved), at(Sv.circles[e].pred), 0.005),
      34: three(at(Fo.circles[e].third), at(Fo.circles[e].pred), 0.005), 35: three(at(Et.circles[e].fourth), at(Et.circles[e].pred), 0.005),
      36: w36 <= 0.0005 ? 'under' : w36 <= was36 ? 'stays' : 'grows', w36: w36 };
  };
  ok(M.RUNGS >= 39, 'rung 38 is followed by rung 39');
  ok(M.LIMIT_SS.join() === '8,16,32,64' && M.LIMIT_RUNGS.join() === '28,29,30,31,32,33,34,35,36', 'rung 38 reads each circle at 8, 16, 32 and 64 points a level and re-reads rungs 28–36');
  const rows = [], own = { 28: M.wiggleFine, 29: M.wiggleLeave, 30: M.wiggleSign, 31: M.wiggleCurve, 32: M.wiggleFiner, 33: M.wiggleSolved, 34: M.wiggleFourth, 35: M.wiggleEta, 36: M.wiggleEps };
  let nPts = 0, worstPt = 0, nOrd = 0;
  for (const c of M.COPY_LIST) for (const fk of M.FORK_LIST) {
    const tag = `rung 38 copy ${c.k}/${c.n}, the 1/${fk.n} bulb's fork`, Ru = M.wiggleRuler(c, fk), Li = M.wiggleLimit(c, fk);
    ok(!!Li && Li.Ru === Ru && Li.Q === Ru.Q && M.limitReady(c, fk), `${tag}: worked out on top of rung 37 (its 8, 16 and 32-a-level gaps)`);
    if (!Li) continue;
    const P = Li.point, R0 = Li.R, X = Li.X, pair = Li.V.pair;
    // (1) The 64-a-level rays = brute force at sampled points: each sampled point is Newton's root at its level, started
    // from the point before it; each ray ends inside rung 28's rIn.
    let rayOk = Li.rays64.length === R0.X.Ts.length;
    Li.rays64.forEach((ry, i) => {
      const T = R0.X.Ts[i];
      for (let j = 1; j < ry.length; j += 97) { const q = newtonAt(ry[j - 1], T.k, T.n, j, 64), d = ab([ry[j][0] - q[0], ry[j][1] - q[1]]) / Math.max(1e-300, ab([q[0] - P[0], q[1] - P[1]])); worstPt = Math.max(worstPt, d); nPts++; if (!(d < 1e-9)) rayOk = false; }
      if (!(ab([ry[ry.length - 1][0] - P[0], ry[ry.length - 1][1] - P[1]]) < Li.F.rIn)) rayOk = false;
    });
    ok(rayOk, `${tag}: the 64-a-level Mandelbrot rays = brute-force Newton at sampled points (worst ${worstPt.toExponential(1)} of the distance to c so far), each ending inside rIn`);
    // (2) The four gaps = rung 37's three + the reader written out on the 64-a-level rays; each circle's order and limit =
    // its own Richardson written out (monotone tail shrinking by more than √2 → p and the Richardson step; else g64).
    const g64 = readBF(Li.rays64, P, X.circles, R0, pair);
    let limOk = true;
    Li.circles.forEach((C, i) => {
      const RC = Ru.circles[i];
      if (C.g[0] !== RC.g8 || C.g[1] !== RC.g16 || C.g[2] !== RC.g32 || !(g64[i] === null ? C.g[3] === null : Math.abs(C.g[3] / g64[i] - 1) < 1e-12)) limOk = false;
      const g = C.g; if (g.some((x) => x === null)) { if (C.order !== null) limOk = false; return; }
      const d2 = g[1] - g[2], d3 = g[2] - g[3], mono = d2 * d3 > 0 && Math.abs(d3) * Math.SQRT2 < Math.abs(d2), p = Math.log(Math.abs(d2 / d3)) / Math.LN2;
      const lim = mono ? g[3] - d3 / (Math.pow(2, p) - 1) : g[3];
      if (C.order.mono !== mono || Math.abs(C.order.p - p) > 1e-9 || Math.abs(C.lim / lim - 1) > 1e-13 || Math.abs(C.bound - Math.max(Math.abs(lim - g[3]), Math.abs(d3))) > 1e-15 * g[0] || Math.abs(C.k[4] - lim / g[0]) > 1e-13 || C.k[0] !== 1) limOk = false;
      nOrd++;
    });
    // the summed order, measured: log2 of the summed changes' ratio, 8 → 16 → 32 and 16 → 32 → 64
    const os = Li.circles.filter((C) => C.order), sum = (j) => os.reduce((a, C) => a + Math.abs(C.g[j] - C.g[j + 1]), 0);
    if (Math.abs(Li.order.early - Math.log2(sum(0) / sum(1))) > 1e-9 || Math.abs(Li.order.late - Math.log2(sum(1) / sum(2))) > 1e-9 || Li.order.mono !== os.filter((C) => C.order.mono).length) limOk = false;
    ok(limOk, `${tag}: each circle's 64-a-level gap = the reader written out, its order and limit = its own Richardson written out; the summed order ${Li.order.early.toFixed(2)} / ${Li.order.late.toFixed(2)} = brute force`);
    // (3) Re-read on the 8-a-level ruler every rung is as shipped (its own choices.right and, where it states one, its worst circle).
    const shipped = M.LIMIT_RUNGS.every((md) => Li.reads[8][md].right === own[md](c, fk).choices.right) && [30, 31, 33, 34, 35, 36].every((md) => Math.abs(Li.reads[8][md].worst - own[md](c, fk).worst) < 1e-15);
    ok(shipped, `${tag}: on the 8-a-level ruler all nine verdicts and worst circles are the rungs as shipped`);
    // (4) Every ruler's re-read (8, 16, 32, 64, the limit) = each rung's rule written out on the scaled ratios.
    const names = [8, 16, 32, 64, 'lim'];
    let readOk = true;
    names.forEach((S, j) => { const bf = verdictsBF(Li, Li.circles.map((C) => C.k[j])); M.LIMIT_RUNGS.forEach((md) => { if (Li.reads[S][md].right !== bf[md]) readOk = false; }); if (Math.abs(Li.reads[S][36].worst - bf.w36) > 1e-15) readOk = false; });
    const ch = M.LIMIT_RUNGS.filter((md) => Li.reads.lim[md].right !== Li.reads[8][md].right);
    ok(readOk && Li.changed.join() === ch.join() && Li.choices.right === (ch.length === 0 ? 'stand' : ch.length === 1 ? 'one' : 'more') && Li.choices.ids.join() === 'stand,one,more', `${tag}: all nine verdicts on every ruler = brute force; changed against the limit: [${ch.join()}], the guess "${Li.choices.right}"`);
    rows.push(Li);
  }
  ok(rows.length === 12 && nPts > 5000 && worstPt < 1e-9 && nOrd === 156, `every 64-a-level ray checked at ${nPts} sampled points (worst ${worstPt.toExponential(1)}); 156 circles' limits written out`);
  ok(M.limitChoices(0).right === 'stand' && M.limitChoices(1).right === 'one' && M.limitChoices(2).right === 'more' && M.limitChoices(5).right === 'more', 'the guess buckets: all stand / one changes / two or more');
  ok(M.limitOrder([1, 0.5, 0.25, 0.125]).mono && Math.abs(M.limitOrder([1, 0.5, 0.25, 0.125]).lim) < 1e-15 && Math.abs(M.limitOrder([2, 1.25, 1.0625, 1.015625]).lim - 1) < 1e-12 && Math.abs(M.limitOrder([2, 1.25, 1.0625, 1.015625]).p - 2) < 1e-12, 'limitOrder: g = 2^-S-like and 1 + 4^-S-like sequences extrapolate to their own limits at their own order (1, 2)');
  ok(!M.limitOrder([1, 0.9, 1.0, 0.95]).mono && M.limitOrder([1, 0.9, 1.0, 0.95]).lim === 0.95 && Math.abs(M.limitOrder([1, 0.9, 1.0, 0.95]).bound - 0.05) < 1e-12 && M.limitOrder([1, null, 1, 1]) === null, 'limitOrder: a swinging tail keeps the 64-a-level gap, bounded by its last swing; a missing gap gives no limit');
  // The stated numbers.
  const pt = (x) => (x * 100).toFixed(3), all = [].concat(...rows.map((Li) => Li.circles.filter((C) => C.order))), monos = all.filter((C) => C.order.mono);
  const lo = (k) => Math.min(...rows.map((Li) => Li.order[k])), hi = (k) => Math.max(...rows.map((Li) => Li.order[k]));
  ok(lo('early').toFixed(1) === '1.1' && hi('early').toFixed(1) === '2.9' && lo('late').toFixed(1) === '1.5' && hi('late').toFixed(1) === '2.8', `the order, measured not assumed: p ${lo('early').toFixed(2)}–${hi('early').toFixed(2)} (8 → 16 → 32), ${lo('late').toFixed(2)}–${hi('late').toFixed(2)} (16 → 32 → 64): not one clean 1/S²`);
  const ps = monos.map((C) => C.order.p).sort((a, b) => a - b);
  ok(monos.length === 103 && all.length === 156 && ps[0].toFixed(2) === '0.65' && Math.round(ps[ps.length - 1]) === 10 && ps[ps.length >> 1].toFixed(2) === '1.75', `103 of 156 circles settle monotonely, p ${ps[0].toFixed(2)} to ${ps[ps.length - 1].toFixed(1)}, median ${ps[ps.length >> 1].toFixed(2)}`);
  const mv = Math.max(...rows.map((Li) => Li.move)), bd = Math.max(...rows.map((Li) => Li.bound));
  ok(pt(mv) === '0.129' && bd < 0.00006, `the limit moves a gap at most ${pt(mv)} points from the 8-a-level ruler (stated 0.13), each known to ${pt(bd)} (stated 0.006)`);
  const changes = [].concat(...rows.map((Li) => Li.changed.map((md) => [Li, md])));
  ok(changes.length === 1 && changes[0][1] === 36 && changes[0][0].c.n === 5 && changes[0][0].f.n === 2 && changes[0][0].reads[8][36].right === 'stays' && changes[0][0].reads.lim[36].right === 'under', '107 of 108 verdicts stand; the one that changes is rung 36 on 1/5 · 4/15\'s 1/2 fork, stays over 0.05 → under');
  const w52 = changes[0][0];
  ok(pt(w52.reads[8][36].worst) === '0.094' && pt(w52.reads.lim[36].worst) === '0.035' && w52.reads.lim[36].at === 0.01 && [16, 32, 64].every((S) => w52.reads[S][36].right === 'under'), 'its worst circle drops from 0.094 to 0.035 points at 0.01× (under rung 36\'s 0.05), already under at 16 a level');
  ok(rows.every((Li) => Li.steady.length === (Li === w52 ? 8 : 9)), 'every other verdict stands on every ruler: 8, 16, 32, 64 and the limit');
  ok(rows.every((Li) => Li.ms < 3000), `the 64-a-level trace takes under 3 s per copy × fork (at most ${Math.max(...rows.map((Li) => Li.ms))} ms): no Web Worker needed`);
  // An independent finer ruler: traced 128 a level, the gaps land within the stated 0.006 points of the limit.
  for (const Li of [rows[0], w52]) {
    const r128 = Li.R.X.Ts.map((T) => M.traceFineRay(T.k, T.n, Li.point, Li.F.rIn, 128)), g128 = readBF(r128, Li.point, Li.X.circles, Li.R, Li.V.pair);
    const off = Math.max(...Li.circles.map((C, i) => C.order && g128[i] !== null ? Math.abs(g128[i] - C.lim) / C.g[0] : 0));
    ok(off < 0.00006, `${Li.c.k}/${Li.c.n} · 1/${Li.f.n}: traced 128 points a level every gap lands within ${pt(off)} points of its limit (stated 0.006)`);
  }
  ok(rows.every((Li) => M.wiggleLimit(Li.c, Li.f) === Li), 'rung 38 is worked out once per copy × fork (cached)');
  for (const bad of [[{ k: 1, n: 3 }, { k: 1, n: 3 }], [{ k: 3, n: 7 }, { k: 2, n: 5 }]])
    ok(M.wiggleLimit(bad[0], bad[1]) === null, 'forks not offered are refused by rung 38: ' + JSON.stringify(bad));
  // URL: md=38&mc=&mt= round-trips beside the rule state, a Julia view and rungs 6..37.
  const rv = M.reachView({ k: 1, n: 5 }, { k: 1, n: 2 }, 0), jv = M.normalize({ x: 0.1, y: -0.2, z: 4, j: 1, cx: -0.8, cy: 0.156 });
  const ownQ = (v, md, tuned) => M.ownQuery(v, md, [1, 2, 1, 3], { p: 1, q: 3, b: 2 }, { p: 1, q: 2, b: 3 }, { p: 1, q: 4 }, { p: 2, q: 5 }, { k: 5, n: 12 }, { k: 1, n: 5 }, { k: 1, n: 5 }, tuned);
  const url = M.mergeSearch('?f=k&n=4&d=2&ta=40', M.KEYS, ownQ(rv, 38, { k: 1, n: 2 })), uq = M.parseQuery(url), back = M.parseState(url);
  ok(M.parseLadder(url) === 38 && uq.mc === '1.5' && uq.mt === '1.2' && !back.j && back.z === rv.z && M.reachCircle(back, { k: 1, n: 5 }, { k: 1, n: 2 }) === 0 && R.parseState(url).f === 'k' && R.parseState(url).d === 2 && uq.ta === '40', 'md=38&mc=1.5&mt=1.2 at the 0.01 circle round-trips beside the rule state: ' + url);
  const jurl = M.mergeSearch(url, M.KEYS, ownQ(jv, 38, { k: 1, n: 2 })), jback = M.parseState(jurl);
  ok(M.parseLadder(jurl) === 38 && jback.j === 1 && jback.cx === -0.8 && JSON.stringify(M.viewFor(jurl)) === JSON.stringify(jback), 'md=38 beside a Julia view: the Julia view is kept and wins: ' + jurl);
  ok(JSON.stringify(M.viewFor(url)) === JSON.stringify(back) && JSON.stringify(M.viewFor('?md=38&mc=1.5')) === JSON.stringify(M.reachView({ k: 1, n: 5 }, M.FORK_START, M.REACH_START)) && JSON.stringify(M.viewFor('?md=38')) === JSON.stringify(M.HOME), 'the view a md=38 URL names wins; a bare ?md=38&mc=1.5 opens at its 1/3 fork, the 0.1 circle; ?md=38 alone names no copy');
  for (const [md, key, val] of [[37, 'mt', '1.3'], [36, 'mt', '1.3'], [32, 'mt', '1.3'], [28, 'mt', '1.3'], [24, 'mt', '1.3'], [20, 'mt', '1.3'], [13, 'mt', '2.7'], [12, 'mp', '1.5'], [11, 'ma', '5.12'], [10, 'mw', '2.5'], [9, 'mr', '1.4'], [8, 'mj', '1.2.1.3'], [7, 'mb', '1.3.1.2'], [6, 'mf', '1.2.1.3']]) {
    const u2 = M.mergeSearch(url, M.KEYS, ownQ(md === 8 || md === 9 ? M.rayView({ p: 1, q: 3 }) : M.HOME, md, md === 13 ? { k: 2, n: 7 } : md >= 15 ? { k: 1, n: 3 } : null)), q2 = M.parseQuery(u2);
    ok(M.parseLadder(u2) === md && q2[key] === val && R.parseState(u2).f === 'k', `switching to rung ${md} from rung 38 leaves ${key}=${val}: ${u2}`);
    const b2 = M.mergeSearch(u2, M.KEYS, ownQ(rv, 38, { k: 1, n: 2 })), q3 = M.parseQuery(b2);
    ok(M.parseLadder(b2) === 38 && q3.mc === '1.5' && q3.mt === '1.2' && M.reachCircle(M.parseState(b2), { k: 1, n: 5 }, { k: 1, n: 2 }) === 0, `and back to rung 38: ${b2}`);
  }
  ok(M.parseLadder('?md=38') === 38, 'md=38 opens rung 38');
  for (const bad of ['?md=40', '?md=038', '?md=38.0', '?md=3 8', '?md=thirtyeight', '?md=-38', '?md=381', '?md=99'])
    ok(M.parseLadder(bad) === 0, 'bad md falls back to closed: ' + bad);
  ok(!M.KEYS.some((kk) => R.KEYS.includes(kk)) && M.KEYS.length === 16, 'rung 38 adds no URL key (mc / mt + the view reused); no key shared with rule.js');
}

// --- the explorer's ladder, rung 39: both rulers' limit (rung 36's predicted side traced 8, 16, 32 and 64 points a level, carried to no chord, against rung 38's measured limit) ---
{
  const ab = (a) => Math.hypot(a[0], a[1]), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  // Brute force, nothing of mandel.js's tracer used: the point at level j / S of the Julia ray k/N of z → z² + c (c fixed),
  // by Newton on f^n(z) = the Böttcher target (scalar arithmetic, the angle doubled from scratch), started from the point before it.
  const juliaAt = (z0, c, k, N, j, S) => {
    const R = 100, t = j / S, n = Math.ceil(t); let kn = k; for (let i = 0; i < n; i++) kn = (2 * kn) % N;
    const r = Math.pow(R, Math.pow(2, n - t)), an = 2 * Math.PI * kn / N, wx = r * Math.cos(an), wy = r * Math.sin(an);
    let zx = z0[0], zy = z0[1];
    for (let it = 0; it < 64; it++) {
      let x = zx, y = zy, dx = 1, dy = 0;
      for (let i = 0; i < n; i++) { const ndx = 2 * (x * dx - y * dy), ndy = 2 * (x * dy + y * dx); dx = ndx; dy = ndy; const nx = x * x - y * y + c[0]; y = 2 * x * y + c[1]; x = nx; }
      const ex = x - wx, ey = y - wy, dd = dx * dx + dy * dy, sx = (ex * dx + ey * dy) / dd, sy = (ey * dx - ex * dy) / dd;
      zx -= sx; zy -= sy;
      if (Math.hypot(sx, sy) < 1e-15 * Math.max(1, Math.hypot(zx, zy))) break;
    }
    return [zx, zy];
  };
  // Rung 26's reader written out (as rungs 37–38's tests).
  const cutAt = (ray, P, r) => { let a = null; for (let i = 1; i < ray.length; i++) { const d0 = Math.hypot(ray[i - 1][0] - P[0], ray[i - 1][1] - P[1]), d1 = Math.hypot(ray[i][0] - P[0], ray[i][1] - P[1]); if (d0 >= r && d1 < r) { const t = (d0 - r) / (d0 - d1); a = Math.atan2(ray[i - 1][1] + t * (ray[i][1] - ray[i - 1][1]) - P[1], ray[i - 1][0] + t * (ray[i][0] - ray[i - 1][0]) - P[0]); } } return a; };
  const readBF = (rays, P, circles, R0, pair) => { let prev = null; return circles.map((C) => {
    const a = rays.map((ry) => cutAt(ry, P, C.r / R0.size)), b = rays.map((ry) => cutAt(ry, P, C.r));
    if (a.concat(b).some((x) => x === null || !isFinite(x))) { prev = null; return null; }
    const o = a.map((x, i) => { let v = wrap(x + R0.turn - b[pair[i]]); if (prev) v = prev[i] + wrap(v - prev[i]); return v; });
    prev = o; return Math.max(...o.map(Math.abs)); }); };
  // Richardson written out (rung 38's rule): monotone tail shrinking by more than √2 → its own p and step, else g64.
  const richBF = (g) => {
    if (g.some((x) => x === null)) return null;
    const d2 = g[1] - g[2], d3 = g[2] - g[3], mono = d2 * d3 > 0 && Math.abs(d3) * Math.SQRT2 < Math.abs(d2), p = Math.log(Math.abs(d2 / d3)) / Math.LN2;
    const lim = mono ? g[3] - d3 / (Math.pow(2, p) - 1) : g[3];
    return { mono, p, lim, bound: Math.max(Math.abs(lim - g[3]), Math.abs(d3)) };
  };
  ok(M.RUNGS === 39, 'rung 39 is the ladder\'s last rung');
  ok(M.BOTH_TOL === 0.00005 && M.LIMIT_SS.join() === '8,16,32,64', 'rung 39 asks about 0.005 points and reads the predicted side at rung 38\'s four rulers');
  const rows = [];
  let nPts = 0, worstPt = 0, nOrd = 0;
  for (const c of M.COPY_LIST) for (const fk of M.FORK_LIST) {
    const tag = `rung 39 copy ${c.k}/${c.n}, the 1/${fk.n} bulb's fork`, Li = M.wiggleLimit(c, fk), B = M.wiggleBoth(c, fk);
    ok(!!B && B.Li === Li && B.Ep === Li.Ep && M.bothReady(c, fk), `${tag}: worked out on top of rung 38 (the measured limit) and rung 36 (its predicted rays)`);
    if (!B) continue;
    const P = B.point, R0 = B.R, X = B.X, pair = B.V.pair, Ep = B.Ep;
    // (1) The predicted side's Julia rays at 8, 32 and 64 a level = an independent trace at sampled points (c = the fork, z moves).
    let rayOk = true;
    for (const S of [8, 32, 64]) {
      const jr = B.pred[S].jrays;
      if (jr.length !== R0.X.Ts.length) rayOk = false;
      jr.forEach((ry, i) => {
        const T = R0.X.Ts[i];
        if (ry.length !== Ep.Fr.levels[i] * S + 1) rayOk = false;
        for (let j = 1; j < ry.length; j += 89) { const q = juliaAt(ry[j - 1], P, T.k, T.n, j, S), d = ab([ry[j][0] - q[0], ry[j][1] - q[1]]) / Math.max(1e-300, ab([q[0] - P[0], q[1] - P[1]])); worstPt = Math.max(worstPt, d); nPts++; if (!(d < 1e-9)) rayOk = false; }
      });
    }
    ok(rayOk, `${tag}: the Julia rays traced 8, 32 and 64 points a level (rung 32's levels per ray) = an independent Newton trace at sampled points (worst ${worstPt.toExponential(1)} of the distance to c so far)`);
    // (2) At 16 a level the predicted side is rung 36's own: the same rays point for point, the same gaps.
    const r16 = B.pred[16].rays, same16 = r16.length === Ep.rays.length && r16.every((ry, i) => ry.length === Ep.rays[i].length && ry.every((p, n) => ab([p[0] - Ep.rays[i][n][0], p[1] - Ep.rays[i][n][1]]) <= 1e-13 * Math.max(1e-300, ab([p[0] - P[0], p[1] - P[1]]))));
    ok(same16 && B.circles.every((C, i) => (C.g[1] === null) === (Ep.circles[i].gap === null) && (C.g[1] === null || Math.abs(C.g[1] / Ep.circles[i].gap - 1) < 1e-12)), `${tag}: at 16 a level the predicted rays and gaps are rung 36's own`);
    // (3) Each ruler's predicted gaps = the reader written out; (4) each circle's order and limit = Richardson written out;
    // (5) the measured side = rung 38's, predicted∞ − measured∞, rung 38's 16-a-level column and the worst circle = brute force.
    let ok3 = true, w = -1, wAt = null, wb = -1;
    const gs = [8, 16, 32, 64].map((S) => readBF(B.pred[S].rays, P, X.circles, R0, pair));
    B.circles.forEach((C, i) => {
      const Lc = Li.circles[i], sv = Ep.circles[i].solved;
      gs.forEach((g, j) => { if (!(g[i] === null ? C.g[j] === null : Math.abs(C.g[j] / g[i] - 1) < 1e-12)) ok3 = false; });
      if (C.mlim !== Lc.lim || C.mg.join() !== Lc.g.join() || C.solved !== sv) ok3 = false;
      const o = richBF(C.g);
      if (!o) { if (C.order !== null || C.d !== null) ok3 = false; return; }
      if (C.order.mono !== o.mono || Math.abs(C.order.p - o.p) > 1e-9 || Math.abs(C.lim / o.lim - 1) > 1e-13 || Math.abs(C.bound - o.bound) > 1e-15 * C.g[0]) ok3 = false;
      nOrd++;
      const d = (o.lim - Lc.lim) / sv, was = (C.g[1] - Lc.lim) / sv;
      if (Math.abs(C.d - d) > 1e-15 || Math.abs(C.was - was) > 1e-15) ok3 = false;
      [8, 16, 32, 64].forEach((S, j) => { if (Math.abs(C.ds[j] - (C.g[j] - Lc.g[j]) / sv) > 1e-15) ok3 = false; });
      if (Math.abs(d) > w) { w = Math.abs(d); wAt = C.s; }
      wb = Math.max(wb, Math.abs(was));
    });
    ok(ok3, `${tag}: every ruler's predicted gaps = the reader written out; each circle's order and limit = Richardson written out; predicted∞ − measured∞ per circle = brute force`);
    ok(Math.abs(B.worst - w) < 1e-18 && B.at === wAt && Math.abs(B.was - wb) < 1e-18 && Math.abs(B.rung38 - Li.reads.lim[36].worst) < 1e-15 && Math.abs(B.was - B.rung38) < 1e-15 && B.choices.right === (w <= 0.00005 ? 'under' : w <= B.rung38 ? 'stays' : 'grows') && B.choices.ids.join() === 'under,stays,grows',
      `${tag}: the worst circle ${(w * 100).toExponential(1)} points at ${wAt}× = brute force; the 16-a-level column is rung 38's own (${(B.rung38 * 100).toFixed(4)}); the guess "${B.choices.right}"`);
    rows.push(B);
  }
  ok(rows.length === 12 && nPts > 3000 && worstPt < 1e-9 && nOrd === 156, `every predicted ray checked at ${nPts} sampled points (worst ${worstPt.toExponential(1)}); 156 circles' limits written out`);
  ok(M.bothChoices(0.00035, 0.00004).right === 'under' && M.bothChoices(0.00035, 0.0002).right === 'stays' && M.bothChoices(0.00035, 0.0004).right === 'grows' && M.bothChoices(0.00035, null).right === 'grows', 'the guess buckets: under 0.005 / over it, no bigger / grows');
  // The stated numbers.
  const pt = (x) => (x * 100), mx = (a) => Math.max(...a), all = [].concat(...rows.map((B) => B.circles.filter((C) => C.order))), monos = all.filter((C) => C.order.mono);
  ok(mx(rows.map((B) => mx(B.perRuler))) < 0.00000003, `on every ruler (8, 16, 32, 64) rung 36's predicted gap is the measured one within ${pt(mx(rows.map((B) => mx(B.perRuler)))).toExponential(1)} points (stated 0.000003)`);
  ok(mx(rows.map((B) => B.worst)) < 0.00000001 && rows.every((B) => B.choices.right === 'under'), `predicted∞ − measured∞ under ${pt(mx(rows.map((B) => B.worst))).toExponential(1)} points on every circle of all 12 (stated 0.000001): "under" on all 12`);
  const lo = (k) => Math.min(...rows.map((B) => B.order[k])), hi = (k) => Math.max(...rows.map((B) => B.order[k]));
  ok(lo('early').toFixed(1) === '1.1' && hi('early').toFixed(1) === '2.9' && lo('late').toFixed(1) === '1.5' && hi('late').toFixed(1) === '2.8' && monos.length === 103 && all.length === 156, `the predicted side's order is the measured side's: p ${lo('early').toFixed(2)}–${hi('early').toFixed(2)}, ${lo('late').toFixed(2)}–${hi('late').toFixed(2)}, ${monos.length} of ${all.length} monotone`);
  const w52 = rows.find((B) => B.c.n === 5 && B.f.n === 2);
  ok(pt(w52.rung38).toFixed(3) === '0.035' && w52.wasAt === 0.01 && mx(rows.map((B) => B.rung38)) === w52.rung38 && pt(mx(rows.map((B) => B.move))).toFixed(3) === '0.035' && mx(all.map((C) => C.bound / C.solved)) < 0.00006,
    'rung 36\'s worst circle, 0.035 points on 1/5 · 4/15\'s 1/2 fork at 0.01×, is the predicted side\'s 16-a-level chord: carried to its limit it moves 0.035 points, each limit known to 0.006');
  // An independent finer ruler on the predicted side: traced 128 a level, the gaps land within each circle's stated bound of the limit.
  for (const B of [rows[0], w52]) {
    const r128 = M.predictedAt(B.Ep, 128), g128 = readBF(r128.rays, B.point, B.X.circles, B.R, B.V.pair);
    const off = Math.max(...B.circles.map((C, i) => C.order && g128[i] !== null ? Math.abs(g128[i] - C.lim) / C.solved : 0));
    ok(off < 0.00006, `${B.c.k}/${B.c.n} · 1/${B.f.n}: the predicted side traced 128 points a level lands within ${(off * 100).toFixed(4)} points of every limit (stated 0.006)`);
  }
  ok(rows.every((B) => M.wiggleBoth(B.c, B.f) === B), 'rung 39 is worked out once per copy × fork (cached)');
  for (const bad of [[{ k: 1, n: 3 }, { k: 1, n: 3 }], [{ k: 3, n: 7 }, { k: 2, n: 5 }]])
    ok(M.wiggleBoth(bad[0], bad[1]) === null, 'forks not offered are refused by rung 39: ' + JSON.stringify(bad));
  // The page ↔ worker seam: bothSlim is numbers and rays only (survives structured clone), and carries what the page reads.
  // Step 72: its rays cross flat (one Float64Array a ray, x0, y0, x1, y1, …): the same numbers as the [x, y] pairs worked out here.
  const sameFlat = (F, R) => Array.isArray(F) && F.length === R.length && F.every((a, i) => Object.prototype.toString.call(a) === '[object Float64Array]' && a.length === 2 * R[i].length && R[i].every((z, j) => Object.is(a[2 * j], z[0]) && Object.is(a[2 * j + 1], z[1])));
  const S0 = M.bothSlim(rows[0]), cl = structuredClone(S0);
  ok(JSON.stringify(cl) === JSON.stringify(S0) && S0.slim && M.bothSlim(S0) === S0 && sameFlat(S0.rays64, rows[0].rays64) && sameFlat(S0.rays16, rows[0].pred[16].rays) && S0.worst === rows[0].worst && S0.choices.right === rows[0].choices.right && S0.C.lo.join() === rows[0].S.X.C.lo.join() &&
    S0.circles.every((C, i) => C.d === rows[0].circles[i].d && C.was === rows[0].circles[i].was && C.g === rows[0].circles[i].g && C.p === (rows[0].circles[i].order ? rows[0].circles[i].order.p : null)), 'bothSlim survives structured clone and carries the numbers, rays and verdict the page reads');
  // The worker itself, run in node with a stand-in importScripts: it posts bothSlim(wiggleBoth) for the copy × fork asked.
  const vm = require('vm'), wsrc = fs.readFileSync(path.join(__dirname, 'both-worker.js'), 'utf8'), msrc = fs.readFileSync(path.join(__dirname, 'mandel.js'), 'utf8');
  const noMs = (o) => JSON.stringify(o, (k, v) => k === 'ms' ? undefined : v);
  const posted = [], ctx = { setTimeout, structuredClone };
  ctx.self = ctx; ctx.postMessage = (m) => posted.push(structuredClone(m));
  ctx.importScripts = (u) => { if (u !== '/mandel.js') throw new Error('worker loads ' + u); vm.runInContext(msrc, ctx); };
  vm.createContext(ctx); vm.runInContext(wsrc, ctx);
  ctx.onmessage({ data: { c: { k: 3, n: 7 }, f: { k: 1, n: 2 } } });
  ok(/importScripts\('\/mandel\.js'\)/.test(wsrc) && posted.length === 1 && posted[0].c.n === 7 && posted[0].f.n === 2 && noMs(posted[0].B) === noMs(S0), 'both-worker.js loads /mandel.js and posts bothSlim(wiggleBoth) for the copy × fork asked: the same numbers as this thread');
  // bothAsk: with a Worker it posts { c, f } and files the reply where wiggleBoth looks; then() runs when it lands (a fresh mandel.js).
  const sent = [], ctx3 = { setTimeout };
  ctx3.Worker = function (url) { const me = this; this.postMessage = (m) => { sent.push([url, m]); ctx.postMessage = (r) => me.onmessage({ data: structuredClone(r) }); ctx.onmessage({ data: structuredClone(m) }); }; };
  vm.createContext(ctx3); vm.runInContext(msrc, ctx3);
  const M3 = ctx3.OpenMathMandel;
  let landed = 0;
  M3.bothAsk({ k: 3, n: 7 }, { k: 1, n: 2 }, () => landed++, '/both-worker.js');
  const S1 = M3.wiggleBoth({ k: 3, n: 7 }, { k: 1, n: 2 });
  ok(sent.length === 1 && sent[0][0] === '/both-worker.js' && sent[0][1].c.n === 7 && sent[0][1].f.n === 2 && landed === 1 && S1 && S1.slim && noMs(S1) === noMs(S0) && M3.bothReady({ k: 3, n: 7 }, { k: 1, n: 2 }), 'bothAsk posts { c, f } to /both-worker.js, files the slim reply where wiggleBoth looks, and calls back once');
  M3.bothAsk({ k: 3, n: 7 }, { k: 1, n: 2 }, () => landed++);
  ok(sent.length === 1 && landed === 1, 'a copy × fork already worked out is not asked again');
  // A table re-asking every pending row on each reply (as the page's 12-row table does) must not pile up callbacks: with a
  // worker that answers later, each landing calls the stable row callback once, however often the rows were re-asked.
  {
    const queue = [], ctx4 = { setTimeout };
    ctx4.Worker = function () { const me = this; this.postMessage = (m) => queue.push(() => me.onmessage({ data: { c: m.c, f: m.f, B: { slim: true, c: m.c, f: m.f } } })); };
    vm.createContext(ctx4); vm.runInContext(msrc, ctx4);
    const M4 = ctx4.OpenMathMandel, pairs = [];
    M4.COPY_LIST.forEach((c) => M4.FORK_LIST.forEach((f) => pairs.push([c, f])));
    let calls = 0;
    const rowLanded = () => { calls++; pairs.forEach((p) => { if (!M4.bothReady(p[0], p[1])) M4.bothAsk(p[0], p[1], rowLanded); }); };
    pairs.forEach((p) => M4.bothAsk(p[0], p[1], rowLanded));
    for (let i = 0; i < 3; i++) pairs.forEach((p) => M4.bothAsk(p[0], p[1], rowLanded));
    const posted4 = queue.length;
    while (queue.length) queue.shift()();
    ok(posted4 === 12 && calls === 12 && pairs.every((p) => M4.bothReady(p[0], p[1])), `12 rows re-asked on every reply: 12 requests posted, the row callback runs once per landing (${calls} calls), no pile-up`);
  }
  // No silent stall: with no Worker, or a worker that fails, the request is worked out on this thread (a fresh mandel.js each).
  for (const kind of ['none', 'fails']) {
    const M2 = (() => { const ctx2 = { setTimeout }; ctx2.self = ctx2; if (kind === 'fails') ctx2.Worker = function () { const me = this; this.postMessage = () => setTimeout(() => me.onerror({}), 5); }; vm.createContext(ctx2); vm.runInContext(msrc, ctx2); return ctx2.OpenMathMandel; })();
    asyncChecks.push(new Promise((res) => {
      M2.bothAsk({ k: 3, n: 7 }, { k: 1, n: 2 }, () => {
        const S2 = M2.wiggleBoth({ k: 3, n: 7 }, { k: 1, n: 2 });
        ok(S2 && S2.slim && noMs(S2) === noMs(S0), `bothAsk with ${kind === 'none' ? 'no Worker' : 'a worker that fails'} works the copy × fork out on this thread and still files the slim result`);
        res();
      });
    }));
  }
  // --- Step 44: the chain in the worker (rungs 28–38 off the page's main thread) ---
  {
    // Field by field: every number, string, null and array slot the same (Object.is; ms timings only present), shared parts kept shared; a
    // function on the full side is a function on the slim side (given back, or one that says it did not cross).
    const sameDeep = (a, b, seen = new Map(), p = '') => {
      if (typeof a === 'function') return typeof b === 'function' ? null : p + ' (function lost)';
      if (a === null || typeof a !== 'object') return Object.is(a, b) ? null : `${p}: ${a} vs ${b}`;
      if (b === null || typeof b !== 'object' || Array.isArray(a) !== Array.isArray(b)) return p + ' (shape)';
      if (seen.has(a)) return seen.get(a) === b ? null : p + ' (sharing lost)';
      seen.set(a, b);
      const ka = Object.keys(a), kb = Object.keys(b);
      if (ka.length !== kb.length || ka.some((k, i) => k !== kb[i])) return p + ' (keys ' + ka.filter((k) => !kb.includes(k)).concat(kb.filter((k) => !ka.includes(k))).join(',') + ')';
      for (const k of ka) { if (k === 'ms') continue; const d = sameDeep(a[k], b[k], seen, p + '.' + k); if (d) return d; }  // ms: wall-clock timings, as noMs
      return null;
    };
    const FN = { 20: 'wiggleRate', 21: 'wiggleLog', 22: 'wiggleStart', 23: 'wiggleSecond', 24: 'wiggleReach', 25: 'wiggleThird', 26: 'wigglePast', 27: 'wiggleWhole', 28: 'wiggleFine', 29: 'wiggleLeave', 30: 'wiggleSign', 31: 'wiggleCurve', 32: 'wiggleFiner', 33: 'wiggleSolved', 34: 'wiggleFourth', 35: 'wiggleEta', 36: 'wiggleEps', 37: 'wiggleRuler', 38: 'wiggleLimit' };
    const CF = { wiggle: 'wiggle', rate: 'wiggleRate', log: 'wiggleLog', start: 'wiggleStart', second: 'wiggleSecond', reach: 'wiggleReach', third: 'wiggleThird', past: 'wigglePast', whole: 'wiggleWhole',
      fine: 'wiggleFine', leave: 'wiggleLeave', sign: 'wiggleSign', curve: 'wiggleCurve', finer: 'wiggleFiner', solved: 'wiggleSolved', fourth: 'wiggleFourth', eta: 'wiggleEta', eps: 'wiggleEps', ruler: 'wiggleRuler', limit: 'wiggleLimit' };
    // Where rungs 24–39 open: REACH_HOME = wiggleReach's point and R.top to the bit, for exactly the 12 copy × fork; every
    // circle's view from it = the view from wiggleReach (so opening a rung works nothing of the chain out on the page).
    {
      const keys = [], badH = [];
      M.COPY_LIST.forEach((c) => M.FORK_LIST.forEach((f) => {
        const k = M.copyKey(c) + '|' + M.copyKey(f), h = M.REACH_HOME[k], X = M.wiggleReach(c, f); keys.push(k);
        const tol = 1e-12 * X.R.top;
        if (!h || Math.abs(h[0] - X.point[0]) > tol || Math.abs(h[1] - X.point[1]) > tol || Math.abs(h[2] / X.R.top - 1) > 1e-12) badH.push(k);
        M.REACH_LIST.forEach((s, i) => { const a = M.reachView(c, f, i), b = M.ringView(X.point, X.circles[i].r); if (!a || Math.abs(a.x - b.x) > tol || Math.abs(a.y - b.y) > tol || Math.abs(a.z / b.z - 1) > 1e-12 || M.reachCircle(a, c, f) !== i) badH.push(k + '@' + i); });
      }));
      ok(badH.length === 0 && Object.keys(M.REACH_HOME).sort().join() === keys.sort().join(), 'REACH_HOME = wiggleReach\'s point and R.top (within 1e-12, whatever the engine\'s last bit) for the 12 copy × fork; every circle\'s view the same and read back as that circle' + (badH.length ? ': ' + badH.join(' ') : ''));
      ok(M.reachHome({ k: 1, n: 3 }, { k: 1, n: 2 }) === null && M.reachView({ k: 3, n: 7 }, { k: 1, n: 2 }, 99) === null, 'reachHome refuses a copy not offered; reachView a circle not on the list');
      ok(!/reachView[^\n]*\n[^\n]*wiggleReach\(c, f\); if \(!X \|\| !\(i/.test(msrc) && /function reachView\(c, f, i\) \{\n    var H = reachHome\(c, f\)/.test(msrc) && (msrc.match(/\|\| !reachHome\((m, forkNow\(\)|copyNow\(\), m)\)\) return;/g) || []).length === 10,
        'opening rungs 20–39, and picking a copy or a fork there (rungs 20, 21, 22, 23 and 24–39: 10 handlers), reads REACH_HOME (no chain on the page\'s thread to find the view)');
      // A table row's label: pairName's lo and hi = pairing's, with no ray traced; the page's labels use it.
      const page44 = readPage();
      const allPairs = M.COPY_LIST.concat(M.TUNE_LIST || []), badN = allPairs.filter((c) => { const a = M.pairName(c), b = M.pairing(c); return !a || a.lo.join() !== b.lo.join() || a.hi.join() !== b.hi.join(); });
      ok(badN.length === 0 && M.pairName({ k: 2, n: 4 }) === null && !/M\.pairing\(/.test(page44) && (page44.match(/M\.pairName\(/g) || []).length === 22,
        'pairName = pairing\'s lo and hi for every copy (no ray traced); every table label on the page reads pairName');
    }
    // The codec: whatever the chain holds comes back the same — -0, NaN, ±Infinity, holes, strings, booleans, null,
    // undefined, key order, shared objects and shared pairs kept shared, cycles, a closure listed with its object.
    {
      const pr = [1.5, -2], sh = { a: 1 }, holes = [1, , 3], g = { z: -0, n: NaN, i: -Infinity, s: 'ok', t: true, f: false, u: undefined, nl: null, pr, pr2: pr, sh, list: [sh, [sh, pr]], holes, fn: () => 1, deep: [[[[0.1]]]], arr: [[1, 2], [3, 4], [5, 6]] };
      g.self = g;
      const P = structuredClone(M.packGraph(g)), G = M.unpackGraph(P), r = G.root;
      ok(Object.is(r.z, -0) && Number.isNaN(r.n) && r.i === -Infinity && r.s === 'ok' && r.t === true && r.f === false && 'u' in r && r.u === undefined && r.nl === null && r.pr2 === r.pr && r.pr.join() === '1.5,-2' &&
        r.list[0] === r.sh && r.list[1][0] === r.sh && r.list[1][1] === r.pr && !(1 in r.holes) && r.holes.length === 3 && r.self === r && r.deep[0][0][0][0] === 0.1 && JSON.stringify(r.arr) === '[[1,2],[3,4],[5,6]]' &&
        Object.keys(r).join() === Object.keys(g).join() && 'fn' in r && r.fn === undefined && G.fns.length === 1 && G.fns[0][0] === r && G.fns[0][1] === 'fn', 'packGraph / unpackGraph: numbers to the bit, holes, key order, sharing, cycles, a closure listed');
      const odd = [1, 2]; odd.extra = 1;
      let threw2 = ''; try { M.packGraph({ odd }); } catch (e) { threw2 = e.message; }
      ok(/named keys/.test(threw2), 'packGraph refuses what it cannot carry (an array with named keys) instead of dropping it');
    }
    ok(M.CHAIN.join() === Object.keys(CF).join() && Object.keys(M.CHAIN_RUNGS).join() === Object.keys(FN).join() && Object.keys(FN).every((md) => CF[M.CHAIN_RUNGS[md]] === FN[md]),
      'the chain seam names every cache from rung 19 (wiggle) to rung 38 (limit), and rungs 20–38 each by its own wiggle*');
    // The worker in node (vm + stand-in importScripts), asked md 28..38 for one copy × fork in order, then 39: each reply,
    // after structured clone, filed into a fresh mandel.js, reads back as the full wiggle* numbers, field by field.
    const wpost = [], wctx = { setTimeout, structuredClone };
    wctx.self = wctx; wctx.postMessage = (m) => wpost.push(structuredClone(m));
    wctx.importScripts = (u) => { if (u !== '/mandel.js') throw new Error('worker loads ' + u); vm.runInContext(msrc, wctx); };
    vm.createContext(wctx); vm.runInContext(wsrc, wctx);
    const cc = { k: 3, n: 7 }, ff = { k: 1, n: 2 };
    for (let md = 28; md <= 38; md++) {
      const t0 = Date.now();
      wctx.onmessage({ data: { md, c: cc, f: ff } });
      const got = wpost[wpost.length - 1], ms = Date.now() - t0;
      const pctx = { setTimeout }; vm.createContext(pctx); vm.runInContext(msrc, pctx);
      const P = pctx.OpenMathMandel, n = M.CHAIN_RUNGS[md];
      ok(got.md === md && got.c.n === 7 && got.f.n === 2 && got.S && got.S.slim && got.S.names.includes(n) && got.S.pack.ops instanceof Int32Array && got.S.pack.nums instanceof Float64Array && !P.chainReady(md, cc, ff), `md=${md}: the worker posts { md, c, f, S } with rung ${md}'s ${n} in it (${ms} ms in node)`);
      P.chainPut(cc, ff, got.S);
      // step 68: rung 38's reply is its view's projection of the limit entry (VIEW_KEEP), field by field the same as viewKeep of the full one
      // step 69: rungs 28–37 the same (VIEW_KEEP fine … ruler)
      const vk = !!M.VIEW_KEEP[n], full = M[FN[md]](cc, ff), slim = P[FN[md]](cc, ff), d = sameDeep(vk ? M.viewKeep(n, full) : full, slim);
      ok(P.chainReady(md, cc, ff) && slim === got.S.caches[n] && d === null, `md=${md}: ${FN[md]} read from the worker's reply = the full numbers, field by field` + (vk ? ' (steps 68–69: the view\'s projection of them)' : '') + (d ? ' — first difference at ' + d : ''));
      // every chain entry below the rung came with it (nothing below is worked out again on the page's thread); a VIEW_KEEP rung: its own alone
      const below = vk ? [n] : M.CHAIN.slice(0, M.CHAIN.indexOf(n) + 1), miss = below.filter((k) => !(k in got.S.caches) || got.S.caches[k] !== P[CF[k]](cc, ff));
      ok(miss.length === 0 && (!vk || got.S.names.join() === n), `md=${md}: every chain entry from ${vk ? '' : 'wiggle to '}${n} is filed from the reply (${below.length} entries)` + (miss.length ? '; missing ' + miss.join(',') : ''));
      if (md === 37) {
        // step 69: rung 37 now gets its projection alone; the whole chain (no md named) still crosses whole, closures and all
        const P3ctx = { setTimeout }; vm.createContext(P3ctx); vm.runInContext(msrc, P3ctx); const P3 = P3ctx.OpenMathMandel;
        P3.chainPut(cc, ff, structuredClone(wctx.OpenMathMandel.chainSlim(cc, ff)));
        const all = M.CHAIN.map((k) => [k, sameDeep(M[CF[k]](cc, ff), P3[CF[k]](cc, ff))]).filter((x) => x[1]);
        ok(all.length === 0, 'md=37 (no md named): all 20 chain entries from the reply = the full ones, field by field' + (all.length ? ': ' + all.map((x) => x[0] + ' ' + x[1]).join('; ') : ''));
        const P = P3;
        // the closures given back answer as the originals do; the one that cannot cross says so when called
        const R0 = M.wiggleRate(cc, ff), R1 = P.wiggleRate(cc, ff), X0 = M.wiggleReach(cc, ff), X1 = P.wiggleReach(cc, ff), T0 = M.wiggleThird(cc, ff), T1 = P.wiggleThird(cc, ff);
        ok([-1, 0, 0.5, 2, 3.7].every((x) => R1.jfit.at(x) === R0.jfit.at(x) && R1.mfit.at(x) === R0.mfit.at(x)) && [0.01, 0.05, 0.1, 0.3].every((r) => X1.dAt(r * X0.copy) === X0.dAt(r * X0.copy) && T1.duAt(r) === T0.duAt(r)),
          'fit.at, rung 24\'s dAt and rung 25\'s duAt come back across the seam and answer as the originals');
        ok(JSON.stringify(P.ratePlot(R1, 390)) === JSON.stringify(M.ratePlot(R0, 390)), 'rung 20\'s plot drawn from a rate that crossed the seam = drawn from the original');
        const Q1 = P.wiggleWhole(cc, ff).points[0].Q;
        let threw = '';
        try { Q1.sides('whole', Q1.whole); } catch (e) { threw = e.message; }
        ok(/did not cross the worker seam/.test(threw), 'rung 27\'s sides, which cannot cross, throws a clear error when called (no silent wrong answer): ' + threw);
      }
    }
    // md 39 still answers as before beside the chain, from the same worker
    wctx.onmessage({ data: { c: cc, f: ff } });
    ok(wpost.length === 12 && wpost[11].B && noMs(wpost[11].B) === noMs(S0), 'the same worker still posts rung 39 (bothSlim) for { c, f }, after the chain');
    // chainAsk: with a Worker it posts { md, c, f } to /both-worker.js and files the reply; then() once; not asked again.
    // Step 49: the page unpacks a reply a slice at a time (ladderDrain), so the timers are queued here and run by hand.
    const sent5 = [], timers5 = [], ctx5 = { setTimeout: (fn) => { timers5.push(fn); return timers5.length; }, performance };
    let slices5 = 0;
    const flush5 = () => { while (timers5.length) { slices5++; timers5.shift()(); } };
    let w5 = null;
    ctx5.Worker = function (url) { const me = this; w5 = me; this.postMessage = (m) => { sent5.push([url, m]); wctx.postMessage = (r) => me.onmessage({ data: structuredClone(r) }); wctx.onmessage({ data: structuredClone(m) }); }; };
    vm.createContext(ctx5); vm.runInContext(msrc, ctx5);
    const M5 = ctx5.OpenMathMandel;
    let land5 = 0;
    const cb5 = () => land5++;
    M5.chainAsk(36, cc, ff, cb5);
    {
      // unpackStep stopped every 1024 steps (until = -Infinity) rebuilds the same graph as one unpackGraph, field by field:
      // same objects in the same order (ids), same sharing, same key order, numbers to the bit, the same closures listed.
      const P = structuredClone(M.chainSlim(cc, ff).pack), G0 = M.unpackGraph(P), U = M.unpackStart(P);
      let steps = 1; while (!M.unpackStep(U, -Infinity)) steps++;
      const G1 = M.unpackEnd(U), shareOk = G1.objs.length === G0.objs.length && G1.objs.every((o, i) => Object.keys(o).join() === Object.keys(G0.objs[i]).join());
      const fnOk = G1.fns.length === G0.fns.length && G1.fns.every((p, i) => G1.objs.indexOf(p[0]) === G0.objs.indexOf(G0.fns[i][0]) && p[1] === G0.fns[i][1]);
      ok(steps > 10 && sameDeep(G0.root, G1.root) === null && shareOk && fnOk && M.LADDER_SLICE_MS <= 10,
        'a reply unpacked in ' + steps + ' stops = unpacked at once (rung 36\'s chain for 1/9 · 8/63\'s 1/4 fork): every object, its key order, sharing and the closures listed; a slice is at most 10 ms');
      const bad = structuredClone(P); bad.ops = bad.ops.slice(0, bad.ops.length - 3);
      let threw = ''; try { const B = M.unpackStart(bad); while (!M.unpackStep(B, -Infinity)); M.unpackEnd(B); } catch (e) { threw = e.message; }
      ok(/unpackGraph: /.test(threw), 'a cut reply fails loudly in the sliced unpack too: ' + threw);
    }
    flush5();
    // step 69: rung 36's reply is its view's projection of the eps entry alone (VIEW_KEEP), so rung 28 is not filed by it
    ok(sent5.length === 1 && sent5[0][0] === '/both-worker.js' && sent5[0][1].md === 36 && sent5[0][1].c.n === 7 && land5 === 1 && M5.chainReady(36, cc, ff) && !M5.fineReady(cc, ff) && M5.epsReady(cc, ff) &&
      M5.wiggleEps(cc, ff).view === true && sameDeep(M.viewKeep('eps', M.wiggleEps(cc, ff)), M5.wiggleEps(cc, ff)) === null,
      'chainAsk(36) posts { md, c, f } to /both-worker.js, files the reply (step 69: rung 36\'s view projection, eps ready, fine not), then() once');
    // A big reply (the whole chain for one copy × fork, what the worker sends with no rung named) still unpacks a slice at a time.
    const s05 = slices5;
    w5.onmessage({ data: { md: 27, c: cc, f: ff, S: structuredClone(wctx.OpenMathMandel.chainSlim(cc, ff)) } });
    const filedAtOnce5 = M5.chainReady(27, cc, ff);
    flush5();
    ok(!filedAtOnce5 && slices5 > s05 && M5.chainReady(27, cc, ff) && M5.fineReady(cc, ff) && M5.wiggleEps(cc, ff).view === true, 'a big reply (the whole chain for one copy × fork) is unpacked a slice at a time, the thread let go between: ' + (slices5 - s05) + ' slices; a projection already filed stays');
    M5.chainAsk(36, cc, ff, cb5); M5.chainAsk(28, cc, ff, cb5); flush5();
    ok(sent5.length === 1 && land5 === 1, 'a rung already filed is not asked again');
    M5.bothAsk(cc, ff, cb5); flush5();
    ok(sent5.length === 2 && sent5[1][1].md === undefined && land5 === 2 && M5.bothReady(cc, ff), 'rung 39 and rungs 28–38 share the one worker');
    M5.chainAsk(28, { k: 1, n: 3 }, { k: 1, n: 3 }, cb5); M5.chainAsk(40, cc, ff, cb5); flush5();
    ok(sent5.length === 2 && land5 === 2, 'a fork not offered, or a rung outside 28–38, is not asked');
    // A table re-asking every pending row on each reply must not pile up callbacks (the shared seam, rungs 28–38 too).
    {
      const queue = [], ctx6 = { setTimeout };
      ctx6.Worker = function () { const me = this; this.postMessage = (m) => queue.push(() => me.onmessage({ data: { md: m.md, c: m.c, f: m.f, S: { slim: true, caches: { fine: { slim: true } }, fns: [] } } })); };
      vm.createContext(ctx6); vm.runInContext(msrc, ctx6);
      const M6 = ctx6.OpenMathMandel, pairs = [];
      M6.COPY_LIST.forEach((c) => M6.FORK_LIST.forEach((f) => pairs.push([c, f])));
      // As explorer.js' tables do: a row is read once it lands and kept in the table's own list (rows[i]); only rows still
      // empty are asked again. Step 63: a landing drops nothing (only a new chain on show does), so the 12 rows all stay.
      let calls = 0, sent6 = 0;
      const rows = pairs.map(() => null);
      const rowLanded = () => { calls++; pairs.forEach((p, i) => { if (!rows[i] && M6.chainReady(28, p[0], p[1])) rows[i] = M6.wiggleFine(p[0], p[1]); }); pairs.forEach((p, i) => { if (!rows[i]) M6.chainAsk(28, p[0], p[1], rowLanded); }); };
      M6.chainShow(pairs[0][0], pairs[0][1]);
      pairs.forEach((p) => M6.chainAsk(28, p[0], p[1], rowLanded));
      for (let i = 0; i < 3; i++) pairs.forEach((p) => M6.chainAsk(28, p[0], p[1], rowLanded));
      const posted6 = queue.length;
      while (queue.length && sent6 < 100) { sent6++; queue.shift()(); }
      const held6 = M6.chainHeld();
      ok(posted6 === 12 && sent6 === 12 && calls === 12 && rows.every((r) => r && r.slim) && held6.length === 12 && pairs.every((p) => M6.chainReady(28, p[0], p[1])),
        `rung 28's 12 rows re-asked on every reply: 12 requests posted, the row callback once per landing (${calls} calls), every row read as it landed, all 12 kept while the view stays (${held6.length})`);
    }
    // No silent stall: with no Worker, or a worker that fails, chainAsk works the rung out on this thread (the full objects).
    for (const kind of ['none', 'fails']) {
      const ctx7 = { setTimeout, console: { warn: () => {} } };
      ctx7.self = ctx7;
      if (kind === 'fails') ctx7.Worker = function () { const me = this; this.postMessage = () => setTimeout(() => me.onerror({ message: 'test' }), 5); };
      vm.createContext(ctx7); vm.runInContext(msrc, ctx7);
      const M7 = ctx7.OpenMathMandel;
      asyncChecks.push(new Promise((res) => {
        M7.chainAsk(29, cc, ff, () => {
          const L7 = M7.wiggleLeave(cc, ff);
          ok(M7.leaveReady(cc, ff) && sameDeep(M.wiggleLeave(cc, ff), L7) === null && typeof M7.wiggleReach(cc, ff).dAt === 'function',
            `chainAsk with ${kind === 'none' ? 'no Worker' : 'a worker that fails'} works rung 29 out on this thread: the same numbers`);
          res();
        });
      }));
    }
    // The ladder asks the worker for rungs 28–38 (no setTimeout working the chain out on the page's thread); rung 29 waits on its own entry.
    ok(/function fineLater\(c, f\) \{ chainAsk\(md, c, f, chainLanded\); \}/.test(msrc) && !/fineTimer/.test(msrc) && /ok29 = leaveReady\(cm29, fm29\)/.test(msrc) && (msrc.match(/fineLater\(cm(2[89]|3[0-8]), fm\1\)/g) || []).length === 11,
      'the ladder asks the worker (chainAsk) for each of rungs 28–38 while its skeleton shows; rung 29 waits on rung 29\'s own entry');
  }
  // --- Step 45: the rest of the chain in the worker (rungs 20–27, rung 39's circles) ---
  {
    const sameDeep = (a, b, seen = new Map(), p = '') => {
      if (typeof a === 'function') return typeof b === 'function' ? null : p + ' (function lost)';
      if (a === null || typeof a !== 'object') return Object.is(a, b) ? null : `${p}: ${a} vs ${b}`;
      if (b === null || typeof b !== 'object' || Array.isArray(a) !== Array.isArray(b)) return p + ' (shape)';
      if (seen.has(a)) return seen.get(a) === b ? null : p + ' (sharing lost)';
      seen.set(a, b);
      const ka = Object.keys(a), kb = Object.keys(b);
      if (ka.length !== kb.length || ka.some((k, i) => k !== kb[i])) return p + ' (keys)';
      for (const k of ka) { if (k === 'ms') continue; const d = sameDeep(a[k], b[k], seen, p + '.' + k); if (d) return d; }
      return null;
    };
    const FN45 = { 20: 'wiggleRate', 21: 'wiggleLog', 22: 'wiggleStart', 23: 'wiggleSecond', 24: 'wiggleReach', 25: 'wiggleThird', 26: 'wigglePast', 27: 'wiggleWhole' };
    const fnOf = (k) => 'wiggle' + (k === 'wiggle' ? '' : k[0].toUpperCase() + k.slice(1));
    ok(Object.keys(FN45).every((md) => M.CHAIN_RUNGS[md] && fnOf(M.CHAIN_RUNGS[md]) === FN45[md]), 'CHAIN_RUNGS names rungs 20–27 by their own wiggle* (rate … whole)');
    // Slim = full, field by field: a fresh worker per rung (its reply holds wiggle … that rung and nothing above), filed into a fresh page.
    // Step 70: each of rungs 20–27 now gets its view's projection of its own entry alone (VIEW_KEEP rate … whole), = viewKeep of the full one.
    const cc = { k: 3, n: 7 }, ff = { k: 1, n: 3 };
    for (let md = 20; md <= 27; md++) {
      const wpost = [], wctx = { setTimeout, structuredClone };
      wctx.self = wctx; wctx.postMessage = (m) => wpost.push(structuredClone(m));
      wctx.importScripts = () => vm.runInContext(msrc, wctx);
      vm.createContext(wctx); vm.runInContext(wsrc, wctx);
      wctx.onmessage({ data: { md, c: cc, f: ff } });
      const got = wpost[0], n = M.CHAIN_RUNGS[md], pctx = { setTimeout }; vm.createContext(pctx); vm.runInContext(msrc, pctx);
      const P = pctx.OpenMathMandel, before = P.chainReady(md, cc, ff);
      P.chainPut(cc, ff, got.S);
      const below = M.CHAIN.slice(0, M.CHAIN.indexOf(n) + 1), above = M.CHAIN.slice(M.CHAIN.indexOf(n) + 1);
      // (rung 21's log sits beside the chain, not under it: rungs 22–27 do not read it)
      const names = got.S.names, diffs = names.map((k) => [k, sameDeep(M.VIEW_KEEP[k] ? M.viewKeep(k, M[fnOf(k)](cc, ff)) : M[fnOf(k)](cc, ff), P[fnOf(k)](cc, ff))]).filter((x) => x[1]);
      const shape = names.join() === n && below.includes(n) && !above.some((k) => k in got.S.caches) && got.S.caches[n].view === true;
      ok(!before && got.md === md && P.chainReady(md, cc, ff) && P[FN45[md]](cc, ff) === got.S.caches[n] && shape && diffs.length === 0,
        `md=${md}: the worker's reply holds ${n}'s view projection alone (step 70; ${names.join(' ')}), read back = viewKeep of the full numbers, field by field` + (diffs.length ? ' — ' + diffs.map((x) => x[0] + x[1]).join('; ') : ''));
    }
    // Rungs 20–23's views and decades from REACH_HOME = from wiggleRate (within 1e-12, the engine's last bit aside), no chain on the click.
    const badR = [];
    M.COPY_LIST.forEach((c) => M.FORK_LIST.forEach((f) => {
      const R0 = M.wiggleRate(c, f), tol = 1e-12 * R0.top;
      for (let d = 0; d <= M.RATE_DECADES; d++) {
        const a = M.rateView(c, f, d), b = M.ringView(R0.point, R0.decades[d].r);
        if (!a || Math.abs(a.x - b.x) > tol || Math.abs(a.y - b.y) > tol || Math.abs(a.z / b.z - 1) > 1e-12 || M.rateDecade(a, c, f) !== d || M.rateDecade(b, c, f) !== d) badR.push(M.copyKey(c) + '|' + M.copyKey(f) + '@' + d);
      }
      // rung 21's drifts read each fork's wiggleLog: the same numbers as rhoDrift / |ρ| on forkTuning's point (one engine: to the bit)
      const X = M.forkTuning(c, f), Lg = M.wiggleLog(c, f);
      if (Lg.drift !== M.rhoDrift(X.point, X.hops, X.loop).drift || Lg.size !== Math.hypot.apply(null, M.tanLei(X.point, X.hops, X.loop).rho)) badR.push('drift ' + M.copyKey(c) + '|' + M.copyKey(f));
    }));
    ok(badR.length === 0 && M.rateView({ k: 3, n: 7 }, { k: 1, n: 2 }, 5) === null && M.rateDecade(M.HOME, { k: 3, n: 7 }, { k: 1, n: 2 }) === -1,
      'rateView / rateDecade from REACH_HOME = from wiggleRate for every decade of the 12 copy × fork; rung 21\'s drifts = each fork\'s wiggleLog' + (badR.length ? ': ' + badR.join(' ') : ''));
    const fsrc = (name) => { const i = msrc.indexOf('function ' + name + '('); return msrc.slice(i, msrc.indexOf('\n  }', i)); };
    ok(['rateView', 'rateDecade', 'reachCircle'].every((nm) => /reachHome\(c, f\)/.test(fsrc(nm)) && !/wiggle(Rate|Reach)\(/.test(fsrc(nm))), 'rateView, rateDecade and reachCircle read REACH_HOME, never wiggleRate / wiggleReach');
    // The ladder: rungs 20–27 wait on their own entry and ask the worker; rung 39 draws rung 24's circles once its entry lands.
    const li = msrc.indexOf('    function ladderState() {'), ls = msrc.slice(li, msrc.indexOf('\n    }\n', li));
    const want = { 20: 'R20 = ok20 ? wiggleRate', 22: 'G22 = ok22 ? wiggleStart', 23: 'S23 = ok23 ? wiggleSecond', 24: 'X24 = ok24 ? wiggleReach', 25: 'T25 = ok25 ? wiggleThird', 26: 'V26 = ok26 ? wigglePast', 27: 'W27 = ok27 ? wiggleWhole' };
    const missL = Object.keys(want).filter((md) => ls.indexOf(`ok${md} = chainReady(${md}, cm${md}, fm${md}), ${want[md]}(cm${md}, fm${md}) : null`) < 0 || ls.indexOf(`if (!ok${md}) chainAsk(${md}, cm${md}, fm${md}, chainLanded);`) < 0);
    ok(missL.length === 0 && ls.indexOf('ok21 = chainReady(21, cm21, fm21)') >= 0 && ls.indexOf('FORK_LIST.forEach(function (f) { if (!chainReady(21, cm21, f)) chainAsk(21, cm21, f, chainLanded); });') >= 0 && ls.indexOf('G21 = ok21 && all21 ? wiggleLog(cm21, fm21) : null') >= 0 && !/forkTuning\(cm21/.test(ls),
      'rungs 20–27 read their entry only once chainReady and else ask the worker (rung 21 for every fork of the copy; no forkTuning on the page)' + (missL.length ? ': ' + missL.join(',') : ''));
    // step 71: rung 39 checks bothReachReady and asks bothReachAsk (rung 24's entry as the narrower projection its view reads)
    ok(ls.indexOf('r39 = bothReachReady(cm39, fm39), X39 = r39 ? wiggleReach(cm39, fm39) : null') >= 0 && ls.indexOf('if (!r39) bothReachAsk(cm39, fm39, chainLanded);') >= 0 && ls.indexOf('if (!r39) bothReachAsk(') < ls.indexOf('if (!ok39) bothAsk('),
      'rung 39 asks the worker for rung 24\'s entry (before rung 39\'s own) and draws its circles once it lands, never wiggleReach on the click');
    ok(['rateGuess', 'startGuess', 'secondGuess', 'reachGuess', 'thirdGuess', 'pastGuess', 'wholeGuess', 'logGuess'].every((g) => { const i = msrc.indexOf('      ' + g + ': function'); return i > 0 && /chainReady\(/.test(msrc.slice(i, msrc.indexOf('\n      },', i))); }),
      'no guess on rungs 20–27 while the entry is out (nothing worked out on the click)');
    // The page: a skeleton per rung, the pending branch, the 12-row tables asked of the worker, no setTimeout chain left.
    const page = readPage();
    const W45 = [['Die', 'mwd', 4, 'rates'], ['Log', 'mlg', 4, 'logs'], ['Start', 'mst', 4, 'starts'], ['Second', 'msc', 4, 'seconds'], ['Reach', 'mrc', 4, 'reaches'], ['Third', 'mth', 3, 'thirds'], ['Past', 'mpe', 3, 'pasts'], ['Whole', 'mwh', 3, 'wholes']];
    const missW = W45.filter(([nm, pre, nb, fn]) => {
      const sk = `<div class="skwait" id="m${nm}Wait" aria-busy="true" hidden><span class="skl"></span><span class="skl"></span><span class="skl half"></span><div class="rtools">${'<span class="skb"></span>'.repeat(nb)}</div></div>\n<p class="big" id="m${nm}Say"`;
      const i = page.indexOf('function ' + fn + '(L){'), body = page.slice(i, page.indexOf('\nfunction ', i + 1));
      return i < 0 || page.indexOf(sk) < 0 || page.indexOf(`${pre}w=$('m${nm}Wait')`) < 0 || body.indexOf(`${pre}w.hidden=!K.pending;${pre}s.hidden=K.pending;`) < 0 || body.indexOf(`if(K.pending){put(${pre}i,'','');${pre}pl.innerHTML='';return;}`) < 0;
    });
    ok(missW.length === 0, 'rungs 20–27 each show a skeleton (rung 28\'s markup, one bar per choice) while their entry is out, the panel hidden' + (missW.length ? ': ' + missW.map((x) => x[0]).join(',') : ''));
    const T45 = [['log', 21, 'wiggleLog'], ['start', 22, 'wiggleStart'], ['second', 23, 'wiggleSecond'], ['reach', 24, 'wiggleReach'], ['third', 25, 'wiggleThird'], ['past', 26, 'wigglePast'], ['whole', 27, 'wiggleWhole']];
    const missT = T45.filter(([n, md, fn]) => page.indexOf(`all.forEach(function(p,i){if(!${n}Rows[i]&&M.chainReady(${md},p[0],p[1]))${n}Rows[i]=M.rowKeep('${n}',M.${fn}(p[0],p[1]),p[0],p[1]);});`) < 0 || page.indexOf(`all.forEach(function(p,i){if(!${n}Rows[i])M.chainAsk(${md},p[0],p[1],${n}RowLanded);});}`) < 0 || new RegExp(n + 'Timer').test(page));
    // every M.wiggle*( call on the page sits behind a *Ready( check on the same row
    const calls = page.match(/M\.wiggle[A-Za-z]*\(/g) || [], guarded = page.match(/M\.[a-zA-Z]*Ready\([^)]*\)\)[a-zA-Z]*Rows\[i\]=M\.rowKeep\('[a-z]+',M\.wiggle[A-Za-z]*\(p\[0\],p\[1\]\),p\[0\],p\[1\]\)/g) || [];
    ok(missT.length === 0 && !/setTimeout\(function\(\)\{[a-z]*Rows\[/.test(page) && calls.length === guarded.length,
      `rungs 21–27's 12-row tables ask the worker per row (chainAsk) and read a row only once it is filed; no setTimeout works the chain out on the page (${guarded.length} of ${calls.length} M.wiggle* calls guarded)` + (missT.length ? ': ' + missT.map((x) => x[0]).join(',') : ''));
    // Packing must not touch what it packs: V8 turned every [x, y] pair packGraph read with v[i] from double to object
    // elements, and the worker's own later work on that chain (rung 39 after rung 24's reply) ran 2–3× slower. A child
    // node with natives syntax reads each pair's elements kind before and after chainSlim.
    {
      const probe = `const M = require(${JSON.stringify(path.join(__dirname, 'mandel.js'))}), c = { k: 3, n: 7 }, f = { k: 1, n: 3 };
        M.wiggleReach(c, f); const J = M.wiggleRate(c, f).jrays, n = () => J.reduce((s, ry) => s + ry.filter((q) => %HasDoubleElements(q)).length, 0);
        const a = n(), all = J.reduce((s, ry) => s + ry.length, 0); M.chainSlim(c, f); console.log(JSON.stringify([all, a, n()]));`;
      let got = null;
      try { got = JSON.parse(require('child_process').execFileSync(process.execPath, ['--allow-natives-syntax', '-e', probe], { encoding: 'utf8' }).trim()); } catch (e) { got = String(e.message).slice(0, 200); }
      ok(Array.isArray(got) && got[0] > 1000 && got[1] === got[0] && got[2] === got[0], 'chainSlim leaves every [x, y] pair of the chain with double elements (packGraph reads with .at(), no keyed load): ' + JSON.stringify(got));
      const pg = msrc.slice(msrc.indexOf('function packGraph('), msrc.indexOf('function unpackGraph('));
      ok(!/\bv\[(i|0|1)\]/.test(pg.replace(/\/\/.*$/gm, '')), 'packGraph reads no array element with v[i] (the load that turned the pairs)');
    }
    // Fallback: with no Worker, chainAsk(22) works rungs 19–22 out on this thread (the full objects), then() once.
    {
      const ctx8 = { setTimeout, console: { warn: () => {} } };
      ctx8.self = ctx8; vm.createContext(ctx8); vm.runInContext(msrc, ctx8);
      const M8 = ctx8.OpenMathMandel;
      asyncChecks.push(new Promise((res) => {
        let n8 = 0;
        M8.chainAsk(22, cc, ff, () => {
          n8++;
          ok(n8 === 1 && M8.chainReady(22, cc, ff) && M8.chainReady(20, cc, ff) && sameDeep(M.wiggleStart(cc, ff), M8.wiggleStart(cc, ff)) === null && typeof M8.wiggleRate(cc, ff).jfit.at === 'function',
            'chainAsk(22) with no Worker works the chain out on this thread: the same numbers, then() once');
          res();
        });
      }));
    }
  }
  // --- Step 46: rungs 13–19 in the worker (their views from home tables, their panels from the worker's reply) ---
  {
    const sameDeep = (a, b, seen = new Map(), p = '') => {
      if (typeof a === 'function') return typeof b === 'function' ? null : p + ' (function lost)';
      if (a === null || typeof a !== 'object') return Object.is(a, b) ? null : `${p}: ${a} vs ${b}`;
      if (b === null || typeof b !== 'object' || Array.isArray(a) !== Array.isArray(b)) return p + ' (shape)';
      if (seen.has(a)) return seen.get(a) === b ? null : p + ' (sharing lost)';
      seen.set(a, b);
      const ka = Object.keys(a), kb = Object.keys(b);
      if (ka.length !== kb.length || ka.some((k, i) => k !== kb[i])) return p + ' (keys)';
      for (const k of ka) { const d = sameDeep(a[k], b[k], seen, p + '.' + k); if (d) return d; }
      return null;
    };
    // within 1e-12 of the copy's size, or 1e-10 of a circle (rung 16's r is 1/100 of it): engines' Math can differ in the last bits
    const K = M.copyKey, near = (a, b, s) => Math.abs(a - b) <= 1e-12 * s, nearR = (a, b, r) => Math.abs(a - b) <= 1e-10 * r;
    // ring views: the centre within 1e-10 of rung 16's circle (s), the zoom within 1e-12
    const sameView = (a, b, s, ring) => { const n = ring ? nearR : near; return !!a && !!b && n(a.x, b.x, s) && n(a.y, b.y, s) && Math.abs(a.z / b.z - 1) <= 1e-12 && !!a.j === !!b.j && (!a.j || (n(a.cx, b.cx, s) && n(a.cy, b.cy, s))); };
    // The views as the chain draws them (before step 46), to check the home tables' views against.
    const chainView = {
      tune: (c, t) => { const X = M.copyTuning(c, t), L = X.C.L, N = L.nucleus, s = L.size, dx = (N[0] - L.point[0]) / s, dy = (N[1] - L.point[1]) / s, R0 = X.R, r = R0.size;
        const P = [L.point, [N[0] + 3 * s * dx, N[1] + 3 * s * dy], [N[0] - 1.3 * s * dy, N[1] + 1.3 * s * dx], [N[0] + 1.3 * s * dy, N[1] - 1.3 * s * dx], R0.point, [R0.nucleus[0] - r, R0.nucleus[1] - r], [R0.nucleus[0] + r, R0.nucleus[1] + r]];
        const xs = P.map((p) => p[0]), ys = P.map((p) => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), e = 1.4 * Math.max(x1 - x0, y1 - y0) / 2;
        return M.normalize({ x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: Number((1.3 / e).toPrecision(3)) }); },
      tip: (c, t) => { const X = M.tipTuning(c, t); return M.copyFrame(X.C.L, X.point); },
      fork: (c, f) => { const X = M.forkTuning(c, f); return M.copyFrame(X.C.L, X.point); },
      arms: (c, f) => { const A = M.forkArms(c, f); return M.ringView(A.point, A.r); },
      julia: (c, f) => { const A = M.juliaArms(c, f), v = M.ringView(A.point, A.r); return M.normalize({ x: v.x, y: v.y, z: v.z, j: 1, cx: A.c[0], cy: A.c[1] }); },
    };
    // Home tables = the chain's own numbers (within 1e-12, whatever the engine's last bit), for exactly the copies, angles and forks offered.
    const badH = [], keys = { COPY_HOME: [], TUNE_HOME: [], TIP_HOME: [], NEAR_HOME: [] };
    M.COPY_LIST.forEach((c) => {
      const L = M.pairing(c).L, h = M.COPY_HOME[K(c)], s = L.size; keys.COPY_HOME.push(K(c));
      if (!h || !near(h[0], L.point[0], s) || !near(h[1], L.point[1], s) || !near(h[2], L.nucleus[0], s) || !near(h[3], L.nucleus[1], s) || Math.abs(h[4] / s - 1) > 1e-12) badH.push('copy ' + K(c));
      M.TUNE_LIST.forEach((t) => {
        const X = M.copyTuning(c, t), k = K(c) + '|' + K(t), h2 = M.TUNE_HOME[k], R0 = X.R; keys.TUNE_HOME.push(k);
        if (!h2 || !near(h2[0], R0.point[0], s) || !near(h2[1], R0.point[1], s) || !near(h2[2], R0.nucleus[0], s) || !near(h2[3], R0.nucleus[1], s) || Math.abs(h2[4] / R0.size - 1) > 1e-12) badH.push('tune ' + k);
        if (!sameView(M.tuneView(c, t), chainView.tune(c, t), s)) badH.push('tuneView ' + k);
      });
      M.TIP_LIST.forEach((t) => {
        const X = M.tipTuning(c, t), k = K(c) + '|' + K(t), h3 = M.TIP_HOME[k]; keys.TIP_HOME.push(k);
        if (!h3 || !near(h3[0], X.point[0], s) || !near(h3[1], X.point[1], s)) badH.push('tip ' + k);
        if (!sameView(M.tipView(c, t), chainView.tip(c, t), s)) badH.push('tipView ' + k);
      });
      M.FORK_LIST.forEach((f) => {
        const k = K(c) + '|' + K(f), h4 = M.NEAR_HOME[k], X = M.forkTuning(c, f), S = M.turnStretch(c, f), W = M.wiggle(c, f), H = M.forkHome(c, f), r = W.r0; keys.NEAR_HOME.push(k);
        // λ and ρ within 1e-10 (relative): they are read at the fork's point, which sits a few ulps off on another engine (Node 20: 7/15 · 1/4 by 1.2e-12)
        if (!h4 || !nearR(h4[0], S.lam[0], S.stretch) || !nearR(h4[1], S.lam[1], S.stretch) || !nearR(h4[2], W.rho[0], W.size) || !nearR(h4[3], W.rho[1], W.size)) badH.push('near ' + k);
        if (!nearR(H.point[0], X.point[0], r) || !nearR(H.point[1], X.point[1], r) || Math.abs(H.r / r - 1) > 1e-12 || Math.abs(H.size / W.size - 1) > 1e-10 || Math.abs(H.stretch / S.stretch - 1) > 1e-10 || Math.abs(Math.cos(H.turn) - Math.cos(W.turn)) > 1e-10 || Math.abs(Math.sin(H.turn) - Math.sin(W.turn)) > 1e-10) badH.push('forkHome ' + k);
        ['fork', 'arms', 'julia'].forEach((nm) => { const a = M[nm === 'fork' ? 'forkView' : nm === 'arms' ? 'armsView' : 'juliaArmsView'](c, f), b = chainView[nm](c, f); if (!sameView(a, b, nm === 'fork' ? s : r, nm !== 'fork')) badH.push(nm + 'View ' + k); });
        for (let d = 0; d < M.TURN_DEPTHS; d++) ['mandel', 'julia'].forEach((side) => {
          const a = M.turnView(c, f, d, side), v = M.ringView(S.point, S.depths[d].r), b = side === 'julia' ? M.normalize({ x: v.x, y: v.y, z: v.z, j: 1, cx: S.point[0], cy: S.point[1] }) : v;
          if (!sameView(a, b, r, true) || M.turnDepth(a, c, f) !== d || M.turnOpen(a, c, f) !== (side === 'julia')) badH.push('turnView ' + k + '@' + d + side);
        });
        for (let z = 0; z <= 3; z++) ['mandel', 'julia'].forEach((side) => {
          const a = M.wiggleView(c, f, z, side), v = M.ringView(W.point, W.zooms[z].r), b = side === 'julia' ? M.normalize({ x: v.x, y: v.y, z: v.z, j: 1, cx: W.point[0], cy: W.point[1] }) : v;
          if (!sameView(a, b, r, true) || M.wiggleStep(a, c, f) !== z || M.wiggleStep(b, c, f) !== z) badH.push('wiggleView ' + k + '@' + z + side);
        });
        if (M.juliaArmsOpen(M.juliaArmsView(c, f), c, f) !== true || M.juliaArmsOpen(chainView.julia(c, f), c, f) !== true || M.turnOpen(M.normalize({ x: X.point[0], y: X.point[1], z: 9, j: 1, cx: X.point[0] + 1e-6 * r, cy: X.point[1] }), c, f)) badH.push('juliaArmsOpen ' + k);
      });
    });
    const sameKeys = Object.keys(keys).every((t) => Object.keys(M[t]).sort().join() === keys[t].sort().join());
    ok(badH.length === 0 && sameKeys, 'COPY_HOME / TUNE_HOME / TIP_HOME / NEAR_HOME = pairing, copyTuning, tipTuning, turnStretch and wiggle (within 1e-12, λ / ρ 1e-10: whatever the engine\'s last bits) for every copy, angle and fork offered; every view of rungs 13–19 from them = the chain\'s, and read back (depth, zoom, Julia side)' + (badH.length ? ': ' + badH.slice(0, 12).join(' ') : ''));
    ok(M.copyHome({ k: 1, n: 3 }) === null && M.tuneHome({ k: 3, n: 7 }, { k: 1, n: 2 }) === null && M.tipHome({ k: 3, n: 7 }, { k: 1, n: 3 }) === null && M.forkHome({ k: 3, n: 7 }, { k: 1, n: 5 }) === null && M.wiggleView({ k: 3, n: 7 }, { k: 1, n: 2 }, 4, 'mandel') === null && M.turnView({ k: 3, n: 7 }, { k: 1, n: 2 }, 3, 'mandel') === null,
      'the homes refuse a copy, angle or fork not offered; turnView / wiggleView a depth or zoom past the last');
    // Opening a rung works nothing out on the page's thread: a fresh mandel.js's viewFor for md 13–19 leaves every entry unasked.
    {
      const fctx = { setTimeout }; vm.createContext(fctx); vm.runInContext(msrc, fctx);
      const F = fctx.OpenMathMandel, c9 = { k: 1, n: 9 }, f4 = { k: 1, n: 4 }, views = [];
      const t0 = Date.now();
      for (let md = 13; md <= 19; md++) views.push(F.viewFor(`?md=${md}&mc=1.9&mt=1.4`));
      const ms = Date.now() - t0, none = [13, 14, 15, 16, 17, 18, 19].every((md) => !F.nearReady(md, c9, md === 13 ? F.TUNE_START : md === 14 ? { k: 1, n: 4 } : f4));
      const want = [M.tuneView(c9, M.TUNE_START), M.tipView(c9, { k: 1, n: 4 }), M.forkView(c9, f4), M.armsView(c9, f4), M.juliaArmsView(c9, f4), M.turnView(c9, f4, 0, 'mandel'), M.wiggleView(c9, f4, 0, 'mandel')];
      ok(none && views.every((v, i) => JSON.stringify(v) === JSON.stringify(want[i])) && ms < 1000, `viewFor(?md=13…19&mc=1.9&mt=1.4) in a fresh mandel.js reads the homes: the same views, no rung worked out (${ms} ms in node; the chain took 0.14–0.53 s each)`);
    }
    // Slim = full, field by field: a fresh worker per rung, its reply filed into a fresh page.
    ok(Object.keys(M.NEAR_RUNGS).join() === '13,14,15,16,17,18,19' && M.NEAR_RUNGS[16].join() === 'arms,bigArms' && M.NEAR_RUNGS[17].join() === 'julia,arms', 'NEAR_RUNGS names rungs 13–19 and the entries each panel reads (16: its fork and the big set\'s junction; 17: the Julia set\'s arms and rung 16\'s)');
    const FN46 = { tune: (P, c, t) => P.copyTuning(c, t), tip: (P, c, t) => P.tipTuning(c, t), fork: (P, c, t) => P.forkTuning(c, t), arms: (P, c, t) => P.forkArms(c, t), bigArms: (P, c, t) => P.bigArms(t), julia: (P, c, t) => P.juliaArms(c, t), turn: (P, c, t) => P.turnStretch(c, t), wiggle: (P, c, t) => P.wiggle(c, t) };
    const cc = { k: 3, n: 7 }, ff = { k: 1, n: 3 }, tOf = (md) => md === 13 ? { k: 2, n: 7 } : md === 14 ? { k: 1, n: 6 } : ff;
    for (let md = 13; md <= 19; md++) {
      const wpost = [], wctx = { setTimeout, structuredClone };
      wctx.self = wctx; wctx.postMessage = (m, tr) => wpost.push([structuredClone(m), tr]);
      wctx.importScripts = (u) => { if (u !== '/mandel.js') throw new Error('worker loads ' + u); vm.runInContext(msrc, wctx); };
      vm.createContext(wctx); vm.runInContext(wsrc, wctx);
      const t = tOf(md);
      wctx.onmessage({ data: { near: md, c: cc, t } });
      const [got, tr] = wpost[0], pctx = { setTimeout }; vm.createContext(pctx); vm.runInContext(msrc, pctx);
      const P = pctx.OpenMathMandel, before = P.nearReady(md, cc, t), N = got.N;
      const shape = got.near === md && N && N.slim && N.near === md && N.names.join() === M.NEAR_RUNGS[md].join() && N.pack.ops instanceof Int32Array && N.pack.nums instanceof Float64Array && N.pack.fns.length === 0 && Array.isArray(tr) && tr.length === 2;
      P.nearPut(N);
      const diffs = M.NEAR_RUNGS[md].map((n) => [n, sameDeep(FN46[n](M, cc, t), FN46[n](P, cc, t))]).filter((x) => x[1]);
      ok(!before && shape && P.nearReady(md, cc, t) && FN46[M.NEAR_RUNGS[md][0]](P, cc, t) === N.caches[M.NEAR_RUNGS[md][0]] && diffs.length === 0,
        `md=${md}: the worker posts { near, c, t, N } (${N && N.names.join(' ')}, no closure, two buffers transferred), each read back = the full numbers, field by field` + (diffs.length ? ' — ' + diffs.map((x) => x[0] + x[1]).join('; ') : ''));
    }
    // nearAsk with a Worker: posts { near, c, t } to /both-worker.js, files the reply, then() once; asked again, not posted again.
    {
      const wctx = { setTimeout, structuredClone }; wctx.self = wctx; wctx.importScripts = () => vm.runInContext(msrc, wctx); vm.createContext(wctx); vm.runInContext(wsrc, wctx);
      const sent = [], ctx9 = { setTimeout, structuredClone }; ctx9.self = ctx9;
      ctx9.Worker = function (url) { const me = this; this.postMessage = (m) => { sent.push([url, m]); wctx.postMessage = (r) => me.onmessage({ data: structuredClone(r) }); wctx.onmessage({ data: structuredClone(m) }); }; };
      vm.createContext(ctx9); vm.runInContext(msrc, ctx9);
      const M9 = ctx9.OpenMathMandel; let n9 = 0; const cb = () => n9++;
      M9.nearAsk(17, cc, ff, cb); M9.nearAsk(17, cc, ff, cb);
      ok(sent.length === 1 && sent[0][0] === '/both-worker.js' && sent[0][1].near === 17 && sent[0][1].t.n === 3 && M9.nearReady(17, cc, ff) && M9.forkArms(cc, ff) && n9 === 1,
        'nearAsk(17) posts { near, c, t } to /both-worker.js once, files the Julia set\'s arms and rung 16\'s from the reply, then() once');
      M9.nearAsk(13, cc, { k: 1, n: 4 }, cb); M9.nearAsk(20, cc, ff, cb); M9.nearAsk(15, { k: 1, n: 3 }, ff, cb);
      ok(sent.length === 1, 'nearAsk refuses an angle not offered (1/4 is no rung 13 angle), a rung outside 13–19 and a copy not offered: nothing posted');
    }
    // No silent stall: with no Worker, or a worker that fails, nearAsk works the rung out on this thread (the full objects).
    for (const kind of ['none', 'fails']) {
      const ctx10 = { setTimeout, console: { warn: () => {} } }; ctx10.self = ctx10;
      if (kind === 'fails') ctx10.Worker = function () { const me = this; this.postMessage = () => setTimeout(() => me.onerror({ message: 'test' }), 5); };
      vm.createContext(ctx10); vm.runInContext(msrc, ctx10);
      const M10 = ctx10.OpenMathMandel;
      asyncChecks.push(new Promise((res) => {
        let n10 = 0;
        M10.nearAsk(19, cc, ff, () => {
          n10++;
          ok(n10 === 1 && M10.nearReady(19, cc, ff) && sameDeep(M.wiggle(cc, ff), M10.wiggle(cc, ff)) === null,
            `nearAsk(19) with ${kind === 'none' ? 'no Worker' : 'a worker that fails'} works rung 19 out on this thread: the same numbers, then() once`);
          res();
        });
      }));
    }
    // The page reads rungs 13–19 only once the worker answered; views, paints and picks read the homes.
    // a function's own source (a one-line function: its line alone)
    const fsrc = (name) => { const i = msrc.indexOf('function ' + name + '('), l = msrc.slice(i, msrc.indexOf('\n', i)); return /\}\s*$/.test(l) ? l : msrc.slice(i, msrc.indexOf('\n  }', i)); };
    const CHAINF = /\b(copyTuning|tipTuning|forkTuning|forkArms|bigArms|juliaArms|turnStretch|wiggle|pairing)\(/;
    const homeFns = ['tuneView', 'tipView', 'forkView', 'armsView', 'juliaArmsView', 'juliaArmsOpen', 'turnView', 'turnDepth', 'turnOpen', 'wiggleView', 'wiggleStep'];
    const chainy = homeFns.filter((nm) => CHAINF.test(fsrc(nm)));
    ok(chainy.length === 0, 'rungs 13–19\'s views and read-backs (' + homeFns.length + ' functions) read the homes, never the chain' + (chainy.length ? ': ' + chainy.join(',') : ''));
    const li = msrc.indexOf('    function ladderState() {'), ls = msrc.slice(li, msrc.indexOf('\n    }\n', li));
    const want = { 13: ['ok13 = nearHere(13, cm, tm), X = ok13 ? copyTuning(cm, tm) : null'], 14: ['ok14 = nearHere(14, cm14, tm14), X14 = ok14 ? tipTuning(cm14, tm14) : null'], 15: ['ok15 = nearHere(15, cm15, fm15), X15 = ok15 ? forkTuning(cm15, fm15) : null'],
      16: ['ok16 = nearHere(16, cm16, fm16), A16 = ok16 ? forkArms(cm16, fm16) : null, G16 = ok16 ? bigArms(fm16) : null'], 17: ['ok17 = nearHere(17, cm17, fm17), J17 = ok17 ? juliaArms(cm17, fm17) : null, A17 = ok17 ? forkArms(cm17, fm17) : null'],
      18: ['ok18 = nearHere(18, cm18, fm18), S18 = ok18 ? turnStretch(cm18, fm18) : null'], 19: ['ok19 = nearHere(19, cm19, fm19), W19 = ok19 ? wiggle(cm19, fm19) : null'] };
    const missL = Object.keys(want).filter((md) => want[md].some((s) => ls.indexOf(s) < 0) || ls.indexOf(`pending: !ok${md}`) < 0);
    const chainCalls = (ls.match(/\b(copyTuning|tipTuning|forkTuning|forkArms|bigArms|juliaArms|turnStretch|wiggle)\(/g) || []).length;
    ok(missL.length === 0 && chainCalls === 9 && /function nearHere\(m, c, t\) \{ var ok = nearReady\(m, c, t\); if \(!ok\) nearAsk\(m, c, t, chainLanded\); return ok; \}/.test(msrc) && /function chainLanded\(\) \{ if \(md >= 13 && md <= 39\) ladderChanged\(\); \}/.test(msrc),
      'rungs 13–19 read their entries only once nearReady, else ask the worker (nearAsk) and say pending; the 9 chain reads in the ladder state are each behind it' + (missL.length ? ': ' + missL.join(',') : ''));
    const hs = (g) => { const i = msrc.indexOf('      ' + g + ': function'); return i > 0 ? msrc.slice(i, msrc.indexOf('\n      },', i)) : ''; };
    const guesses = ['tuneGuess', 'tipGuess', 'forkGuess', 'armsGuess', 'twinGuess', 'turnGuess', 'wiggleGuess'], picks = ['copyPick', 'tunePick', 'tipCopyPick', 'tipPick', 'forkCopyPick', 'forkPick', 'armsCopyPick', 'armsForkPick', 'twinCopyPick', 'twinForkPick', 'twinSide', 'turnCopyPick', 'turnForkPick', 'turnSide', 'turnDepthPick', 'wiggleCopyPick', 'wiggleForkPick', 'wiggleSide', 'wiggleZoom'];
    const badG = guesses.filter((g) => !/nearReady\(1[3-9], copyNow\(\), (tunedNow|tipNow|forkNow)\(\)\) && /.test(hs(g))), badP = picks.filter((p) => !hs(p) || CHAINF.test(hs(p)));
    ok(badG.length === 0 && badP.length === 0, `no guess on rungs 13–19 while the entry is out; their ${picks.length} picks fly from the homes (no chain on a click)` + (badG.length || badP.length ? ': ' + badG.concat(badP).join(',') : ''));
    const tl = msrc.slice(msrc.indexOf('    function turnLam(v) {'), msrc.indexOf('    function paintKey()'));
    ok(!CHAINF.test(tl) && /forkHome\(copyNow\(\), forkNow\(\)\)/.test(tl), 'rungs 18 / 19 paint through λ and ρ from NEAR_HOME: no turnStretch or wiggle on a paint');
    const page = readPage();
    const W46 = [['Copy', 'mcs', 'copies', 'mcg.hidden=mcr.hidden=mcbr.hidden=true;', 'mci'], ['Tip', 'mkS', 'tips', 'mkg.hidden=mkr.hidden=mkbr.hidden=true;', 'mki'], ['Fork', 'mfks', 'forks', 'mfkg.hidden=mfkr.hidden=mfkbr.hidden=true;', 'mfki'],
      ['Arm', 'mams', 'arms', 'mamg.hidden=mamr.hidden=true;', 'mami'], ['Twin', 'mtws', 'twins', 'mtwg.hidden=mtwr.hidden=true;', 'mtwi'], ['Turn', 'mtns', 'turns', 'mtng.hidden=mtnr.hidden=true;', 'mtni'], ['Wig', 'mwgs', 'wiggles', 'mwgg.hidden=mwgzb.hidden=mwgr.hidden=true;', 'mwgi']];
    const missW = W46.filter(([nm, say, fn, hide, intro]) => {
      const sk = `<div class="skwait" id="m${nm}Wait" aria-busy="true" hidden><span class="skl"></span><span class="skl"></span><span class="skl half"></span><div class="rtools">${'<span class="skb"></span>'.repeat(4)}</div></div>\n<p class="big" id="m${nm}Say"`;
      const i = page.indexOf('function ' + fn + '(L){'), body = page.slice(i, page.indexOf('\nfunction ', i + 1));
      return i < 0 || page.indexOf(sk) < 0 || body.indexOf(`$('m${nm}Wait').hidden=!K.pending;${say}.hidden=!!K.pending;if(K.pending){${hide}put(${intro},'','');return;}`) < 0;
    });
    ok(missW.length === 0, 'rungs 13–19 each show a skeleton (rung 20\'s markup) while the worker works them out, the Say line and guesses hidden' + (missW.length ? ': ' + missW.map((x) => x[0]).join(',') : ''));
    ok(/if \(d\.near !== undefined\) \{ M\.nearWork\(d\.near, c, d\.t\); var N = M\.nearSlim\(d\.near, c, d\.t\); self\.postMessage\(\{ near: d\.near, c: c, t: d\.t, N: N \}, M\.chainTransfer\(N\)\); \}/.test(wsrc) && /if \(d\.near\) nearPut\(d\.N\);/.test(msrc),
      'both-worker.js answers { near, c, t } with nearSlim (buffers transferred); the page files it with nearPut');
  }
  // --- Step 47: rungs 10 and 12 off the main thread (their heads at once, their traced rays from the worker) ---
  {
    const vm = require('vm'), msrc = fs.readFileSync(path.join(__dirname, 'mandel.js'), 'utf8'), wsrc = fs.readFileSync(path.join(__dirname, 'both-worker.js'), 'utf8');
    const page = readPage();
    const sameDeep = (a, b, seen = new Map(), p = '') => {
      if (typeof a === 'function') return typeof b === 'function' ? null : p + ' (function lost)';
      if (a === null || typeof a !== 'object') return Object.is(a, b) ? null : `${p}: ${a} vs ${b}`;
      if (b === null || typeof b !== 'object' || Array.isArray(a) !== Array.isArray(b)) return p + ' (shape)';
      if (seen.has(a)) return seen.get(a) === b ? null : p + ' (sharing lost)';
      seen.set(a, b);
      const ka = Object.keys(a), kb = Object.keys(b);
      if (ka.length !== kb.length || ka.some((k, i) => k !== kb[i])) return p + ' (keys)';
      for (const k of ka) { const d = sameDeep(a[k], b[k], seen, p + '.' + k); if (d) return d; }
      return null;
    };
    const fresh = (extra) => { const c = Object.assign({ setTimeout, structuredClone }, extra || {}); c.self = c; vm.createContext(c); vm.runInContext(msrc, c); return c; };
    const gcd = (a, b) => b ? gcd(b, a % b) : a, ANGLES = [];
    for (const n of [3, 5, 7, 9, 11, 15]) for (let k = 1; k < n; k++) if (gcd(k, n) === 1) ANGLES.push({ k, n });
    // The view before step 47, worked from the full objects (bulbWake, landing): the heads must give the same.
    const oldWakeView = (m) => { const W = M.bulbWake(m), N = W.nucleus, r = W.size, P = [W.root, [N[0] - r, N[1] - r], [N[0] + r, N[1] + r], W.junction];
      const xs = P.map((p) => p[0]), ys = P.map((p) => p[1]), e = 1.4 * Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) / 2;
      return M.normalize({ x: (Math.min(...xs) + Math.max(...xs)) / 2, y: (Math.min(...ys) + Math.max(...ys)) / 2, z: Number((1.3 / e).toPrecision(3)) }); };
    // 1. Rung 10: wakeHead = bulbWake field by field (all but the rays and the outline), in a fresh mandel.js that traced nothing.
    {
      const F = fresh().OpenMathMandel, bad = [];
      M.WAKE_LIST.forEach((m) => {
        const H = F.wakeHead(m), W = M.bulbWake(m), keys = Object.keys(W).filter((k) => k !== 'rays' && k !== 'outline');
        if (Object.keys(H).join() !== keys.join() || keys.some((k) => sameDeep(W[k], H[k]) !== null)) bad.push(m.p + '/' + m.q + ' head');
        if (JSON.stringify(F.wakeView(m)) !== JSON.stringify(oldWakeView(m))) bad.push(m.p + '/' + m.q + ' view');
        if (F.wakeReady(10, m)) bad.push(m.p + '/' + m.q + ' traced');
      });
      ok(bad.length === 0 && M.WAKE_LIST.length === 4, `wakeHead = bulbWake field by field and wakeView = the view from bulbWake for all ${M.WAKE_LIST.length} bulbs, with no ray traced` + (bad.length ? ': ' + bad.join(' ') : ''));
    }
    // 2. Rung 12: PAIR_HOME = landing for every angle pairStep reaches; pairHead = pairing field by field; pairView = landView.
    {
      const F = fresh().OpenMathMandel, bad = [], keys = Object.keys(M.PAIR_HOME);
      ok(keys.length === 36 && ANGLES.every((m) => M.pairState(m) && (m.k + '.' + m.n) in M.PAIR_HOME) && keys.every((k) => { const [a, b] = k.split('.').map(Number); return !!M.pairState({ k: a, n: b }); }),
        'PAIR_HOME holds every rung 12 angle (odd bottoms 3–15, tops in lowest terms: 36) and nothing else');
      const nr = (a, b, s) => Math.abs(a - b) <= 1e-12 * Math.max(s, 1e-300);
      ANGLES.forEach((m) => {
        const k = m.k + '.' + m.n, h = M.PAIR_HOME[k], L = M.landing(m), P = M.pairing(m), H = F.pairHead(m);
        if (!h || !L || L.kind !== 'root') { bad.push(k + ' none'); return; }
        if (!nr(h[0], L.point[0], L.size) || !nr(h[1], L.point[1], L.size) || !nr(h[2], L.nucleus[0], L.size) || !nr(h[3], L.nucleus[1], L.size) || !nr(h[4], L.size, L.size) || h[5] !== L.loop || h[6] !== L.parent) bad.push(k + ' home');
        const hk = Object.keys(H), pk = Object.keys(P).filter((x) => x !== 'ray2' && x !== 'rays' && x !== 'outline');
        if (hk.join() !== pk.join()) bad.push(k + ' keys');
        pk.filter((x) => x !== 'L' && x !== 'root').forEach((x) => { if (sameDeep(P[x], H[x]) !== null) bad.push(k + ' ' + x); });
        if (H.root !== H.L.point || !nr(H.root[0], P.root[0], L.size) || !nr(H.root[1], P.root[1], L.size)) bad.push(k + ' root');
        ['k', 'n', 'kind', 'loop', 'parent', 'copy'].forEach((x) => { if (H.L[x] !== L[x]) bad.push(k + ' L.' + x); });
        const a = F.pairView(m), b = M.landView(m);
        if (!a || !b || !nr(a.x, b.x, 1) || !nr(a.y, b.y, 1) || a.z !== b.z || !!a.j !== !!b.j) bad.push(k + ' view');
        if (F.wakeReady(12, m)) bad.push(k + ' traced');
      });
      ok(bad.length === 0, 'PAIR_HOME = landing (within 1e-12 of the size; loop and parent exact), pairHead = pairing field by field, pairView = landView, for all 36 angles, with no ray traced' + (bad.length ? ': ' + bad.slice(0, 12).join(' ') : ''));
      ok(F.pairHead({ k: 1, n: 6 }) === null && F.pairHead({ k: 2, n: 6 }) === null && F.wakeHead({ p: 1, q: 1 }) === null && F.pairView({ k: 3, n: 9 }) === null, 'the heads refuse an angle or bulb not offered (even bottom, not in lowest terms)');
    }
    // 3. Panels read only the head: every field of W (rung 10) and P (rung 12) the panel touches is in the head.
    {
      const body = (fn) => { const i = page.indexOf('function ' + fn + '(L){'); return i < 0 ? '' : page.slice(i, page.indexOf('\nfunction ', i + 1)); };
      const used = (src, v) => [...new Set([...src.matchAll(new RegExp('\\b' + v + '\\.(\\w+)', 'g'))].map((x) => x[1]))];
      const wH = Object.keys(M.wakeHead(M.WAKE_START)), pH = Object.keys(M.pairHead(M.PAIR_START)), lH = Object.keys(M.pairHead(M.PAIR_START).L);
      const w = used(body('wakes'), 'W'), p = used(body('pairs'), 'P'), pl = used(body('pairs'), 'P\\.L');
      const missing = w.filter((k) => wH.indexOf(k) < 0).map((k) => 'W.' + k).concat(p.filter((k) => pH.indexOf(k) < 0).map((k) => 'P.' + k), pl.filter((k) => lH.indexOf(k) < 0).map((k) => 'P.L.' + k));
      ok(w.length >= 5 && p.length >= 8 && missing.length === 0, `rungs 10 and 12's panels read only the heads (${w.length} fields of W, ${p.length} of P): identical before and after the worker answers` + (missing.length ? ': ' + missing.join(',') : ''));
    }
    // 4. Opening rungs 10 and 12 traces nothing on the page's thread.
    {
      const F = fresh().OpenMathMandel, t0 = Date.now();
      const v10 = F.viewFor('?md=10'), v12 = F.viewFor('?md=12'), v10b = F.viewFor('?md=10&mw=2.5'), v12b = F.viewFor('?md=12&mp=1.15'), ms = Date.now() - t0;
      ok(!F.wakeReady(10, M.WAKE_START) && !F.wakeReady(12, M.PAIR_START) && !F.wakeReady(10, { p: 2, q: 5 }) && !F.wakeReady(12, { k: 1, n: 15 }) && ms < 60 &&
        JSON.stringify(v10) === JSON.stringify(M.parseState('')) && JSON.stringify(v12) === JSON.stringify(M.parseState('')) && JSON.stringify(v10b) === JSON.stringify(oldWakeView({ p: 2, q: 5 })) && JSON.stringify(v12b) === JSON.stringify(M.landView({ k: 1, n: 15 })),
        `viewFor(?md=10 / ?md=12: the whole set; with mw / mp: the bulb's wake, the angle's root) in a fresh mandel.js: the same views, no ray traced (${ms} ms in node; bulbWake / pairing took ~140 ms each)`);
    }
    // 5. Slim = full, field by field: the worker's reply filed into a fresh page.
    for (const [md, m, full] of [[10, { p: 1, q: 3 }, (P, m) => P.bulbWake(m)], [10, { p: 2, q: 5 }, (P, m) => P.bulbWake(m)], [12, { k: 1, n: 7 }, (P, m) => P.pairing(m)], [12, { k: 3, n: 7 }, (P, m) => P.pairing(m)]]) {
      const wpost = [], wctx = { setTimeout, structuredClone };
      wctx.self = wctx; wctx.postMessage = (x, tr) => wpost.push([structuredClone(x), tr]);
      wctx.importScripts = (u) => { if (u !== '/mandel.js') throw new Error('worker loads ' + u); vm.runInContext(msrc, wctx); };
      vm.createContext(wctx); vm.runInContext(wsrc, wctx);
      wctx.onmessage({ data: { wake: md, m } });
      const [got, tr] = wpost[0], P = fresh().OpenMathMandel, before = P.wakeReady(md, m), W = got.W;
      const shape = got.wake === md && W && W.slim && W.wake === md && W.pack.ops instanceof Int32Array && W.pack.nums instanceof Float64Array && W.pack.fns.length === 0 && Array.isArray(tr) && tr.length === 2;
      P.wakePut(W);
      const d = sameDeep(full(M, m), full(P, m)), dl = md === 12 ? sameDeep(M.landing(m), P.landing(m)) : null;
      ok(!before && shape && P.wakeReady(md, m) && full(P, m) === W.caches.e && d === null && dl === null && (md !== 12 || P.landing(m) === P.pairing(m).L),
        `md=${md} ${JSON.stringify(m)}: the worker posts { wake, m, W } (no closure, two buffers transferred), read back = ${md === 10 ? 'bulbWake' : 'pairing (and its landing)'} field by field` + (d || dl ? ' — ' + (d || dl) : ''));
    }
    // 6. wakeAsk with a Worker: posts { wake, m } once, files the reply, then() once; refuses what is not offered.
    {
      const wctx = { setTimeout, structuredClone }; wctx.self = wctx; wctx.importScripts = () => vm.runInContext(msrc, wctx); vm.createContext(wctx); vm.runInContext(wsrc, wctx);
      const sent = [], F = fresh({ Worker: function (url) { const me = this; this.postMessage = (x) => { sent.push([url, x]); wctx.postMessage = (r) => me.onmessage({ data: structuredClone(r) }); wctx.onmessage({ data: structuredClone(x) }); }; } }).OpenMathMandel;
      let n = 0; const cb = () => n++;
      F.wakeAsk(12, { k: 1, n: 7 }, cb); F.wakeAsk(12, { k: 1, n: 7 }, cb);
      ok(sent.length === 1 && sent[0][0] === '/both-worker.js' && sent[0][1].wake === 12 && sent[0][1].m.n === 7 && F.wakeReady(12, { k: 1, n: 7 }) && n === 1 && sameDeep(M.pairing({ k: 1, n: 7 }), F.pairing({ k: 1, n: 7 })) === null,
        'wakeAsk(12) posts { wake, m } to /both-worker.js once, files pairing from the reply, then() once');
      F.wakeAsk(13, { k: 1, n: 7 }, cb); F.wakeAsk(12, { k: 1, n: 6 }, cb); F.wakeAsk(10, { p: 1, q: 1 }, cb); F.wakeAsk(11, { k: 1, n: 7 }, cb);
      ok(sent.length === 1 && n === 1, 'wakeAsk refuses a rung not in WAKE_RUNGS (8–12), an even bottom on rung 12 and a bulb not offered, and asks nothing already filed (rung 11\'s 1/7, filed with rung 12\'s reply): nothing posted');
    }
    // 7. No silent stall: with no Worker, or a worker that fails, wakeAsk traces the rays on this thread.
    for (const kind of ['none', 'fails']) {
      const extra = { console: { warn: () => {} } };
      if (kind === 'fails') extra.Worker = function () { const me = this; this.postMessage = () => setTimeout(() => me.onerror({ message: 'test' }), 5); };
      const F = fresh(extra).OpenMathMandel;
      asyncChecks.push(new Promise((res) => {
        let n = 0;
        F.wakeAsk(10, { p: 1, q: 3 }, () => {
          n++;
          ok(n === 1 && F.wakeReady(10, { p: 1, q: 3 }) && sameDeep(M.bulbWake({ p: 1, q: 3 }), F.bulbWake({ p: 1, q: 3 })) === null,
            `wakeAsk(10) with ${kind === 'none' ? 'no Worker' : 'a worker that fails'} traces rung 10's rays on this thread: the same numbers, then() once`);
          res();
        });
      }));
    }
    // 8. Page wiring: the ladder state reads the full objects only once the worker answered; picks, guesses and paints of the
    // pending state read the heads; the worker and the page each name the new message kind.
    {
      const li = msrc.indexOf('    function ladderState() {'), ls = msrc.slice(li, msrc.indexOf('\n    }\n', li));
      const hs = (g) => { const i = msrc.indexOf('      ' + g + ': function'); return i > 0 ? msrc.slice(i, msrc.indexOf('\n      },', i)) : ''; };
      const TRACE = /\b(bulbWake|pairing|landing|traceParamRay)\(/;
      const fsrc = (name) => { const i = msrc.indexOf('function ' + name + '('); return msrc.slice(i, msrc.indexOf('\n  }', i)); };
      const lines = ['ok10 = wakeHere(10, wm), WB = ok10 ? bulbWake(wm) : wakeHead(wm)', 'pending: !ok10', 'ok12 = wakeHere(12, pm), PA = ok12 ? pairing(pm) : pairHead(pm)', 'pending: !ok12'];
      const missL = lines.filter((x) => ls.indexOf(x) < 0), calls = (ls.match(/\b(bulbWake|pairing)\(/g) || []).length;
      const badP = ['wakePick', 'wakeGuess', 'pairPick', 'pairGuess'].filter((g) => !hs(g) || TRACE.test(hs(g)));
      const badV = ['wakeHead', 'wakeView', 'pairHead', 'landViewOf'].filter((nm) => TRACE.test(fsrc(nm).replace('return pairing(m);', '')));
      ok(missL.length === 0 && calls === 2 && badP.length === 0 && badV.length === 0 && /function pairView\(m\) \{ var H = pairHead\(m\); return H \? landViewOf\(H\.L\) : null; \}/.test(msrc) &&
        /function wakeLanded\(\) \{ if \(md >= 8 && md <= 12\) ladderChanged\(\); \}/.test(msrc) && /function wakeHere\(m, b\) \{ var ok = wakeReady\(m, b\); if \(!ok\) wakeAsk\(m, b, wakeLanded\); return ok; \}/.test(msrc),
        'rungs 10 and 12 read bulbWake / pairing only once wakeReady, else ask the worker and say pending; picks, guesses and views read the heads (only an angle not in PAIR_HOME falls back to pairing)' + (missL.concat(badP, badV).length ? ': ' + missL.concat(badP, badV).join(' | ') : ''));
      const o10 = msrc.slice(msrc.indexOf('        var WK = L.wake, W10 = WK.W;'), msrc.indexOf('      } else if (md === 11) {')), o12 = msrc.slice(msrc.indexOf('        var PK = L.pair, P12 = PK.P;'), msrc.indexOf('      } else if (md === 13) {'));
      ok(/if \(!WK\.j && WK\.pending\) \{/.test(o10) && o10.indexOf('W10.rays') > o10.indexOf('} else if (!WK.j) {') && o10.indexOf('W10.outline') > o10.indexOf('} else if (!WK.j) {') && /if \(PK\.guess && !PK\.pending\) \{/.test(o12) && /var shown12 = PK\.pending \? \[\] :/.test(o12),
        'the paints of rungs 10 and 12 draw the root alone while pending, the rays and the wake only once they landed');
      ok(/if \(d\.wake !== undefined\) \{ M\.wakeWork\(d\.wake, d\.m\); var W = M\.wakeSlim\(d\.wake, d\.m\); self\.postMessage\(\{ wake: d\.wake, m: d\.m, W: W \}, M\.chainTransfer\(W\)\); \}/.test(wsrc) && /if \(d\.wake\) wakePut\(d\.W\); else if \(d\.near\) nearPut\(d\.N\);/.test(msrc),
        'both-worker.js answers { wake, m } with wakeSlim (buffers transferred); the page files it with wakePut');
    }
  }
  // --- Step 50: opening any rung under 50 ms on a 4× slower CPU (boots after the first paint, the page below the explorer out of the first layout) ---
  {
    const vm = require('vm'), page = readPage(), msrc = fs.readFileSync(path.join(__dirname, 'mandel.js'), 'utf8');
    const lsrc = fs.readFileSync(path.join(__dirname, 'scripts', 'ladder-longtasks.mjs'), 'utf8');
    // 1. M.group = Math.round(n).toLocaleString('en') to the character (no Intl at boot), edges and 20,000 random numbers.
    {
      const vals = [0, -0, 0.4, -0.4, 0.5, -0.5, 1.5, -1.5, 2.5, 9.5, 999, 999.5, 1000, -1000, 1234.5, 99999, 100000, 1e6, -1e6, 123456789.49, 2 ** 53, -(2 ** 53), 1e20, 1e21, -1e21, 1e22, Infinity, -Infinity, NaN, 163840];
      let seed = 50; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      for (let i = 0; i < 20000; i++) vals.push(Math.floor(rnd() * 10 ** (1 + rnd() * 21)) * (rnd() < 0.2 ? -1 : 1) + (rnd() < 0.3 ? rnd() : 0));
      const bad = vals.filter((v) => M.group(v) !== Math.round(v).toLocaleString('en'));
      ok(bad.length === 0, 'M.group = Math.round(n).toLocaleString(\'en\') on ' + vals.length + ' numbers (−0, halves, 2^53, 1e21+, ±∞, NaN)' + (bad.length ? ': ' + bad.slice(0, 5).map((v) => v + ' → ' + M.group(v) + ' vs ' + Math.round(v).toLocaleString('en')) : ''));
      ok(!/toLocaleString/.test(page) && (page.match(/OpenMathMandel\.group\(/g) || []).length === 7 && /\(z<10\?z\.toFixed\(z<1\?2:1\)\.replace\(\/\\\.0\$\/,''\):M\.group\(z\)\)/.test(page),
        'the page formats every count and zoom with M.group (7 places, and the zoom readout\'s fmt); toLocaleString is gone from the page');
      // The zoom readout's fmt, run from the page's own source, = the old formula field by field.
      const fsrc = /function fmt\(z\)\{[^\n]*\}/.exec(page)[0], fmt = vm.runInNewContext('(' + fsrc + ')', { M });
      const old = (z) => z < 1e4 ? (z < 10 ? z.toFixed(z < 1 ? 2 : 1).replace(/\.0$/, '') : Math.round(z).toLocaleString('en')) : z.toExponential(1).replace('e+', 'e');
      const zs = [0.5, 1, 2.5, 9.99, 10, 10.5, 99.5, 1000, 1234.56, 9999.4, 9999.6, 1e4, 1.5e7, 3e13];
      ok(zs.every((z) => fmt(z) === old(z)), 'the zoom readout reads the same as before at ' + zs.length + ' zooms: ' + zs.map(fmt).join(' '));
    }
    // 2. M.afterPaint: fn runs in a timer queued from the next frame's rAF (not in the boot task, not inside the frame);
    //    order kept; a hidden tab (no frames) and a runtime with no rAF fall back to a timer.
    {
      const run = (doc, withRaf) => {
        const q = [], frames = [], log = [], ctx = { setTimeout: (f) => q.push(f), structuredClone };
        if (withRaf) ctx.requestAnimationFrame = (f) => frames.push(f);
        if (doc) ctx.document = doc;
        ctx.self = ctx; vm.createContext(ctx); vm.runInContext(msrc, ctx);
        const A = ctx.OpenMathMandel;
        A.afterPaint(() => log.push('a')); A.afterPaint(() => log.push('b'));
        const r = { sync: log.join(''), framesAsked: frames.length, timersBefore: q.length };
        frames.splice(0).forEach((f) => f()); r.inFrame = log.join(''); r.timersAfterFrame = q.length;
        q.splice(0).forEach((f) => f()); r.after = log.join('');
        return r;
      };
      const v = run({ hidden: false }, true), h = run({ hidden: true }, true), n = run(null, false);
      ok(v.sync === '' && v.framesAsked === 2 && v.timersBefore === 0 && v.inFrame === '' && v.timersAfterFrame === 2 && v.after === 'ab',
        'afterPaint: nothing runs in the calling task or inside the frame; each fn runs in a timer queued by the frame, in order: ' + JSON.stringify(v));
      ok(h.framesAsked === 0 && h.timersBefore === 2 && h.after === 'ab' && n.framesAsked === 0 && n.after === 'ab',
        'afterPaint falls back to a timer in a hidden tab (no frames come) and with no requestAnimationFrame: ' + JSON.stringify([h, n]));
    }
    // 3. Page wiring: the head gate, its CSS, both boots after the first paint, the order the gates lift, the 4 s fallback.
    {
      const head = page.slice(0, page.indexOf('<body')), gate = /<script>(\/\*[^]*?\*\/document\.documentElement\.classList\.add\('boot','boot-rule'\);[^<]*)<\/script>/.exec(head);
      ok(!!gate && head.indexOf(gate[0]) < head.indexOf('<style>'), 'the head gates the page below the explorer (boot, boot-rule) before any style or body');
      const cls = new Set(), timers = [];
      vm.runInNewContext(gate[1], { document: { documentElement: { classList: { add: (...a) => a.forEach((c) => cls.add(c)), remove: (...a) => a.forEach((c) => cls.delete(c)) } } }, setTimeout: (f, ms) => timers.push([f, ms]) });
      const before = [...cls].join(); timers.forEach(([f]) => f());
      ok(before === 'boot,boot-rule' && timers.length === 1 && timers[0][1] === 4000 && cls.size === 0, 'the gate falls back: both classes lifted after 4 s even if no boot ever runs (' + before + ')');
      ok(/\n\.boot-rule main>section\.rule\{content-visibility:hidden;contain-intrinsic-size:auto 920px auto 830px\}\n\.boot main>section\.rule~\*\{content-visibility:hidden;contain-intrinsic-size:auto 920px auto 60px\}\n\.boot main>section\.rule~\.status\{contain-intrinsic-size:auto 920px auto 1290px\}/.test(page),
        'CSS: the rule exhibit and everything after it in <main> (STATUS sized 1290 px, its folded height at 390 since step 57) skip layout while gated');
      // Step 54: when boot lifts, what sits after the rule exhibit (STATUS, the text) stays content-visibility:auto, so the
      // render after the boots lays out only what is on screen (at 4× its layout was 14–26 ms inside one frame). The rule
      // exhibit itself is left out: its containment would stop its children's margins collapsing (851 → 903 px at 1440).
      ok(/\nmain>section\.rule~\*\{content-visibility:auto;contain-intrinsic-size:auto 920px auto 60px\}\nmain>section\.rule~\.status\{contain-intrinsic-size:auto 920px auto 1290px\}\n/.test(page)
        && page.indexOf('.boot main>section.rule~*{') < page.indexOf('\nmain>section.rule~*{') && !/\n(\.boot )?main>section\.rule\{content-visibility:auto/.test(page)
        && !/\nmain>section\.rule~[^{]*\{[^}]*content-visibility:(hidden|visible)/.test(page),
        'CSS: after the boots, the text after the rule exhibit (STATUS sized 1290 px) stays content-visibility:auto (laid out on screen only); the rule exhibit is not contained');
      // Step 55: the ladder panel stays uncontained. Measured at 4× on rung 32: its first layout is shaping text (~60 runs);
      // content-visibility:auto on the open rung's paragraphs and button rows only moved that shaping onto the rung's answer
      // frame (15–24 → 25–32 ms), the page's heaviest, and a warm-up task the frame after still left it 18–21 (before 15–19).
      {
        ok(!/\n[^\n{]*(#mLadder|\.ladder|\.rung|\.rtools|\.seg)[^\n{]*\{[^}]*content-visibility/.test(page) && !/\.warm\b/.test(page),
          'CSS: nothing in the ladder panel is content-visibility contained, and no warm-up class (measured: it moves the shaping onto the answer\'s frame)');
        const iL = page.indexOf('<div class="ladder" id="mLadder"'), iE = page.indexOf('</section>', iL), lad = page.slice(iL, iE);
        const rungs = lad.split('<div class="rung" id="mRung').slice(1);
        const blockInP = /<p\b[^>]*>(?:(?!<\/p>)[^])*?<(div|table|ul|ol|section|p|h\d)\b/.test(lad);
        ok(iL > 0 && /^<div class="ladder" id="mLadder" hidden>\n<div class="seg" /.test(lad) && /\n<\/div>\n<p class="hint" /.test(lad) && rungs.length === 39 && !blockInP,
          'the selectors hit: #mLadder opens with the rung strip, then the hint, then 39 rungs; no paragraph in it holds a block');
      }
      // Step 56: the ladder's text and the text below the explorer shape with kerning and ligatures off (Blink then shapes
      // word by word from its word cache: the late layout 22–25 → 10–16 ms at 4×), in the page's own font stack plus the two
      // macOS faces the browser fell back to for ℓ (Helvetica Neue) and ∈ ∝ ⌈ ⌉ (Apple Symbols), so no per-character fallback
      // search runs inside the panel's first layout (it cost 1–6 ms there).
      {
        const body = (/\nbody\{[^}]*font-family:([^;}]+)/.exec(page) || [])[1] || '?';
        const m = /\n\.ladder,main>section\.rule~\*\{font-family:([^;}]+);font-kerning:none;font-variant-ligatures:none\}\n/.exec(page);
        ok(/,sans-serif$/.test(body) && !!m && m[1] === body.replace(/,sans-serif$/, ',"Helvetica Neue","Apple Symbols",sans-serif'),
          'CSS: the ladder and the text below the explorer keep the body\'s font stack (+ Helvetica Neue, Apple Symbols before the generic) with kerning and ligatures off (' + (m ? m[1] : 'rule missing') + ')');
        ok((page.match(/font-kerning|font-variant-ligatures/g) || []).length === 2 && page.indexOf('<footer class="dawn-footer"') > page.indexOf('</main>') && !/text-rendering/.test(page),
          'CSS: kerning / ligatures are off only there (main>section.rule~* cannot reach the Dawn footer, which sits after </main>); no text-rendering switch');
        const msrc = fs.readFileSync(path.join(__dirname, 'mandel.js'), 'utf8'), lad = page.slice(page.indexOf('<div class="ladder" id="mLadder"'), page.indexOf('</main>'));
        ok(['ℓ', '∝'].every((c) => lad.includes(c)) && ['ℓ', '∈', '⌈', '⌉'].every((c) => msrc.includes(c)),
          'the characters the two added faces are for are still in the ladder\'s and the page\'s text (drop the faces when they are gone)');
      }
      const iMain = page.indexOf('<main>'), iRule = page.indexOf('<section class="explorer rule"'), iSt = page.indexOf('<div class="status" id="status">'), iEnd = page.indexOf('</main>');
      const mainBody = page.slice(iMain, iEnd), depth = (a, b) => { const t = page.slice(a, b); return (t.match(/<(section|div|p|header|nav)[ >]/g) || []).length - (t.match(/<\/(section|div|p|header|nav)>/g) || []).length; };
      ok(iMain < iRule && iRule < iSt && iSt < iEnd && depth(iMain + 6, iRule) === 0 && depth(iMain + 6, iSt) === 0 && mainBody.indexOf('<section class="explorer"') < mainBody.indexOf('<section class="explorer rule"'),
        'the gated selectors hit: the rule section and STATUS are children of <main>, after the Mandelbrot explorer');
      ok(/\n\.status\{display:inline-block;width:100%;box-sizing:border-box;max-width:100%;/.test(page), 'STATUS is an inline-block of definite width (no min/max-content pass over its 30,000 characters; its margins as before)');
      ok(/button\.lang\{[^}]*font-family:inherit;/.test(page) && /font-family:-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang HK","Noto Sans TC","Noto Sans CJK TC",sans-serif/.test(page),
        'the 繁中 button inherits the page font, which names CJK faces (no per-character font fallback search on the first layout)');
      const bootM = page.indexOf('<script>\nwindow.OpenMathMandel.afterPaint((function(){var M=window.OpenMathMandel,'), bootR = page.indexOf("<script>\nwindow.OpenMathMandel.afterPaint(function(){document.documentElement.classList.remove('boot-rule');var R=window.OpenMathRule,");
      const endR = page.indexOf('</script>', bootR), rTail = page.slice(bootR, endR);
      ok(bootM > 0 && bootR > bootM && page.indexOf('src="/mandel.js"') < bootM && !/\n\(function\(\)\{var [MR]=window\.OpenMath(Mandel|Rule)/.test(page) && page.slice(bootM, bootR).trimEnd().endsWith('},150);});}));\n</script>\n<script src="/rule.js"></script>'),
        'both boots run through afterPaint (the explorer\'s first), not during parsing');
      ok(/\nwindow\.OpenMathMandel\.afterPaint\(function\(\)\{document\.documentElement\.classList\.remove\('boot'\);\}\);\}\);\n$/.test(rTail) && rTail.indexOf("classList.remove('boot-rule')") < rTail.indexOf('R.mount('),
        'the rule boot lifts boot-rule before it mounts (its canvas is sized from a laid-out section), and lifts boot a frame after both boots');
    }
    // 4. The measure's slow-CPU option: --cpu=N anywhere, rate N set on each tab before navigation, recorded in the results.
    {
      const blk = lsrc.slice(lsrc.indexOf('const argv = '), lsrc.indexOf('const mds = '));
      const parse = (args) => { try { return vm.runInNewContext(blk + '; ({ CPU, base, out, mode, mdList, portArg })', { process: { argv: ['node', 's'].concat(args), exit: (c) => { throw new Error('exit ' + c); } }, console: { error() {} } }); } catch (e) { return e.message; } };
      const a = parse(['http://x', 'o.json', 'open', '1,2', '--cpu=4']), b = parse(['--cpu=4', 'http://x', 'o.json', 'pick', '8', '9400']), c = parse(['http://x', 'o.json', 'open', '1']), d = parse(['http://x', 'o.json', 'open', '1', '--cpu=0']);
      ok(a.CPU === 4 && a.base === 'http://x' && a.mode === 'open' && a.mdList === '1,2' && a.portArg === undefined && b.CPU === 4 && b.mode === 'pick' && b.portArg === '9400' && c.CPU === 1 && d === 'exit 2',
        'ladder-longtasks --cpu=N: parsed anywhere, the other arguments keep their places, absent = 1, below 1 refused: ' + JSON.stringify([a, b, c, d]));
      const tb = lsrc.slice(lsrc.indexOf('async function tab()'), lsrc.indexOf('return { sessionId, targetId, ev, errs };'));
      ok(/if \(CPU > 1\) await send\('Emulation\.setCPUThrottlingRate', \{ rate: CPU \}, sessionId\);/.test(tb) && lsrc.indexOf("send('Page.navigate'") > lsrc.indexOf('async function tab()') + tb.length && /const res = \{ md, url, cpu: CPU, clicks: \[\] \};/.test(lsrc) && /const res = \{ md, url, cpu: CPU, answered: ok,/.test(lsrc),
        'each tab is throttled before it navigates, and every result records its CPU rate');
      ok(/var e=performance\.now\(\)\+120;while\(performance\.now\(\)<e\);/.test(lsrc), 'the control task is still 120 ms of wall time (a busy loop on performance.now) at any rate');
    }
  }
  // --- Step 51: the first frame under 50 ms on a 4× slower CPU (the explorer's wiring in its own file, Dawn Analytics in <head>) ---
  {
    const vm = require('vm'), raw = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8'), esrc = fs.readFileSync(path.join(__dirname, 'explorer.js'), 'utf8');
    const body = explorerBody(), header = esrc.slice(0, esrc.indexOf('\n'));
    // 1. index.html loads /explorer.js once, as a classic blocking script between mandel.js and rule.js (the boots' order kept).
    const nTag = raw.split(EXPLORER_TAG).length - 1;
    ok(nTag === 1 && raw.indexOf('<script src="/mandel.js"></script>\n' + EXPLORER_TAG + '\n<script src="/rule.js"></script>') > 0,
      'index.html loads /explorer.js once, a plain <script src> (no async, defer or module) right after /mandel.js and before /rule.js (' + nTag + ' tags)');
    ok(raw.indexOf('M.mount(') < 0 && raw.indexOf('afterPaint(function(){var M=window.OpenMathMandel') < 0 && raw.indexOf('afterPaint((function(){var M=window.OpenMathMandel') < 0 && raw.length < 420000,
      'no explorer wiring is left inline in index.html (' + raw.length + ' characters, was 638,222)');
    ok(/^\/\*[^\n]*\*\/$/.test(header) && header.indexOf('*/') === header.length - 2 && body.startsWith('window.OpenMathMandel.afterPaint((function(){var M=window.OpenMathMandel,') && body.endsWith('}));\n'),
      'explorer.js = one header comment line, then the explorer boot (one afterPaint call; step 53: its function in parentheses)');
    ok(esrc.indexOf('</script') < 0 && esrc.indexOf('<!--') < 0, 'explorer.js holds nothing an inline <script> would have cut short, so the page read back inline is the page the browser runs');
    let compiles = true; try { new vm.Script(esrc, { filename: 'explorer.js' }); new vm.Script(body); } catch (e) { compiles = e.message; }
    ok(compiles === true, 'explorer.js compiles as a classic script, with and without its header: ' + compiles);
    // 2. Loading explorer.js does one thing: hands its boot to afterPaint. No DOM, no timers, no globals touched while the parser waits.
    {
      const touched = [], trap = (name) => new Proxy({}, { get: (t, k) => { touched.push(name + '.' + String(k)); return undefined; } });
      const asked = [], ctx = { document: trap('document'), setTimeout: () => touched.push('setTimeout'), requestAnimationFrame: () => touched.push('requestAnimationFrame') };
      ctx.window = { OpenMathMandel: { afterPaint: (fn) => asked.push(fn) } };
      let err = null; try { vm.runInNewContext(esrc, ctx); } catch (e) { err = e.message; }
      ok(err === null && asked.length === 1 && typeof asked[0] === 'function' && touched.length === 0, 'loading explorer.js only queues its boot with afterPaint (one call, nothing touched): ' + JSON.stringify({ err, asked: asked.length, touched }));
    }
    // 3. Page wiring across the new seam, field by field: every element explorer.js reaches for is on index.html.
    {
      const ids = new Set([...esrc.matchAll(/\$\('([A-Za-z0-9_-]+)'\)/g)].map((m) => m[1]).concat([...esrc.matchAll(/getElementById\('([A-Za-z0-9_-]+)'\)/g)].map((m) => m[1])));
      const sel = new Set([...esrc.matchAll(/querySelectorAll\('#([A-Za-z0-9_-]+)/g)].map((m) => m[1]));
      const miss = [...ids, ...sel].filter((i) => (raw.split(`id="${i}"`).length - 1) !== 1);
      ok(ids.size > 300 && sel.size > 50 && miss.length === 0, `every id explorer.js reads (${ids.size} by id, ${sel.size} in selectors) is on index.html exactly once` + (miss.length ? ': ' + miss.slice(0, 10) : ''));
    }
    // 4. Dawn Analytics at the end of <head>: DA.init's window.innerWidth read forces a layout of what is parsed so far, and
    //    here that is no body (at the end of <body> it was the whole page's first layout, inside the parser's task).
    {
      const mark = '<!-- Dawn Analytics (PostHog, anonymous, opt-out in footer/settings) -->', iA = raw.indexOf(mark), iHead = raw.indexOf('</head><body>'), iBody = iHead + 7;
      const blk = /<script>\n(\/\* Dawn Game Analytics — shared fleet module[^]*?)<\/script>/.exec(raw.slice(iA)), vp = raw.indexOf('<meta name="viewport"');
      ok(iA > 0 && raw.indexOf(mark, iA + 1) < 0 && vp < iA && iA < iHead && iHead < iBody && blk && iA + blk.index + blk[0].length < iHead && raw.slice(iBody).indexOf('Dawn Game Analytics') < 0 && raw.slice(iA + blk.index + blk[0].length, iHead).trim().length === 0,
        'Dawn Analytics (module + the page\'s call site) is the last thing in <head>, after the viewport meta, and nowhere in <body>');
      const src = blk ? blk[1] : '', mod = src.slice(0, src.indexOf('\n})();') + 6);
      ok(require('crypto').createHash('md5').update(mod).digest('hex') === '348120a031903ed5a4dd62986fd57c0a' && /\$lib_version: '1\.5\.0'/.test(mod), 'the shared module block is byte-for-byte the canonical hectorchanht/dawn-analytics browser/dawn-analytics.js (md5 348120a0…, $lib_version 1.5.0; re-sync with scripts/check-inline.mjs --write)');
      // Run it as the browser would at that point: DA is up, the session and the pageview are queued, errors are listened for.
      const ls = {}, on = [], hs = {}, sent = [], intervals = [], listen = (where) => (t, f) => { on.push(where + '.' + t); (hs[where + '.' + t] = hs[where + '.' + t] || []).push(f); };
      const w = { innerWidth: 390, localStorage: { getItem: (k) => (k in ls ? ls[k] : null), setItem: (k, v) => { ls[k] = String(v); }, removeItem: (k) => { delete ls[k]; } }, addEventListener: listen('window'), crypto: { randomUUID: () => '00000000-0000-4000-8000-000000000000' } };
      const ctx = Object.assign(w, { crypto: w.crypto, navigator: {}, fetch: (url, o) => { sent.push({ url, body: JSON.parse(o.body) }); return { catch() {} }; }, location: { pathname: '/', href: 'https://openmath.dawnstudio.app/', host: 'openmath.dawnstudio.app' }, setInterval: (f, ms) => intervals.push(ms), clearInterval() {}, Date, Math, JSON, URL, document: { documentElement: { lang: 'en' }, addEventListener: listen('document'), visibilityState: 'visible' } }); ctx.window = ctx;
      let err = null; try { vm.runInNewContext(src, ctx); } catch (e) { err = e.message; }
      const st = ctx.DA && ctx.DA._state, evs = st ? st.queue.map((q) => q.event) : [], pv = st && st.queue.find((q) => q.event === 'pageview');
      ok(err === null && st && st.inited && st.enabled && st.game === 'openmath' && evs.join() === 'session_start,pageview' && pv.properties.platform === 'mobile' && pv.properties.page === '/' && pv.properties.$ip === '0.0.0.0' && intervals.join() === '5000' &&
        ['window.error', 'window.unhandledrejection', 'window.pagehide', 'document.visibilitychange', 'document.click'].every((t) => on.includes(t)),
        'run from <head>, Dawn Analytics starts at once: session_start and pageview queued (platform from innerWidth), errors, pagehide and clicks listened for: ' + JSON.stringify({ err, evs, on }));
      // v1.5.0: leaving the page (pagehide) sends session_end at last — flushed before the module turns itself off, with the
      // standard's duration_s (a coarse bucket) — together with whatever was still queued; nothing is left behind or sent twice.
      (hs['window.pagehide'] || []).forEach((f) => f());
      const out = sent.flatMap((b) => b.body.batch.map((e) => e.event)), se = sent.length ? sent[sent.length - 1].body.batch.find((e) => e.event === 'session_end') : null;
      ok(sent.length === 1 && /\/batch\/$/.test(sent[0].url) && out.join() === 'session_start,pageview,session_end' && se && 'duration_s' in se.properties && !('duration_bucket' in se.properties) && se.properties.$ip === '0.0.0.0' && st.queue.length === 0 && st.enabled === false,
        'pagehide sends session_end (with duration_s) in the same batch as the queued session_start and pageview, then stops: ' + JSON.stringify({ urls: sent.map((b) => b.url), out, se: se && se.properties, left: st && st.queue.length }));
    }
    // 5. The 繁中 label's gate (boot-lang): set in <head> before any style, lifted in a timer queued by the first frame
    //    (so its CJK face loads in a task of its own, after the first paint); a hidden tab or no rAF: a timer; 4 s at most.
    {
      const head = raw.slice(0, raw.indexOf('</head><body>')), g = /<script>(\/\*[^*]*Step 51: the 繁中 button[^]*?\*\/\(function\(\)\{[^<]*)<\/script>/.exec(head);
      ok(!!g && head.indexOf(g[0]) < head.indexOf('<style>') && head.indexOf("classList.add('boot','boot-rule')") < head.indexOf(g[0]), 'the boot-lang gate is set in <head>, after the step-50 gate, before any style');
      const run = (hidden, withRaf) => {
        const cls = new Set(), timers = [], frames = [], log = [];
        const ctx = { document: { hidden, documentElement: { classList: { add: (c) => cls.add(c), remove: (c) => cls.delete(c), contains: (c) => cls.has(c) } } }, setTimeout: (f, ms) => timers.push([f, ms]) };
        if (withRaf) ctx.requestAnimationFrame = (f) => frames.push(f);
        vm.runInNewContext(g ? g[1] : '', ctx);
        log.push([...cls].join() + '|f' + frames.length + '|t' + timers.map((t) => t[1]).join(','));
        frames.splice(0).forEach((f) => f()); log.push([...cls].join() + '|t' + timers.map((t) => t[1]).join(','));
        timers.filter((t) => t[1] === 0).forEach((t) => t[0]()); log.push([...cls].join() || 'none');
        return log.join(' ; ');
      };
      const fb = (() => { const cls = new Set(), timers = []; vm.runInNewContext(g ? g[1] : '', { document: { hidden: false, documentElement: { classList: { add: (c) => cls.add(c), remove: (c) => cls.delete(c) } } }, setTimeout: (f, ms) => timers.push([f, ms]), requestAnimationFrame() {} }); timers.forEach((t) => t[1] === 4000 && t[0]()); return cls.size; })();
      const v = run(false, true), h = run(true, true), n = run(false, false);
      ok(v === 'boot-lang|f1|t4000 ; boot-lang|t4000,0 ; none' && h === 'boot-lang|f0|t0,4000 ; boot-lang|t0,4000 ; none' && n === 'boot-lang|f0|t0,4000 ; boot-lang|t0,4000 ; none' && fb === 0,
        'boot-lang is lifted in a timer the first frame queues (not inside the frame); a hidden tab or no rAF lifts it by timer; 4 s fallback: ' + JSON.stringify([v, h, n, fb]));
      ok(/\n\.boot-lang button\.lang\{content-visibility:hidden;contain-intrinsic-size:auto 28\.5625px auto 20px\}\n/.test(raw) && /<button class="lang" id="langBtn" type="button">繁中<\/button>/.test(raw),
        'CSS: while gated the 繁中 label skips layout, the button held at its laid-out content box (28.5625 × 20 px, so no shift when it lifts); the button and its label unchanged');
    }
  }
  // --- Step 52: the first screen's two bold weights opened in a task of their own, before the first layout ---
  {
    const vm = require('vm'), raw = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8'), head = raw.slice(0, raw.indexOf('</head><body>'));
    const g = /<script>(\/\*[^*]*Step 52: the first screen's bold text[^]*?\*\/(\(function\(\)\{var c,f=[^<]*))<\/script>/.exec(head);
    const lang = head.indexOf("<script>/* Step 51: the 繁中 button");
    // 1. Place and form: one inline script in <head>, right after the boot-lang gate, before the viewport meta and any style.
    ok(!!g && raw.split("Step 52: the first screen's bold text").length === 2 && lang > 0 && lang < head.indexOf(g[0]) && head.indexOf(g[0]) < head.indexOf('<meta name="viewport"') && head.indexOf(g[0]) < head.indexOf('<style>') &&
      head.slice(head.indexOf('</script>', lang) + 9, head.indexOf(g[0])) === '\n',
      'the font warm-up is one inline <script> in <head>, right after the boot-lang gate and before the viewport meta and any style');
    // 2. Loading it (step 59): opens the regular weight right there, in the parser's own task (one canvas, the order certain, not left to
    //    a timer the browser may run after its first frame), and queues three 0 ms timers for the rest, one face each.
    const F = /body\{[^}]*font-family:([^;}]+)[;}]/.exec(raw), fam = F ? F[1] : '?';
    const runIt = (doc) => { const timers = [], touched = [], ctx = { setTimeout: (f, ms) => timers.push([f, ms]), document: new Proxy(doc || {}, { get: (t, k) => { touched.push(String(k)); return t[k]; } }) };
      let err = null; try { vm.runInNewContext(g ? g[1] : 'x(', ctx); } catch (e) { err = e.message; } return { timers, touched, err }; };
    const load = runIt();
    ok(load.err === null && load.timers.length === 3 && load.timers.every((t) => t[1] === 0) && load.touched.join() === 'createElement', 'loading it makes one canvas at once (the document touched only for createElement) and queues three 0 ms timers (one face each): ' + JSON.stringify({ err: load.err, timers: load.timers.map((t) => t[1]), touched: load.touched }));
    // 3. The timer, field by field: a 2D canvas, the system font opened at 700 and at 800 in body's own font stack, one measure each.
    const fonts = [], measured = [];
    const ctx2d = { set font(v) { fonts.push(v); }, get font() { return fonts[fonts.length - 1]; }, measureText: (t) => { measured.push([fonts[fonts.length - 1], t]); return { width: 1 }; } };
    const asked = [], run = runIt({ createElement: (n) => { asked.push(n); return { getContext: (k) => { asked.push(k); return ctx2d; } }; } });
    const atLoad = JSON.stringify(measured), asked0 = asked.join();
    let terr = null; try { run.timers.forEach((t) => t[0]()); } catch (e) { terr = e.message; }
    // Step 59: the 400 open happens while the script runs, before any timer: it is the face the first layout cannot do without
    // (the system's first font set-up, ~15 ms at 4×), so it may not wait behind a frame.
    ok(run.err === null && asked0 === 'canvas,2d' && atLoad === JSON.stringify([['400 16px ' + fam, 'M']]),
      'the regular weight (400, M) is measured in the script itself, before any timer runs; the canvas made then is the one the timers reuse: ' + JSON.stringify({ err: run.err, asked0, atLoad }));
    // Step 58: 400 first, then 繁 (the 繁中 button's fallback face; the first open of any face pays the system's font set-up), then 700 and 800,
    // each in a task of its own (all four in one task took 35–43 ms at 4× and held a frame past 50 ms).
    ok(terr === null && asked.join() === 'canvas,2d' && JSON.stringify(measured) === JSON.stringify([['400 16px ' + fam, 'M'], ['400 16px ' + fam, '繁'], ['700 16px ' + fam, 'M'], ['800 16px ' + fam, 'M']]),
      'one 2D canvas measures M at 400 (at once), then 繁 at 400, then one letter at 700 and 800 (a timer each), in the page\'s font stack: ' + JSON.stringify({ terr, asked, measured }));
    ok(F && fam === '-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang HK","Noto Sans TC","Noto Sans CJK TC",sans-serif' && (g ? g[2] : '').split(fam).length === 2,
      'its font stack is body\'s, character for character (one owner: change body\'s stack and this fails until the warm-up follows): ' + fam);
    // 4. The weights it opens are the first screen's: the page's bold is 700 (h1, the name, the readout's zoom, the hint's rule, Go deeper) and the Dawn header's brand is 800.
    const w = (sel) => { const m = new RegExp('(?:^|[}\\n])' + sel.replace(/[.*+?^${}()|[\]\\>]/g, '\\$&') + '\\{([^}]*)\\}').exec(raw); const k = m && /font-weight:(\d+)/.exec(m[1]); return k ? +k[1] : null; };
    const brand = /\.dawn-header\[data-dawn-chrome\] \.dawn-header__brand\{[^}]*font-weight:(\d+)/.exec(raw);
    const firstScreen = { '.name': w('.name'), '.readout b': w('.readout b'), '.hint .f': w('.hint .f'), '.deeper>button': w('.deeper>button'), brand: brand ? +brand[1] : null };
    ok(Object.values(firstScreen).every((x) => x === 700 || x === 800) && firstScreen.brand === 800 && !/h1\{[^}]*font-weight/.test(raw),
      'every bold weight on the first screen is one the warm-up opens (700 or 800; the h1 keeps the default bold, 700): ' + JSON.stringify(firstScreen));
    // 5. Fallbacks: no 2D canvas (null context) or a throwing createElement — the page goes on, nothing thrown.
    const nul = runIt({ createElement: () => ({ getContext: () => null }) }), thr = runIt({ createElement: () => { throw new Error('no canvas'); } });
    let e1 = null, e2 = null; try { nul.timers.forEach((t) => t[0]()); } catch (e) { e1 = e.message; } try { thr.timers.forEach((t) => t[0]()); } catch (e) { e2 = e.message; }
    ok(e1 === null && e2 === null, 'no 2D canvas, or no canvas at all: the warm-up gives up quietly: ' + JSON.stringify([e1, e2]));
  }
  // --- Step 58: the header logo opens no font; the page's first font open is the head task's 400 ---
  {
    const raw = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8'), svg = fs.readFileSync(path.join(__dirname, 'favicon.svg'), 'utf8');
    // 1. favicon.svg (the Dawn header's logo <img> and the tab icon) draws its "M" as a path: no <text>, no font-family, so the
    //    SVG image's own document lays out without opening a face (a sans-serif bold <text> opened Helvetica Bold, 9–14 ms at 4×,
    //    before anything was shown — a face the page never uses).
    const d = (/<path fill="#f5a623" d="([^"]+)"\/>/.exec(svg) || [])[1] || '';
    const xs = (d.match(/-?\d+(?:\.\d+)?/g) || []).map(Number);
    ok(/^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#0b0b10"\/>/.test(svg) && !/<text|font|<style|<foreignObject/i.test(svg) && /^M[^]*Z$/.test(d) && xs.length > 10 && xs.every((v) => v >= 16 && v <= 48),
      'favicon.svg: the dark rounded tile and an amber "M" drawn as one path inside it, no <text> and no font: ' + d);
    // 2. The Dawn chrome's markup is untouched: its brand still shows /favicon.svg, and the tab icon is the same file.
    ok(/<a class="dawn-header__brand" href="\/" aria-label="OpenMath home"><img src="\/favicon\.svg" alt="" width="32" height="32"><span>OpenMath<\/span><\/a>/.test(raw) && /<link rel="icon" type="image\/svg\+xml" href="\/favicon\.svg">/.test(raw),
      'the Dawn header\'s brand and the tab icon still load /favicon.svg (the chrome\'s markup unchanged)');
    // 3. The tracer can keep the raw trace for a look of one's own (step 58 found the open inside SVGImage::DataChanged that way).
    const ps = fs.readFileSync(path.join(__dirname, 'scripts', 'parser-slice.mjs'), 'utf8');
    ok(/traceOut = opt\('trace', ''\)/.test(ps) && /if \(traceOut\) fs\.writeFileSync\(traceOut, JSON\.stringify\(events\)\)/.test(ps) && /\[--trace=raw\.json\]/.test(ps), 'the tracer takes --trace=raw.json (every trace event, written as JSON) and its usage line names it');
  }
  // --- Step 59: the regular weight opened where the order is certain; the order measured off the live site too ---
  {
    const ps = fs.readFileSync(path.join(__dirname, 'scripts', 'parser-slice.mjs'), 'utf8'), cs = fs.readFileSync(path.join(__dirname, 'scripts', 'chunk-serve.mjs'), 'utf8');
    // 1. The tracer's --order: how many of the head's 0 ms timers ran before the first layout (over 10 boxes), the font open before and
    //    inside it (outermost GetFontPlatformData only), the head's task; --net throttles the link (CDP) so the HTML arrives in pieces.
    ok(/\[--order\] \[--net=latencyMs,downKbps\]/.test(ps) && ps.split('[--order] [--net=latencyMs,downKbps]').length === 3 && /argv\.includes\('--order'\)/.test(ps) &&
      /e\.name === 'TimerInstall' && e\.args\?\.data\?\.timeout === 0/.test(ps) && /\(e\.args\?\.beginData\?\.totalObjects \|\| 0\) > 10/.test(ps) && /e\.name === 'FontCache::GetFontPlatformData'/.test(ps) &&
      /order: head task /.test(ps) && /send\('Network\.emulateNetworkConditions', \{ offline: false, latency: lat \|\| 0, downloadThroughput: \(kbps \|\| 0\) \* 128/.test(ps) && /firstContentfulPaint/.test(ps),
      'the tracer takes --order (head timers before the first layout, the font open before / inside it, the head task) and --net=latency,kbps, both in its usage lines');
    // 2. chunk-serve.mjs, run for real: the HTML arrives in chunks with a gap between them (the network's way; a server that writes the
    //    page at once let the head's timers always run first), other files whole, nothing outside its root served.
    const os = require('os'), cp = require('child_process');
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'om-chunk-')), page = '<!DOCTYPE html>' + 'x'.repeat(40000);
    fs.writeFileSync(path.join(root, 'index.html'), page); fs.writeFileSync(path.join(root, 'a.js'), 'y'.repeat(40000));
    const port = 18000 + (process.pid % 1000);
    // The client runs in a child process of its own: this process's event loop is shared with the other async checks, and a busy
    // callback there would let the chunks pile up and read as one (the arrival times are the client's, so it must be free to read).
    const client = `const http=require('http'),[port,...paths]=process.argv.slice(1);(async()=>{const out=[];for(const u of paths)out.push(await new Promise((res)=>{const t0=Date.now(),at=[];let body='';http.get({host:'127.0.0.1',port:+port,path:u},(r)=>{r.setEncoding('utf8');r.on('data',(d)=>{at.push(Date.now()-t0);body+=d;});r.on('end',()=>res({code:r.statusCode,type:r.headers['content-type'],len:body.length,head:body.slice(0,15),at}));}).on('error',(e)=>res({code:0,err:e.message,at}));}));console.log(JSON.stringify(out));})();`;
    asyncChecks.push(new Promise((done) => {
      const srv = cp.spawn(process.execPath, [path.join(__dirname, 'scripts', 'chunk-serve.mjs'), '--port=' + port, '--chunk=10000', '--gap=60', '--root=' + root], { stdio: ['ignore', 'pipe', 'ignore'] });
      let fin = false; const end = (msg) => { if (fin) return; fin = true; srv.kill(); fs.rmSync(root, { recursive: true, force: true }); if (msg) ok(false, msg); done(); };
      // The 20 s clock starts once the sync checks have let go of the event loop (they run for minutes; the server answered long before).
      setImmediate(() => setTimeout(() => end('chunk-serve did not answer within 20 s'), 20000));
      srv.stdout.once('data', () => {
        cp.execFile(process.execPath, ['-e', client, String(port), '/', '/a.js', '/../' + path.basename(__dirname) + '/test.js', '/none.html'], { encoding: 'utf8', timeout: 15000 }, (err, stdout) => {
          let r = null; try { r = JSON.parse(stdout); } catch (e) { return end('chunk-serve client gave no answer: ' + (err && err.message) + ' ' + String(stdout).slice(0, 200)); }
          const [h, j, out, miss] = r, spread = h.at.length ? h.at[h.at.length - 1] - h.at[0] : 0;
          ok(h.code === 200 && /^text\/html/.test(h.type) && h.len === page.length && h.head === page.slice(0, 15) && h.at.length >= 4 && spread >= 150,
            'chunk-serve sends the HTML whole but in pieces spread over time (' + h.at.length + ' reads over ' + spread + ' ms; 4 chunks of 10,000 bytes, 60 ms apart)');
          ok(j.code === 200 && /^text\/javascript/.test(j.type) && j.len === 40000 && out.code === 404 && miss.code === 404,
            'chunk-serve: other files whole, nothing outside its root, a missing file 404: ' + JSON.stringify([j.code, j.len, out.code, miss.code]));
          end();
        });
      });
    }));
    ok(/if \(!f\.startsWith\(root\)/.test(cs) && /setTimeout\(next, gap\)/.test(cs) && /if \(ext !== '\.html'\) return res\.end\(body\)/.test(cs), 'chunk-serve.mjs: root guard, a gap between HTML chunks, other files in one write');
  }
  // --- Step 60: the stray picks caught by a flight recorder; the first layout's last font look-ups named ---
  {
    const vm = require('vm'), cp = require('child_process'), lsrc = fs.readFileSync(path.join(__dirname, 'scripts', 'ladder-longtasks.mjs'), 'utf8'), ps = fs.readFileSync(path.join(__dirname, 'scripts', 'parser-slice.mjs'), 'utf8');
    // 1. --capture=<dir> / --capture-ms=N are taken out of the positional arguments anywhere; the bar is 50 ms unless moved; the dir is made.
    const blk = lsrc.slice(lsrc.indexOf('const argv = '), lsrc.indexOf('const mds = '));
    const parse = (args) => { const made = []; try { return Object.assign(vm.runInNewContext(blk + '; ({ CPU, CAP, CAP_MS, base, out, mode, mdList, portArg })', { process: { argv: ['node', 's'].concat(args), exit: (c) => { throw new Error('exit ' + c); } }, console: { error() {} }, fs: { mkdirSync: (d) => made.push(d) } }), { made }); } catch (e) { return e.message; } };
    const a = parse(['--capture=/tmp/c', 'http://x', 'o.json', 'pick', '8,9', '--cpu=4', '9400']), b = parse(['http://x', 'o.json', 'pick', '29', '--capture-ms=-1', '--capture=d']), c = parse(['http://x', 'o.json', 'pick', '8']);
    ok(a.CAP === '/tmp/c' && a.CAP_MS === 50 && a.CPU === 4 && a.base === 'http://x' && a.mdList === '8,9' && a.portArg === '9400' && a.made.join() === '/tmp/c' && b.CAP === 'd' && b.CAP_MS === -1 && b.mdList === '29' && c.CAP === '' && c.made.length === 0,
      'ladder-longtasks --capture=<dir> (+ --capture-ms=N, 50 by default) parsed anywhere, the other arguments keep their places, the dir made only when asked: ' + JSON.stringify([a, b, c]));
    // 2. The recorder: a ring buffer read only when kept (else the stream is closed unread), each click a mark, the same 50 ms bar
    //    from both detectors, the kept file named per rung and click, tracing restarted after a keep and ended after the rung.
    ok(/recordMode: 'recordContinuously'/.test(lsrc) && /transferMode: 'ReturnAsStream'/.test(lsrc) && /if \(!keep\) \{ if \(stream\) await send\('IO\.close', \{ handle: stream \}\); return null; \}/.test(lsrc) &&
      /performance\.mark\('om-pick-\$\{k\}'\);b\.click\(\)/.test(lsrc) && /if \(byThread \|\| worst > CAP_MS\)/.test(lsrc) && /x\[2\] \+ 50/.test(lsrc) && /`md\$\{md\}-\$\{k\}\.json`/.test(lsrc) &&
      /'disabled-by-default-v8\.gc'/.test(lsrc) && /if \(CAP\) await endTrace\(false\);/.test(lsrc) && lsrc.split('await startTrace(); await sleep(300);').length === 3,
      'the flight recorder: ring buffer, stream closed unread unless kept, a mark per click, the 50 ms bar on both detectors, md<N>-<k>.json, GC traced, restarted after a keep, ended per rung');
    // 3. Its reader, run for real on a made-up trace: the longest top-level task on the mark's thread, its wall and thread time,
    //    GC inside it, self time by event (script by file and function), every task over 50 ms; another thread's task not counted.
    const T = (name, ts, dur, extra) => Object.assign({ name, ph: 'X', pid: 1, tid: 7, ts, dur, cat: 'devtools.timeline' }, extra || {});
    const ev = [{ name: 'om-pick-3', ph: 'R', cat: 'blink.user_timing', pid: 1, tid: 7, ts: 1000 }, { name: 'thread_name', ph: 'M', pid: 1, tid: 7, args: { name: 'CrRendererMain' } },
      T('RunTask', 5000, 80000, { tdur: 21000 }), T('FunctionCall', 6000, 30000, { args: { data: { url: 'https://x/mandel.js?v=1', functionName: 'step' } } }), T('MinorGC', 10000, 10000),
      T('MajorGC', 40000, 25000), T('Layout', 70000, 5000), T('RunTask', 100000, 3000), T('RunTask', 2000, 300000, { tid: 8 }), T('RunTask', 900000, 60000, { tdur: 59000 })];
    const run = (evs, mark, win) => { try { return JSON.parse(cp.execFileSync(process.execPath, ['--input-type=module', '-e', `import { summarizeTask } from ${JSON.stringify(path.join(__dirname, 'scripts', 'trace-summary.mjs'))}; console.log(JSON.stringify(summarizeTask(${JSON.stringify(evs)}, ${JSON.stringify(mark)}, ${win})));`], { encoding: 'utf8' })); } catch (e) { return String(e.message).slice(0, 300); } };
    const s1 = run(ev, 'om-pick-3', 1000000), self = s1.self ? Object.fromEntries(s1.self) : {};
    ok(s1.wallMs === 80 && s1.threadMs === 21 && s1.offCpuMs === 59 && s1.atMs === 4 && s1.gcMs === 35 && self['FunctionCall mandel.js step'] === 20 && self.MinorGC === 10 && self.MajorGC === 25 && self.Layout === 5 && self['(task itself)'] === 20 &&
      JSON.stringify(s1.tasksOver50) === '[[4,80,21],[899,60,59]]',
      'trace-summary names what is inside the longest task: wall 80 / thread 21 ms (59 off the CPU), GC 35, self time by event (script by file and function), every task over 50 ms, another thread\'s not counted: ' + JSON.stringify(s1));
    const s2 = run(ev, 'om-pick-9', 1000000), s3 = run(ev.slice(0, 2), 'om-pick-3', 1000);
    ok(s2.error === 'mark om-pick-9 not in the trace' && s3.error === 'no task in the window', 'trace-summary says so when the mark or the task is missing (never a silent empty summary): ' + JSON.stringify([s2, s3]));
    // 4. The font tracer: --replace=A=>B rewrites the served HTML (CDP Fetch) and says so when nothing matched; --order counts the look-ups.
    ok(/argv\.filter\(\(a\) => a\.startsWith\('--replace='\)\)/.test(ps) && /resourceType: 'Document', requestStage: 'Response'/.test(ps) && /if \(!hits\) console\.error\('--replace: no match in '/.test(ps) &&
      /\[--replace=A=>B\]/.test(ps) && /look-ups, \$\{/.test(ps) && /opt\('cats', ''\)/.test(ps),
      'the tracer takes --replace=A=>B (the served page rewritten, a miss reported), --cats=… and counts the first layout\'s font look-ups');
  }
  // --- Step 61: a pick counts against the page only for the time its thread ran (wall vs thread time per click) ---
  {
    const cp = require('child_process'), lsrc = fs.readFileSync(path.join(__dirname, 'scripts', 'ladder-longtasks.mjs'), 'utf8');
    // 1. The reader, run for real on a made-up trace: per mark, the top-level tasks on its thread in its window; the longest
    //    by wall time and the longest by thread time (tdur) may differ; a 1 µs task without tdur reads 0, a longer one is an error.
    const T = (ts, dur, tdur, extra) => Object.assign({ name: 'ThreadControllerImpl::RunTask', ph: 'X', cat: 'toplevel', pid: 1, tid: 7, ts, dur }, tdur == null ? {} : { tdur }, extra || {});
    const mk = (name, ts, tid) => ({ name, ph: 'I', cat: 'blink.user_timing', pid: 1, tid: tid || 7, ts });
    const ev = [mk('om-pick-0', 1000), T(2000, 70000, 14000), T(3000, 20000, 19000), T(80000, 55000, 54000), T(90000, 1), T(140000, 30000, 30000, { tid: 8 }), T(200000, 300000, 299000),
      mk('om-pick-1', 600000), T(601000, 40000, 39000), T(650000, 1),
      mk('om-pick-2', 900000), T(901000, 5000), mk('om-control-0', 1000000, 9), T(1001000, 120000, 119000, { tid: 9 })];
    const run = (evs, marks) => { try { return JSON.parse(cp.execFileSync(process.execPath, ['--input-type=module', '-e', `import { threadTimes } from ${JSON.stringify(path.join(__dirname, 'scripts', 'trace-summary.mjs'))}; console.log(JSON.stringify(threadTimes(${JSON.stringify(evs)}, ${JSON.stringify(marks)})));`], { encoding: 'utf8' })); } catch (e) { return String(e.message).slice(0, 300); } };
    const r = run(ev, [{ name: 'om-pick-0', winUs: 150000 }, { name: 'om-pick-1', winUs: 100000 }, { name: 'om-pick-2', winUs: 50000 }, { name: 'om-pick-9', winUs: 1 }, { name: 'om-control-0', winUs: 2500000 }]);
    ok(Array.isArray(r) && r[0].tasks === 2 && r[0].wallMs === 70 && r[0].wallThreadMs === 14 && r[0].offCpuMs === 56 && r[0].pageMs === 54 && JSON.stringify(r[0].over50) === '[[1,70,14],[79,55,54]]',
      'threadTimes: the longest task by wall (70 ms, 14 of thread: 56 off the CPU) and by thread time (54 ms) told apart; nested and other-thread tasks not counted, a task past the window not counted: ' + JSON.stringify(r[0]));
    ok(Array.isArray(r) && r[1].pageMs === 39 && r[1].tasks === 2 && r[2].error === 'a task over 1 ms without thread time (tdur)' && r[3].error === 'mark om-pick-9 not in the trace' && r[4].pageMs === 119,
      'threadTimes: a 1 µs task without tdur reads 0, a longer one is an error, a missing mark is named, each mark on its own thread (never a silent zero): ' + JSON.stringify(r && r.slice && r.slice(1)));
    // 2. The pick measure: a light trace (toplevel + marks) through each rung when not capturing, the control marked and
    //    seen as ≥ 100 ms of wall with ≥ 50 ms of thread time in it (else it throws: a blind clock), a click against the page only past 50 ms of thread time.
    ok(/const LIGHT = \['toplevel', 'blink\.user_timing'\];/.test(lsrc) && /await startTrace\(CAP \? CATS : LIGHT\); await sleep\(300\);/.test(lsrc) && /performance\.mark\('om-control-\$\{a\}'\);setTimeout/.test(lsrc) &&
      /if \(!\(res\.controlWallMs >= 100 && res\.controlPageMs >= 50\)\) throw new Error/.test(lsrc) && /res\.overPage = res\.clicks\.filter\(\(c\) => c\.pageMs > 50\)\.length/.test(lsrc) && /threadTimes\(evs, live\.map\(\(c\) => \(\{ name: 'om-pick-' \+ c\.k, winUs: \(c\.tEnd - c\.tc\) \* 1000 \}\)\)\)/.test(lsrc) &&
      /res\.threadErrors = /.test(lsrc) && /Object\.assign\(c, \{ wallMs: tt\.wallMs, pageMs: tt\.pageMs, offCpuMs: tt\.offCpuMs/.test(lsrc),
      'ladder-longtasks pick: the light trace per rung, the control read as thread time or the run fails, pageMs per click from its own window, over 50 ms of thread time = the page\'s, errors listed');
  }
  // --- Step 62: the flight recorder keyed on the thread clock (a click kept by its thread time, not only by the detectors) ---
  {
    const cp = require('child_process'), lsrc = fs.readFileSync(path.join(__dirname, 'scripts', 'ladder-longtasks.mjs'), 'utf8');
    // 1. The reader, run for real: by = 'thread' summarizes the task with the most thread time (a 70 ms wall task with 14 ms of
    //    thread and a 47 ms wall one with 46 ms of thread: 'wall' names the first, 'thread' the second); GC counted once
    //    (a MajorGC holding its own phases), named with its kind and the heap before → after.
    const T = (name, ts, dur, extra) => Object.assign({ name, ph: 'X', pid: 1, tid: 7, ts, dur, cat: 'devtools.timeline' }, extra || {});
    const ev = [{ name: 'om-pick-4', ph: 'R', cat: 'blink.user_timing', pid: 1, tid: 7, ts: 1000 },
      T('RunTask', 2000, 70000, { tdur: 14000 }), T('FunctionCall', 3000, 10000, { args: { data: { url: 'https://x/mandel.js', functionName: 'step' } } }),
      T('RunTask', 100000, 47000, { tdur: 46000 }), T('MajorGC', 100500, 46000, { args: { type: 'finalize incremental marking via task', usedHeapSizeBefore: 177279252, usedHeapSizeAfter: 162385640 } }),
      T('V8.GC_MC_MARK', 100500, 40000), T('V8.GCReachTransitiveClosureWithEmbedder', 100600, 39000), T('V8.GC_MC_EVACUATE', 141000, 4000)];
    const run = (by) => { try { return JSON.parse(cp.execFileSync(process.execPath, ['--input-type=module', '-e', `import { summarizeTask } from ${JSON.stringify(path.join(__dirname, 'scripts', 'trace-summary.mjs'))}; console.log(JSON.stringify(summarizeTask(${JSON.stringify(ev)}, 'om-pick-4', 1000000${by ? ", '" + by + "'" : ''})));`], { encoding: 'utf8' })); } catch (e) { return String(e.message).slice(0, 300); } };
    const w = run(''), t = run('thread'), self = t.self ? Object.fromEntries(t.self) : {};
    ok(w.by === 'wall' && w.wallMs === 70 && w.threadMs === 14 && t.by === 'thread' && t.wallMs === 47 && t.threadMs === 46 && t.atMs === 99,
      'trace-summary by thread: the task with the most thread time (47 wall / 46 thread), not the longest by wall (70 / 14): ' + JSON.stringify([w.wallMs, w.threadMs, t.wallMs, t.threadMs]));
    ok(t.gcMs === 46 && JSON.stringify(t.gcEvents) === '[["MajorGC (finalize incremental marking via task)",46,169.1,154.9]]' && self['V8.GCReachTransitiveClosureWithEmbedder'] === 39,
      'trace-summary counts a GC once (its phases inside it not added again), names its kind and heap MB before → after, the phase\'s self time kept: ' + JSON.stringify([t.gcMs, t.gcEvents]));
    // 2. The recorder: the full trace from before the control (the control read from it, or the run fails), cut after every
    //    click, the click's thread time read from that buffer (threadTimes on its own mark and window) and kept over the bar
    //    by either clock; the summary by thread when the thread clock fired; tracing restarted after every click.
    ok(/await startTrace\(CAP \? CATS : LIGHT\); await sleep\(300\);/.test(lsrc) && /if \(CAP\) \{ control\(await endTrace\(true\)\); await startTrace\(\); await sleep\(300\); \}/.test(lsrc) &&
      /const evs = await endTrace\(true\), winUs = \(c\.tEnd - c\.tc\) \* 1000, tt = threadTimes\(evs, \[\{ name: 'om-pick-' \+ k, winUs \}\]\)\[0\];/.test(lsrc) &&
      /const byThread = c\.pageMs > CAP_MS;/.test(lsrc) && /if \(byThread \|\| worst > CAP_MS\) \{/.test(lsrc) && /summarizeTask\(evs, 'om-pick-' \+ k, winUs, byThread \? 'thread' : 'wall'\)/.test(lsrc) &&
      /if \(\(!\(res\.controlWallMs >= 100 && res\.controlPageMs >= 50\)\)\) throw|if \(!\(res\.controlWallMs >= 100 && res\.controlPageMs >= 50\)\) throw/.test(lsrc) && lsrc.split('const control = (evs) =>').length === 2 && /const evs = await endTrace\(true\); control\(evs\);/.test(lsrc) &&
      /\n        \}\n        await startTrace\(\); await sleep\(300\);\n      \}/.test(lsrc) && /res\.over40 = /.test(lsrc),
      'ladder-longtasks pick --capture: the control read from the recorder (blind = fails), each click cut, read and kept by its thread time or the detectors, summarized by thread when the thread clock fired, restarted every click');
  }
  // --- Step 63: a smaller live heap (the page keeps the chain on show and the last one landed, not every one seen) ---
  {
    const vm = require('vm'), cp = require('child_process'), msrc = fs.readFileSync(path.join(__dirname, 'mandel.js'), 'utf8'), lsrc = fs.readFileSync(path.join(__dirname, 'scripts', 'ladder-longtasks.mjs'), 'utf8');
    // 1. The heap reader, run for real on a made-up snapshot: dominators over every edge but weak ones, retained sizes, the
    //    largest retainer's parts by the edge it holds them by, self size per class; the byte reader = JSON.parse.
    const S = ['', '(root)', 'Window', 'Object', 'Array', 'cache', 'other', 'a', 'b', 'shared', 'w', 'say "hi" \\ 日'];
    const NF = 6, nd = (t, name, id, self, ec) => [t, S.indexOf(name), id, self, ec, 0];
    // 0 root → 1 Window; Window.cache → 2, Window.other → 3; cache.a → 4 (100), cache.b → 5 (50); other.shared → 5; other ⇢ 4 and ⇢ 6 weak only
    const nodes = [nd(9, '(root)', 1, 0, 1), nd(3, 'Window', 3, 10, 2), nd(3, 'Object', 5, 5, 2), nd(3, 'Object', 7, 7, 3), nd(3, 'Array', 9, 100, 0), nd(3, 'Array', 11, 50, 0), nd(3, 'Array', 13, 999, 0)].flat();
    const edges = [[1, 0, 1], [2, S.indexOf('cache'), 2], [2, S.indexOf('other'), 3], [2, S.indexOf('a'), 4], [2, S.indexOf('b'), 5], [2, S.indexOf('shared'), 5], [6, S.indexOf('w'), 4], [6, S.indexOf('w'), 6]].map(([t, n, to]) => [t, n, to * NF]).flat();
    const snap = { snapshot: { meta: { node_fields: ['type', 'name', 'id', 'self_size', 'edge_count', 'detachedness'], node_types: [['hidden', 'array', 'string', 'object', 'code', 'closure', 'regexp', 'number', 'native', 'synthetic'], 'string', 'number', 'number', 'number', 'number'],
      edge_fields: ['type', 'name_or_index', 'to_node'], edge_types: [['context', 'element', 'property', 'internal', 'hidden', 'shortcut', 'weak'], 'string_or_number', 'node'] }, node_count: 7, edge_count: 8 }, nodes, edges, strings: S };
    const big = JSON.parse(JSON.stringify(snap)); big.nodes = big.nodes.map((v, i) => (i % NF === 3 ? v * 10486 : v));  // sizes in 0.01 MB
    const hs = path.join(__dirname, 'scripts', 'heap-summary.mjs');
    let r = null;
    try { r = JSON.parse(cp.execFileSync(process.execPath, ['--input-type=module', '-e', `import { heapSummary, readSnapshot } from ${JSON.stringify(hs)}; const s = ${JSON.stringify(JSON.stringify(big))};
      const b = readSnapshot(Buffer.from(s)), j = JSON.parse(s);
      console.log(JSON.stringify({ sum: heapSummary(b, 10), same: b.nodes instanceof Uint32Array && b.edges instanceof Uint32Array && JSON.stringify([...b.nodes]) === JSON.stringify(j.nodes) && JSON.stringify([...b.edges]) === JSON.stringify(j.edges) && JSON.stringify(b.strings) === JSON.stringify(j.strings) && b.snapshot.node_count === 7,
        short: (() => { try { readSnapshot(Buffer.from(s.replace('"node_count":7', '"node_count":8'))); return 'read'; } catch (e) { return e.message; } })() }));`], { encoding: 'utf8' })); } catch (e) { r = String(e.message).slice(0, 400); }
    const sum = r && r.sum, top = sum ? Object.fromEntries(sum.top.map((t) => [t.node + ' ' + t.retainedMB, t.path])) : {};
    ok(sum && sum.reachable === 6 && sum.nodes === 7 && sum.totalMB === 1.72 && sum.top.map((t) => t.node + ' ' + t.retainedMB).join() === 'Window 1.72,Object 1.05,Array 1,Array 0.5,Object 0.07' &&
      top['Object 1.05'] === '[0] › cache' && top['Array 1'] === '[0] › cache › a' && top['Array 0.5'] === '[0] › (Object).b',
      'heap-summary: retained sizes from the dominator tree (the array two objects hold is the Window\'s, a weak edge holds nothing alive, a node held only weakly is not counted), largest first, each with its path: ' + JSON.stringify(sum && sum.top));
    ok(sum && JSON.stringify(sum.parts) === '[["cache",1.05],["(Object).b",0.5],["other",0.07]]' && JSON.stringify(sum.byClass.slice(0, 2)) === '[["Array",1.5,2],["Object",0.12,2]]',
      'heap-summary: the largest retainer\'s parts by the edge it holds them by (a part held through another object named by that edge), self size and count per class: ' + JSON.stringify(sum && [sum.parts, sum.byClass]));
    ok(r && r.same === true && /read 7 of 8|read 42 of 48|of 48 numbers/.test(r.short),
      'heap-summary readSnapshot: nodes and edges read from the bytes into typed arrays = JSON.parse, strings with quotes, backslashes and CJK kept; a count the arrays do not hold is an error, never a short read: ' + JSON.stringify(r && r.short));
    // 2. The page: with a worker, a chain landing never drops anything; only a new chain on show (chainShow, from the ladder's
    //    render) drops every chain but it and the one shown before, from every chain cache (limit and rung 19's wiggle alike),
    //    and forgets their asks, so asking again re-sends. A stand-in Worker (vm) answers with filed caches at once.
    const posted = [];
    class W { constructor() { W.last = this; } postMessage(m) { posted.push(m.c.n + '/' + m.f.n); } }
    const pctx = { setTimeout, Worker: W }; vm.createContext(pctx); vm.runInContext(msrc, pctx);
    const P = pctx.OpenMathMandel, f = M.FORK_LIST[0], f3 = M.FORK_LIST[1], [A, B, C, D] = M.COPY_LIST, K = (c, g) => M.copyKey(c) + '|' + M.copyKey(g || f), noop = () => {};
    const answer = (c, g) => W.last.onmessage({ data: { md: 38, c, f: g || f, S: { slim: true, c, f: g || f, caches: { wiggle: { tag: 'w' + c.n }, limit: { tag: 'l' + c.n } } } } });
    const has = (c, g) => P.limitReady(c, g || f) && P.nearReady(19, c, g || f), none = (c, g) => !P.limitReady(c, g || f) && !P.nearReady(19, c, g || f);
    P.chainShow(A, f); P.chainAsk(38, A, f, noop); P.chainAsk(38, A, f, noop);
    const once = posted.join();
    answer(A);
    // A rung that reads several chains at once (rung 21: every fork of its copy), its render asking again for each one not
    // ready on every landing: every landing is kept, so it settles (it looped on the live site when a landing dropped one).
    const several = [[A, f3], [B, f], [C, f]], render = () => several.forEach(([c, g]) => { if (!P.limitReady(c, g)) P.chainAsk(38, c, g, render); });
    render(); let rounds = 0; while (rounds < 50 && several.some(([c, g]) => !P.limitReady(c, g))) { rounds++; const [c, g] = several.find(([c, g]) => !P.limitReady(c, g)); answer(c, g); }
    const settled = posted.join(), held1 = P.chainHeld().join(';'), all1 = has(A) && has(A, f3) && has(B) && has(C);
    P.chainShow(B, f);
    const held2 = P.chainHeld().join(';'), drop2 = none(A, f3) && none(C) && has(A) && has(B);
    P.chainAsk(38, B, f, noop); const quiet = posted.join();
    P.chainAsk(38, C, f, noop); const again = posted.join();
    P.chainShow(D, f);
    const held3 = P.chainHeld().join(';'), drop3 = none(A) && has(B);
    ok(once === '7/2' && settled === '7/2,7/3,5/2,15/2' && rounds === 3 && all1 && held1 === [K(A), K(A, f3), K(B), K(C)].join(';') && drop2 && held2 === [K(A), K(B)].join(';') &&
      quiet === settled && again === settled + ',15/2' && drop3 && held3 === K(B),
      'a chain landing drops nothing (a render reading three chains at once settles after 3 replies), a new chain on show drops all but it and the one shown before (limit and wiggle alike), a dropped one is re-sent when asked, a kept one is not: ' + JSON.stringify([once, settled, rounds, held1, held2, again, held3]));
    // With no worker nothing is dropped: chainWork fills the caches on this thread and only chainPut (a worker's reply) calls chainKeep.
    ok(msrc.split('chainKeep(c, f);').length === 3 && /function bothLand\(c, f, S\) \{ bothPut\(c, f, S\); chainKeep\(c, f\); \}/.test(msrc) && /CHAIN\.forEach\(function \(n\) \{ if \(n in S\.caches && \(!\(key in chainCaches\[n\]\) \|\| chainNarrower\(chainCaches\[n\]\[key\], S\.caches\[n\]\)\)\) chainCaches\[n\]\[key\] = S\.caches\[n\]; \}\);\n    chainKeep\(c, f\);/.test(msrc) &&
      /function chainKeep\(c, f\) \{ var key = chainKey\(c, f\); if \(key && chainUsed\.indexOf\(key\) < 0\) chainUsed\.push\(key\); \}/.test(msrc) && msrc.split('delete chainCaches[n][k]').length === 3 &&
      /function chainWork\(md, c, f\) \{ var n = CHAIN_RUNGS\[md\], k = chainKey\(c, f\); if \(n && k && chainCaches\[n\]\[k\] && chainCaches\[n\]\[k\]\.view === 39\) delete chainCaches\[n\]\[k\];/.test(msrc) &&
      /if \(md >= 19\) chainShow\(copyNow\(\), forkNow\(\), md === 21 \? FORK_LIST : null\);/.test(msrc) && /function ladderState\(\) \{\n      if \(!pick\) pick = firstPick\(md\);\n      if \(md >= 19\) chainShow/.test(msrc) &&
      /if \(a\.slice\(-k\.length - 1\) === '\|' \+ k && !ladderThen\[a\]\) delete ladderAsked\[a\];/.test(msrc),
      'mandel.js: only chainPut (and step 67\'s bothLand, a rung-39 reply) marks a chain landed and a landing drops nothing, only chainShow (and step 65\'s chainFlush, a task after a row is kept) drops, the ladder names the chain on show on every render (rungs 19–39), an ask still waited on is never forgotten');
    // 2b. The collector's pauses per click (trace-summary majorGc), run for real: the outermost MajorGC on the mark's thread by
    //     thread time (its phases not counted again), its kind and heap before → after; another thread's or one past the window
    //     not counted; none = null; a missing mark named.
    const G = (name, ts, dur, extra) => Object.assign({ name, ph: 'X', pid: 1, tid: 7, ts, dur, cat: 'disabled-by-default-v8.gc' }, extra || {});
    const gev = [{ name: 'om-pick-1', ph: 'R', cat: 'blink.user_timing', pid: 1, tid: 7, ts: 1000 }, { name: 'om-pick-2', ph: 'R', cat: 'blink.user_timing', pid: 1, tid: 7, ts: 5000000 },
      G('MajorGC', 2000, 30000, { tdur: 12000, args: { type: 'finalize incremental marking via task', usedHeapSizeBefore: 69206016, usedHeapSizeAfter: 68157440 } }), G('MajorGC', 2100, 29000, { tdur: 11900 }),
      G('MajorGC', 40000, 20000, { tdur: 19000, args: { type: 'incremental marking step' } }), G('MajorGC', 50000, 90000, { tid: 9, tdur: 90000 }), G('MajorGC', 2000000, 90000, { tdur: 90000 })];
    let g = null;
    try { g = JSON.parse(cp.execFileSync(process.execPath, ['--input-type=module', '-e', `import { majorGc } from ${JSON.stringify(path.join(__dirname, 'scripts', 'trace-summary.mjs'))}; console.log(JSON.stringify(majorGc(${JSON.stringify(gev)}, [{ name: 'om-pick-1', winUs: 1000000 }, { name: 'om-pick-2', winUs: 1000000 }, { name: 'om-pick-3', winUs: 1000 }])));`], { encoding: 'utf8' })); } catch (e) { g = String(e.message).slice(0, 300); }
    ok(g && g[0] && g[0].count === 2 && JSON.stringify(g[0].gc) === '{"type":"incremental marking step","wallMs":20,"threadMs":19,"beforeMB":null,"afterMB":null}' && g[1].count === 0 && g[1].gc === null && g[2].error === 'mark om-pick-3 not in the trace',
      'trace-summary majorGc: the longest major GC in a click\'s window by thread time (19 of 20 ms, not the 30 ms one with 12 of thread), nested ones once, another thread\'s and one past the window not counted, none = null: ' + JSON.stringify(g));
    ok(/const mg = majorGc\(evs, \[\{ name: 'om-pick-' \+ k, winUs \}\]\)\[0\]; if \(mg\.gc\) c\.majorGc = mg\.gc;/.test(lsrc) && /res\.maxMajorGcMs = /.test(lsrc),
      'ladder-longtasks pick --capture: every click\'s longest major GC read from its own cut of the trace, the rung line names the longest (maxMajorGcMs)');
    // 3. The measure: --heap reads the live heap per rung after a full GC (open and after every click), --snapshot=<dir> writes
    //    each rung's snapshot and names its top retainers; both parsed anywhere, the other arguments keep their places.
    ok(/const HEAP = argv\.includes\('--heap'\) \|\| argv\.some\(\(a\) => \/\^--snapshot=\/\.test\(a\)\)/.test(lsrc) && /a !== '--heap' && a !== '--thread'\);/.test(lsrc) && /\^--\(cpu\|capture\|capture-ms\|snapshot\)=/.test(lsrc) &&
      /await send\('HeapProfiler\.collectGarbage', \{\}, T\.sessionId\);/.test(lsrc) && /send\('Runtime\.getHeapUsage', \{\}, T\.sessionId\)/.test(lsrc) &&
      /if \(HEAP\) \{ await send\('HeapProfiler\.enable', \{\}, T\.sessionId\); res\.heapOpen = await heapNow\(T\); \}/.test(lsrc) && /res\.heapAfter = await heapNow\(T\);/.test(lsrc) &&
      /res\.retainers = heapSummary\(readSnapshot\(fs\.readFileSync\(file\)\)\);/.test(lsrc) && /HeapProfiler\.addHeapSnapshotChunk/.test(lsrc),
      'ladder-longtasks pick --heap / --snapshot=<dir>: the live heap after a full GC on open and after the clicks, the snapshot streamed to a file and read as bytes, its top retainers named');
    // Step 64: table mode --heap (open / table full / view moved on), --thread (one tab, the fill on the thread clock, the control read
    // from the trace or the run throws), and the page's worker posts counted in pick mode (an ask loop keeps posting).
    ok(/if \(HEAP && mode === 'table'\) \{ await send\('HeapProfiler\.enable', \{\}, T\.sessionId\); res\.heapOpen = await heapNow\(T\); \}/.test(lsrc) && /res\.heapTable = await heapNow\(T\);/.test(lsrc) && /res\.heapMoved = moved \? await heapNow\(T\) : null;/.test(lsrc) &&
      /table-md\$\{md\}\.heapsnapshot/.test(lsrc) && /const THREAD = argv\.includes\('--thread'\);/.test(lsrc) && /\(THREAD \? \[0\] : \[0, 1, 2, 3\]\)/.test(lsrc) &&
      /if \(!\(res\.controlWallMs >= 100 && res\.controlPageMs >= 50\)\) throw new Error\(`md \$\{md\}: the thread clock read the 120 ms control task/.test(lsrc) && /threadTimes\(evs, \[\{ name: 'om-table', winUs: res\.tableMs \* 1000 \}\]\)/.test(lsrc) &&
      /Worker\.prototype\.postMessage=function\(\)\{window\.__posts\+\+;/.test(lsrc) && /res\.postsAtRest = res\.posts - p0;/.test(lsrc),
      'ladder-longtasks table --heap / --thread: the heap open, with the table full and once the view moved on; the fill read on the thread clock one tab at a time with its control read from the trace (blind = throws); pick mode counts the worker posts and the ones in a 3 s rest');
  }
  // --- Step 53: the explorer's boot task split (its closure compiled with the streamed file, the ladder's first panel in a task of its own) ---
  {
    const vm = require('vm'), msrc53 = fs.readFileSync(path.join(__dirname, 'mandel.js'), 'utf8'), body = explorerBody();
    // 1. explorer.js hands afterPaint a parenthesised function expression: V8 compiles a function in parentheses eagerly,
    //    with the rest of the streamed file off the main thread, not lazily inside the boot task.
    ok(body.startsWith('window.OpenMathMandel.afterPaint((function(){var M=window.OpenMathMandel,') && body.endsWith('}));\n') && body.split('afterPaint((function(){').length === 2,
      'explorer.js passes its boot to afterPaint as one parenthesised function expression (eager compile with the streamed file)');
    // 2. mount's boot, run on a stub DOM: the picture is sized and onView fires in the boot task; the overlay and the
    //    ladder's first panel (drawOver + onLadder) do not, they run once, together, in one timer queued by the boot.
    const boot = (search) => {
      const log = [], timers = [];
      const ctx2d = (name) => new Proxy({}, { get: (t, k) => { if (k in t) return t[k];
        if (k === 'createImageData' || k === 'getImageData') return (a, b, w, h) => ({ data: new Uint8ClampedArray((w || a) * (h || b) * 4) });
        if (k === 'measureText') return () => ({ width: 10 });
        if (/^create.*Gradient$/.test(k)) return () => ({ addColorStop() {} });
        if (k === 'clearRect' && name === 'over') return () => log.push('clearOver');
        return () => {}; }, set: (t, k, v) => { t[k] = v; return true; } });
      const el = (name) => ({ width: 300, height: 150, style: {}, dataset: {}, getContext: () => ctx2d(name), getBoundingClientRect: () => ({ width: 390, height: 488, left: 0, top: 0 }),
        setAttribute() {}, removeAttribute() {}, addEventListener() {}, removeEventListener() {}, classList: { add() {}, remove() {}, toggle() {}, contains: () => false } });
      const c = { setTimeout: (f, ms) => { timers.push([f, ms]); return timers.length; }, clearTimeout() {}, requestAnimationFrame: () => 1, cancelAnimationFrame() {},
        location: { search, pathname: '/' }, history: { replaceState() {}, pushState() {} }, document: { createElement: () => el('shot'), hidden: false, addEventListener() {} },
        performance: { now: () => 0 }, devicePixelRatio: 2, addEventListener() {}, removeEventListener() {}, structuredClone, Worker: function () { this.postMessage = () => {}; this.addEventListener = () => {}; } };
      c.window = c; c.self = c; vm.createContext(c); vm.runInContext(msrc53, c);
      c.OpenMathMandel.mount({ canvas: el('canvas'), over: el('over'), stage: el('stage'), onLadder: (L) => log.push('onLadder:' + L.md), onView: () => log.push('onView') });
      const r = { sync: log.join(), timers: timers.map((t) => t[1]) };
      timers.splice(0).forEach(([f]) => f());
      r.after = log.join(); return r;
    };
    const runs = ['?md=1', '?md=3', '?md=20&mc=1.9&mt=1.4', ''].map((s) => [s, boot(s)]);
    ok(runs.every(([s, r]) => r.sync === 'onView' && r.timers.length === 1 && r.timers[0] === 0),
      'mount\'s boot task sizes the picture and fires onView, and queues one 0 ms timer: no overlay, no ladder panel in it: ' + JSON.stringify(runs));
    ok(runs.every(([s, r]) => r.after === (s ? 'onView,clearOver,onLadder:' + (/md=(\d+)/.exec(s)[1]) : 'onView,clearOver,onLadder:0')),
      'that timer draws the overlay once and hands the ladder its first state once (md 1, 3, 20 and none): ' + JSON.stringify(runs.map(([s, r]) => r.after)));
    // 3. A resize still redraws the overlay: size's boot flag is the literal true, never a resize event.
    ok(/function size\(boot\) \{/.test(msrc53) && /if \(boot !== true\) drawOver\(\);/.test(msrc53) && /\n    size\(true\);\n    onView\(view\);\n/.test(msrc53) &&
      /window\.addEventListener\('resize', size\)/.test(msrc53) && (msrc53.match(/\bsize\(true\)/g) || []).length === 1,
      'only the boot calls size(true); a resize event (or any other caller) still redraws the overlay');
  }
  // --- Step 74: the explorer's full-resolution pass writes one strip of rows, not a whole-canvas buffer held by the pending frame ---
  {
    const vm = require('vm'), msrc74 = fs.readFileSync(path.join(__dirname, 'mandel.js'), 'utf8');
    // Run mount's real render on a stub canvas (120 × 100 device px): every frame queued and run, every putImageData
    // composited into a full picture (both its 3- and 7-argument forms), every createImageData's size kept.
    const paint = (src, search, inc) => {
      const frames = [], sizes = [], cw = 120, ch = 100, pic = new Uint8ClampedArray(cw * ch * 4);
      let clock = 0, puts = 0;
      const ctx2d = (name) => new Proxy({}, { get: (t, k) => { if (k in t) return t[k];
        if (k === 'createImageData') return (w, h) => { if (name === 'canvas') sizes.push([w, h]); return { width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }; };
        if (k === 'getImageData') return (a, b, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) });
        if (k === 'putImageData' && name === 'canvas') return (img, dx, dy, sx = 0, sy = 0, sw = img.width, sh = img.height) => { puts++;
          for (let y = sy; y < sy + sh; y++) for (let x = sx; x < sx + sw; x++) for (let i = 0; i < 4; i++) pic[((dy + y) * cw + dx + x) * 4 + i] = img.data[(y * img.width + x) * 4 + i]; };
        if (k === 'measureText') return () => ({ width: 10 });
        if (/^create.*Gradient$/.test(k)) return () => ({ addColorStop() {} });
        return () => {}; }, set: (t, k, v) => { t[k] = v; return true; } });
      const el = (name) => ({ width: 300, height: 150, style: {}, dataset: {}, getContext: () => ctx2d(name), getBoundingClientRect: () => ({ width: 60, height: 50, left: 0, top: 0 }),
        setAttribute() {}, removeAttribute() {}, addEventListener() {}, removeEventListener() {}, classList: { add() {}, remove() {}, toggle() {}, contains: () => false } });
      const c = { setTimeout: (f) => { frames.push(f); return frames.length; }, clearTimeout() {}, requestAnimationFrame: (f) => frames.push(f), cancelAnimationFrame() {},
        location: { search, pathname: '/' }, history: { replaceState() {}, pushState() {} }, document: { createElement: () => el('shot'), hidden: false, addEventListener() {} },
        performance: { now: () => (clock += inc) }, devicePixelRatio: 2, addEventListener() {}, removeEventListener() {}, structuredClone, Worker: function () { this.postMessage = () => {}; this.addEventListener = () => {}; } };
      c.window = c; c.self = c; vm.createContext(c); vm.runInContext(src, c);
      c.OpenMathMandel.mount({ canvas: el('canvas'), over: el('over'), stage: el('stage'), onLadder() {}, onView() {} });
      let n = 0; while (frames.length && n++ < 100000) frames.shift()();
      return { pic, sizes, puts, frames: n };
    };
    const whole = msrc74.replace('var STRIP = 32;', 'var STRIP = 1e9;');  // step 73's buffer: one ImageData the size of the canvas
    ok(whole !== msrc74 && /var STRIP = 32;/.test(msrc74) && /img = ctx\.createImageData\(cw, Math\.min\(STRIP, ch\)\)/.test(msrc74) && /img = data = null;  \/\/ the picture is on the canvas/.test(msrc74) &&
      !/var img = ctx\.createImageData\(cw, ch\)/.test(msrc74), 'render makes its pixel strip when the full-resolution pass starts (32 rows at most) and lets it go once the picture is drawn');
    const same = [], small = [], full = [];
    for (const s of ['', '?md=1', '?md=20&mc=1.9&mt=1.4', '?x=-0.75&y=0.1&z=40&j=1&cx=-0.12&cy=0.75']) {
      const ref = paint(whole, s, 0);
      for (const inc of [0, 1, 5]) {
        const r = paint(msrc74, s, inc);
        if (Buffer.compare(Buffer.from(r.pic.buffer), Buffer.from(ref.pic.buffer)) !== 0) same.push(s + ' inc ' + inc);
        if (!(r.sizes.length === 1 && r.sizes[0][0] === 120 && r.sizes[0][1] === 32)) small.push(s + ' inc ' + inc + ' ' + JSON.stringify(r.sizes));
        let a = 0; for (let i = 3; i < r.pic.length; i += 4) a += r.pic[i] === 255; if (a !== 120 * 100) full.push(s + ' inc ' + inc + ' ' + a);
      }
      if (!(ref.sizes.length === 1 && ref.sizes[0][1] === 100)) small.push('ref ' + s);
    }
    ok(same.length === 0, 'the strip paints the same picture, byte for byte, as one whole-canvas buffer, the pass in one frame or a few rows a frame (Mandelbrot, rungs 1 and 20, a Julia set)' + (same.length ? ': differs ' + same : ''));
    ok(small.length === 0 && full.length === 0, 'one 120 × 32 strip a render (not 120 × 100), and every pixel of the picture put opaque' + (small.length + full.length ? ': ' + small + ' ' + full : ''));
  }
  // --- Step 49: every pick on rungs 13–39 measured (scripts/ladder-longtasks.mjs pick): no group left unclicked, a blind measure fails ---
  {
    const lsrc = fs.readFileSync(path.join(__dirname, 'scripts', 'ladder-longtasks.mjs'), 'utf8'), page = readPage();
    // The PICKS table is plain data: run just that block (no Chrome) and read it back.
    const blk = lsrc.slice(lsrc.indexOf('const PICKS = {'), lsrc.indexOf('const results = {};'));
    const P = require('vm').runInNewContext(blk + '; PICKS', {});
    const ids = (md) => (P[md] || []).map((q) => (q.match(/#(m[A-Za-z]+)/) || [])[1]);
    const miss = [], stray = [], open = [];
    for (let md = 13; md <= 39; md++) {
      const a = page.indexOf(`id="mRung${md}"`), b = md < 39 ? page.indexOf(`id="mRung${md + 1}"`) : page.indexOf('</section>', a), sl = page.slice(a, b), groups = new Set();
      for (const m of sl.matchAll(/<button[^>]*class="fly/g)) { const all = [...sl.slice(0, m.index).matchAll(/id="([^"]+)"/g)]; groups.add(all[all.length - 1][1]); }
      const picked = ids(md);
      groups.forEach((g) => { if (!picked.includes(g)) miss.push(md + ':' + g); });
      picked.forEach((g) => { if (!groups.has(g) && page.indexOf(`id="${g}"`) >= 0 && !/G$/.test(g)) stray.push(md + ':' + g); });
      if (!(P[md] || []).some((q) => q.startsWith('#m') && /CopyPick|#mCopyPick/.test(q)) || !(P[md] || []).some((q) => /Pick \.fly$/.test(q) && !/CopyPick/.test(q))) open.push(md);
    }
    ok(miss.length === 0 && stray.length === 0 && open.length === 0 && Object.keys(P).length === 32,
      'pick measure clicks every .fly group rungs 13–39 have in index.html (copy, angle / fork, side, depth, zoom, decade), and only theirs; rungs 8–12 kept' + (miss.length + stray.length + open.length ? ': missing ' + miss + ' stray ' + stray + ' no copy/angle ' + open : ''));
    const p19 = P[19].join(' ');
    ok(p19.indexOf('open:#mWigG button') >= 0 && p19.indexOf('open:#mWigG button') < p19.indexOf('#mWigZoom .fly'), 'rung 19: the measure guesses before its zoom picks (the zoom shows once a guess is in)');
    const msrc49 = fs.readFileSync(path.join(__dirname, 'mandel.js'), 'utf8');
    ok(!/\u2736/.test(msrc49) && (msrc49.match(/starLabel\(/g) || []).length === 3 && /starLabel\(String\(A\.n\), c\[0\], c\[1\] \+ 20 \* dpr, '#ffd27a'\)/.test(msrc49) && /else starLabel\('\?', c\[0\], c\[1\] \+ 20 \* dpr, '#f2f0ea'\)/.test(msrc49),
      'rungs 16 and 17 draw their star as a path (starLabel), never the ✶ glyph (its font fallback held the thread 44–52 ms)');
    ok(/ladderWorker\.onmessage = function \(e\) \{ ladderInbox\.push\(e\.data\); if \(ladderInbox\.length === 1\) ladderDrain\(\); \};/.test(msrc49) && /if \(!unpackStep\(U, until\)\) \{ setTimeout\(ladderDrain, 0\); return; \}/.test(msrc49) && (msrc49.match(/var G = S\.G \|\| unpackGraph\(S\.pack\); S\.G = null;/g) || []).length === 3,
      'page wiring: worker replies go through the inbox and ladderDrain (sliced unpack), and wakePut / nearPut / chainPut take the sliced graph (or unpack at once with no drain)');
    ok(/if \(res\.control < 100\) throw new Error/.test(lsrc) && /setTimeout\(function\(\)\{var e=performance\.now\(\)\+120;while/.test(lsrc) && /observe\(\{type:'long-animation-frame',buffered:true\}\)/.test(lsrc) && /observe\(\{type:'longtask',buffered:true\}\)/.test(lsrc),
      'the pick measure proves it can see: a 120 ms control task must show up as a longtask or a held long animation frame, or it throws');
    ok(/if \(md >= 13\) \{ await sleep\(50\); while \(Date\.now\(\) - t1 < 300000 && !\(await T\.ev\(answered\(md\)\)\)\) await sleep\(50\);/.test(lsrc) && /c\.maxLongTask = Math\.max\(c\.longTask, c\.loafTask\)/.test(lsrc) && /x\[0\] \+ x\[1\] >= c\.tc && x\[0\] <= c\.tEnd/.test(lsrc),
      'on rungs 13–39 a pick\'s window runs until the worker has answered (skeleton hidden), and tasks are read late, once every click is done');
  }
  // --- Step 48: rungs 8, 9 and 11 under 50 ms (jbHead / rayHead / landHead at once; counts and traced rays from the worker) ---
  {
    const vm = require('vm'), msrc = fs.readFileSync(path.join(__dirname, 'mandel.js'), 'utf8'), wsrc = fs.readFileSync(path.join(__dirname, 'both-worker.js'), 'utf8');
    const page = readPage();
    const sameDeep = (a, b, seen = new Map(), p = '') => {
      if (typeof a === 'function') return typeof b === 'function' ? null : p + ' (function lost)';
      if (a === null || typeof a !== 'object') return Object.is(a, b) ? null : `${p}: ${a} vs ${b}`;
      if (b === null || typeof b !== 'object' || Array.isArray(a) !== Array.isArray(b)) return p + ' (shape)';
      if (seen.has(a)) return seen.get(a) === b ? null : p + ' (sharing lost)';
      seen.set(a, b);
      const ka = Object.keys(a), kb = Object.keys(b);
      if (ka.length !== kb.length || ka.some((k, i) => k !== kb[i])) return p + ' (keys)';
      for (const k of ka) { const d = sameDeep(a[k], b[k], seen, p + '.' + k); if (d) return d; }
      return null;
    };
    const fresh = (extra) => { const c = Object.assign({ setTimeout, structuredClone }, extra || {}); c.self = c; vm.createContext(c); vm.runInContext(msrc, c); return c; };
    const gcd = (a, b) => b ? gcd(b, a % b) : a, LANDS = [];
    for (const n of M.LAND_NS) for (let k = 1; k < n; k++) if (gcd(k, n) === 1) LANDS.push({ k, n });
    const nr = (a, b, s) => Math.abs(a - b) <= 1e-12 * Math.max(s, 1e-300);
    // 1. Rung 8: jbHead = juliaBulb field by field (each pinch's at and near; not its counted n and angles); views and open the same.
    {
      const F = fresh().OpenMathMandel, bad = [];
      M.JB_LIST.forEach((m) => {
        const H = F.jbHead(m), J = M.juliaBulb(m), k = M.jbKey(m);
        if (Object.keys(H).join() !== Object.keys(J).join()) bad.push(k + ' keys');
        Object.keys(J).filter((x) => x !== 'pinches').forEach((x) => { if (sameDeep(J[x], H[x]) !== null) bad.push(k + ' ' + x); });
        if (H.pinches.length !== J.pinches.length || J.pinches.some((P, i) => sameDeep(P.at, H.pinches[i].at) !== null || !Object.is(P.near, H.pinches[i].near) || Object.keys(H.pinches[i]).join() !== 'at,near')) bad.push(k + ' pinches');
        const v = M.homeOf(M.normalize({ j: 1, cx: J.c[0], cy: J.c[1] }));
        if (JSON.stringify(F.jbView(m)) !== JSON.stringify(v) || !F.jbOpen(v, m) || F.jbOpen(M.HOME, m)) bad.push(k + ' view');
        if (F.wakeReady(8, m)) bad.push(k + ' counted');
      });
      ok(bad.length === 0 && M.JB_LIST.length === 6, 'jbHead = juliaBulb field by field (pinches: where and how near; the counts are the worker\'s), jbView / jbOpen unchanged, for all 6 bulbs, with no piece counted' + (bad.length ? ': ' + bad.join(' ') : ''));
    }
    // 2. Rung 9: rayHead = bulbRays field by field (all but the traced rays; J = jbHead); rayView / rayOpen unchanged.
    {
      const F = fresh().OpenMathMandel, bad = [];
      M.RAY_LIST.forEach((m) => {
        const H = F.rayHead(m), R9 = M.bulbRays(m), k = M.rayKey(m), keys = Object.keys(R9).filter((x) => x !== 'rays');
        if (Object.keys(H).join() !== keys.join()) bad.push(k + ' keys');
        keys.filter((x) => x !== 'J').forEach((x) => { if (sameDeep(R9[x], H[x]) !== null) bad.push(k + ' ' + x); });
        if (H.J !== F.jbHead(m)) bad.push(k + ' J');
        if (JSON.stringify(F.rayView(m)) !== JSON.stringify(M.rayView(m))) bad.push(k + ' view');
        if (F.wakeReady(9, m) || F.wakeReady(8, m)) bad.push(k + ' traced');
      });
      ok(bad.length === 0 && M.RAY_LIST.length === 4, 'rayHead = bulbRays field by field (all but the rays; J is jbHead), rayView unchanged, for all 4 bulbs, with no ray traced' + (bad.length ? ': ' + bad.join(' ') : ''));
    }
    // 3. Rung 11: landHead = landing field by field (all but the ray) for every angle landStep reaches; odd bottoms from
    // PAIR_HOME (within 1e-12 of the size; loop and parent exact), traced nothing; landViewOf(landHead) = landView.
    {
      const F = fresh().OpenMathMandel, bad = []; let odd = 0;
      LANDS.forEach((m) => {
        const k = m.k + '.' + m.n, H = F.landHead(m), L = M.landing(m);
        if (!H || !L) { bad.push(k + ' none'); return; }
        const keys = Object.keys(L).filter((x) => x !== 'ray');
        if (Object.keys(H).filter((x) => x !== 'ray').sort().join() !== keys.slice().sort().join() || (m.n % 2 ? 'ray' in H : sameDeep(L, H) !== null)) bad.push(k + ' keys');
        keys.forEach((x) => {
          if (m.n % 2 && (x === 'point' || x === 'nucleus')) { if (!nr(H[x][0], L[x][0], L.size) || !nr(H[x][1], L[x][1], L.size)) bad.push(k + ' ' + x); }
          else if (m.n % 2 && x === 'size') { if (!nr(H.size, L.size, L.size)) bad.push(k + ' size'); }
          else if (sameDeep(L[x], H[x]) !== null) bad.push(k + ' ' + x);
        });
        const a = M.landViewOf(H), b = M.landView(m);
        if (!a || !nr(a.x, b.x, 1) || !nr(a.y, b.y, 1) || a.z !== b.z) bad.push(k + ' view');
        if (m.n % 2) { odd++; if (F.wakeReady(11, m)) bad.push(k + ' traced'); }
      });
      ok(bad.length === 0 && LANDS.length === 67 && odd === 36, `landHead = landing field by field (all but the ray) for all ${LANDS.length} rung 11 angles, the ${odd} odd bottoms from PAIR_HOME with no ray traced; its view = landView` + (bad.length ? ': ' + bad.slice(0, 12).join(' ') : ''));
      ok(F.landHead({ k: 1, n: 13 }) === null && F.landHead({ k: 2, n: 4 }) === null && F.jbHead({ p: 1, q: 5 }) === null && F.rayHead({ p: 1, q: 3, b: 2 }) === null, 'the heads refuse what is not offered (bottom 13, not in lowest terms, a bulb not on the list, rung 9 on a bulb on a bulb)');
    }
    // 4. Panels read only the heads: every field of B (rung 8), R (rung 9) and A (rung 11) the panel touches is in the head.
    {
      const body = (fn) => { const i = page.indexOf('function ' + fn + '(L){'); return i < 0 ? '' : page.slice(i, page.indexOf('\nfunction ', i + 1)); };
      const used = (src, v) => [...new Set([...src.matchAll(new RegExp('\\b' + v + '\\.(\\w+)', 'g'))].map((x) => x[1]))];
      const jH = Object.keys(M.jbHead(M.JB_START)), rH = Object.keys(M.rayHead(M.RAY_START)), lH = Object.keys(M.landHead({ k: 1, n: 7 })).concat(Object.keys(M.landHead({ k: 1, n: 6 })).filter((x) => x !== 'ray'));
      const b = used(body('jbs'), 'B'), r = used(body('rays'), 'R'), a = used(body('lands'), 'A'), pin = /B\.pinches\[/.test(body('jbs'));
      const missing = b.filter((k) => jH.indexOf(k) < 0).map((k) => 'B.' + k).concat(r.filter((k) => rH.indexOf(k) < 0).map((k) => 'R.' + k), a.filter((k) => lH.indexOf(k) < 0).map((k) => 'A.' + k));
      ok(b.length >= 5 && r.length >= 4 && a.length >= 10 && !pin && missing.length === 0, `rungs 8, 9 and 11's panels read only the heads (${b.length} fields of B, ${r.length} of R, ${a.length} of A; no pinch's count): identical before and after the worker answers` + (missing.length ? ': ' + missing.join(',') : ''));
    }
    // 5. Opening rungs 8, 9 and 11 (with or without a pick in the URL) traces and counts nothing on the page's thread.
    {
      const F = fresh().OpenMathMandel, t0 = Date.now();
      const v11 = F.viewFor('?md=11&ma=1.7'), v11b = F.viewFor('?md=11&ma=5.12'), v8 = F.viewFor('?md=8&mj=1.3.1.2'), H8 = F.jbHead({ p: 1, q: 3, b: 2 }), H9 = F.rayHead({ p: 2, q: 5 }), H11 = F.landHead({ k: 5, n: 11 }), ms = Date.now() - t0;
      const a = M.landView({ k: 1, n: 7 });
      ok(!F.wakeReady(11, { k: 1, n: 7 }) && !F.wakeReady(8, { p: 1, q: 3, b: 2 }) && !F.wakeReady(9, { p: 2, q: 5 }) && !F.wakeReady(11, { k: 5, n: 11 }) && H8 && H9 && H11 && ms < 60 &&
        nr(v11.x, a.x, 1) && nr(v11.y, a.y, 1) && v11.z === a.z && JSON.stringify(v11b) === JSON.stringify(M.landView({ k: 5, n: 12 })) && JSON.stringify(v8) === JSON.stringify(M.parseState('')),
        `viewFor(?md=11&ma=1.7: its root; ma=5.12: its tip; ?md=8&mj=…: the whole set) and the heads of 1/2 on 1/3, 2/5's rays and 5/11 in a fresh mandel.js: no ray traced, no piece counted (${ms} ms in node; juliaBulb took up to ~90 ms, bulbRays ~80, landing ~55–80)`);
    }
    // 6. Slim = full, field by field: the worker's reply filed into a fresh page.
    for (const [md, m, full] of [[8, { p: 1, q: 3 }, (P, m) => P.juliaBulb(m)], [8, { p: 1, q: 3, b: 2 }, (P, m) => P.juliaBulb(m)], [9, { p: 2, q: 5 }, (P, m) => P.bulbRays(m)], [9, { p: 1, q: 2 }, (P, m) => P.bulbRays(m)], [11, { k: 1, n: 7 }, (P, m) => P.landing(m)], [11, { k: 5, n: 12 }, (P, m) => P.landing(m)]]) {
      const wpost = [], wctx = { setTimeout, structuredClone };
      wctx.self = wctx; wctx.postMessage = (x, tr) => wpost.push([structuredClone(x), tr]);
      wctx.importScripts = (u) => { if (u !== '/mandel.js') throw new Error('worker loads ' + u); vm.runInContext(msrc, wctx); };
      vm.createContext(wctx); vm.runInContext(wsrc, wctx);
      wctx.onmessage({ data: { wake: md, m } });
      const [got, tr] = wpost[0], P = fresh().OpenMathMandel, before = P.wakeReady(md, m), W = got.W;
      const shape = got.wake === md && W && W.slim && W.wake === md && W.pack.ops instanceof Int32Array && W.pack.nums instanceof Float64Array && W.pack.fns.length === 0 && Array.isArray(tr) && tr.length === 2;
      P.wakePut(W);
      const d = sameDeep(full(M, m), full(P, m)), dj = md === 9 ? sameDeep(M.juliaBulb(m), P.juliaBulb(m)) : null;
      ok((md === 11 && m.n % 2 === 0 ? true : !before) && shape && P.wakeReady(md, m) && full(P, m) === W.caches.e && d === null && dj === null && (md !== 9 || (P.juliaBulb(m) === P.bulbRays(m).J && P.wakeReady(8, m))),
        `md=${md} ${JSON.stringify(m)}: the worker posts { wake, m, W } (no closure, two buffers transferred), read back = ${md === 8 ? 'juliaBulb' : md === 9 ? 'bulbRays (and its juliaBulb)' : 'landing'} field by field` + (d || dj ? ' — ' + (d || dj) : ''));
    }
    // 7. No silent stall: with no Worker, or a worker that fails, rungs 8, 9 and 11 are worked out on this thread.
    for (const [kind, md, m, full] of [['none', 8, { p: 1, q: 4 }, 'juliaBulb'], ['fails', 9, { p: 1, q: 3 }, 'bulbRays'], ['fails', 11, { k: 3, n: 7 }, 'landing']]) {
      const extra = { console: { warn: () => {} } };
      if (kind === 'fails') extra.Worker = function () { const me = this; this.postMessage = () => setTimeout(() => me.onerror({ message: 'test' }), 5); };
      const F = fresh(extra).OpenMathMandel;
      asyncChecks.push(new Promise((res) => {
        let n = 0;
        F.wakeAsk(md, m, () => {
          n++;
          ok(n === 1 && F.wakeReady(md, m) && sameDeep(M[full](m), F[full](m)) === null,
            `wakeAsk(${md}) with ${kind === 'none' ? 'no Worker' : 'a worker that fails'} works ${full} out on this thread: the same numbers, then() once`);
          res();
        });
      }));
    }
    // 8. Page wiring: the ladder state reads the full objects only once the worker answered; picks, guesses, views and the
    // pending paints read the heads.
    {
      const li = msrc.indexOf('    function ladderState() {'), ls = msrc.slice(li, msrc.indexOf('\n    }\n', li));
      const hs = (g) => { const i = msrc.indexOf('      ' + g + ': function'); return i > 0 ? msrc.slice(i, msrc.indexOf('\n      },', i)) : ''; };
      const HEAVY = /\b(juliaBulb|bulbRays|landing|landView|traceRay|traceParamRay|countPieces)\(/;
      const fsrc = (name) => { const i = msrc.indexOf('function ' + name + '('); return msrc.slice(i, msrc.indexOf('\n  }', i)); };
      const lines = ['jm = jbNow(), ok8 = wakeHere(8, jm)', 'B: ok8 ? juliaBulb(jm) : jbHead(jm), pending: !ok8', 'ok9 = wakeHere(9, rm), RB = ok9 ? bulbRays(rm) : rayHead(rm)', 'pending: !ok9', 'LA = landHead(lm), ok11 = wakeHere(11, lm);', 'if (ok11) LA = landing(lm);', 'pending: !ok11'];
      const missL = lines.filter((x) => ls.indexOf(x) < 0);
      const badP = ['jbPick', 'jbOpenJulia', 'rayPick', 'rayOpenJulia', 'rayHop', 'rayGuess', 'landPick', 'landGuess'].filter((g) => !hs(g) || HEAVY.test(hs(g)));
      const badV = ['jbView', 'jbOpen', 'rayView', 'rayOpen'].filter((nm) => HEAVY.test(fsrc(nm))).concat(HEAVY.test(fsrc('jbHead')) ? ['jbHead'] : [], /traceRay|juliaBulb\(/.test(fsrc('rayHead')) ? ['rayHead'] : [], (/traceParamRay/.test(fsrc('landHead')) || !/var h = m\.n % 2 \? PAIR_HOME\[key\] : null;\s*if \(!h\) return landing\(m\);/.test(fsrc('landHead'))) ? ['landHead'] : []);
      const vf = msrc.slice(msrc.indexOf('  function viewFor('), msrc.indexOf('\n  }', msrc.indexOf('  function viewFor(')));
      ok(missL.length === 0 && badP.length === 0 && badV.length === 0 && /a \? landViewOf\(landHead\(a\)\) :/.test(vf) && !/landView\(a\)/.test(vf) &&
        /8: \{ state: jbState, key: jbKey, cache: jbCache, fn: juliaBulb \}, 9: \{ state: rayState, key: rayKey, cache: rayCache, fn: bulbRays \}/.test(msrc) && /11: \{ state: landState, key: landKey, cache: landCache, fn: landing \}/.test(msrc),
        'rungs 8, 9 and 11 read juliaBulb / bulbRays / landing only once wakeReady, else ask the worker and say pending; picks, guesses and views read the heads' + (missL.concat(badP, badV).length ? ': ' + missL.concat(badP, badV).join(' | ') : ''));
      const o8 = msrc.slice(msrc.indexOf('      } else if (md === 8 || md === 9) {'), msrc.indexOf('      } else if (md === 10) {')), o11 = msrc.slice(msrc.indexOf('        var LK = L.land, A11 = LK.A;'), msrc.indexOf('      } else if (md === 12) {'));
      ok(/if \(JB\.guess && !JB\.pending\) numberArms\(P8, pp, PR\);/.test(o8) && /if \(md === 9 && !L\.ray\.pending\) \{/.test(o8) && o8.indexOf('R9.rays') > o8.indexOf('if (md === 9 && !L.ray.pending) {') && /P11 = LK\.pending \? \[\] : A11\.ray\.map/.test(o11) && (o11.match(/A11\.ray\b/g) || []).length === 1,
        'the paints: rung 8 numbers the pieces, rung 9 draws its rays and rung 11 its ray only once the worker has them (the ring, loop, pinches and landing point at once)');
    }
  }
  // URL: md=39&mc=&mt= round-trips beside the rule state, a Julia view and rungs 6..38.
  const rv = M.reachView({ k: 1, n: 5 }, { k: 1, n: 2 }, 0), jv = M.normalize({ x: 0.1, y: -0.2, z: 4, j: 1, cx: -0.8, cy: 0.156 });
  const ownQ = (v, md, tuned) => M.ownQuery(v, md, [1, 2, 1, 3], { p: 1, q: 3, b: 2 }, { p: 1, q: 2, b: 3 }, { p: 1, q: 4 }, { p: 2, q: 5 }, { k: 5, n: 12 }, { k: 1, n: 5 }, { k: 1, n: 5 }, tuned);
  const url = M.mergeSearch('?f=k&n=4&d=2&ta=40', M.KEYS, ownQ(rv, 39, { k: 1, n: 2 })), uq = M.parseQuery(url), back = M.parseState(url);
  ok(M.parseLadder(url) === 39 && uq.mc === '1.5' && uq.mt === '1.2' && !back.j && back.z === rv.z && M.reachCircle(back, { k: 1, n: 5 }, { k: 1, n: 2 }) === 0 && R.parseState(url).f === 'k' && R.parseState(url).d === 2 && uq.ta === '40', 'md=39&mc=1.5&mt=1.2 at the 0.01 circle round-trips beside the rule state: ' + url);
  const jurl = M.mergeSearch(url, M.KEYS, ownQ(jv, 39, { k: 1, n: 2 })), jback = M.parseState(jurl);
  ok(M.parseLadder(jurl) === 39 && jback.j === 1 && jback.cx === -0.8 && JSON.stringify(M.viewFor(jurl)) === JSON.stringify(jback), 'md=39 beside a Julia view: the Julia view is kept and wins: ' + jurl);
  ok(JSON.stringify(M.viewFor(url)) === JSON.stringify(back) && JSON.stringify(M.viewFor('?md=39&mc=1.5')) === JSON.stringify(M.reachView({ k: 1, n: 5 }, M.FORK_START, M.REACH_START)) && JSON.stringify(M.viewFor('?md=39')) === JSON.stringify(M.HOME), 'the view a md=39 URL names wins; a bare ?md=39&mc=1.5 opens at its 1/3 fork, the 0.1 circle; ?md=39 alone names no copy');
  for (const [md, key, val] of [[38, 'mt', '1.3'], [37, 'mt', '1.3'], [36, 'mt', '1.3'], [32, 'mt', '1.3'], [28, 'mt', '1.3'], [24, 'mt', '1.3'], [20, 'mt', '1.3'], [13, 'mt', '2.7'], [12, 'mp', '1.5'], [11, 'ma', '5.12'], [10, 'mw', '2.5'], [9, 'mr', '1.4'], [8, 'mj', '1.2.1.3'], [7, 'mb', '1.3.1.2'], [6, 'mf', '1.2.1.3']]) {
    const u2 = M.mergeSearch(url, M.KEYS, ownQ(md === 8 || md === 9 ? M.rayView({ p: 1, q: 3 }) : M.HOME, md, md === 13 ? { k: 2, n: 7 } : md >= 15 ? { k: 1, n: 3 } : null)), q2 = M.parseQuery(u2);
    ok(M.parseLadder(u2) === md && q2[key] === val && R.parseState(u2).f === 'k', `switching to rung ${md} from rung 39 leaves ${key}=${val}: ${u2}`);
    const b2 = M.mergeSearch(u2, M.KEYS, ownQ(rv, 39, { k: 1, n: 2 })), q3 = M.parseQuery(b2);
    ok(M.parseLadder(b2) === 39 && q3.mc === '1.5' && q3.mt === '1.2' && M.reachCircle(M.parseState(b2), { k: 1, n: 5 }, { k: 1, n: 2 }) === 0, `and back to rung 39: ${b2}`);
  }
  ok(M.parseLadder('?md=39') === 39, 'md=39 opens rung 39');
  for (const bad of ['?md=40', '?md=039', '?md=39.0', '?md=3 9', '?md=thirtynine', '?md=-39', '?md=391', '?md=99'])
    ok(M.parseLadder(bad) === 0, 'bad md falls back to closed: ' + bad);
  ok(!M.KEYS.some((kk) => R.KEYS.includes(kk)) && M.KEYS.length === 16, 'rung 39 adds no URL key (mc / mt + the view reused); no key shared with rule.js');
}

// --- page wiring + public STATUS truth ----------------------------------------------
{
  const html = readPage();
  ok(/<canvas id="mandel"[^>]*tabindex="0"/.test(html), 'page has the keyboard-focusable explorer canvas');
  ok(/<script src="\/mandel\.js"><\/script>/.test(html), 'page loads /mandel.js');
  ok(html.indexOf('src="/mandel.js"') < html.indexOf('M.mount('), 'mandel.js loads before it is mounted');
  ok(/touch-action:none/.test(html), 'canvas owns touch (no page scroll fighting the pinch)');
  ok(/prefers-reduced-motion/.test(html), 'skeleton shimmer respects reduced motion');
  for (const id of ['zIn', 'zOut', 'zHome', 'stage', 'zoomNum', 'coord', 'limit']) ok(html.includes(`id="${id}"`), 'page has #' + id);
  ok(!/first release in preparation/.test(html), 'STATUS no longer claims nothing is released');
  const st = statusOf(html);
  ok(st && /Mandelbrot/.test(st[1]) && /Mandelbrot/.test(st[2]), 'STATUS (EN + 繁中) names the shipped exhibit');
  ok(st && /Julia/.test(st[1]) && /Julia/.test(st[2]) && !/Next: Julia/.test(st[1]) && !/下一步：Julia/.test(st[2]), 'STATUS (EN + 繁中) names Julia sets as shipped, not next');
  ok(st && /Sierpinski/.test(st[1]) && /Sierpinski/.test(st[2]) && /Koch/.test(st[1]) && /Koch/.test(st[2]) && !/Next: Sierpinski/.test(st[1]) && !/下一步：Sierpinski/.test(st[2]), 'STATUS (EN + 繁中) names Sierpinski + Koch as shipped, not next');
  ok(st && /tree/.test(st[1]) && /fern/.test(st[1]) && /樹/.test(st[2]) && /蕨/.test(st[2]) && !/Next: nature/.test(st[1]) && !/下一步：大自然/.test(st[2]), 'STATUS (EN + 繁中) names nature\'s fractals (tree + fern) as shipped, not next');
  ok(st && /Four exhibits live/.test(st[1]) && /四件展品已上線/.test(st[2]) && /Next: /.test(st[1]) && /下一步：/.test(st[2]), 'STATUS (EN + 繁中) counts four exhibits and names a next step');
  for (const id of ['shapeT', 'shapeB', 'tctl', 'tAngle', 'tRatio', 'tAngleOut', 'tRatioOut']) ok(html.includes(`id="${id}"`), 'page has #' + id);
  ok(/rx\.setShape\('t'\)/.test(html) && /rx\.setShape\('b'\)/.test(html) && /rx\.setTree\(/.test(html), 'tree / fern buttons and the bend + shrink controls are wired');
  ok(/data-a="\d+" data-r="0\.\d+"/.test(html), 'tree presets (broccoli, lightning, river delta) carry their angle + shrink');
  ok(/\.seg button,\.steps button,\.tctl button\{[^}]*height:44px/.test(html) && /\.knob input\{[^}]*height:44px/.test(html), 'tree controls (presets + sliders) are 44px touch targets');
  ok(/<canvas id="rule"[^>]*tabindex="0"/.test(html), 'page has the keyboard-focusable rule canvas');
  ok(/<script src="\/rule\.js"><\/script>/.test(html) && html.indexOf('src="/mandel.js"') < html.indexOf('src="/rule.js"') && html.indexOf('src="/rule.js"') < html.indexOf('R.mount('), 'rule.js loads after mandel.js and before it is mounted');
  for (const id of ['rstage', 'shapeS', 'shapeK', 'rSlider', 'rMore', 'rLess', 'rIn', 'rOut', 'rHome', 'rStep', 'rCount', 'rRule']) ok(html.includes(`id="${id}"`), 'page has #' + id);
  ok(/rx\.more\b/.test(html) && /rx\.setStep\(/.test(html) && /rx\.setShape\('k'\)/.test(html), 'step button, slider and shape toggle are wired');
  ok(/\.seg button,\.steps button(,\.tctl button)?\{[^}]*height:44px/.test(html), 'rule controls are 44px touch targets');
  ok(html.includes('id="juliaBtn"') && /ex\.julia\b/.test(html), 'page has the "Julia here" button wired to the explorer');
  ok(html.includes('id="aim"') && html.includes('id="juliaNote"'), 'page has the centre cross and the Julia explainer');
  ok(/-webkit-touch-callout:none/.test(html), 'long-press does not open the browser callout');
  ok(/<meta property="og:image" content="https:\/\/openmath\.dawnstudio\.app\/og\.png">/.test(html) && fs.existsSync(path.join(__dirname, 'og.png')), 'link media card present (og:image exists)');
  // The depth ladder: a child's tap opens it, it sits below the toy, its controls are 44px.
  for (const id of ['dBtn', 'ladder', 'rung1', 'rung2', 'rung1Btn', 'rung2Btn', 'lCountBody', 'lBoxBody', 'lHalve', 'lBigger', 'lDim', 'lPattern']) ok(html.includes(`id="${id}"`), 'page has #' + id);
  ok(/id="dBtn" aria-expanded="false" aria-controls="ladder"/.test(html) && /<div class="ladder" id="ladder" hidden>/.test(html), 'ladder starts closed; Go deeper says so (aria-expanded)');
  ok(html.indexOf('id="rstage"') < html.indexOf('id="dBtn"'), 'the ladder sits below the toy, never over it');
  ok(/rx\.setLadder\(/.test(html) && /rx\.ruler\(/.test(html) && /R\.ladderRows\(/.test(html) && /R\.boxCount\(/.test(html), 'Go deeper, the rung pills and Halve the ruler are wired to rule.js');
  ok(/\.deeper>button\{[^}]*height:44px/.test(html) && /\.rtools button\{[^}]*height:44px/.test(html), 'ladder controls are 44px touch targets');
  ok(/data-cta="depth-ladder"/.test(html), 'opening the ladder is counted by the shared Dawn Analytics cta_click');
  ok(st && /depth ladder/i.test(st[1]) && /How many\?/.test(st[1]) && /How rough\?/.test(st[1]) && /深度階梯/.test(st[2]) && /有幾多/.test(st[2]) && /有幾粗糙/.test(st[2]) && !/Next: the depth ladder/.test(st[1]), 'STATUS (EN + 繁中) names the shipped ladder rungs (How many? + How rough?), not as next');
  // The explorer's ladder: same pattern, below the explorer, its own ids, wired to mandel.js.
  for (const id of ['orbit', 'mdBtn', 'mLadder', 'mRung1', 'mRung2', 'mRung1Btn', 'mRung2Btn', 'mHopBody', 'mHopMore', 'mHopLess', 'mHopAll', 'mVerdict', 'mSpinBody', 'mSpinSay', 'mSpinMore', 'mSpinLess']) ok(html.includes(`id="${id}"`), 'page has #' + id);
  ok(/id="mdBtn" aria-expanded="false" aria-controls="mLadder"/.test(html) && /<div class="ladder" id="mLadder" hidden>/.test(html), 'explorer ladder starts closed; its Go deeper says so');
  ok(html.indexOf('id="stage"') < html.indexOf('id="mdBtn"') && html.indexOf('id="mdBtn"') < html.indexOf('id="ruleTitle"'), 'explorer ladder sits below the explorer, never over it, above the rule exhibit');
  ok(/<canvas id="orbit" class="over" aria-hidden="true">/.test(html) && /\.stage canvas\.over\{[^}]*pointer-events:none/.test(html), 'orbit overlay never takes the finger (gestures still reach the explorer)');
  ok(/over:\$\('orbit'\)/.test(html) && /ex\.setLadder\(/.test(html) && /ex\.hop\(/.test(html) && /onLadder:/.test(html), 'Go deeper, rung pills and One more hop are wired to mandel.js');
  ok(/data-cta="mandel-ladder"/.test(html), 'opening the explorer ladder is counted by the shared Dawn Analytics cta_click');
  ok(st && /Follow z hop/.test(st[1]) && /Why squaring spins/.test(st[1]) && /跟住 z 跳/.test(st[2]) && /點解平方會轉/.test(st[2]) && !/Next: the Mandelbrot explorer's ladder/.test(st[1]) && !/下一步：Mandelbrot 探索器嘅階梯/.test(st[2]), 'STATUS (EN + 繁中) names the shipped explorer rungs (Follow z hop + Why squaring spins), not as next');
  // Rung 3: count the hops — its own panel, the palette strip, Colour by hops, wired to mandel.js.
  for (const id of ['mRung3', 'mRung3Btn', 'mBandIntro', 'mBandSay', 'mBands', 'mBandTicks', 'mBandBtn']) ok(html.includes(`id="${id}"`), 'page has #' + id);
  ok(/ex\.setLadder\(3\)/.test(html) && /ex\.setBanded\(/.test(html) && /M\.colour\(n\)/.test(html), 'rung 3 pill, Colour by hops and the strip are wired to mandel.js');
  ok(/<div class="rung" id="mRung3" hidden>/.test(html) && /id="mBandBtn" aria-pressed="false"/.test(html), 'rung 3 starts hidden; Colour by hops starts off (smooth colours)');
  ok(/\.bands canvas\{[^}]*height:44px/.test(html) && html.indexOf('id="mBandBtn"') > html.indexOf('<div class="rtools">', html.indexOf('id="mRung3"')), 'the strip is 44px tall; Colour by hops is a 44px rtools pill');
  ok(st && /Count the hops/.test(st[1]) && /Colour by hops/.test(st[1]) && /數吓跳幾多下/.test(st[2]) && /按跳數上色/.test(st[2]) && !/Next: count the hops/i.test(st[1]) && !/下一步：數吓跳幾多下/.test(st[2]), 'STATUS (EN + 繁中) names the shipped rung 3 (Count the hops + Colour by hops), not as next');
  // Rung 4: the night side — its own panel, the loop key, Colour the night, wired to mandel.js.
  for (const id of ['mRung4', 'mRung4Btn', 'mLoopIntro', 'mLoopSay', 'mLoopKey', 'mNightBtn']) ok(html.includes(`id="${id}"`), 'page has #' + id);
  ok(html.indexOf('id="mRung4Btn"') > html.indexOf('id="mRung3Btn"') && html.indexOf('id="mRung4Btn"') < html.indexOf('id="mRung1"'), 'rung 4 pill sits after rung 3 in the ladder\'s pill row');
  ok(/ex\.setLadder\(4\)/.test(html) && /ex\.setNight\(/.test(html) && /M\.nightColour\(n\)/.test(html), 'rung 4 pill, Colour the night and the loop key are wired to mandel.js');
  ok(/<div class="rung" id="mRung4" hidden>/.test(html) && /id="mNightBtn" aria-pressed="false"/.test(html), 'rung 4 starts hidden; Colour the night starts off (today\'s night)');
  ok(html.indexOf('id="mNightBtn"') > html.indexOf('<div class="rtools">', html.indexOf('id="mRung4"')), 'Colour the night is a 44px rtools pill');
  ok(st && /The night side/.test(st[1]) && /Colour the night/.test(st[1]) && /loop/.test(st[1]) && /黑夜嗰邊/.test(st[2]) && /黑夜上色/.test(st[2]) && /循環/.test(st[2]) && !/Next: the night side/i.test(st[1]) && !/下一步：黑夜嗰邊/.test(st[2]), 'STATUS (EN + 繁中) names the shipped rung 4 (The night side + Colour the night), not as next');
  // Rung 5: spokes — its own panel, fly-to pills (loop 2, 3, 4, 5, 7), Number the arms, wired to mandel.js.
  for (const id of ['mRung5', 'mRung5Btn', 'mSpokeIntro', 'mSpokeSay', 'mFly', 'mArmsBtn']) ok(html.includes(`id="${id}"`), 'page has #' + id);
  ok(html.indexOf('id="mRung5Btn"') > html.indexOf('id="mRung4Btn"') && html.indexOf('id="mRung5Btn"') < html.indexOf('id="mRung1"'), 'rung 5 pill sits after rung 4 in the ladder\'s pill row');
  const flyQs = [...html.matchAll(/class="fly" data-q="(\d+)"/g)].map((m) => +m[1]);
  ok(flyQs.join(',') === M.SPOKES.map((s) => s[1]).join(','), 'fly-to pills on the page = M.SPOKES loops: ' + flyQs.join(','));
  ok(/ex\.setLadder\(5\)/.test(html) && /ex\.flyTo\(/.test(html) && /ex\.setArms\(/.test(html) && /L\.bulb/.test(html), 'rung 5 pill, fly-to pills, Number the arms and the bulb readout are wired to mandel.js');
  ok(/<div class="rung" id="mRung5" hidden>/.test(html) && /id="mArmsBtn" aria-pressed="false"/.test(html), 'rung 5 starts hidden; the arms start unnumbered (count first)');
  ok(html.indexOf('id="mArmsBtn"') > html.indexOf('<div class="rtools">', html.indexOf('id="mRung5"')) && html.indexOf('class="fly"') > html.indexOf('<div class="rtools"', html.indexOf('id="mRung5"')), 'fly-to pills and Number the arms are 44px rtools pills');
  ok(st && /Spokes/.test(st[1]) && /arms/.test(st[1]) && /p\/q of the way round/.test(st[1]) && /觸鬚/.test(st[2]) && /分叉/.test(st[2]) && /p\/q 嘅位置/.test(st[2]) && !/Next: spokes/i.test(st[1]) && !/下一步：觸鬚/.test(st[2]), 'STATUS (EN + 繁中) names the shipped rung 5 (Spokes), not as next');
  // Rung 6: bulbs in between — its own panel after rung 5, Find the biggest between, guess, arms, go between again.
  for (const id of ['mRung6', 'mRung6Btn', 'mFareyIntro', 'mFindBtn', 'mFareySay', 'mGuess', 'mFArmsSay', 'mFArmsBtn', 'mAgain']) ok(html.includes(`id="${id}"`), 'page has #' + id);
  ok(html.indexOf('id="mRung6Btn"') > html.indexOf('id="mRung5Btn"') && html.indexOf('id="mRung6Btn"') < html.indexOf('id="mRung1"'), 'rung 6 pill sits after rung 5 in the ladder\'s pill row');
  ok(/ex\.setLadder\(6\)/.test(html) && /ex\.findBetween\(/.test(html) && /ex\.guess\(/.test(html) && /L\.farey/.test(html) && /F\.choices/.test(html) && /F\.next/.test(html), 'rung 6 pill, Find the biggest between, the guess, the reveal and Go between again are wired to mandel.js');
  ok(/<div class="rung" id="mRung6" hidden>/.test(html) && /id="mGuess" hidden/.test(html) && /id="mFArmsBtn" aria-pressed="false"/.test(html), 'rung 6 starts hidden; guesses hidden until found; arms start unnumbered');
  const r6 = html.indexOf('id="mRung6"');
  ok(['mFindBtn', 'mGuess', 'mFArmsBtn', 'mAgain'].every((id) => html.indexOf(`id="${id}"`) > html.indexOf('<div class="rtools"', r6) && html.lastIndexOf('<div class="rtools"', html.indexOf(`id="${id}"`)) > r6), 'rung 6 buttons are 44px rtools pills');
  ok(/data-en="6 · Bulbs in between" data-zh="6 · 中間嘅泡泡"/.test(html), 'rung 6 pill is EN + 繁中');
  ok(/\.rtools\[hidden\][^{]*\{display:none\}/.test(html) && /\.rung p\[hidden\][^{]*\{display:none\}/.test(html), 'a hidden pill row / line really hides (.rtools is display:flex, which beats the hidden attribute)');
  ok(st && /Also: Spokes/.test(st[1]) && /仲有：觸鬚/.test(st[2]), 'STATUS (EN + 繁中) keeps rung 5 (Spokes) as shipped');
  ok(st && /Also: Bulbs in between/.test(st[1]) && /add the tops, add the bottoms/.test(st[1]) && /Fibonacci/.test(st[1]) && /仲有：中間嘅泡泡/.test(st[2]) && /上面加上面、下面加下面/.test(st[2]) && /Fibonacci/.test(st[2]) && !/Next: bulbs in between/i.test(st[1]) && !/下一步：中間嘅泡泡/.test(st[2]), 'STATUS (EN + 繁中) names the shipped rung 6 (Bulbs in between), not as next');
  // Rung 7: bulbs on bulbs — its own panel after rung 6, pick a parent, fly to a bulb on it, guess its loop.
  ok(html.indexOf('id="mRung7Btn"') > html.indexOf('id="mRung6Btn"') && html.indexOf('id="mRung7Btn"') < html.indexOf('id="mRung1"'), 'rung 7 pill sits after rung 6 in the ladder\'s pill row');
  ok(/data-en="7 · Bulbs on bulbs" data-zh="7 · 泡泡上面嘅泡泡"/.test(html), 'rung 7 pill is EN + 繁中');
  ok(/ex\.setLadder\(7\)/.test(html) && /ex\.bobTo\(/.test(html) && /ex\.bobChild\(/.test(html) && /L\.bob/.test(html) && /B\.choices/.test(html) && /if\(d===7\)\{bobs\(L\)/.test(html), 'rung 7 pill, Pick a parent, Fly to a bulb on it, the guess and the reveal are wired to mandel.js');
  ok(/<div class="rung" id="mRung7" hidden>/.test(html) && /id="mBGuess" hidden/.test(html), 'rung 7 starts hidden; guesses hidden until flown');
  const r7 = html.indexOf('id="mRung7"');
  ok(['mParent', 'mKid', 'mBGuess'].every((id) => html.indexOf(`id="${id}"`) > r7 && /class="rtools"/.test(html.slice(html.lastIndexOf('<div', html.indexOf(`id="${id}"`)), html.indexOf(`id="${id}"`)))), 'rung 7 buttons are 44px rtools pills');
  ok(/data-p="1" data-q="2"/.test(html) && /data-p="1" data-q="3"/.test(html) && [2, 3, 4, 5].every((b) => html.indexOf(`data-b="${b}"`) > r7), 'rung 7 offers parents 1/2, 1/3 and children 1/2 .. 1/5 (matching mandel.js)');
  ok(/data-en="Pick a parent bulb" data-zh="揀一個母泡泡"/.test(html) && /data-en="Fly to a bulb on it[^"]*" data-zh="飛去佢上面嘅一個泡泡/.test(html), 'rung 7 labels are EN + 繁中');
  ok(st && /Also: Bulbs on bulbs/.test(st[1]) && /loops multiply/.test(st[1]) && /2 × 3 = 6/.test(st[1]) && /仲有：泡泡上面嘅泡泡/.test(st[2]) && /循環會相乘/.test(st[2]) && /2 × 3 = 6/.test(st[2]) && !/Next: bulbs on bulbs/i.test(st[1]) && !/下一步：泡泡上面嘅泡泡/.test(st[2]), 'STATUS (EN + 繁中) names the shipped rung 7 (Bulbs on bulbs), not as next');
  // Rung 8: each bulb's Julia set — its own panel after rung 7: pick a bulb, open its Julia set, guess the pieces at the pinch.
  ok(html.indexOf('id="mRung8Btn"') > html.indexOf('id="mRung7Btn"') && html.indexOf('id="mRung8Btn"') < html.indexOf('id="mRung1"'), 'rung 8 pill sits after rung 7 in the ladder\'s pill row');
  ok(/data-en="8 · Each bulb's Julia set" data-zh="8 · 每個泡泡嘅 Julia 集合"/.test(html), 'rung 8 pill is EN + 繁中');
  ok(/ex\.setLadder\(8\)/.test(html) && /ex\.jbPick\(/.test(html) && /ex\.jbOpenJulia\(\)/.test(html) && /L\.jb/.test(html) && /J\.choices/.test(html) && /if\(d===8\)\{jbs\(L\)/.test(html) && /mjg\.addEventListener\('click'/.test(html), 'rung 8 pill, Pick a bulb, Open its Julia set, the guess and the reveal are wired to mandel.js');
  ok(/<div class="rung" id="mRung8" hidden>/.test(html) && /id="mJGuess" hidden/.test(html), 'rung 8 starts hidden; guesses hidden until its Julia set is open');
  const r8 = html.indexOf('id="mRung8"');
  ok(['mJbPick', 'mJbOpen', 'mJGuess'].every((id) => html.indexOf(`id="${id}"`) > r8 && /class="rtools"/.test(html.slice(html.lastIndexOf('<div', html.indexOf(`id="${id}"`)), html.indexOf(`id="${id}"`)))), 'rung 8 buttons are 44px rtools pills');
  const pills = [...html.slice(r8).matchAll(/class="fly" data-p="(\d)" data-q="(\d)"(?: data-b="(\d)")?/g)].slice(0, 6).map((x) => x[1] + '.' + x[2] + (x[3] ? '.1.' + x[3] : ''));
  ok(pills.join() === M.JB_LIST.map((m) => M.jbKey(m)).join(), 'rung 8 offers exactly mandel.js\'s bulbs (' + pills + ')');
  ok(/data-en="Pick a bulb" data-zh="揀一個泡泡"/.test(html) && /data-en="Open its Julia set" data-zh="打開佢嘅 Julia 集合"/.test(html) && /data-en="1\/3 on 1\/2 · loop 6" data-zh="1\/2 上面嘅 1\/3 · 循環 6"/.test(html), 'rung 8 labels are EN + 繁中');
  ok(st && /Also: Each bulb's Julia set/.test(st[1]) && /pinch/.test(st[1]) && /basilica/.test(st[1]) && /Douady rabbit/.test(st[1]) && /2 pinches × 3 pieces = 6/.test(st[1]) && /仲有：每個泡泡嘅 Julia 集合/.test(st[2]) && /夾位/.test(st[2]) && /兔仔/.test(st[2]) && /2 個夾位 × 3 塊 = 6/.test(st[2]) && !/Next: each bulb's Julia set/i.test(st[1]) && !/下一步：每個泡泡嘅 Julia 集合/.test(st[2]), 'STATUS (EN + 繁中) names the shipped rung 8 (Each bulb\'s Julia set), not as next');
  // Rung 9: rays — its own panel after rung 8: pick a bulb, open its Julia set, hop the rays, two questions, binary.
  ok(html.indexOf('id="mRung9Btn"') > html.indexOf('id="mRung8Btn"') && html.indexOf('id="mRung9Btn"') < html.indexOf('id="mRung1"'), 'rung 9 pill sits after rung 8 in the ladder\'s pill row');
  ok(/data-en="9 · Rays" data-zh="9 · 射線"/.test(html), 'rung 9 pill is EN + 繁中');
  ok(/ex\.setLadder\(9\)/.test(html) && /ex\.rayPick\(/.test(html) && /ex\.rayOpenJulia\(\)/.test(html) && /ex\.rayHop\(1\)/.test(html) && /ex\.rayHop\(0\)/.test(html) && /ex\.rayGuess\(/.test(html) && /L\.ray/.test(html) && /if\(d===9\)\{rays\(L\)/.test(html), 'rung 9 pill, Pick a bulb, Open its Julia set, One more hop, the questions and the reveal are wired to mandel.js');
  ok(/<div class="rung" id="mRung9" hidden>/.test(html) && /id="mRayHops" hidden/.test(html) && /id="mRayG1" hidden/.test(html) && /id="mRayG2" hidden/.test(html) && /id="mRayTab" hidden/.test(html), 'rung 9 starts hidden; hops, questions and the binary table hidden until its Julia set is open');
  const r9 = html.indexOf('id="mRung9"');
  ok(r9 > html.indexOf('id="mRung8"') && ['mRayPick', 'mRayOpen', 'mRayHop', 'mRayG1', 'mRayG2'].every((id) => html.indexOf(`id="${id}"`) > r9 && /class="rtools"/.test(html.slice(html.lastIndexOf('<div', html.indexOf(`id="${id}"`)), html.indexOf(`id="${id}"`) + 40))), 'rung 9 buttons are 44px rtools pills');
  const pills9 = [...html.slice(r9).matchAll(/class="fly" data-p="(\d)" data-q="(\d)"/g)].slice(0, 4).map((x) => x[1] + '.' + x[2]);
  ok(pills9.join() === M.RAY_LIST.map((m) => M.rayKey(m)).join(), 'rung 9 offers exactly mandel.js\'s bulbs (' + pills9 + ')');
  ok(/data-en="1\/3 · 3 rays" data-zh="1\/3 · 3 條射線"/.test(html) && /data-en="In binary" data-zh="二進制"/.test(html) && /data-en="One more hop" data-zh="再跳一下"/.test(html.slice(r9)), 'rung 9 labels are EN + 繁中');
  ok(st && /Also: Rays —/.test(st[1]) && /1\/7, 2\/7, 4\/7/.test(st[1]) && /doubles every angle/.test(st[1]) && /8\/7 = 1 \+ 1\/7/.test(st[1]) && /0\.001001…/.test(st[1]) && /仲有：射線/.test(st[2]) && /1\/7、2\/7、4\/7/.test(st[2]) && /加倍/.test(st[2]) && /0\.001001…/.test(st[2]) && !/Next: rays —/.test(st[1]) && !/下一步：射線/.test(st[2]), 'STATUS (EN + 繁中) names the shipped rung 9 (Rays), not as next');
  // Rung 10: rays on the Mandelbrot set — its own panel after rung 9: pick a bulb, its wake, tap the two angles.
  ok(html.indexOf('id="mRung10Btn"') > html.indexOf('id="mRung9Btn"') && html.indexOf('id="mRung10Btn"') < html.indexOf('id="mRung1"'), 'rung 10 pill sits after rung 9 in the ladder\'s pill row');
  ok(/data-en="10 · Rays on the Mandelbrot set" data-zh="10 · Mandelbrot 集合上面嘅射線"/.test(html), 'rung 10 pill is EN + 繁中');
  ok(/ex\.setLadder\(10\)/.test(html) && /ex\.wakePick\(/.test(html) && /ex\.wakeGuess\(/.test(html) && /L\.wake/.test(html) && /if\(d===10\)\{wakes\(L\)/.test(html), 'rung 10 pill, Pick a bulb and the two-angle answer are wired to mandel.js');
  ok(/<div class="rung" id="mRung10" hidden>/.test(html) && /id="mWakeG" hidden/.test(html) && /id="mWakeReveal" aria-live="polite" data-en="" data-zh="" hidden/.test(html), 'rung 10 starts hidden; its choices and reveal hidden until it opens');
  const r10 = html.indexOf('id="mRung10"');
  ok(r10 > html.indexOf('id="mRung9"') && ['mWakePick', 'mWakeG'].every((id) => html.indexOf(`id="${id}"`) > r10 && /class="rtools"/.test(html.slice(html.lastIndexOf('<div', html.indexOf(`id="${id}"`)), html.indexOf(`id="${id}"`) + 40))), 'rung 10 buttons are 44px rtools pills');
  const pills10 = [...html.slice(r10).matchAll(/class="fly" data-p="(\d)" data-q="(\d)"/g)].slice(0, 4).map((x) => x[1] + '.' + x[2]);
  ok(pills10.join() === M.WAKE_LIST.map((m) => M.wakeKey(m)).join(), 'rung 10 offers exactly mandel.js\'s bulbs (' + pills10 + ')');
  ok(/data-en="1\/3 bulb" data-zh="1\/3 泡泡"/.test(html) && /1\/\(2\^q − 1\) of a turn/.test(html.slice(r10)) && /1\/\(2\^q − 1\) 個圈/.test(html.slice(r10)), 'rung 10 labels and its Why are EN + 繁中');
  ok(st && /Also: Rays on the Mandelbrot set/.test(st[1]) && /1\/7 and 2\/7/.test(st[1]) && /wake/.test(st[1]) && /1\/\(2\^q − 1\)/.test(st[1]) && /仲有：Mandelbrot 集合上面嘅射線/.test(st[2]) && /1\/7 同 2\/7/.test(st[2]) && /尾流/.test(st[2]) && /1\/\(2\^q − 1\)/.test(st[2]) && !/Next: rays on the Mandelbrot set/.test(st[1]) && !/下一步：Mandelbrot 集合上面嘅射線/.test(st[2]), 'STATUS (EN + 繁中) names the shipped rung 10 (Rays on the Mandelbrot set), not as next');
  // Rung 11: where does a ray land? — its own panel after rung 10: pick or step an angle, guess root or tip, the chain.
  ok(html.indexOf('id="mRung11Btn"') > html.indexOf('id="mRung10Btn"') && html.indexOf('id="mRung11Btn"') < html.indexOf('id="mRung1"'), 'rung 11 pill sits after rung 10 in the ladder\'s pill row');
  ok(/data-en="11 · Where does a ray land\?" data-zh="11 · 射線落喺邊？"/.test(html), 'rung 11 pill is EN + 繁中');
  ok(/ex\.setLadder\(11\)/.test(html) && /ex\.landPick\(/.test(html) && /ex\.landStep\(/.test(html) && /ex\.landGuess\(/.test(html) && /L\.land/.test(html) && /if\(d===11\)\{lands\(L\)/.test(html), 'rung 11 pill, Pick an angle, the steppers and the guess are wired to mandel.js');
  ok(/<div class="rung" id="mRung11" hidden>/.test(html) && /id="mLandG" hidden/.test(html) && /id="mLandReveal" aria-live="polite" data-en="" data-zh="" hidden/.test(html) && /id="mLandBinRow" hidden/.test(html), 'rung 11 starts hidden; its guess, reveal and binary hidden until it opens');
  const r11 = html.indexOf('id="mRung11"');
  ok(r11 > r10 && ['mLandPick', 'mLandStep', 'mLandG'].every((id) => html.indexOf(`id="${id}"`) > r11 && /class="rtools"/.test(html.slice(html.lastIndexOf('<div', html.indexOf(`id="${id}"`)), html.indexOf(`id="${id}"`) + 40))), 'rung 11 buttons are 44px rtools pills');
  const pills11 = [...html.slice(r11, html.indexOf('id="mRung12"')).matchAll(/class="fly" data-k="(\d+)" data-n="(\d+)"/g)].map((x) => x[1] + '.' + x[2]);
  ok(pills11.join() === M.LAND_LIST.map((m) => M.landKey(m)).join(), 'rung 11 offers exactly mandel.js\'s angles (' + pills11 + ')');
  const steps11 = [...html.slice(r11, html.indexOf('id="mRung12"')).matchAll(/data-dk="(-?\d)" data-dn="(-?\d)" data-en="([^"]+)" data-zh="([^"]+)"/g)].map((x) => x.slice(1).join(':'));
  ok(steps11.join('|') === '-1:0:Top −:上面 −|1:0:Top +:上面 +|0:-1:Bottom −:下面 −|0:1:Bottom +:下面 +', 'rung 11 steppers: top ±, bottom ±, EN + 繁中');
  ok(/data-g="root"[^>]*data-en="A bulb's root" data-zh="泡泡嘅根"/.test(html) && /data-g="tip"[^>]*data-en="An antenna tip" data-zh="觸鬚嘅尖"/.test(html) && /An odd bottom always comes back/.test(html.slice(r11)) && /分母單數嘅角度一定會返原位/.test(html.slice(r11)), 'rung 11 guess (root / tip) and its Why are EN + 繁中');
  ok(st && /Also: Where does a ray land\?/.test(st[1]) && /odd bottom/.test(st[1]) && /even bottom/.test(st[1]) && /1\/6 on c = i/.test(st[1]) && /1\/2 on −2/.test(st[1]) && /仲有：射線落喺邊？/.test(st[2]) && /分母單數/.test(st[2]) && /分母雙數/.test(st[2]) && /1\/6 落喺 c = i/.test(st[2]) && !/Next: where any ray lands/.test(st[1]) && !/下一步：任何射線落喺邊/.test(st[2]), 'STATUS (EN + 繁中) names the shipped rung 11 (Where does a ray land?), not as next');
  // Rung 12: which ray is its partner? — its own panel after rung 11: pick or step an odd-bottom angle, pick its partner.
  ok(html.indexOf('id="mRung12Btn"') > html.indexOf('id="mRung11Btn"') && html.indexOf('id="mRung12Btn"') < html.indexOf('id="mRung1"'), 'rung 12 pill sits after rung 11 in the ladder\'s pill row');
  ok(/data-en="12 · Which ray is its partner\?" data-zh="12 · 邊條射線係佢嘅拍檔？"/.test(html), 'rung 12 pill is EN + 繁中');
  ok(/ex\.setLadder\(12\)/.test(html) && /ex\.pairPick\(/.test(html) && /ex\.pairStep\(/.test(html) && /ex\.pairGuess\(/.test(html) && /L\.pair/.test(html) && /if\(d===12\)\{pairs\(L\)/.test(html), 'rung 12 pill, Pick an angle, the steppers and the partner guess are wired to mandel.js');
  ok(/<div class="rung" id="mRung12" hidden>/.test(html) && /id="mPairG" hidden/.test(html) && /id="mPairReveal" aria-live="polite" data-en="" data-zh="" hidden/.test(html) && /id="mPairBinRow" hidden/.test(html), 'rung 12 starts hidden; its guesses, reveal and binary hidden until it opens');
  const r12 = html.indexOf('id="mRung12"');
  ok(r12 > r11 && ['mPairPick', 'mPairStep', 'mPairG'].every((id) => html.indexOf(`id="${id}"`) > r12 && /class="rtools"/.test(html.slice(html.lastIndexOf('<div', html.indexOf(`id="${id}"`)), html.indexOf(`id="${id}"`) + 40))), 'rung 12 buttons are 44px rtools pills');
  const pills12 = [...html.slice(r12, html.indexOf('id="mRung13"')).matchAll(/class="fly" data-k="(\d+)" data-n="(\d+)"/g)].map((x) => x[1] + '.' + x[2]);
  ok(pills12.join() === M.PAIR_LIST.map((m) => M.pairKey(m)).join(), 'rung 12 offers exactly mandel.js\'s angles (' + pills12 + ')');
  const steps12 = [...html.slice(r12, html.indexOf('id="mRung13"')).matchAll(/data-dk="(-?\d)" data-dn="(-?\d)" data-en="([^"]+)" data-zh="([^"]+)"/g)].map((x) => x.slice(1).join(':'));
  ok(steps12.join('|') === '-1:0:Top −:上面 −|1:0:Top +:上面 +|0:-1:Bottom −:下面 −|0:1:Bottom +:下面 +', 'rung 12 steppers: top ±, bottom ±, EN + 繁中');
  ok(/Lavaurs/.test(html.slice(r12)) && /never cross/.test(html.slice(r12)) && /永遠唔會交叉/.test(html.slice(r12)), 'rung 12 Why (Lavaurs: arcs never cross) is EN + 繁中');
  ok(st && /Also: Which ray is its partner\?/.test(st[1]) && /1\/7 with 2\/7/.test(st[1]) && /1\/5 with 4\/15/.test(st[1]) && /never cross/.test(st[1]) && /仲有：邊條射線係佢嘅拍檔？/.test(st[2]) && /1\/7 同 2\/7/.test(st[2]) && /1\/5 同 4\/15/.test(st[2]) && /永遠唔會交叉/.test(st[2]) && !/Next: which rays pair up/.test(st[1]) && !/下一步：邊兩條射線成對/.test(st[2]), 'STATUS (EN + 繁中) names the shipped rung 12 (Which ray is its partner?), not as next');
  // Rung 13: small copies — its own panel after rung 12: pick a copy and a big-set angle, tune it in, guess the loop.
  ok(html.indexOf('id="mRung13Btn"') > html.indexOf('id="mRung12Btn"') && html.indexOf('id="mRung13Btn"') < html.indexOf('id="mRung1"'), 'rung 13 pill sits after rung 12 in the ladder\'s pill row');
  ok(/data-en="13 · Small copies" data-zh="13 · 細複製品"/.test(html), 'rung 13 pill is EN + 繁中');
  ok(/ex\.setLadder\(13\)/.test(html) && /ex\.copyPick\(/.test(html) && /ex\.tunePick\(/.test(html) && /ex\.tuneGuess\(/.test(html) && /L\.copy/.test(html) && /if\(d===13\)\{copies\(L\)/.test(html), 'rung 13 pill, the copy and angle pills and the loop guess are wired to mandel.js');
  ok(/<div class="rung" id="mRung13" hidden>/.test(html) && /id="mCopyG" hidden/.test(html) && /id="mCopyReveal" aria-live="polite" data-en="" data-zh="" hidden/.test(html) && /id="mCopyBinRow" hidden/.test(html), 'rung 13 starts hidden; its guesses, reveal and binary hidden until it opens');
  const r13 = html.indexOf('id="mRung13"'), r13e = html.indexOf('<p class="hint" id="juliaNote"');
  ok(r13 > html.indexOf('id="mRung12"') && ['mCopyPick', 'mTunePick', 'mCopyG'].every((id) => html.indexOf(`id="${id}"`) > r13 && /class="rtools"/.test(html.slice(html.lastIndexOf('<div', html.indexOf(`id="${id}"`)), html.indexOf(`id="${id}"`) + 40))), 'rung 13 buttons are 44px rtools pills');
  const sec13 = (id) => { const a = html.indexOf(`id="${id}"`); return html.slice(a, html.indexOf('</div>', a)); };
  const copies13 = [...sec13('mCopyPick').matchAll(/class="fly" data-k="(\d+)" data-n="(\d+)"[^>]*>([^<]+)</g)];
  ok(copies13.map((x) => x[1] + '.' + x[2]).join() === M.COPY_LIST.map(M.copyKey).join() && copies13.every((x) => { const W = M.pairing({ k: +x[1], n: +x[2] }); return x[3] === W.lo.join('/') + ' · ' + W.hi.join('/'); }), 'rung 13 offers exactly mandel.js\'s copies, each named by its two rays (' + copies13.map((x) => x[3]) + ')');
  const tunes13 = [...sec13('mTunePick').matchAll(/class="fly" data-k="(\d+)" data-n="(\d+)"/g)].map((x) => x[1] + '.' + x[2]);
  ok(tunes13.join() === M.TUNE_LIST.map(M.copyKey).join(), 'rung 13 tunes exactly mandel.js\'s big-set angles (' + tunes13 + ')');
  ok(/Douady and Hubbard called it tuning/.test(html.slice(r13, r13e)) && /Douady 同 Hubbard 叫佢做調諧/.test(html.slice(r13, r13e)), 'rung 13 Why (tuning: 0 → A, 1 → B) is EN + 繁中');
  ok(st && /Also: Small copies/.test(st[1]) && /0 → 011, 1 → 100/.test(st[1]) && /28\/63/.test(st[1]) && /2 × 3 = 6/.test(st[1]) && /仲有：細複製品/.test(st[2]) && /0 → 011，1 → 100/.test(st[2]) && /28\/63/.test(st[2]) && /2 × 3 = 6/.test(st[2]) && !/Next: small copies/.test(st[1]) && !/下一步：細複製品/.test(st[2]), 'STATUS (EN + 繁中) names the shipped rung 13 (Small copies), not as next');
  // Rung 14: tips of a copy — its own panel after rung 13: pick a copy and an even-bottom angle, tune it in (head too), guess the hops.
  ok(html.indexOf('id="mRung14Btn"') > html.indexOf('id="mRung13Btn"') && html.indexOf('id="mRung14Btn"') < html.indexOf('id="mRung1"'), 'rung 14 pill sits after rung 13 in the ladder\'s pill row');
  ok(/data-en="14 · Tips of a copy" data-zh="14 · 複製品嘅尖"/.test(html), 'rung 14 pill is EN + 繁中');
  ok(/ex\.setLadder\(14\)/.test(html) && /ex\.tipCopyPick\(/.test(html) && /ex\.tipPick\(/.test(html) && /ex\.tipGuess\(/.test(html) && /L\.tip\b/.test(html) && /if\(d===14\)\{tips\(L\)/.test(html), 'rung 14 pill, the copy and angle pills and the hop guess are wired to mandel.js');
  ok(/<div class="rung" id="mRung14" hidden>/.test(html) && /id="mTipG" hidden/.test(html) && /id="mTipReveal" aria-live="polite" data-en="" data-zh="" hidden/.test(html) && /id="mTipBinRow" hidden/.test(html), 'rung 14 starts hidden; its guesses, reveal and binary hidden until it opens');
  const r14 = html.indexOf('id="mRung14"'), lad = html.slice(html.indexOf('id="mLadder"'), html.indexOf('<p class="hint" id="juliaNote"'));
  ok(r14 > html.indexOf('id="mRung13"') && lad.indexOf('id="mRung14"') > 0 && ['mTipCopyPick', 'mTipPick', 'mTipG'].every((id) => html.indexOf(`id="${id}"`) > r14 && /class="rtools"/.test(html.slice(html.lastIndexOf('<div', html.indexOf(`id="${id}"`)), html.indexOf(`id="${id}"`) + 40))), 'rung 14 sits inside the ladder; its buttons are 44px rtools pills');
  // The ladder's rung panels are siblings: rung 14 opens and closes inside #mLadder (balanced divs).
  const lad14 = html.slice(html.indexOf('<div class="ladder" id="mLadder"'));
  let depth = 0, closeAt = -1;
  for (const m of lad14.matchAll(/<div\b|<\/div>/g)) { depth += m[0] === '</div>' ? -1 : 1; if (!depth) { closeAt = m.index; break; } }
  ok(closeAt > lad14.indexOf('id="mRung14"') && lad14.indexOf('id="mRung14"') > 0, 'rung 14\'s panel closes before #mLadder does');
  const copies14 = [...sec13('mTipCopyPick').matchAll(/class="fly" data-k="(\d+)" data-n="(\d+)"[^>]*>([^<]+)</g)];
  ok(copies14.map((x) => x[1] + '.' + x[2]).join() === M.COPY_LIST.map(M.copyKey).join() && copies14.every((x) => { const W = M.pairing({ k: +x[1], n: +x[2] }); return x[3] === W.lo.join('/') + ' · ' + W.hi.join('/'); }), 'rung 14 offers exactly mandel.js\'s copies, each named by its two rays');
  const tips14 = [...sec13('mTipPick').matchAll(/class="fly" data-k="(\d+)" data-n="(\d+)"/g)].map((x) => x[1] + '.' + x[2]);
  ok(tips14.join() === M.TIP_LIST.map(M.copyKey).join(), 'rung 14 tunes exactly mandel.js\'s even-bottom angles (' + tips14 + ')');
  ok(M.TIP_LIST.every((t) => new RegExp("TIPB=\\{[^}]*'" + M.copyKey(t) + "'").test(html) && new RegExp("TIPO=\\{[^}]*'" + M.copyKey(t) + "'").test(html)), 'rung 14 names every angle\'s big-set point and the copy\'s twin');
  ok(/An even bottom has a head/.test(html.slice(r14)) && /−1\.7903/.test(html.slice(r14)) && /分母雙數嘅角度有個頭/.test(html.slice(r14)), 'rung 14 Why (the head grows p times: p × the hops) is EN + 繁中');
  ok(st && /Also: Tips of a copy/.test(st[1]) && /0\.100 011 011… = 31\/56/.test(st[1]) && /−1\.7903/.test(st[1]) && /1 × 3 = 3 hops/.test(st[1]) && /仲有：複製品嘅尖/.test(st[2]) && /0\.100 011 011… = 31\/56/.test(st[2]) && /1 × 3 = 3 下/.test(st[2]) && !/Next: tips of a copy/.test(st[1]) && !/下一步：複製品嘅尖/.test(st[2]), 'STATUS (EN + 繁中) names the shipped rung 14 (Tips of a copy), not as next');
  // Rung 15: forks of a copy — its own panel after rung 14: pick a copy and a fork, guess how many rays land on the copy's fork.
  ok(html.indexOf('id="mRung15Btn"') > html.indexOf('id="mRung14Btn"') && html.indexOf('id="mRung15Btn"') < html.indexOf('id="mRung1"'), 'rung 15 pill sits after rung 14 in the ladder\'s pill row');
  ok(/data-en="15 · Forks of a copy" data-zh="15 · 複製品嘅分叉"/.test(html), 'rung 15 pill is EN + 繁中');
  ok(/ex\.setLadder\(15\)/.test(html) && /ex\.forkCopyPick\(/.test(html) && /ex\.forkPick\(/.test(html) && /ex\.forkGuess\(/.test(html) && /L\.fork\b/.test(html) && /if\(d===15\)\{forks\(L\)/.test(html), 'rung 15 pill, the copy and fork pills and the ray-count guess are wired to mandel.js');
  ok(/<div class="rung" id="mRung15" hidden>/.test(html) && /id="mForkG" hidden/.test(html) && /id="mForkReveal" aria-live="polite" data-en="" data-zh="" hidden/.test(html) && /id="mForkBinRow" hidden/.test(html), 'rung 15 starts hidden; its guesses, reveal and binary hidden until it opens');
  const r15 = html.indexOf('id="mRung15"'), lad15 = html.slice(html.indexOf('<div class="ladder" id="mLadder"'));
  let depth15 = 0, close15 = -1;
  for (const m of lad15.matchAll(/<div\b|<\/div>/g)) { depth15 += m[0] === '</div>' ? -1 : 1; if (!depth15) { close15 = m.index; break; } }
  ok(r15 > html.indexOf('id="mRung14"') && close15 > lad15.indexOf('id="mRung15"') && lad15.indexOf('id="mRung15"') > 0 && ['mForkCopyPick', 'mForkPick', 'mForkG'].every((id) => html.indexOf(`id="${id}"`) > r15 && /class="rtools"/.test(html.slice(html.lastIndexOf('<div', html.indexOf(`id="${id}"`)), html.indexOf(`id="${id}"`) + 40))), 'rung 15 sits inside the ladder (closes before #mLadder does); its buttons are 44px rtools pills');
  const copies15 = [...sec13('mForkCopyPick').matchAll(/class="fly" data-k="(\d+)" data-n="(\d+)"[^>]*>([^<]+)</g)];
  ok(copies15.map((x) => x[1] + '.' + x[2]).join() === M.COPY_LIST.map(M.copyKey).join() && copies15.every((x) => { const W = M.pairing({ k: +x[1], n: +x[2] }); return x[3] === W.lo.join('/') + ' · ' + W.hi.join('/'); }), 'rung 15 offers exactly mandel.js\'s copies, each named by its two rays');
  const forks15 = [...sec13('mForkPick').matchAll(/class="fly" data-k="(\d+)" data-n="(\d+)"[^>]*data-en="([^"]+)" data-zh="([^"]+)"/g)];
  ok(forks15.map((x) => x[1] + '.' + x[2]).join() === M.FORK_LIST.map(M.copyKey).join() && forks15.every((x) => x[3] === `${x[1]}/${x[2]} bulb` && x[4] === `${x[1]}/${x[2]} 泡泡`), 'rung 15 offers exactly mandel.js\'s forks, EN + 繁中 (' + forks15.map((x) => x[1] + '/' + x[2]) + ')');
  ok(M.FORK_LIST.every((f) => new RegExp("FORKB=\\{[^}]*'" + M.copyKey(f) + "'").test(html)), 'rung 15 names every fork\'s point on the big set');
  ok(/a fork has more/.test(html.slice(r15)) && /keeps the order/.test(html.slice(r15)) && /調諧仲保持次序/.test(html.slice(r15)), 'rung 15 Why (each ray one twin, the order kept) is EN + 繁中');
  ok(/\.rung \.bin\.rows\{[^}]*overflow-wrap:anywhere/.test(html) && /class="bin rows" id="mForkBin"/.test(html), 'rung 15\'s long binary rows wrap inside the panel (no sideways scroll)');
  ok(st && /Also: Forks of a copy/.test(st[1]) && /9\/56, 11\/56, 15\/56/.test(st[1]) && /−1\.7577 \+ 0\.0177i/.test(st[1]) && /3 × 3 = 9 hops/.test(st[1]) && /仲有：複製品嘅分叉/.test(st[2]) && /9\/56、11\/56、15\/56/.test(st[2]) && /3 × 3 = 9 下/.test(st[2]) && !/Next: forks of a copy/.test(st[1]) && !/下一步：複製品嘅分叉/.test(st[2]), 'STATUS (EN + 繁中) names the shipped rung 15 (Forks of a copy), not as next');
  // Rung 16: arms of a copy's fork.
  ok(html.indexOf('id="mRung16Btn"') > html.indexOf('id="mRung15Btn"') && html.indexOf('id="mRung16Btn"') < html.indexOf('id="mRung1"'), 'rung 16 pill sits after rung 15 in the ladder\'s pill row');
  ok(/data-en="16 · Arms of a copy's fork" data-zh="16 · 複製品分叉嘅支"/.test(html), 'rung 16 pill is EN + 繁中');
  ok(/ex\.setLadder\(16\)/.test(html) && /ex\.armsCopyPick\(/.test(html) && /ex\.armsForkPick\(/.test(html) && /ex\.armsSide\(/.test(html) && /ex\.armsGuess\(/.test(html) && /L\.arms\b/.test(html) && /if\(d===16\)\{arms\(L\)/.test(html), 'rung 16 pill, the copy, fork and side pills and the arm guess are wired to mandel.js');
  ok(/<div class="rung" id="mRung16" hidden>/.test(html) && /id="mArmG" hidden/.test(html) && /id="mArmReveal" aria-live="polite" data-en="" data-zh="" hidden/.test(html), 'rung 16 starts hidden; its guesses and reveal hidden until it opens');
  const r16 = html.indexOf('id="mRung16"'), lad16 = html.slice(html.indexOf('<div class="ladder" id="mLadder"'));
  let depth16 = 0, close16 = -1;
  for (const m of lad16.matchAll(/<div\b|<\/div>/g)) { depth16 += m[0] === '</div>' ? -1 : 1; if (!depth16) { close16 = m.index; break; } }
  ok(r16 > html.indexOf('id="mRung15"') && close16 > lad16.indexOf('id="mRung16"') && lad16.indexOf('id="mRung16"') > 0 && ['mArmCopyPick', 'mArmPick', 'mArmSide', 'mArmG'].every((id) => html.indexOf(`id="${id}"`) > r16 && /class="rtools"/.test(html.slice(html.lastIndexOf('<div', html.indexOf(`id="${id}"`)), html.indexOf(`id="${id}"`) + 40))), 'rung 16 sits inside the ladder (closes before #mLadder does); its buttons are 44px rtools pills');
  const copies16 = [...sec13('mArmCopyPick').matchAll(/class="fly" data-k="(\d+)" data-n="(\d+)"[^>]*>([^<]+)</g)];
  ok(copies16.map((x) => x[1] + '.' + x[2]).join() === M.COPY_LIST.map(M.copyKey).join() && copies16.every((x) => { const W = M.pairing({ k: +x[1], n: +x[2] }); return x[3] === W.lo.join('/') + ' · ' + W.hi.join('/'); }), 'rung 16 offers exactly mandel.js\'s copies, each named by its two rays');
  const forks16 = [...sec13('mArmPick').matchAll(/class="fly" data-k="(\d+)" data-n="(\d+)"[^>]*data-en="([^"]+)" data-zh="([^"]+)"/g)];
  ok(forks16.map((x) => x[1] + '.' + x[2]).join() === M.FORK_LIST.map(M.copyKey).join() && forks16.every((x) => x[3] === `${x[1]}/${x[2]} bulb` && x[4] === `${x[1]}/${x[2]} 泡泡`), 'rung 16 offers exactly mandel.js\'s forks, EN + 繁中');
  ok(/data-side="copy"[^>]*data-en="The copy's fork" data-zh="複製品嘅分叉"/.test(html) && /data-side="big"[^>]*data-en="The big set's junction" data-zh="大集合嘅分叉點"/.test(html), 'rung 16 flies side by side between the copy\'s fork and the big set\'s junction, EN + 繁中');
  ok(/covered in hairs/.test(html.slice(r16)) && /as many arms as rays/.test(html.slice(r16)) && /長滿毛/.test(html.slice(r16)) && /射線有幾多條，支就有幾多條/.test(html.slice(r16)), 'rung 16 Why (hairs cross too; the rays cut the circle, one arm between neighbours) is EN + 繁中');
  ok(st && /Also: Tips of a copy/.test(st[1]) && /Also: Forks of a copy/.test(st[1]) && /仲有：複製品嘅尖/.test(st[2]) && /仲有：複製品嘅分叉/.test(st[2]), 'STATUS (EN + 繁中) keeps rungs 14 and 15 as shipped');
  ok(st && /Also: Arms of a copy's fork/.test(st[1]) && /6 times round 3\/7 · 4\/7's three-arm fork at −1\.7577 \+ 0\.0177i/.test(st[1]) && /as many arms as rays/.test(st[1]) && /仲有：複製品分叉嘅支/.test(st[2]) && /碰到 6 次/.test(st[2]) && !/Next: arms of a copy's fork/.test(st[1]) && !/下一步：複製品分叉嘅支/.test(st[2]), 'STATUS (EN + 繁中) names the shipped rung 16 (Arms of a copy\'s fork), not as next');
  const A37 = M.forkArms({ k: 3, n: 7 }, { k: 1, n: 3 });
  ok(A37.crossings === 6 && A37.n === 3, 'STATUS\'s numbers hold: 6 crossings, 3 arms round 3/7 · 4/7\'s 1/3 fork');
  // Rung 17: the set and its Julia set.
  ok(html.indexOf('id="mRung17Btn"') > html.indexOf('id="mRung16Btn"') && html.indexOf('id="mRung17Btn"') < html.indexOf('id="mRung1"'), 'rung 17 pill sits after rung 16 in the ladder\'s pill row');
  ok(/data-en="17 · The set and its Julia set" data-zh="17 · 集合同佢嘅 Julia 集合"/.test(html), 'rung 17 pill is EN + 繁中');
  ok(/ex\.setLadder\(17\)/.test(html) && /ex\.twinCopyPick\(/.test(html) && /ex\.twinForkPick\(/.test(html) && /ex\.twinSide\(/.test(html) && /ex\.twinGuess\(/.test(html) && /L\.twin\b/.test(html) && /if\(d===17\)\{twins\(L\)/.test(html) && /mR17\.hidden=d!==17/.test(html), 'rung 17 pill, the copy, fork and side pills and the arm guess are wired to mandel.js');
  ok(/<div class="rung" id="mRung17" hidden>/.test(html) && /id="mTwinG" hidden/.test(html) && /id="mTwinReveal" aria-live="polite" data-en="" data-zh="" hidden/.test(html), 'rung 17 starts hidden; its guesses and reveal hidden until it opens');
  const r17 = html.indexOf('id="mRung17"'), lad17 = html.slice(html.indexOf('<div class="ladder" id="mLadder"')), sec17 = (id) => html.slice(html.indexOf(`id="${id}"`), html.indexOf('</div>', html.indexOf(`id="${id}"`)));
  ok(r17 > html.indexOf('id="mRung16"') && lad17.indexOf('id="mRung17"') > 0 && html.indexOf('id="mRung17"') < html.indexOf('id="juliaNote"') && ['mTwinCopyPick', 'mTwinPick', 'mTwinSide', 'mTwinG'].every((id) => html.indexOf(`id="${id}"`) > r17 && /class="rtools"/.test(html.slice(html.lastIndexOf('<div', html.indexOf(`id="${id}"`)), html.indexOf(`id="${id}"`) + 40))), 'rung 17 sits inside the ladder; its buttons are 44px rtools pills');
  const copies17 = [...sec17('mTwinCopyPick').matchAll(/class="fly" data-k="(\d+)" data-n="(\d+)"[^>]*>([^<]+)</g)];
  ok(copies17.map((x) => x[1] + '.' + x[2]).join() === M.COPY_LIST.map(M.copyKey).join() && copies17.every((x) => { const W = M.pairing({ k: +x[1], n: +x[2] }); return x[3] === W.lo.join('/') + ' · ' + W.hi.join('/'); }), 'rung 17 offers exactly mandel.js\'s copies, each named by its two rays');
  const forks17 = [...sec17('mTwinPick').matchAll(/class="fly" data-k="(\d+)" data-n="(\d+)"[^>]*data-en="([^"]+)" data-zh="([^"]+)"/g)];
  ok(forks17.map((x) => x[1] + '.' + x[2]).join() === M.FORK_LIST.map(M.copyKey).join() && forks17.every((x) => x[3] === `${x[1]}/${x[2]} bulb` && x[4] === `${x[1]}/${x[2]} 泡泡`), 'rung 17 offers exactly mandel.js\'s forks, EN + 繁中');
  ok(/data-side="julia"[^>]*data-en="The Julia set at z = c" data-zh="Julia 集合，z = c"/.test(html) && /data-side="mandel"[^>]*data-en="The Mandelbrot set at c" data-zh="Mandelbrot 集合，c"/.test(html), 'rung 17 flies side by side between the Julia set at z = c and the Mandelbrot set at c, EN + 繁中');
  ok(/Tan Lei/.test(html.slice(r17)) && /lands on z = c/.test(html.slice(r17)) && /譚蕾/.test(html.slice(r17)) && /落喺 z = c/.test(html.slice(r17)), 'rung 17 Why (Tan Lei; a parameter ray lands on c exactly when the Julia ray of the same angle lands on z = c) is EN + 繁中');
  ok(st && /Also: The set and its Julia set/.test(st[1]) && /6 times round 3\/7 · 4\/7's fork at −1\.7577 \+ 0\.0177i/.test(st[1]) && /3 arms, as many as the Mandelbrot set's 3 at c/.test(st[1]) && /仲有：集合同佢嘅 Julia 集合/.test(st[2]) && /碰到 Julia 集合 6 次/.test(st[2]) && !/Next: the set and its Julia set/.test(st[1]) && !/下一步：集合同佢嘅 Julia 集合/.test(st[2]), 'STATUS (EN + 繁中) names the shipped rung 17 (The set and its Julia set), not as next');
  const J37 = M.juliaArms({ k: 3, n: 7 }, { k: 1, n: 3 });
  ok(J37.crossings === 6 && J37.n === 3 && M.forkArms({ k: 3, n: 7 }, { k: 1, n: 3 }).n === 3, 'STATUS\'s numbers hold: the Julia walk meets J_c 6 times, 3 arms at z = c, 3 at c');
  // Rung 18: the turn and the stretch.
  ok(html.indexOf('id="mRung18Btn"') > html.indexOf('id="mRung17Btn"') && html.indexOf('id="mRung18Btn"') < html.indexOf('id="mRung1"'), 'rung 18 pill sits after rung 17 in the ladder\'s pill row');
  ok(/data-en="18 · The turn and the stretch" data-zh="18 · 轉同拉"/.test(html), 'rung 18 pill is EN + 繁中');
  ok(/ex\.setLadder\(18\)/.test(html) && /ex\.turnCopyPick\(/.test(html) && /ex\.turnForkPick\(/.test(html) && /ex\.turnSide\(/.test(html) && /ex\.turnDepthPick\(/.test(html) && /ex\.turnGuess\(/.test(html) && /L\.turn\b/.test(html) && /if\(d===18\)\{turns\(L\)/.test(html) && /mR18\.hidden=d!==18/.test(html), 'rung 18 pill, the copy, fork, side and depth pills and the turn guess are wired to mandel.js');
  ok(/<div class="rung" id="mRung18" hidden>/.test(html) && /id="mTurnG" hidden/.test(html) && /id="mTurnReveal" aria-live="polite" data-en="" data-zh="" hidden/.test(html), 'rung 18 starts hidden; its guesses and reveal hidden until it opens');
  const r18 = html.indexOf('id="mRung18"'), lad18 = html.slice(html.indexOf('<div class="ladder" id="mLadder"')), sec18 = (id) => html.slice(html.indexOf(`id="${id}"`), html.indexOf('</div>', html.indexOf(`id="${id}"`)));
  ok(r18 > html.indexOf('id="mRung17"') && lad18.indexOf('id="mRung18"') > 0 && r18 < html.indexOf('id="juliaNote"') && ['mTurnCopyPick', 'mTurnPick', 'mTurnSide', 'mTurnDepth', 'mTurnG'].every((id) => html.indexOf(`id="${id}"`) > r18 && /class="rtools"/.test(html.slice(html.lastIndexOf('<div', html.indexOf(`id="${id}"`)), html.indexOf(`id="${id}"`) + 40))), 'rung 18 sits inside the explorer ladder, after rung 17; its pills are 44px rtools');
  const copies18 = [...sec18('mTurnCopyPick').matchAll(/class="fly" data-k="(\d+)" data-n="(\d+)"[^>]*>([^<]+)</g)];
  ok(copies18.map((x) => x[1] + '.' + x[2]).join() === M.COPY_LIST.map(M.copyKey).join() && copies18.every((x) => { const W = M.pairing({ k: +x[1], n: +x[2] }); return x[3] === W.lo.join('/') + ' · ' + W.hi.join('/'); }), 'rung 18 offers exactly mandel.js\'s copies, each named by its two rays');
  const forks18 = [...sec18('mTurnPick').matchAll(/class="fly" data-k="(\d+)" data-n="(\d+)"[^>]*data-en="([^"]+)" data-zh="([^"]+)"/g)];
  ok(forks18.map((x) => x[1] + '.' + x[2]).join() === M.FORK_LIST.map(M.copyKey).join() && forks18.every((x) => x[3] === `${x[1]}/${x[2]} bulb` && x[4] === `${x[1]}/${x[2]} 泡泡`), 'rung 18 offers exactly mandel.js\'s forks, EN + 繁中');
  const depths18 = [...sec18('mTurnDepth').matchAll(/class="fly" data-d="(\d)"[^>]*data-en="([^"]+)" data-zh="([^"]+)"/g)];
  ok(depths18.map((x) => +x[1]).join() === '0,1,2' && depths18.length === M.TURN_DEPTHS && depths18.every((x) => /^Depth \d/.test(x[2]) && /^深度 \d/.test(x[3])), 'rung 18 offers mandel.js\'s three depths, EN + 繁中');
  ok(/data-side="julia"[^>]*data-en="The Julia set, through λ" data-zh="Julia 集合，經過 λ"/.test(html) && /id="mTurnSide"[\s\S]*?data-side="mandel"[^>]*data-en="The Mandelbrot set at c" data-zh="Mandelbrot 集合，c"/.test(html), 'rung 18 flips between the Julia set through λ and the Mandelbrot set at c, EN + 繁中');
  ok(/Tan Lei/.test(html.slice(r18)) && /λ = β \/ α/.test(html.slice(r18)) && /譚蕾/.test(html.slice(r18)) && /乘 λ = β \/ α/.test(html.slice(r18)), 'rung 18 Why (λ = β / α, Tan Lei) is EN + 繁中');
  ok(st && /Also: The turn and the stretch/.test(st[1]) && /stretches by 2\.014 and turns by 24°/.test(st[1]) && /within 1\.56° at rung 16's circle and 0\.11° at a circle 100 times smaller/.test(st[1]) && /仲有：轉同拉/.test(st[2]) && /拉長 2\.014 倍、轉 24°/.test(st[2]) && /差 1\.56° 以內/.test(st[2]) && /差 0\.11°/.test(st[2]) && !/Next: the turn and the stretch/.test(st[1]) && !/下一步：轉同拉/.test(st[2]), 'STATUS (EN + 繁中) names the shipped rung 18 (The turn and the stretch), not as next');
  const S37 = M.turnStretch({ k: 3, n: 7 }, { k: 1, n: 3 }), dg = (a) => (a * 180 / Math.PI).toFixed(2);
  ok(S37.stretch.toFixed(3) === '2.014' && S37.deg === 24 && dg(S37.depths[0].mismatch) === '1.56' && dg(S37.depths[2].mismatch) === '0.11', 'STATUS\'s numbers hold: |λ| 2.014, turn 24°, gaps 1.56° and 0.11° round 3/7 · 4/7\'s 1/3 fork');
  // Rung 19: the wiggle in the stretch.
  ok(html.indexOf('id="mRung19Btn"') > html.indexOf('id="mRung18Btn"') && html.indexOf('id="mRung19Btn"') < html.indexOf('id="mRung1"'), 'rung 19 pill sits after rung 18 in the ladder\'s pill row');
  ok(/data-en="19 · The wiggle in the stretch" data-zh="19 · 拉長入面嘅重複"/.test(html), 'rung 19 pill is EN + 繁中');
  ok(/ex\.setLadder\(19\)/.test(html) && /ex\.wiggleCopyPick\(/.test(html) && /ex\.wiggleForkPick\(/.test(html) && /ex\.wiggleSide\(/.test(html) && /ex\.wiggleZoom\(/.test(html) && /ex\.wiggleGuess\(/.test(html) && /L\.wiggle\b/.test(html) && /if\(d===19\)\{wiggles\(L\)/.test(html) && /mR19\.hidden=d!==19/.test(html), 'rung 19 pill, the copy, fork, side and zoom pills and the zoom guess are wired to mandel.js');
  ok(/<div class="rung" id="mRung19" hidden>/.test(html) && /id="mWigG" hidden/.test(html) && /<div id="mWigZoomBox" hidden>/.test(html) && /id="mWigReveal" aria-live="polite" data-en="" data-zh="" hidden/.test(html), 'rung 19 starts hidden; its guesses, zooms and reveal hidden until it opens');
  const r19 = html.indexOf('id="mRung19"'), sec19 = (id) => html.slice(html.indexOf(`id="${id}"`), html.indexOf('</div>', html.indexOf(`id="${id}"`)));
  ok(r19 > html.indexOf('id="mRung18"') && lad18.indexOf('id="mRung19"') > 0 && r19 < html.indexOf('id="juliaNote"') && ['mWigCopyPick', 'mWigPick', 'mWigSide', 'mWigZoom', 'mWigG'].every((id) => html.indexOf(`id="${id}"`) > r19 && /class="rtools"/.test(html.slice(html.lastIndexOf('<div', html.indexOf(`id="${id}"`)), html.indexOf(`id="${id}"`) + 40))), 'rung 19 sits inside the explorer ladder, after rung 18; its pills are 44px rtools');
  const copies19 = [...sec19('mWigCopyPick').matchAll(/class="fly" data-k="(\d+)" data-n="(\d+)"[^>]*>([^<]+)</g)];
  ok(copies19.map((x) => x[1] + '.' + x[2]).join() === M.COPY_LIST.map(M.copyKey).join() && copies19.every((x) => { const W = M.pairing({ k: +x[1], n: +x[2] }); return x[3] === W.lo.join('/') + ' · ' + W.hi.join('/'); }), 'rung 19 offers exactly mandel.js\'s copies, each named by its two rays');
  const forks19 = [...sec19('mWigPick').matchAll(/class="fly" data-k="(\d+)" data-n="(\d+)"[^>]*data-en="([^"]+)" data-zh="([^"]+)"/g)];
  ok(forks19.map((x) => x[1] + '.' + x[2]).join() === M.FORK_LIST.map(M.copyKey).join() && forks19.every((x) => x[3] === `${x[1]}/${x[2]} bulb` && x[4] === `${x[1]}/${x[2]} 泡泡`), 'rung 19 offers exactly mandel.js\'s forks, EN + 繁中');
  const zooms19 = [...sec19('mWigZoom').matchAll(/class="fly" data-k="(\d)"[^>]*>([^<]+)</g)];
  ok(zooms19.map((x) => +x[1]).join() === '0,1,2,3' && zooms19.length === M.WIGGLE_ZOOMS + 1 && zooms19.map((x) => x[2]).join() === '×1,×ρ,×ρ²,×ρ³', 'rung 19 offers mandel.js\'s zooms ×1, ×ρ, ×ρ², ×ρ³');
  ok(/id="mWigSide"[\s\S]*?data-side="julia"[^>]*data-en="The Julia set at z = c" data-zh="Julia 集合，z = c"/.test(html) && /id="mWigSide"[\s\S]*?data-side="mandel"[^>]*data-en="The Mandelbrot set at c" data-zh="Mandelbrot 集合，c"/.test(html), 'rung 19 flips between the Julia set at z = c and the Mandelbrot set at c, EN + 繁中');
  ok(/ρ/.test(html.slice(r19)) && /f\^d/.test(html.slice(r19)) && /exact only in the limit/.test(html.slice(r19)) && /去到極限先完全重複/.test(html.slice(r19)), 'rung 19 Why (f^d, ρ, exact only in the limit) is EN + 繁中');
  ok(st && /Also: The wiggle in the stretch|New: The wiggle in the stretch/.test(st[1]) && /\|ρ\| = 1\.329, turned by arg ρ = 119\.4°/.test(st[1]) && /within 1\.07°, 0\.63°, 0\.56°/.test(st[1]) && /3\.38°, 2\.59°, 1\.99°/.test(st[1]) && /新：拉長入面嘅重複|仲有：拉長入面嘅重複/.test(st[2]) && /\|ρ\| = 1\.329/.test(st[2]) && /1\.07°、0\.63°、0\.56°/.test(st[2]) && /3\.38°、2\.59°、1\.99°/.test(st[2]) && !/Next: the wiggle in the stretch/.test(st[1]) && !/下一步：拉長入面嘅重複/.test(st[2]), 'STATUS (EN + 繁中) names the shipped rung 19 (The wiggle in the stretch), not as next');
  const W37 = M.wiggle({ k: 3, n: 7 }, { k: 1, n: 3 }), Z37 = W37.zooms.slice(1);
  ok(W37.size.toFixed(3) === '1.329' && (W37.turn * 180 / Math.PI).toFixed(1) === '119.4' && Z37.map((z) => dg(z.jgap)).join() === '1.07,0.63,0.56' && Z37.map((z) => dg(z.mgap)).join() === '3.38,2.59,1.99', 'STATUS\'s numbers hold: |ρ| 1.329, arg ρ 119.4°, Julia gaps 1.07°, 0.63°, 0.56°, Mandelbrot 3.38°, 2.59°, 1.99° round 3/7 · 4/7\'s 1/3 fork');
  ok(st && !/Next: how fast the wiggle dies/.test(st[1]) && !/下一步：擺動幾快消失/.test(st[2]), 'STATUS no longer names step 24 (shipped) as next');
  // Rung 20: how fast the wiggle dies.
  ok(html.indexOf('id="mRung20Btn"') > html.indexOf('id="mRung19Btn"') && html.indexOf('id="mRung20Btn"') < html.indexOf('id="mRung1"'), 'rung 20 pill sits after rung 19 in the ladder\'s pill row');
  ok(/data-en="20 · How fast the wiggle dies" data-zh="20 · 擺動幾快消失"/.test(html), 'rung 20 pill is EN + 繁中');
  ok(/ex\.setLadder\(20\)/.test(html) && /ex\.rateCopyPick\(/.test(html) && /ex\.rateForkPick\(/.test(html) && /ex\.rateFly\(/.test(html) && /ex\.rateGuess\(/.test(html) && /L\.rate\b/.test(html) && /if\(d===20\)\{rates\(L\)/.test(html) && /mR20\.hidden=d!==20/.test(html) && /M\.ratePlot\(/.test(html), 'rung 20 pill, the copy, fork and circle pills, the guess and the plot are wired to mandel.js');
  ok(/<div class="rung" id="mRung20" hidden>/.test(html) && /id="mDieG" hidden/.test(html) && /<div id="mDiePlot" hidden>/.test(html) && /id="mDieReveal" aria-live="polite" data-en="" data-zh="" hidden/.test(html), 'rung 20 starts hidden; its guesses, plot and reveal hidden until it opens');
  const r20 = html.indexOf('id="mRung20"'), sec20 = (id) => html.slice(html.indexOf(`id="${id}"`), html.indexOf('</div>', html.indexOf(`id="${id}"`)));
  ok(r20 > r19 && lad18.indexOf('id="mRung20"') > 0 && r20 < html.indexOf('id="juliaNote"') && ['mDieCopyPick', 'mDiePick', 'mDieDec', 'mDieG'].every((id) => html.indexOf(`id="${id}"`) > r20 && /class="rtools"/.test(html.slice(html.lastIndexOf('<div', html.indexOf(`id="${id}"`)), html.indexOf(`id="${id}"`) + 40))), 'rung 20 sits inside the explorer ladder, after rung 19; its pills are 44px rtools');
  const copies20 = [...sec20('mDieCopyPick').matchAll(/class="fly" data-k="(\d+)" data-n="(\d+)"[^>]*>([^<]+)</g)];
  ok(copies20.map((x) => x[1] + '.' + x[2]).join() === M.COPY_LIST.map(M.copyKey).join() && copies20.every((x) => { const W = M.pairing({ k: +x[1], n: +x[2] }); return x[3] === W.lo.join('/') + ' · ' + W.hi.join('/'); }), 'rung 20 offers exactly mandel.js\'s copies, each named by its two rays');
  const forks20 = [...sec20('mDiePick').matchAll(/class="fly" data-k="(\d+)" data-n="(\d+)"[^>]*data-en="([^"]+)" data-zh="([^"]+)"/g)];
  ok(forks20.map((x) => x[1] + '.' + x[2]).join() === M.FORK_LIST.map(M.copyKey).join() && forks20.every((x) => x[3] === `${x[1]}/${x[2]} bulb` && x[4] === `${x[1]}/${x[2]} 泡泡`), 'rung 20 offers exactly mandel.js\'s forks, EN + 繁中');
  const decs20 = [...sec20('mDieDec').matchAll(/class="fly" data-d="(\d)"[^>]*>([^<]+)</g)];
  ok(decs20.map((x) => +x[1]).join() === '0,1,2,3,4' && decs20.length === M.RATE_DECADES + 1 && decs20.map((x) => x[2]).join() === 'r,r/10,r/100,r/10³,r/10⁴', 'rung 20 offers mandel.js\'s five circles r .. r/10⁴');
  ok(/The circle shrinks 10×: how much does the Mandelbrot set\\'s gap shrink\?/.test(html) && /個圈細咗 10 倍：Mandelbrot 集合嘅差細咗幾多倍？/.test(html) && /\['about '\+q\.v\+'×','大約 '\+q\.v\+' 倍'\]/.test(html), 'rung 20 asks the shrink per decade first, EN + 繁中, choices named both ways');
  ok(/not a clean number/.test(html.slice(r20)) && /log\(1\/r\)/.test(html.slice(r20)) && /唔係一個整齊嘅數/.test(html.slice(r20)) && /64 位元/.test(html.slice(r20)), 'rung 20 Why (log(1/r), not a clean number, the 64-bit floor) is EN + 繁中');
  ok(st && /Also: How fast the wiggle dies/.test(st[1]) && /Also: The wiggle in the stretch/.test(st[1]) && /9\.56° → 0\.0011° fall on a line of slope 1\.00/.test(st[1]) && /20\.13° → 0\.0076° on slope 0\.86 \(about 7× per decade\)/.test(st[1]) && /Julia slope is 0\.98–1\.03 and the Mandelbrot slope 0\.85–0\.88/.test(st[1]) &&
    /仲有：擺動幾快消失/.test(st[2]) && /仲有：拉長入面嘅重複/.test(st[2]) && /9\.56° → 0\.0011°/.test(st[2]) && /斜率 0\.86/.test(st[2]) && /Julia 斜率 0\.98–1\.03/.test(st[2]) && /Mandelbrot 斜率 0\.85–0\.88/.test(st[2]), 'STATUS (EN + 繁中) names the shipped rung 20 (How fast the wiggle dies) and its numbers');
  const R37 = M.wiggleRate({ k: 3, n: 7 }, { k: 1, n: 3 }), sg = (a) => { const d = a * 180 / Math.PI; return d >= 0.1 ? d.toFixed(2) : d.toPrecision(2); };
  const all20 = M.COPY_LIST.flatMap((c) => M.FORK_LIST.map((f) => M.wiggleRate(c, f)));
  ok(sg(R37.decades[0].jgap) === '9.56' && sg(R37.decades[4].jgap) === '0.0011' && sg(R37.decades[0].mgap) === '20.13' && sg(R37.decades[4].mgap) === '0.0076' && R37.jslope.toFixed(2) === '1.00' && R37.mslope.toFixed(2) === '0.86' && R37.about === 7 &&
    Math.min(...all20.map((q) => q.jslope)).toFixed(2) === '0.98' && Math.max(...all20.map((q) => q.jslope)).toFixed(2) === '1.03' && Math.min(...all20.map((q) => q.mslope)).toFixed(2) === '0.85' && Math.max(...all20.map((q) => q.mslope)).toFixed(2) === '0.88', 'STATUS\'s numbers hold: 3/7 · 4/7\'s 1/3 fork Julia 9.56° → 0.0011° slope 1.00, Mandelbrot 20.13° → 0.0076° slope 0.86; all 12: Julia 0.98–1.03, Mandelbrot 0.85–0.88');
  const readme = fs.readFileSync(path.join(__dirname, 'README.md'), 'utf8');
  ok(/How fast the wiggle dies \(rung 20\)/.test(readme) && !/Next: how fast the wiggle dies/.test(readme), 'README status names rung 20 shipped');
  // Rung 29: where the series leaves, predicted.
  {
    ok(html.indexOf('id="mRung29Btn"') > html.indexOf('id="mRung28Btn"') && html.indexOf('id="mRung29Btn"') < html.indexOf('id="mRung1"'), 'rung 29 pill sits after rung 28 in the ladder\'s pill row');
    ok(/data-en="29 · Where the series leaves" data-zh="29 · 級數喺邊度走"/.test(html), 'rung 29 pill is EN + 繁中');
    ok(/ex\.setLadder\(29\)/.test(html) && /ex\.leaveGuess\(/.test(html) && /L\.wleave\b/.test(html) && /if\(d===29\)\{leaves\(L\)/.test(html) && /mR29\.hidden=d!==29/.test(html) && /M\.wiggleLeave\(/.test(html) && /mlvcp\[ck29\]\.addEventListener\('click',function\(\)\{ex\.reachCopyPick\(/.test(html) && /mlvp\[fk29\]\.addEventListener\('click',function\(\)\{ex\.reachForkPick\(/.test(html) && /mlvd\[dd29\]\.addEventListener\('click',function\(\)\{ex\.reachFly\(/.test(html), 'rung 29 pill, the copy, fork and circle pills (rung 24\'s actions), the guess and the table are wired to mandel.js');
    ok(/<div class="rung" id="mRung29" hidden>/.test(html) && /id="mLeaveG" hidden/.test(html) && /<div id="mLeavePlot" hidden>/.test(html) && /id="mLeaveReveal" aria-live="polite" data-en="" data-zh="" hidden/.test(html) && /<div id="mLeaveAll" hidden>/.test(html) && /<div class="skwait" id="mLeaveWait" aria-busy="true" hidden>/.test(html), 'rung 29 starts hidden; its skeleton, guesses, plot, reveal and table hidden until it opens');
    const r29 = html.indexOf('id="mRung29"');
    ok(r29 > html.indexOf('id="mRung28"') && r29 < html.indexOf('id="juliaNote"') && ['mLeaveCopyPick', 'mLeavePick', 'mLeaveDec', 'mLeaveG'].every((id) => html.indexOf(`id="${id}"`) > r29 && /class="rtools"/.test(html.slice(html.lastIndexOf('<div', html.indexOf(`id="${id}"`)), html.indexOf(`id="${id}"`) + 40))), 'rung 29 sits inside the explorer ladder, after rung 28; its pills are 44px rtools');
    const sec29 = html.slice(r29, html.indexOf('id="juliaNote"'));
    const copies29 = [...sec29.slice(sec29.indexOf('mLeaveCopyPick'), sec29.indexOf('mLeaveLbl')).matchAll(/data-k="(\d+)" data-n="(\d+)"/g)], forks29 = [...sec29.slice(sec29.indexOf('id="mLeavePick"'), sec29.indexOf('mLeaveDecLbl')).matchAll(/data-k="(\d+)" data-n="(\d+)" aria-pressed="false" data-en="([^"]+)" data-zh="([^"]+)"/g)], circ29 = [...sec29.slice(sec29.indexOf('id="mLeaveDec"'), sec29.indexOf('mLeaveWait')).matchAll(/data-i="(\d+)" aria-pressed="false">([^<]+)</g)];
    ok(copies29.map((x) => x[1] + '.' + x[2]).join() === M.COPY_LIST.map(M.copyKey).join() && forks29.map((x) => x[1] + '.' + x[2]).join() === M.FORK_LIST.map(M.copyKey).join() && circ29.length === 7 && circ29.every((x) => x[2] === M.REACH_LIST[+x[1]] + '×') && circ29.some((x) => +x[1] === 0) && circ29.some((x) => +x[1] === 10) && circ29.some((x) => +x[1] === 12), 'rung 29 offers exactly mandel.js\'s copies, forks and rung 24\'s circles from 0.01 to the whole copy (0.5 among them: where the miss changes sign)');
    ok(/Measured on the fine ruler, where does it leave\?/.test(html) && /用幼尺量，佢喺邊度走？/.test(html) && /further:\['Further out, by more than 0\.1','遠過預計，多過 0\.1'\]/.test(html) && /close:\['Within 0\.1 of it','0\.1 以內'\]/.test(html) && /nearer:\['Nearer in, by more than 0\.1','近過預計，多過 0\.1'\]/.test(html), 'rung 29 asks first (the predicted reach given, the measured one guessed against it), EN + 繁中');
    const fn29 = html.slice(html.indexOf('function leaves('), html.indexOf('function wholeName'));
    ok(/mlvw\.hidden=!K\.pending/.test(fn29) && /if\(K\.pending\)\{put\(mlvi,'',''\)/.test(fn29) && !/Loading|Working|Tracing|計緊|畫緊/.test(fn29), 'rung 29 shows the skeleton (question lines + 44px pills) while the copy × fork is worked out, no text placeholder');
    const tab29 = html.slice(html.indexOf('function leaveTable'), html.indexOf('function leaves('));
    ok(/class="sk"><i><\/i>/.test(tab29) && !/Loading|Working out|計緊/.test(tab29) && /M\.chainAsk\(29,p\[0\],p\[1\],\w+RowLanded\)/.test(tab29) && !/setTimeout\(/.test(tab29) && /M\.leaveReady\(p\[0\],p\[1\]\)/.test(tab29), 'rung 29\'s table shows skeleton cells (no text placeholder) while each row is asked of the worker (chainAsk)');
    ok(/height:auto" role="img"/.test(html.slice(html.indexOf('function leavePlot'), html.indexOf('var leaveRows'))) && /\['pred','#f5a623',Q\.predicted/.test(html) && /\['meas','#f2f0ea',Q\.measured/.test(html), 'rung 29 plot: height from the width, never stretched; predicted / measured on rung 24\'s log axis');
    ok(/A size has no sign/.test(html) && /大細冇正負/.test(html) && /most of them is the same on both circles and cancels/.test(html) && /兩個圈大部分一樣，抵消咗/.test(html), 'rung 29 Why (between two circles the dropped terms mostly cancel; a size has no sign) is EN + 繁中');
    // STATUS's and Why's numbers hold.
    const all29 = M.COPY_LIST.flatMap((c) => M.FORK_LIST.map((f) => M.wiggleLeave(c, f))), rg = (xs, d) => Math.min(...xs).toFixed(d) + '–' + Math.max(...xs).toFixed(d), by = (n) => all29.filter((Q) => Q.f.n === n);
    const l4 = by(4).filter((Q) => !Q.measured.toEdge), nums = [rg(by(2).map((Q) => Q.worst.pred * 100), 1), rg(by(2).map((Q) => Q.worst.meas * 100), 1), rg(by(3).map((Q) => Q.worst.pred * 100), 1), rg(by(3).map((Q) => Q.worst.meas * 100), 1), rg(by(4).map((Q) => M.reachNum(Q.predicted)), 2), rg(l4.map((Q) => Q.measured.reach), 2), String(by(4).filter((Q) => Math.abs(Q.off) <= 0.1).length), Math.max(...all29.map((Q) => Math.abs(Q.off))).toFixed(2), rg(by(3).map((Q) => M.reachNum(Q.naive)), 2), rg(by(4).map((Q) => M.reachNum(Q.naive)), 2), String(by(2).concat(by(3)).every((Q) => Q.predicted.toEdge && Q.measured.toEdge))];
    ok(nums.join() === '2.1–2.4,2.3–3.1,3.4–4.5,1.1–2.9,0.62–0.82,0.60–0.79,1,0.25,0.75–0.88,0.34–0.41,true', 'STATUS\'s and Why\'s rung 29 numbers hold: ' + nums.join(', '));
    ok(/predicted worst 2\.1–2\.4% against measured 2\.3–3\.1% on the 1\/2 forks; 3\.4–4\.5% against 1\.1–2\.9% on the 1\/3 forks/.test(html) && /the 1\/3 forks leave at 0\.75–0\.88 of the copy and the 1\/4 forks at 0\.34–0\.41/.test(html) && /0\.62–0\.82 of the copy; measured 0\.60–0\.79/.test(html) && /only 3\/7 · 4\/7's is within 0\.1 \(0\.80 against 0\.70\); 1\/5 · 4\/15's is 0\.17 off, 7\/15 · 8\/15's 0\.23, 1\/9 · 8\/63's 0\.25/.test(html) && /\+2\.8% → −3\.2% on 7\/15 · 8\/15/.test(html) && /6\.9–8\.6% predicted against 6\.6–7\.5% on three of the four/.test(html), 'rung 29 Why states the tested numbers (EN)');
    ok(/1\/2 分叉預計最多差 2\.1–2\.4%，量到 2\.3–3\.1%；1\/3 分叉 3\.4–4\.5% 對 1\.1–2\.9%/.test(html) && /1\/5 · 4\/15 差 0\.17，7\/15 · 8\/15 差 0\.23，1\/9 · 8\/63 差 0\.25/.test(html), 'rung 29 Why states the tested numbers (繁中)');
    ok(st && /Also: Where the series leaves, predicted \(rung 29\)/.test(st[1]) && /2\.1–2\.4% against measured 2\.3–3\.1%/.test(st[1]) && /0\.62–0\.82 of the copy, measured 0\.60–0\.79/.test(st[1]) && /only 1 of 4 within 0\.1 \(off by up to 0\.25\)/.test(st[1]) && /A size has no sign/.test(st[1]) &&
      /仲有：預計級數喺邊度走（第 29 級）/.test(st[2]) && /2\.1–2\.4%，量到 2\.3–3\.1%/.test(st[2]) && /0\.62–0\.82 走，量到 0\.60–0\.79/.test(st[2]) && /4 個淨係 1 個喺 0\.1 以內（最多差 0\.25）/.test(st[2]) && !/New: Where the series leaves/.test(st[1]) && !/新：預計級數喺邊度走/.test(st[2]), 'STATUS (EN + 繁中) names the shipped rung 29 (where the series leaves, predicted) and its numbers, no longer as the new thing');
    ok(st && !/Next: which way the series leaves/.test(st[1]) && !/下一步：級數向邊個方向走/.test(st[2]), 'STATUS (EN + 繁中) no longer names step 34 (shipped) as next');
  }
  // Rung 31: the cut's own curvature.
  {
    ok(html.indexOf('id="mRung31Btn"') > html.indexOf('id="mRung30Btn"') && html.indexOf('id="mRung31Btn"') < html.indexOf('id="mRung1"'), 'rung 31 pill sits after rung 30 in the ladder\'s pill row');
    ok(/data-en="31 · The cut's own curvature" data-zh="31 · 切點自己嘅彎"/.test(html), 'rung 31 pill is EN + 繁中');
    ok(/mR31B\.addEventListener\('click',function\(\)\{ex\.setLadder\(31\);\}\)/.test(html) && /ex\.curveGuess\(/.test(html) && /L\.wcurve\b/.test(html) && /if\(d===31\)\{curves\(L\)/.test(html) && /mR31\.hidden=d!==31/.test(html) && /M\.wiggleCurve\(/.test(html) && /M\.curveReady\(/.test(html) && /mcvcp\[ck31\]\.addEventListener\('click',function\(\)\{ex\.reachCopyPick\(/.test(html) && /mcvp\[fk31\]\.addEventListener\('click',function\(\)\{ex\.reachForkPick\(/.test(html) && /mcvd\[dd31\]\.addEventListener\('click',function\(\)\{ex\.reachFly\(/.test(html), 'rung 31 pill, the copy, fork and circle pills (rung 24\'s actions), the guess and the table are wired to mandel.js');
    ok(/<div class="rung" id="mRung31" hidden>/.test(html) && /id="mCurveG" hidden/.test(html) && /<div id="mCurvePlot" hidden>/.test(html) && /id="mCurveReveal" aria-live="polite" data-en="" data-zh="" hidden/.test(html) && /<div id="mCurveAll" hidden>/.test(html) && /<div class="skwait" id="mCurveWait" aria-busy="true" hidden>/.test(html), 'rung 31 starts hidden; its skeleton, guesses, plot, reveal and table hidden until it opens');
    const r31 = html.indexOf('id="mRung31"');
    ok(r31 > html.indexOf('id="mRung30"') && r31 < html.indexOf('id="juliaNote"') && html.lastIndexOf('<div class="rung"', r31) === r31 - '<div class="rung" '.length && ['mCurveCopyPick', 'mCurvePick', 'mCurveDec', 'mCurveG'].every((id) => html.indexOf(`id="${id}"`) > r31 && /class="rtools"/.test(html.slice(html.lastIndexOf('<div', html.indexOf(`id="${id}"`)), html.indexOf(`id="${id}"`) + 40))), 'rung 31 sits inside the explorer ladder, after rung 30; its pills are 44px rtools');
    const sec31 = html.slice(r31, html.indexOf('id="juliaNote"'));
    const copies31 = [...sec31.slice(sec31.indexOf('mCurveCopyPick'), sec31.indexOf('mCurveLbl')).matchAll(/data-k="(\d+)" data-n="(\d+)"/g)], forks31 = [...sec31.slice(sec31.indexOf('id="mCurvePick"'), sec31.indexOf('mCurveDecLbl')).matchAll(/data-k="(\d+)" data-n="(\d+)" aria-pressed="false" data-en="([^"]+)" data-zh="([^"]+)"/g)], circ31 = [...sec31.slice(sec31.indexOf('id="mCurveDec"'), sec31.indexOf('mCurveWait')).matchAll(/data-i="(\d+)" aria-pressed="false">([^<]+)</g)];
    ok(copies31.map((x) => x[1] + '.' + x[2]).join() === M.COPY_LIST.map(M.copyKey).join() && forks31.map((x) => x[1] + '.' + x[2]).join() === M.FORK_LIST.map(M.copyKey).join() && circ31.length === 7 && circ31.every((x) => x[2] === M.REACH_LIST[+x[1]] + '×') && circ31.some((x) => +x[1] === 11) && circ31.some((x) => +x[1] === 12), 'rung 31 offers exactly mandel.js\'s copies, forks and rung 24\'s circles (0.7 and 1 among them: where the 1/4 forks leave)');
    ok(/With the cut\\'s own curvature, does the prediction land within 0\.05\?/.test(html) && /加埋切點自己嘅彎，個預計會唔會喺 0\.05 以內？/.test(html) && /close:\['Within 0\.05 of the fine ruler','同幼尺差 0\.05 以內'\]/.test(html) && /better:\['Closer, still more than 0\.05 off','近咗，但仲差多過 0\.05'\]/.test(html), 'rung 31 asks first (rung 30\'s reach and the measured one given, the second order guessed), EN + 繁中');
    const fn31 = html.slice(html.indexOf('function curves('), html.indexOf('function signName('));
    ok(/mcvw\.hidden=!K\.pending/.test(fn31) && /if\(K\.pending\)\{put\(mcvi,'',''\)/.test(fn31) && !/Loading|Working|Tracing|計緊|畫緊/.test(fn31), 'rung 31 shows the skeleton (question lines + 44px pills) while the copy × fork is worked out, no text placeholder');
    const tab31 = html.slice(html.indexOf('function curveTable'), html.indexOf('function curves('));
    ok(/class="sk"><i><\/i>/.test(tab31) && !/Loading|Working out|計緊/.test(tab31) && /M\.chainAsk\(31,p\[0\],p\[1\],\w+RowLanded\)/.test(tab31) && !/setTimeout\(/.test(tab31) && /Math\.abs\(Q\.off\)>0\.05/.test(tab31), 'rung 31\'s table shows skeleton cells (no text placeholder), asks the worker for each row (chainAsk), never on this thread, marks rows more than 0.05 off');
    const plot31 = html.slice(html.indexOf('function curvePlot'), html.indexOf('var curveRows'));
    ok(/height:auto" role="img"/.test(plot31) && /\['pred','#f5a623',Q\.predicted/.test(plot31) && /\['meas','#f2f0ea',Q\.measured/.test(plot31) && /c\.first-1/.test(plot31) && /\[0\.05,-0\.05\]/.test(plot31) && /Math\.log10\(v\)\+2\)\/2/.test(plot31), 'rung 31 plot: height from the width, never stretched; rung 30 / second order / measured, signed, on rung 24\'s log axis with both 5% lines');
    ok(/To second order that is b − θ′a \(rung 30\) plus three terms: ½θ″a²/.test(html) && /θ′aa′/.test(html) && /− b′a, the turn read where the stretched point came from/.test(html) && /ℓ\* \+ a\(ℓ\*\) = ℓ/.test(html) && /去到二階，即係 b − θ′a（第 30 級）加三項：½θ″a²/.test(html), 'rung 31 Why (the stretch carries the cut along the ray; the winding, the stretch and the turn change on the way) is EN + 繁中');
    ok(/0\.79 and 0\.86 to 0\.65 and 0\.77 \(measured 0\.70 and 0\.79\)/.test(html) && /92% and 76% closes/.test(html) && /0\.09 and 0\.07 off become 0\.05 and 0\.02/.test(html) && /0\.65, 0\.77 and 0\.57 against 0\.70, 0\.79 and 0\.60/.test(html) && /−4\.97%, holding by 0\.03 points/.test(html) && /−6\.1% there \(rung 30 said −4\.4%\)/.test(html) && /leaves at 0\.94/.test(html) && /all 48 circles past 0\.2/.test(html) && /within 0\.5 points of the moved points on every circle \(rung 30: up to 1\.2\), closer on 11 of 12/.test(html) && /0\.45 against 0\.34/.test(html) && /0\.67, 0\.79, 0\.57 and 0\.95/.test(html), 'rung 31 Why states the tested numbers (EN)');
    ok(/由 0\.79 同 0\.86 收到 0\.65 同 0\.77（量到 0\.70 同 0\.79）/.test(html) && /收返 92% 同 76%/.test(html) && /0\.65、0\.77、0\.57 對 0\.70、0\.79、0\.60/.test(html) && /−4\.97%/.test(html) && /0\.67、0\.79、0\.57、0\.95/.test(html), 'rung 31 Why states the tested numbers (繁中)');
    ok(st && /Also: The cut's own curvature \(rung 31\)/.test(st[1]) && /92% and 76%/.test(st[1]) && /0\.65, 0\.77, 0\.57 and 0\.94 of the copy; measured 0\.70, 0\.79, 0\.60 and holds: 3 of 4 within 0\.05/.test(st[1]) && /holds by 0\.03 points \(−4\.97% at the copy's edge\) where the second order says −6\.1%/.test(st[1]) && /all 48 circles past 0\.2/.test(st[1]) &&
      /仲有：切點自己嘅彎（第 31 級）/.test(st[2]) && /收返 92% 同 76%/.test(st[2]) && /4 個有 3 個喺 0\.05 以內/.test(st[2]) && /48 個圈正負仍然全部啱/.test(st[2]) && !/New: The cut's own curvature/.test(st[1]) && !/新：切點自己嘅彎/.test(st[2]), 'STATUS (EN + 繁中) names the shipped rung 31 (the cut\'s own curvature) and its numbers, no longer as the new thing');
    ok(st && /Also: Which way the series leaves \(rung 30\)/.test(st[1]) && /仲有：級數向邊個方向走（第 30 級）/.test(st[2]) && !/Next: the cut's own curvature/.test(st[1]) && !/下一步：切點自己嘅彎/.test(st[2]), 'STATUS (EN + 繁中) keeps rung 30 as shipped and no longer names step 35 as next');
    ok(st && !/Next: a finer solved ray/.test(st[1]) && !/下一步：更幼嘅解出射線/.test(st[2]), 'STATUS (EN + 繁中) no longer names step 36 (shipped) as next');
  }
  // Rung 33: the dropped terms solved in.
  {
    ok(html.indexOf('id="mRung33Btn"') > html.indexOf('id="mRung32Btn"') && html.indexOf('id="mRung33Btn"') < html.indexOf('id="mRung1"'), 'rung 33 pill sits after rung 32 in the ladder\'s pill row');
    ok(/data-en="33 · The dropped terms solved in" data-zh="33 · 將掉咗嘅項解入去"/.test(html), 'rung 33 pill is EN + 繁中');
    ok(/mR33B\.addEventListener\('click',function\(\)\{ex\.setLadder\(33\);\}\)/.test(html) && /ex\.solvedGuess\(/.test(html) && /L\.wsolved\b/.test(html) && /if\(d===33\)\{solveds\(L\)/.test(html) && /mR33\.hidden=d!==33/.test(html) && /M\.wiggleSolved\(/.test(html) && /M\.solvedReady\(/.test(html) && /msvcp\[ck33\]\.addEventListener\('click',function\(\)\{ex\.reachCopyPick\(/.test(html) && /msvp\[fk33\]\.addEventListener\('click',function\(\)\{ex\.reachForkPick\(/.test(html) && /msvd\[dd33\]\.addEventListener\('click',function\(\)\{ex\.reachFly\(/.test(html), 'rung 33 pill, the copy, fork and circle pills (rung 24\'s actions), the guess and the table are wired to mandel.js');
    ok(/<div class="rung" id="mRung33" hidden>/.test(html) && /id="mSolvedG" hidden/.test(html) && /<div id="mSolvedPlot" hidden>/.test(html) && /id="mSolvedReveal" aria-live="polite" data-en="" data-zh="" hidden/.test(html) && /<div id="mSolvedAll" hidden>/.test(html) && /<div class="skwait" id="mSolvedWait" aria-busy="true" hidden>/.test(html), 'rung 33 starts hidden; its skeleton, guesses, plot, reveal and table hidden until it opens');
    const r33 = html.indexOf('id="mRung33"');
    ok(r33 > html.indexOf('id="mRung32"') && r33 < html.indexOf('id="juliaNote"') && html.lastIndexOf('<div class="rung"', r33) === r33 - '<div class="rung" '.length && html.indexOf('id="mFinerSum"') < r33 && html.indexOf('next, the dropped terms solved into rung 22') < r33 && ['mSolvedCopyPick', 'mSolvedPick', 'mSolvedDec', 'mSolvedG'].every((id) => html.indexOf(`id="${id}"`) > r33 && /class="rtools"/.test(html.slice(html.lastIndexOf('<div', html.indexOf(`id="${id}"`)), html.indexOf(`id="${id}"`) + 40))), 'rung 33 sits inside the explorer ladder, after rung 32 (not inside it); its pills are 44px rtools');
    const sec33 = html.slice(r33, html.indexOf('id="juliaNote"'));
    const copies33 = [...sec33.slice(sec33.indexOf('mSolvedCopyPick'), sec33.indexOf('mSolvedLbl')).matchAll(/data-k="(\d+)" data-n="(\d+)"/g)], forks33 = [...sec33.slice(sec33.indexOf('id="mSolvedPick"'), sec33.indexOf('mSolvedDecLbl')).matchAll(/data-k="(\d+)" data-n="(\d+)"/g)], circ33 = [...sec33.slice(sec33.indexOf('id="mSolvedDec"'), sec33.indexOf('mSolvedWait')).matchAll(/data-i="(\d+)" aria-pressed="false">([^<]+)</g)];
    ok(copies33.map((x) => x[1] + '.' + x[2]).join() === M.COPY_LIST.map(M.copyKey).join() && forks33.map((x) => x[1] + '.' + x[2]).join() === M.FORK_LIST.map(M.copyKey).join() && circ33.length === 7 && circ33.every((x) => x[2] === M.REACH_LIST[+x[1]] + '×') && circ33.some((x) => +x[1] === 12), 'rung 33 offers exactly mandel.js\'s copies, forks and rung 24\'s circles (the copy\'s edge, 1×, among them)');
    ok(/With δ solved into the equation instead, does the edge land within 0\.5 points of the measured, come closer but stay more than 0\.5 off, or come no closer\?/.test(html) && /改為將 δ 解入個方程，個邊會去到量到嘅 0\.5 個百分點以內、近咗但仲差超過 0\.5，定係冇近到？/.test(html) && /close:\['Within 0\.5 points','0\.5 個百分點以內'\]/.test(html) && /better:\['Closer, but more than 0\.5 off','近咗，但仲差超過 0\.5'\]/.test(html) && /worse:\['No closer','冇近到'\]/.test(html), 'rung 33 asks first (δ̃ added against measured at the edge given; δ solved in guessed), EN + 繁中');
    const fn33 = html.slice(html.indexOf('function solveds('), html.indexOf('function curveName('));
    ok(/msvw\.hidden=!K\.pending/.test(fn33) && /if\(K\.pending\)\{put\(msvi,'',''\)/.test(fn33) && !/Loading|Working|Tracing|Solving|計緊|畫緊|解緊/.test(fn33), 'rung 33 shows the skeleton (question lines + 44px pills) while the copy × fork is worked out, no text placeholder');
    const tab33 = html.slice(html.indexOf('function solvedTable'), html.indexOf('function solveds('));
    ok(/class="sk"><i><\/i>/.test(tab33) && !/Loading|Working out|計緊/.test(tab33) && /M\.chainAsk\(33,p\[0\],p\[1\],\w+RowLanded\)/.test(tab33) && !/setTimeout\(/.test(tab33) && /Math\.abs\(Q\.off\)>0\.05/.test(tab33) && /Q\.closer/.test(tab33) && /Q\.signs<Q\.ofSign/.test(tab33), 'rung 33\'s table shows skeleton cells (no text placeholder), asks the worker for each row (chainAsk), never on this thread, marks rows more than 0.05 off, an edge no nearer and a lost sign');
    const plot33 = html.slice(html.indexOf('function solvedPlot'), html.indexOf('var solvedRows'));
    ok(/height:auto" role="img"/.test(plot33) && /\['pred','#f5a623',Q\.predicted/.test(plot33) && /\['meas','#f2f0ea',Q\.measured/.test(plot33) && /c\.moved-1/.test(plot33) && /\[0\.05,-0\.05\]/.test(plot33) && /Math\.log10\(v\)\+2\)\/2/.test(plot33) && /id="svClip"/.test(plot33), 'rung 33 plot: height from the width, never stretched; δ̃ added, δ solved in and the fine ruler, signed, on rung 24\'s log axis with both 5% lines');
    ok(/Solved in, the edge reads −5\.84%: 0\.87 points from the measured, further than δ̃ added \(0\.64\), not within 0\.5/.test(html) && /nearer the measured than δ̃ did on 6 and further on 6/.test(html) && /0\.67, 0\.78, 0\.58 and 0\.94 of the copy against 0\.70, 0\.79, 0\.60 and holds: 3 of 4 within 0\.05/.test(html) && /46 of the 48 circles past 0\.2/.test(html) && /\+0\.12% against −0\.76%/.test(html) && /\+0\.98% against −0\.46%/.test(html) && /the 74 of 64,746 it leaves out lie more than 3 times past the copy's edge/.test(html) && /So the 0\.87 points are δ's own: a series cut at third order/.test(html), 'rung 33 Why states the tested numbers (EN)');
    ok(/解入去之後，個邊讀到 −5\.84%：同量到差 0\.87 個百分點，比加 δ̃ 嘅 0\.64 仲遠，唔喺 0\.5 以內/.test(html) && /6 個比加 δ̃ 近量到、6 個遠咗/.test(html) && /48 個圈有 46 個正負啱/.test(html) && /64,746 點入面放低嘅 74 點/.test(html) && /嗰 0\.87 個百分點係 δ 自己嘅/.test(html), 'rung 33 Why states the tested numbers (繁中)');
    ok(st && /Also: The dropped terms solved in \(rung 33\)/.test(st[1]) && /1\/9 · 8\/63's edge reads −5\.84%: 0\.87 points from the measured −4\.97%, further than δ̃ added \(−5\.61%\), not within 0\.5/.test(st[1]) && /nearer than δ̃ on 6 and further on 6/.test(st[1]) && /0\.67, 0\.78, 0\.58, 0\.94 against 0\.70, 0\.79, 0\.60, holds: 3 of 4 within 0\.05; sign 46 of 48/.test(st[1]) &&
      /仲有：將掉咗嘅項解入去（第 33 級）/.test(st[2]) && /1\/9 · 8\/63 嘅邊讀到 −5\.84%/.test(st[2]) && /正負 48 個有 46 個啱/.test(st[2]) && !/New: The dropped terms solved in/.test(st[1]) && !/新：將掉咗嘅項解入去/.test(st[2]), 'STATUS (EN + 繁中) keeps the shipped rung 33 (the dropped terms solved in) and its numbers, no longer as the new thing');
  }
  // Rung 34: the dropped terms' own next order.
  {
    ok(html.indexOf('id="mRung34Btn"') > html.indexOf('id="mRung33Btn"') && html.indexOf('id="mRung34Btn"') < html.indexOf('id="mRung1"'), 'rung 34 pill sits after rung 33 in the ladder\'s pill row');
    ok(/data-en="34 · The dropped terms' next order" data-zh="34 · 掉咗嘅項嘅下一階"/.test(html), 'rung 34 pill is EN + 繁中');
    ok(/mR34B\.addEventListener\('click',function\(\)\{ex\.setLadder\(34\);\}\)/.test(html) && /ex\.fourthGuess\(/.test(html) && /L\.wfourth\b/.test(html) && /if\(d===34\)\{fourths\(L\)/.test(html) && /mR34\.hidden=d!==34/.test(html) && /M\.wiggleFourth\(/.test(html) && /M\.fourthReady\(/.test(html) && /mfocp\[ck34\]\.addEventListener\('click',function\(\)\{ex\.reachCopyPick\(/.test(html) && /mfop\[fk34\]\.addEventListener\('click',function\(\)\{ex\.reachForkPick\(/.test(html) && /mfod\[dd34\]\.addEventListener\('click',function\(\)\{ex\.reachFly\(/.test(html), 'rung 34 pill, the copy, fork and circle pills (rung 24\'s actions), the guess and the table are wired to mandel.js');
    ok(/<div class="rung" id="mRung34" hidden>/.test(html) && /id="mFourthG" hidden/.test(html) && /<div id="mFourthPlot" hidden>/.test(html) && /id="mFourthReveal" aria-live="polite" data-en="" data-zh="" hidden/.test(html) && /<div id="mFourthAll" hidden>/.test(html) && /<div class="skwait" id="mFourthWait" aria-busy="true" hidden>/.test(html), 'rung 34 starts hidden; its skeleton, guesses, plot, reveal and table hidden until it opens');
    const r34 = html.indexOf('id="mRung34"');
    ok(r34 > html.indexOf('id="mRung33"') && r34 < html.indexOf('id="juliaNote"') && html.lastIndexOf('<div class="rung"', r34) === r34 - '<div class="rung" '.length && html.indexOf('id="mSolvedSum"') < r34 && ['mFourthCopyPick', 'mFourthPick', 'mFourthDec', 'mFourthG'].every((id) => html.indexOf(`id="${id}"`) > r34 && /class="rtools"/.test(html.slice(html.lastIndexOf('<div', html.indexOf(`id="${id}"`)), html.indexOf(`id="${id}"`) + 40))), 'rung 34 sits inside the explorer ladder, after rung 33 (not inside it); its pills are 44px rtools');
    const sec34 = html.slice(r34, html.indexOf('id="juliaNote"'));
    const copies34 = [...sec34.slice(sec34.indexOf('mFourthCopyPick'), sec34.indexOf('mFourthLbl')).matchAll(/data-k="(\d+)" data-n="(\d+)"/g)], forks34 = [...sec34.slice(sec34.indexOf('id="mFourthPick"'), sec34.indexOf('mFourthDecLbl')).matchAll(/data-k="(\d+)" data-n="(\d+)"/g)], circ34 = [...sec34.slice(sec34.indexOf('id="mFourthDec"'), sec34.indexOf('mFourthWait')).matchAll(/data-i="(\d+)" aria-pressed="false">([^<]+)</g)];
    ok(copies34.map((x) => x[1] + '.' + x[2]).join() === M.COPY_LIST.map(M.copyKey).join() && forks34.map((x) => x[1] + '.' + x[2]).join() === M.FORK_LIST.map(M.copyKey).join() && circ34.length === 7 && circ34.every((x) => x[2] === M.REACH_LIST[+x[1]] + '×') && circ34.some((x) => +x[1] === 12), 'rung 34 offers exactly mandel.js\'s copies, forks and rung 24\'s circles (the copy\'s edge, 1×, among them)');
    ok(/With one order more \(h₄η⁴ \+ Qε⁴\), does the edge land within 0\.5 points of the measured, come closer but stay more than 0\.5 off, or come no closer\?/.test(html) && /再推多一階（h₄η⁴ \+ Qε⁴），個邊會去到量到嘅 0\.5 個百分點以內、近咗但仲差超過 0\.5，定係冇近到？/.test(html) && /function fourthName\(id\)\{return \{close:\['Within 0\.5 points','0\.5 個百分點以內'\],better:\['Closer, but more than 0\.5 off','近咗，但仲差超過 0\.5'\],worse:\['No closer','冇近到'\]\}/.test(html), 'rung 34 asks first (the third order against measured at the edge given; the fourth guessed), EN + 繁中');
    const fn34 = html.slice(html.indexOf('function fourths('), html.indexOf('function curveName('));
    ok(fn34.length > 100 && /mfow\.hidden=!K\.pending/.test(fn34) && /if\(K\.pending\)\{put\(mfoi,'',''\)/.test(fn34) && !/Loading|Working|Tracing|Solving|計緊|畫緊|解緊/.test(fn34), 'rung 34 shows the skeleton (question lines + 44px pills) while the copy × fork is worked out, no text placeholder');
    const tab34 = html.slice(html.indexOf('function fourthTable'), html.indexOf('function fourths('));
    ok(/class="sk"><i><\/i>/.test(tab34) && !/Loading|Working out|計緊/.test(tab34) && /M\.chainAsk\(34,p\[0\],p\[1\],\w+RowLanded\)/.test(tab34) && !/setTimeout\(/.test(tab34) && /Math\.abs\(Q\.off\)>0\.05/.test(tab34) && /Q\.closer/.test(tab34) && /Q\.shrinks/.test(tab34) && /Q\.signs<Q\.ofSign/.test(tab34), 'rung 34\'s table shows skeleton cells (no text placeholder), asks the worker for each row (chainAsk), never on this thread, marks rows more than 0.05 off, an edge no nearer, a series that grows at the edge and a lost sign');
    const plot34 = html.slice(html.indexOf('function fourthPlot'), html.indexOf('var fourthRows'));
    ok(/height:auto" role="img"/.test(plot34) && /\['pred','#f5a623',Q\.predicted/.test(plot34) && /\['meas','#f2f0ea',Q\.measured/.test(plot34) && /c\.third-1/.test(plot34) && /\[0\.05,-0\.05\]/.test(plot34) && /Math\.log10\(v\)\+2\)\/2/.test(plot34) && /id="foClip"/.test(plot34), 'rung 34 plot: height from the width, never stretched; the third order, the fourth and the fine ruler, signed, on rung 24\'s log axis with both 5% lines');
    ok(/1\/9 · 8\/63's edge now reads −4\.65%: 0\.32 points from the measured, within 0\.5/.test(html) && /\|h₄η⁴\| \/ \|h₃η³\| 1\.14–2\.02 on the worst ray/.test(html) && /\|Qε⁴\| \/ \|Kε³\| at most 0\.87/.test(html) && /−7\.16% → −5\.37% against −7\.04%/.test(html) && /−7\.83% → −4\.84% against −7\.54%/.test(html) && /−6\.96% → −4\.56% against −6\.32%/.test(html) && /0\.85, holds, holds against 0\.70, 0\.79, 0\.60: 1 of 4 within 0\.05/.test(html) && /the 657 of 64,746 points it leaves out all lie more than 2\.4 times past the copy's edge/.test(html) && /the sign is right on all 48 circles past 0\.2/.test(html) && /There are no mixed εη terms to add/.test(html), 'rung 34 Why states the tested numbers (EN)');
    ok(/1\/9 · 8\/63 嘅邊而家讀到 −4\.65%：同量到差 0\.32 個百分點，喺 0\.5 以內/.test(html) && /\|h₄η⁴\| \/ \|h₃η³\| 1\.14–2\.02/.test(html) && /4 個淨係 1 個喺 0\.05 以內/.test(html) && /64,746 點入面放低嘅 657 點/.test(html) && /冇 εη 混合項要加/.test(html), 'rung 34 Why states the tested numbers (繁中)');
    ok(st && /Also: The dropped terms' next order \(rung 34\)/.test(st[1]) && /1\/9 · 8\/63's edge reads −4\.65%: 0\.32 points from the measured −4\.97%, within 0\.5/.test(st[1]) && /its fourth term outgrows its third at the edge on all four 1\/4 forks \(1\.14–2\.02×\)/.test(st[1]) && /reaches 0\.85, holds, holds against 0\.70, 0\.79, 0\.60: 1 of 4 within 0\.05\); sign 48 of 48/.test(st[1]) &&
      /仲有：掉咗嘅項嘅下一階（第 34 級）/.test(st[2]) && /1\/9 · 8\/63 嘅邊讀到 −4\.65%/.test(st[2]) && /正負 48 個全部啱/.test(st[2]) && !/New: The dropped terms' next order/.test(st[1]) && !/新：掉咗嘅項嘅下一階/.test(st[2]), 'STATUS (EN + 繁中) keeps the shipped rung 34 (the dropped terms\' next order) and its numbers as the one new thing');
    ok(st && !/Next: the η side whole/.test(st[1]) && !/下一步：成個 η 嗰邊/.test(st[2]), 'STATUS (EN + 繁中) no longer names step 39 (the η side whole, shipped as rung 35) as next');
  }
  // Rung 35: the η side whole.
  {
    ok(html.indexOf('id="mRung35Btn"') > html.indexOf('id="mRung34Btn"') && html.indexOf('id="mRung35Btn"') < html.indexOf('id="mRung1"'), 'rung 35 pill sits after rung 34 in the ladder\'s pill row');
    ok(/data-en="35 · The η side whole" data-zh="35 · 成個 η 嗰邊"/.test(html), 'rung 35 pill is EN + 繁中');
    ok(/mR35B\.addEventListener\('click',function\(\)\{ex\.setLadder\(35\);\}\)/.test(html) && /ex\.etaGuess\(/.test(html) && /L\.weta\b/.test(html) && /if\(d===35\)\{etas\(L\)/.test(html) && /mR35\.hidden=d!==35/.test(html) && /M\.wiggleEta\(/.test(html) && /M\.etaReady\(/.test(html) && /mewcp\[ck35\]\.addEventListener\('click',function\(\)\{ex\.reachCopyPick\(/.test(html) && /mewp\[fk35\]\.addEventListener\('click',function\(\)\{ex\.reachForkPick\(/.test(html) && /mewd\[dd35\]\.addEventListener\('click',function\(\)\{ex\.reachFly\(/.test(html), 'rung 35 pill, the copy, fork and circle pills (rung 24\'s actions), the guess and the table are wired to mandel.js');
    ok(/<div class="rung" id="mRung35" hidden>/.test(html) && /id="mEtaG" hidden/.test(html) && /<div id="mEtaPlot" hidden>/.test(html) && /id="mEtaReveal" aria-live="polite" data-en="" data-zh="" hidden/.test(html) && /<div id="mEtaAll" hidden>/.test(html) && /<div class="skwait" id="mEtaWait" aria-busy="true" hidden>/.test(html), 'rung 35 starts hidden; its skeleton, guesses, plot, reveal and table hidden until it opens');
    const r35 = html.indexOf('id="mRung35"');
    ok(r35 > html.indexOf('id="mRung34"') && r35 < html.indexOf('id="juliaNote"') && html.lastIndexOf('<div class="rung"', r35) === r35 - '<div class="rung" '.length && html.indexOf('id="mFourthSum"') < r35 && ['mEtaCopyPick', 'mEtaPick', 'mEtaDec', 'mEtaG'].every((id) => html.indexOf(`id="${id}"`) > r35 && /class="rtools"/.test(html.slice(html.lastIndexOf('<div', html.indexOf(`id="${id}"`)), html.indexOf(`id="${id}"`) + 40))), 'rung 35 sits inside the explorer ladder, after rung 34 (not inside it); its pills are 44px rtools');
    const sec35 = html.slice(r35, html.indexOf('id="juliaNote"'));
    const copies35 = [...sec35.slice(sec35.indexOf('mEtaCopyPick'), sec35.indexOf('mEtaLbl')).matchAll(/data-k="(\d+)" data-n="(\d+)"/g)], forks35 = [...sec35.slice(sec35.indexOf('id="mEtaPick"'), sec35.indexOf('mEtaDecLbl')).matchAll(/data-k="(\d+)" data-n="(\d+)"/g)], circ35 = [...sec35.slice(sec35.indexOf('id="mEtaDec"'), sec35.indexOf('mEtaWait')).matchAll(/data-i="(\d+)"[^>]*>([^<]+)</g)];
    ok(copies35.map((x) => x[1] + '.' + x[2]).join() === M.COPY_LIST.map(M.copyKey).join() && forks35.map((x) => x[1] + '.' + x[2]).join() === M.FORK_LIST.map(M.copyKey).join() && circ35.length === 7 && circ35.every((x) => x[2] === M.REACH_LIST[+x[1]] + '×') && circ35.some((x) => +x[1] === 12), 'rung 35 offers exactly mandel.js\'s copies, forks and rung 24\'s circles (the copy\'s edge, 1×, among them)');
    ok(/With the η side whole, log\(ζ₀ \/ βη\) read exactly, does the edge land within 0\.5 points of the measured, come closer but stay more than 0\.5 off, or come no closer\?/.test(html) && /成個 η 嗰邊照計（log\(ζ₀ \/ βη\) 計準），個邊會去到量到嘅 0\.5 個百分點以內、近咗但仲差超過 0\.5，定係冇近到？/.test(html) && /function etaName\(id\)\{return \{close:\['Within 0\.5 points','0\.5 個百分點以內'\],better:\['Closer, but more than 0\.5 off','近咗，但仲差超過 0\.5'\],worse:\['No closer','冇近到'\]\}/.test(html), 'rung 35 asks first (the fourth order against measured at the edge given; the η side whole guessed), EN + 繁中');
    const fn35 = html.slice(html.indexOf('function etas('), html.indexOf('function curveName('));
    ok(fn35.length > 100 && /meww\.hidden=!K\.pending/.test(fn35) && /if\(K\.pending\)\{put\(mewi,'',''\)/.test(fn35) && !/Loading|Working|Tracing|Solving|計緊|畫緊|解緊/.test(fn35), 'rung 35 shows the skeleton (question lines + 44px pills) while the copy × fork is worked out, no text placeholder');
    const tab35 = html.slice(html.indexOf('function etaTable'), html.indexOf('function etas('));
    ok(/class="sk"><i><\/i>/.test(tab35) && !/Loading|Working out|計緊/.test(tab35) && /M\.chainAsk\(35,p\[0\],p\[1\],\w+RowLanded\)/.test(tab35) && !/setTimeout\(/.test(tab35) && /Math\.abs\(Q\.off\)>0\.05/.test(tab35) && /Q\.closer/.test(tab35) && /Q\.shrinks/.test(tab35) && /Q\.seriesMiss/.test(tab35) && /Q\.signs<Q\.ofSign/.test(tab35), 'rung 35\'s table shows skeleton cells (no text placeholder), asks the worker for each row (chainAsk), never on this thread, marks rows more than 0.05 off, an edge no nearer, an ε series that grows at the edge and a lost sign');
    const plot35 = html.slice(html.indexOf('function etaPlot'), html.indexOf('var etaRows'));
    ok(/height:auto" role="img"/.test(plot35) && /\['pred','#f5a623',Q\.predicted/.test(plot35) && /\['meas','#f2f0ea',Q\.measured/.test(plot35) && /c\.fourth-1/.test(plot35) && /\[0\.05,-0\.05\]/.test(plot35) && /Math\.log10\(v\)\+2\)\/2/.test(plot35) && /id="etClip"/.test(plot35), 'rung 35 plot: height from the width, never stretched; the fourth order, the η side whole and the fine ruler, signed, on rung 24\'s log axis with both 5% lines');
    ok(/All four 1\/4 forks land at the copy's edge within 0\.11 points of the measured: −7\.04% against −7\.04%, −7\.52% against −7\.54%, −6\.22% against −6\.32%, −4\.87% against −4\.97%/.test(html) && /0\.71, 0\.79, 0\.60 and hold, against 0\.70, 0\.79, 0\.60 and holds: all 4 within 0\.05/.test(html) && /rung 34's η series sat 36–72% off the whole η side/.test(html) && /\|Qε⁴\| \/ \|Kε³\| at most 0\.87/.test(html) && /the 643 of 64,746 points Newton leaves out all lie more than 2\.2 times past the copy's edge/.test(html) && /So the miss lived on the η side/.test(html), 'rung 35 Why states the tested numbers (EN)');
    ok(/4 個 1\/4 分叉喺複製品邊全部同量到差唔夠 0\.11 個百分點/.test(html) && /4 個全部喺 0\.05 以內/.test(html) && /64,746 點入面 Newton 放低嘅 643 點/.test(html) && /誤差係喺 η 嗰邊/.test(html), 'rung 35 Why states the tested numbers (繁中)');
    ok(st && /Also: The η side whole \(rung 35\)/.test(st[1]) && /All four 1\/4 forks now land at the copy's edge within 0\.11 points of the measured \(−7\.04% against −7\.04%, −7\.52% against −7\.54%, −6\.22% against −6\.32%, −4\.87% against −4\.97%\)/.test(st[1]) && /reaches 0\.71, 0\.79, 0\.60, holds against 0\.70, 0\.79, 0\.60, holds \(all 4 within 0\.05\)/.test(st[1]) && /sign 48 of 48/.test(st[1]) &&
      /仲有：成個 η 嗰邊（第 35 級）/.test(st[2]) && /4 個 1\/4 分叉喺複製品邊而家全部同量到差唔夠 0\.11 個百分點/.test(st[2]) && !/New: The η side whole/.test(st[1]) && !/新：成個 η 嗰邊/.test(st[2]), 'STATUS (EN + 繁中) keeps the shipped rung 35 (the η side whole) and its numbers, no longer as the new thing');
    ok(st && !/Next: the ε side whole/.test(st[1]) && !/下一步：成個 ε 嗰邊/.test(st[2]), 'STATUS (EN + 繁中) no longer names step 40 (the ε side whole, shipped as rung 36) as next');
  }
  // Rung 36: the ε side whole.
  {
    ok(html.indexOf('id="mRung36Btn"') > html.indexOf('id="mRung35Btn"') && html.indexOf('id="mRung36Btn"') < html.indexOf('id="mRung1"'), 'rung 36 pill sits after rung 35 in the ladder\'s pill row');
    ok(/data-en="36 · The ε side whole" data-zh="36 · 成個 ε 嗰邊"/.test(html), 'rung 36 pill is EN + 繁中');
    ok(/mR36B\.addEventListener\('click',function\(\)\{ex\.setLadder\(36\);\}\)/.test(html) && /ex\.epsGuess\(/.test(html) && /L\.weps\b/.test(html) && /if\(d===36\)\{epss\(L\)/.test(html) && /mR36\.hidden=d!==36/.test(html) && /M\.wiggleEps\(/.test(html) && /M\.epsReady\(/.test(html) && /mepcp\[ck36\]\.addEventListener\('click',function\(\)\{ex\.reachCopyPick\(/.test(html) && /mepp\[fk36\]\.addEventListener\('click',function\(\)\{ex\.reachForkPick\(/.test(html) && /mepd\[dd36\]\.addEventListener\('click',function\(\)\{ex\.reachFly\(/.test(html), 'rung 36 pill, the copy, fork and circle pills (rung 24\'s actions), the guess and the table are wired to mandel.js');
    ok(/<div class="rung" id="mRung36" hidden>/.test(html) && /id="mEpsG" hidden/.test(html) && /<div id="mEpsPlot" hidden>/.test(html) && /id="mEpsReveal" aria-live="polite" data-en="" data-zh="" hidden/.test(html) && /<div id="mEpsAll" hidden>/.test(html) && /<div class="skwait" id="mEpsWait" aria-busy="true" hidden>/.test(html), 'rung 36 starts hidden; its skeleton, guesses, plot, reveal and table hidden until it opens');
    const r36 = html.indexOf('id="mRung36"');
    ok(r36 > html.indexOf('id="mRung35"') && r36 < html.indexOf('id="juliaNote"') && html.lastIndexOf('<div class="rung"', r36) === r36 - '<div class="rung" '.length && html.indexOf('id="mEtaSum"') < r36 && ['mEpsCopyPick', 'mEpsPick', 'mEpsDec', 'mEpsG'].every((id) => html.indexOf(`id="${id}"`) > r36 && /class="rtools"/.test(html.slice(html.lastIndexOf('<div', html.indexOf(`id="${id}"`)), html.indexOf(`id="${id}"`) + 40))), 'rung 36 sits inside the explorer ladder, after rung 35 (not inside it); its pills are 44px rtools');
    const sec36 = html.slice(r36, html.indexOf('id="juliaNote"'));
    const copies36 = [...sec36.slice(sec36.indexOf('mEpsCopyPick'), sec36.indexOf('mEpsLbl')).matchAll(/data-k="(\d+)" data-n="(\d+)"/g)], forks36 = [...sec36.slice(sec36.indexOf('id="mEpsPick"'), sec36.indexOf('mEpsDecLbl')).matchAll(/data-k="(\d+)" data-n="(\d+)"/g)], circ36 = [...sec36.slice(sec36.indexOf('id="mEpsDec"'), sec36.indexOf('mEpsWait')).matchAll(/data-i="(\d+)"[^>]*>([^<]+)</g)];
    ok(copies36.map((x) => x[1] + '.' + x[2]).join() === M.COPY_LIST.map(M.copyKey).join() && forks36.map((x) => x[1] + '.' + x[2]).join() === M.FORK_LIST.map(M.copyKey).join() && circ36.length === 7 && circ36.every((x) => x[2] === M.REACH_LIST[+x[1]] + '×') && circ36.some((x) => +x[1] === 12), 'rung 36 offers exactly mandel.js\'s copies, forks and rung 24\'s circles (the copy\'s edge, 1×, among them)');
    ok(/With the ε side read whole too, does the worst circle drop under 0\.05 points, stay over 0\.05 \(no bigger\), or grow\?/.test(html) && /連 ε 嗰邊都成個照計，最差嗰個圈會跌到 0\.05 個百分點以下、仲係多過 0\.05（冇大到），定係變大？/.test(html) && /function epsName\(id\)\{return \{under:\['Under 0\.05 points','跌到 0\.05 以下'\],stays:\['Stays over 0\.05, no bigger','仲多過 0\.05，冇大到'\],grows:\['Grows','變大'\]\}/.test(html), 'rung 36 asks first (the η-whole worst circle and the edge given; both sides whole guessed), EN + 繁中');
    const fn36 = html.slice(html.indexOf('function epss('), html.indexOf('function curveName('));
    ok(fn36.length > 100 && /mepw\.hidden=!K\.pending/.test(fn36) && /if\(K\.pending\)\{put\(mepi,'',''\)/.test(fn36) && !/Loading|Working|Tracing|Solving|計緊|畫緊|解緊/.test(fn36), 'rung 36 shows the skeleton (question lines + 44px pills) while the copy × fork is worked out, no text placeholder');
    const tab36 = html.slice(html.indexOf('function epsTable'), html.indexOf('function epss('));
    ok(/class="sk"><i><\/i>/.test(tab36) && !/Loading|Working out|計緊/.test(tab36) && /M\.chainAsk\(36,p\[0\],p\[1\],\w+RowLanded\)/.test(tab36) && !/setTimeout\(/.test(tab36) && /Math\.abs\(Q\.off\)>0\.05/.test(tab36) && /Q\.worst>0\.0005/.test(tab36) && /Q\.seriesMiss/.test(tab36) && /Q\.signs<Q\.ofSign/.test(tab36), 'rung 36\'s table shows skeleton cells (no text placeholder), asks the worker for each row (chainAsk), never on this thread, marks a worst circle over 0.05 points, a reach more than 0.05 off and a lost sign');
    const plot36 = html.slice(html.indexOf('function epsPlot'), html.indexOf('var epsRows'));
    ok(/height:auto" role="img"/.test(plot36) && /off\(c,'eta'\)/.test(plot36) && /off\(c,'pred'\)/.test(plot36) && /\[0\.05,-0\.05\]/.test(plot36) && /\[0\.13,-0\.13\]/.test(plot36) && /Math\.log10\(v\)\+2\)\/2/.test(plot36) && /id="epClip"/.test(plot36), 'rung 36 plot: height from the width, never stretched; predicted minus measured for the η side whole and both sides whole, on rung 24\'s log axis with ±0.05 points and the ruler\'s own ±0.13');
    ok(/All four 1\/4 forks now land on the measured at the copy's edge: −7\.04% against −7\.04%, −7\.54% against −7\.54%, −6\.31% against −6\.32%, −4\.97% against −4\.97%; their worst circle drops from up to 0\.10 points to at most 0\.015/.test(html) && /0\.70, 0\.79, 0\.60 and hold, against 0\.70, 0\.79, 0\.60 and holds \(each within 0\.001\)/.test(html) && /the ε series was at most 0\.33% off the whole ε side, and that was the last 0\.1 points/.test(html) && /the worst circle is 0\.094 points \(was 0\.103\), 11 of 12 under 0\.05/.test(html) && /inside the fine ruler's own 0\.13% \(rung 28\)/.test(html) && /the 4,281 of 64,746 points Newton leaves out all lie more than 2\.1 times past the copy's edge/.test(html), 'rung 36 Why states the tested numbers (EN)');
    ok(/−6\.31% 對 −6\.32%/.test(html) && /由最多 0\.10 個百分點跌到最多 0\.015/.test(html) && /最差嗰個圈係 0\.094 個百分點（之前 0\.103），12 個有 11 個喺 0\.05 以下/.test(html) && /64,746 點入面 Newton 放低嘅 4,281 點/.test(html) && /剩低嘅係把尺/.test(html), 'rung 36 Why states the tested numbers (繁中)');
    ok(st && /Also: The ε side whole \(rung 36\)/.test(st[1]) && /All four 1\/4 forks now land on the measured at the copy's edge \(−7\.04% against −7\.04%, −7\.54% against −7\.54%, −6\.31% against −6\.32%, −4\.97% against −4\.97%\)/.test(st[1]) && /reaches 0\.70, 0\.79, 0\.60, holds against 0\.70, 0\.79, 0\.60, holds/.test(st[1]) && /every circle of all 12 within 0\.094 points \(11 of 12 under 0\.05\), inside the fine ruler's own 0\.13%; sign 48 of 48/.test(st[1]) && /The last 0\.1 points were the ε series; what is left is the ruler/.test(st[1]) &&
      /仲有：成個 ε 嗰邊（第 36 級）/.test(st[2]) && /最後嗰 0\.1 個百分點係 ε 級數；剩低嘅係把尺/.test(st[2]) && !/New: The ε side whole/.test(st[1]) && !/新：成個 ε 嗰邊/.test(st[2]), 'STATUS (EN + 繁中) keeps the shipped rung 36 (the ε side whole) and its numbers, no longer as the new thing');
    ok(st && !/Next: the ruler checked/.test(st[1]) && !/下一步：驗把尺/.test(st[2]), 'STATUS (EN + 繁中) no longer names step 41 (the ruler checked, shipped as rung 37) as next');
  }
  // Rung 37: the ruler checked.
  {
    ok(html.indexOf('id="mRung37Btn"') > html.indexOf('id="mRung36Btn"') && html.indexOf('id="mRung37Btn"') < html.indexOf('id="mRung1"'), 'rung 37 pill sits after rung 36 in the ladder\'s pill row');
    ok(/data-en="37 · The ruler checked" data-zh="37 · 驗把尺"/.test(html), 'rung 37 pill is EN + 繁中');
    ok(/mR37B\.addEventListener\('click',function\(\)\{ex\.setLadder\(37\);\}\)/.test(html) && /ex\.rulerGuess\(/.test(html) && /L\.wruler\b/.test(html) && /if\(d===37\)\{rulers\(L\)/.test(html) && /mR37\.hidden=d!==37/.test(html) && /M\.wiggleRuler\(/.test(html) && /M\.rulerReady\(/.test(html) && /mrlcp\[ck37\]\.addEventListener\('click',function\(\)\{ex\.reachCopyPick\(/.test(html) && /mrlp\[fk37\]\.addEventListener\('click',function\(\)\{ex\.reachForkPick\(/.test(html) && /mrld\[dd37\]\.addEventListener\('click',function\(\)\{ex\.reachFly\(/.test(html), 'rung 37 pill, the copy, fork and circle pills (rung 24\'s actions), the guess and the table are wired to mandel.js');
    ok(/<div class="rung" id="mRung37" hidden>/.test(html) && /id="mRulerG" hidden/.test(html) && /<div id="mRulerPlot" hidden>/.test(html) && /id="mRulerReveal" aria-live="polite" data-en="" data-zh="" hidden/.test(html) && /<div id="mRulerAll" hidden>/.test(html) && /<div class="skwait" id="mRulerWait" aria-busy="true" hidden>/.test(html), 'rung 37 starts hidden; its skeleton, guesses, plot, reveal and table hidden until it opens');
    const r37 = html.indexOf('id="mRung37"');
    ok(r37 > html.indexOf('id="mRung36"') && r37 < html.indexOf('id="juliaNote"') && html.lastIndexOf('<div class="rung"', r37) === r37 - '<div class="rung" '.length && html.indexOf('id="mEpsSum"') < r37 && ['mRulerCopyPick', 'mRulerPick', 'mRulerDec', 'mRulerG'].every((id) => html.indexOf(`id="${id}"`) > r37 && /class="rtools"/.test(html.slice(html.lastIndexOf('<div', html.indexOf(`id="${id}"`)), html.indexOf(`id="${id}"`) + 40))), 'rung 37 sits inside the explorer ladder, after rung 36 (not inside it); its pills are 44px rtools');
    const sec37 = html.slice(r37, html.indexOf('id="juliaNote"'));
    const copies37 = [...sec37.slice(sec37.indexOf('mRulerCopyPick'), sec37.indexOf('mRulerLbl')).matchAll(/data-k="(\d+)" data-n="(\d+)"/g)], forks37 = [...sec37.slice(sec37.indexOf('id="mRulerPick"'), sec37.indexOf('mRulerDecLbl')).matchAll(/data-k="(\d+)" data-n="(\d+)"/g)], circ37 = [...sec37.slice(sec37.indexOf('id="mRulerDec"'), sec37.indexOf('mRulerWait')).matchAll(/data-i="(\d+)"[^>]*>([^<]+)</g)];
    ok(copies37.map((x) => x[1] + '.' + x[2]).join() === M.COPY_LIST.map(M.copyKey).join() && forks37.map((x) => x[1] + '.' + x[2]).join() === M.FORK_LIST.map(M.copyKey).join() && circ37.length === 7 && circ37.every((x) => x[2] === M.REACH_LIST[+x[1]] + '×') && circ37.some((x) => +x[1] === 0), 'rung 37 offers exactly mandel.js\'s copies, forks and rung 24\'s circles (0.01×, where the worst circle sits, among them)');
    ok(/Measured 16 points a level instead of 8, does the worst circle drop under 0\.03 points, stay over 0\.03 \(no bigger\), or grow\?/.test(html) && /改用每級 16 點嚟量，最差嗰個圈會跌到 0\.03 個百分點以下、仲係多過 0\.03（冇大到），定係變大？/.test(html) && /function rulerName\(id\)\{return \{under:\['Under 0\.03 points','跌到 0\.03 以下'\],stays:\['Stays over 0\.03, no bigger','仲多過 0\.03，冇大到'\],grows:\['Grows','變大'\]\}/.test(html), 'rung 37 asks first (rung 36\'s worst circle on the 8-a-level ruler given; the 16-a-level one guessed), EN + 繁中');
    const fn37 = html.slice(html.indexOf('function rulers('), html.indexOf('function curveName('));
    ok(fn37.length > 100 && /mrlw\.hidden=!K\.pending/.test(fn37) && /if\(K\.pending\)\{put\(mrli,'',''\)/.test(fn37) && !/Loading|Working|Tracing|Solving|計緊|畫緊|解緊/.test(fn37), 'rung 37 shows the skeleton (question lines + 44px pills) while the copy × fork is worked out, no text placeholder');
    const tab37 = html.slice(html.indexOf('function rulerTable'), html.indexOf('function rulers('));
    ok(/class="sk"><i><\/i>/.test(tab37) && !/Loading|Working out|計緊/.test(tab37) && /M\.chainAsk\(37,p\[0\],p\[1\],\w+RowLanded\)/.test(tab37) && !/setTimeout\(/.test(tab37) && /Q\.worst\[16\]>0\.0003/.test(tab37) && /Q\.move>0\.001/.test(tab37) && /Q\.measured\[32\]/.test(tab37), 'rung 37\'s table shows skeleton cells (no text placeholder), asks the worker for each row (chainAsk), never on this thread, marks a 16-a-level worst circle over 0.03 points and a reach that moves with the ruler');
    const plot37 = html.slice(html.indexOf('function rulerPlot'), html.indexOf('var rulerRows'));
    ok(/height:auto" role="img"/.test(plot37) && /line\(8,/.test(plot37) && /line\(16,/.test(plot37) && /line\(32,/.test(plot37) && /\[0\.03,-0\.03\]/.test(plot37) && /Math\.log10\(v\)\+2\)\/2/.test(plot37) && /id="rlClip"/.test(plot37), 'rung 37 plot: height from the width, never stretched; rung 36\'s prediction minus the measured on 8, 16 and 32 points a level, on rung 24\'s log axis with ±0.03 points');
    ok(/what it left on each circle, up to 0\.094 points \(1\/5 · 4\/15's 1\/2 fork at 0\.01 of the copy\)/.test(html) && /all 57,555 roots inside twice the copy's edge sit on the parameter ray's 16-a-level points within 1\.4e-9 of the distance to c/.test(html) && /every circle of all 12 drops from up to 0\.094 points to under 0\.00001/.test(html) && /up to 0\.031 points, 1\/5 · 4\/15's 1\/2 fork at 0\.01 of the copy again, a third of what the 8-a-level ruler left \(traced 64 a level, 0\.035/.test(html) && /on the 1\/4 forks at most 0\.002/.test(html) && /No measured reach moves by 0\.001 of the copy on any ruler/.test(html) && /the last 0\.09 points were the ruler, on both sides/.test(html), 'rung 37 Why states the tested numbers (EN)');
    ok(/複製品邊兩倍以內 57,555 個根/.test(html) && /由最多 0\.094 個百分點跌到 0\.00001 以下/.test(html) && /最多 0\.031 個百分點/.test(html) && /每級畫 64 點係 0\.035/.test(html) && /最後嗰 0\.09 個百分點係把尺，兩邊都係/.test(html), 'rung 37 Why states the tested numbers (繁中)');
    ok(st && /Also: The ruler checked \(rung 37\)/.test(st[1]) && /every circle of all 12 drops from up to 0\.094 points to under 0\.00001/.test(st[1]) && /up to 0\.031 points \(1\/5 · 4\/15's 1\/2 fork at 0\.01 of the copy again\); no measured reach moves by 0\.001/.test(st[1]) && /The last 0\.09 points were the ruler, on both sides/.test(st[1]) &&
      /仲有：驗把尺（第 37 級）/.test(st[2]) && /最後嗰 0\.09 個百分點係把尺，兩邊都係/.test(st[2]) && !/New: The ruler checked/.test(st[1]) && !/新：驗把尺/.test(st[2]), 'STATUS (EN + 繁中) keeps the shipped rung 37 (the ruler checked) and its numbers, no longer as the new thing');
    ok(st && !/Next: the ruler's limit/.test(st[1]) && !/下一步：把尺嘅極限/.test(st[2]), 'STATUS (EN + 繁中) no longer names step 42 (the ruler\'s limit, shipped as rung 38) as next');
  }
  // Rung 38: the ruler's limit.
  {
    ok(html.indexOf('id="mRung38Btn"') > html.indexOf('id="mRung37Btn"') && html.indexOf('id="mRung38Btn"') < html.indexOf('id="mRung1"'), 'rung 38 pill sits after rung 37 in the ladder\'s pill row');
    ok(/data-en="38 · The ruler's limit" data-zh="38 · 把尺嘅極限"/.test(html), 'rung 38 pill is EN + 繁中');
    ok(/mR38B\.addEventListener\('click',function\(\)\{ex\.setLadder\(38\);\}\)/.test(html) && /ex\.limitGuess\(/.test(html) && /L\.wlimit\b/.test(html) && /if\(d===38\)\{limits\(L\)/.test(html) && /mR38\.hidden=d!==38/.test(html) && /M\.wiggleLimit\(/.test(html) && /M\.limitReady\(/.test(html) && /mlmcp\[ck38\]\.addEventListener\('click',function\(\)\{ex\.reachCopyPick\(/.test(html) && /mlmp\[fk38\]\.addEventListener\('click',function\(\)\{ex\.reachForkPick\(/.test(html) && /mlmd\[dd38\]\.addEventListener\('click',function\(\)\{ex\.reachFly\(/.test(html), 'rung 38 pill, the copy, fork and circle pills (rung 24\'s actions), the guess and the tables are wired to mandel.js');
    ok(/<div class="rung" id="mRung38" hidden>/.test(html) && /id="mLimitG" hidden/.test(html) && /<div id="mLimitPlot" hidden>/.test(html) && /id="mLimitReveal" aria-live="polite" data-en="" data-zh="" hidden/.test(html) && /<div id="mLimitAll" hidden>/.test(html) && /<div class="skwait" id="mLimitWait" aria-busy="true" hidden>/.test(html), 'rung 38 starts hidden; its skeleton, guesses, plot, reveal and tables hidden until it opens');
    const r38 = html.indexOf('id="mRung38"');
    ok(r38 > html.indexOf('id="mRung37"') && r38 < html.indexOf('id="juliaNote"') && html.lastIndexOf('<div class="rung"', r38) === r38 - '<div class="rung" '.length && html.indexOf('id="mRulerSum"') < r38 && ['mLimitCopyPick', 'mLimitPick', 'mLimitDec', 'mLimitG'].every((id) => html.indexOf(`id="${id}"`) > r38 && /class="rtools"/.test(html.slice(html.lastIndexOf('<div', html.indexOf(`id="${id}"`)), html.indexOf(`id="${id}"`) + 40))), 'rung 38 sits inside the explorer ladder, after rung 37 (not inside it); its pills are 44px rtools');
    const sec38 = html.slice(r38, html.indexOf('id="juliaNote"'));
    const copies38 = [...sec38.slice(sec38.indexOf('mLimitCopyPick'), sec38.indexOf('mLimitLbl')).matchAll(/data-k="(\d+)" data-n="(\d+)"/g)], forks38 = [...sec38.slice(sec38.indexOf('id="mLimitPick"'), sec38.indexOf('mLimitDecLbl')).matchAll(/data-k="(\d+)" data-n="(\d+)"/g)], circ38 = [...sec38.slice(sec38.indexOf('id="mLimitDec"'), sec38.indexOf('mLimitWait')).matchAll(/data-i="(\d+)"[^>]*>([^<]+)</g)];
    ok(copies38.map((x) => x[1] + '.' + x[2]).join() === M.COPY_LIST.map(M.copyKey).join() && forks38.map((x) => x[1] + '.' + x[2]).join() === M.FORK_LIST.map(M.copyKey).join() && circ38.length === 7 && circ38.every((x) => x[2] === M.REACH_LIST[+x[1]] + '×') && circ38.some((x) => +x[1] === 0), 'rung 38 offers exactly mandel.js\'s copies, forks and rung 24\'s circles (0.01×, where the changed verdict\'s worst circle sits, among them)');
    ok(/Against a ruler with no chord, do all nine stand, does one change, or do two or more\?/.test(html) && /換一把冇弦嘅尺，九個都企得住、有一個變，定係兩個或以上變？/.test(html) && /function limitName\(id\)\{return \{stand:\['All nine stand','九個都企得住'\],one:\['One changes','有一個變'\],more:\['Two or more change','兩個或以上變'\]\}/.test(html), 'rung 38 asks first (EN + 繁中): against a ruler with no chord, do the nine answers stand, one change, or more');
    const fn38 = html.slice(html.indexOf('function limits('), html.indexOf('function curveName('));
    ok(fn38.length > 100 && /mlmw\.hidden=!K\.pending/.test(fn38) && /if\(K\.pending\)\{put\(mlmi,'',''\)/.test(fn38) && !/Loading|Working|Tracing|Solving|計緊|畫緊|解緊/.test(fn38), 'rung 38 shows the skeleton (question lines + 44px pills) while the copy × fork is worked out, no text placeholder');
    const tab38 = html.slice(html.indexOf('function limitTable'), html.indexOf('function limits('));
    ok(/class="sk"><i><\/i>/.test(tab38) && !/Loading|Working out|計緊/.test(tab38) && /M\.chainAsk\(38,p\[0\],p\[1\],\w+RowLanded\)/.test(tab38) && !/setTimeout\(/.test(tab38) && /M\.LIMIT_RUNGS\.map/.test(tab38) && /Q\.reads\[8\]\[md\]/.test(tab38) && /Q\.reads\.lim\[md\]/.test(tab38) && /Q\.changed\.length\?' class="x"'/.test(tab38), 'rung 38\'s tables: rungs × answer (8 a level vs the limit, a change marked), and all 12 copy × fork as skeleton cells, each row asked of the worker (chainAsk)');
    const plot38 = html.slice(html.indexOf('function limitPlot'), html.indexOf('function limitTable'));
    ok(/height:auto" role="img"/.test(plot38) && /line\(1,/.test(plot38) && /line\(2,/.test(plot38) && /line\(3,/.test(plot38) && /line\(4,'#f5a623'/.test(plot38) && /c\.bound\/c\.g\[0\]/.test(plot38) && /Math\.log10\(v\)\+2\)\/2/.test(plot38) && /id="lmClip"/.test(plot38), 'rung 38 plot: height from the width, never stretched; each circle\'s gap against the 8-a-level one at 16, 32, 64 and the limit (with its bound), on rung 24\'s log axis');
    ok(/not one clean 1\/S²\. Circle by circle only 103 of 156 settle monotonely \(p from 0\.65 to 10, median 1\.75\)/.test(html) && /p from 1\.1 to 2\.9 \(8 → 16 → 32\) and 1\.5 to 2\.8 \(16 → 32 → 64\)/.test(html) && /The limit moves a gap at most 0\.13 points from the 8-a-level ruler, known to within 0\.006/.test(html) && /107 of 108 stand on every ruler, 8, 16, 32, 64 and the limit/.test(html) && /drops from 0\.094 points to 0\.035, under rung 36's 0\.05/.test(html), 'rung 38 Why states the tested numbers (EN)');
    ok(/156 個得 103 個係單調咁收埋（p 由 0\.65 到 10，中位數 1\.75）/.test(html) && /108 個有 107 個喺每把尺（8、16、32、64 同極限）都企得住/.test(html) && /由 0\.094 跌到 0\.035 個百分點/.test(html), 'rung 38 Why states the tested numbers (繁中)');
    ok(st && /Also: The ruler's limit \(rung 38\)/.test(st[1]) && /107 of 108 verdicts stand on every ruler, one changes, rung 36 on 1\/5 · 4\/15's 1\/2 fork \(worst circle 0\.094 → 0\.035 points: stays over 0\.05 → under\)/.test(st[1]) && /only 103 of 156 circles settle monotonely: no single 1\/S²/.test(st[1]) &&
      /仲有：把尺嘅極限（第 38 級）/.test(st[2]) && /108 個結論有 107 個喺每把尺都企得住/.test(st[2]) && !/New: The ruler's limit/.test(st[1]) && !/新：把尺嘅極限/.test(st[2]), 'STATUS (EN + 繁中) keeps the shipped rung 38 (the ruler\'s limit) and its numbers, no longer as the new thing');
    ok(st && !/Next: both rulers' limit/.test(st[1]) && !/下一步：兩把尺嘅極限/.test(st[2]), 'STATUS (EN + 繁中) no longer names step 43 (both rulers\' limit, shipped as rung 39) as next');
  }
  // Rung 39: both rulers' limit.
  {
    ok(html.indexOf('id="mRung39Btn"') > html.indexOf('id="mRung38Btn"') && html.indexOf('id="mRung39Btn"') < html.indexOf('id="mRung1"'), 'rung 39 pill sits after rung 38 in the ladder\'s pill row');
    ok(/data-en="39 · Both rulers' limit" data-zh="39 · 兩把尺嘅極限"/.test(html), 'rung 39 pill is EN + 繁中');
    ok(/mR39B\.addEventListener\('click',function\(\)\{ex\.setLadder\(39\);\}\)/.test(html) && /ex\.bothGuess\(/.test(html) && /L\.wboth\b/.test(html) && /if\(d===39\)\{boths\(L\)/.test(html) && /mR39\.hidden=d!==39/.test(html) && /M\.wiggleBoth\(/.test(html) && /M\.bothReady\(/.test(html) && /M\.bothAsk\(/.test(html) && /mbtcp\[ck39\]\.addEventListener\('click',function\(\)\{ex\.reachCopyPick\(/.test(html) && /mbtp\[fk39\]\.addEventListener\('click',function\(\)\{ex\.reachForkPick\(/.test(html) && /mbtd\[dd39\]\.addEventListener\('click',function\(\)\{ex\.reachFly\(/.test(html), 'rung 39 pill, the copy, fork and circle pills (rung 24\'s actions), the guess and the table are wired to mandel.js (rows asked of the worker)');
    ok(/<div class="rung" id="mRung39" hidden>/.test(html) && /id="mBothG" hidden/.test(html) && /<div id="mBothPlot" hidden>/.test(html) && /id="mBothReveal" aria-live="polite" data-en="" data-zh="" hidden/.test(html) && /<div id="mBothAll" hidden>/.test(html) && /<div class="skwait" id="mBothWait" aria-busy="true" hidden>/.test(html), 'rung 39 starts hidden; its skeleton, guesses, plot, reveal and table hidden until it opens');
    const r39 = html.indexOf('id="mRung39"');
    ok(r39 > html.indexOf('id="mRung38"') && r39 < html.indexOf('id="juliaNote"') && html.lastIndexOf('<div class="rung"', r39) === r39 - '<div class="rung" '.length && html.indexOf('id="mLimitSum"') < r39 && ['mBothCopyPick', 'mBothPick', 'mBothDec', 'mBothG'].every((id) => html.indexOf(`id="${id}"`) > r39 && /class="rtools"/.test(html.slice(html.lastIndexOf('<div', html.indexOf(`id="${id}"`)), html.indexOf(`id="${id}"`) + 40))), 'rung 39 sits inside the explorer ladder, after rung 38 (not inside it); its pills are 44px rtools');
    const sec39 = html.slice(r39, html.indexOf('id="juliaNote"'));
    const copies39 = [...sec39.slice(sec39.indexOf('mBothCopyPick'), sec39.indexOf('mBothLbl')).matchAll(/data-k="(\d+)" data-n="(\d+)"/g)], forks39 = [...sec39.slice(sec39.indexOf('id="mBothPick"'), sec39.indexOf('mBothDecLbl')).matchAll(/data-k="(\d+)" data-n="(\d+)"/g)], circ39 = [...sec39.slice(sec39.indexOf('id="mBothDec"'), sec39.indexOf('mBothWait')).matchAll(/data-i="(\d+)"[^>]*>([^<]+)</g)];
    ok(copies39.map((x) => x[1] + '.' + x[2]).join() === M.COPY_LIST.map(M.copyKey).join() && forks39.map((x) => x[1] + '.' + x[2]).join() === M.FORK_LIST.map(M.copyKey).join() && circ39.length === 7 && circ39.every((x) => x[2] === M.REACH_LIST[+x[1]] + '×') && circ39.some((x) => +x[1] === 0), 'rung 39 offers exactly mandel.js\'s copies, forks and rung 24\'s circles (0.01×, where rung 36\'s worst circle sits, among them)');
    ok(/With both rulers at their limit, does the worst circle drop under 0\.005 points, stay over it \(no bigger\), or grow\?/.test(html) && /兩把尺都去到極限，最差嗰個圈會跌到 0\.005 以下、仲多過 0\.005（冇大到），定係大咗？/.test(html) && /function bothName\(id\)\{return \{under:\['Drops under 0\.005','跌到 0\.005 以下'\],stays:\['Stays over 0\.005, no bigger','仲多過 0\.005，冇大到'\],grows:\['Grows','大咗'\]\}/.test(html), 'rung 39 asks first (EN + 繁中): with both rulers at their limit, under 0.005 points, over it no bigger, or grows');
    const fn39 = html.slice(html.indexOf('function boths('), html.indexOf('function curveName('));
    ok(fn39.length > 100 && /mbtw\.hidden=!K\.pending/.test(fn39) && /if\(K\.pending\)\{put\(mbti,'',''\)/.test(fn39) && !/Loading|Working|Tracing|Solving|計緊|畫緊|解緊/.test(fn39), 'rung 39 shows the skeleton (question lines + 44px pills) while the worker works the copy × fork out, no text placeholder');
    const tab39 = html.slice(html.indexOf('var bothRows'), html.indexOf('function boths('));
    ok(/class="sk"><i><\/i>/.test(tab39) && !/Loading|Working out|計緊/.test(tab39) && /M\.bothAsk\(p\[0\],p\[1\],bothRowLanded\)/.test(tab39) && /function bothRowLanded\(\)/.test(tab39) && /Q\.rung38/.test(tab39) && /Q\.worst/.test(tab39) && /Q\.choices\.right/.test(tab39) && (tab39.match(/<td class="sk"><i><\/i><\/td>/g) || []).length === 4, 'rung 39\'s 12-row table: rung 38\'s 16-a-level column beside predicted∞ − measured∞, skeleton cells until the worker fills each row');
    const plot39 = html.slice(html.indexOf('function bothPlot'), html.indexOf('var bothRows'));
    ok(/height:auto" role="img"/.test(plot39) && /Math\.log10\(v\)\+2\)\/2/.test(plot39) && /Math\.abs\(c\.was\)\*100/.test(plot39) && /Math\.abs\(c\.d\)\*100/.test(plot39) && /Y\(0\.005\)/.test(plot39) && /id="btClip"/.test(plot39), 'rung 39 plot: height from the width, never stretched; per circle predicted∞ − measured∞ beside rung 38\'s 16-a-level column on rung 24\'s log axis, 0.005 marked');
    ok(/on every ruler, 8, 16, 32 and 64, rung 36's predicted gap is the measured one within 0\.000003 points on every circle of all 12/.test(html) && /p from 1\.1 to 2\.9 \(8 → 16 → 32\) and 1\.5 to 2\.8 \(16 → 32 → 64\), 103 of 156 circles monotone, and the two limits agree within 0\.000001 points/.test(html) && /carried to its limit it moves by 0\.035 points \(each limit known to 0\.006\)/.test(html) && /Not a miss of the whole equation/.test(html) && /rung 39 is worked out in a Web Worker/.test(html), 'rung 39 Why states the tested numbers (EN)');
    ok(/相差唔夠 0\.000003 個百分點/.test(html) && /156 個圈有 103 個單調；兩個極限每個圈相差唔夠 0\.000001 個百分點/.test(html) && /推去極限佢郁 0\.035 個百分點（每個極限準到 0\.006）/.test(html) && /唔係成條方程差咗/.test(html), 'rung 39 Why states the tested numbers (繁中)');
    ok(st && /New: Both rulers' limit \(rung 39\)/.test(st[1]) && /within 0\.000003 points/.test(st[1]) && /predicted∞ − measured∞ is under 0\.000001 points on every circle of all 12/.test(st[1]) && /was the predicted side's own 16-a-level chord/.test(st[1]) && /Web Worker/.test(st[1]) &&
      /新：兩把尺嘅極限（第 39 級）/.test(st[2]) && /唔係成條方程差咗/.test(st[2]) && (st[1].match(/New:/g) || []).length === 1 && (st[2].match(/新：/g) || []).length === 1, 'STATUS (EN + 繁中) names the shipped rung 39 (both rulers\' limit) and its numbers as the one new thing');
    ok(st && !/Next: the chain in the worker/.test(st[1]) && !/下一步：條鏈搬入 worker/.test(st[2]), 'STATUS (EN + 繁中) no longer names step 44 (the chain in the worker, shipped) as next');
    ok(st && /Also new: the chain in the worker — rungs 28–38 now work their copy × fork out in the Web Worker/.test(st[1]) && /from 4\.0–10\.6 s to under 0\.08 s/.test(st[1]) && /text, numbers and 12-row tables unchanged/.test(st[1]) &&
      /仲有新嘅：條鏈搬入咗 worker/.test(st[2]) && /4\.0–10\.6 秒跌到唔夠 0\.08 秒/.test(st[2]) &&
      !/Next: the rest of the chain in the worker/.test(st[1]) && !/下一步：條鏈其餘部分搬入 worker/.test(st[2]), 'STATUS (EN + 繁中) names step 44 (the chain in the worker) shipped with its measure, and no longer step 45 as next');
    ok(st && /Also new: the rest of the chain in the worker \(step 45\) — rungs 20–27 and rung 39's circles work their copy × fork out in the same Web Worker/.test(st[1]) && /fell from 0\.7–6\.7 s to none over 50 ms/.test(st[1]) && /packing a reply no longer slows the worker's own later work/.test(st[1]) &&
      /仲有新嘅：條鏈其餘部分都搬入咗 worker（第 45 步）/.test(st[2]) && /由 0\.7–6\.7 秒跌到冇一件超過 50 毫秒/.test(st[2]) && !/Next: rungs 13–19 in the worker too/.test(st[1]) && !/下一步：第 13–19 級都搬入 worker/.test(st[2]) && (st[1].match(/Next:/g) || []).length === 1,
      'STATUS (EN + 繁中) names step 45 (the rest of the chain in the worker) shipped with its measure, and no longer step 46 as next');
    ok(st && /Also new: rungs 13–19 in the worker too \(step 46\)/.test(st[1]) && /fell from 0\.14–0\.37 s to none over 50 ms/.test(st[1]) && /every rung's text and numbers unchanged/.test(st[1]) && !/Next: rungs 10 and 12 off the main thread too/.test(st[1]) &&
      /仲有新嘅：第 13–19 級都搬入咗 worker（第 46 步）/.test(st[2]) && /由 0\.14–0\.37 秒跌到冇一件超過 50 毫秒/.test(st[2]) && !/下一步：第 10 同 12 級都搬離主線程/.test(st[2]),
      'STATUS (EN + 繁中) names step 46 (rungs 13–19 in the worker) shipped with its measure, and no longer step 47 as next');
    ok(st && /Also new: rungs 10 and 12 off the main thread too \(step 47\)/.test(st[1]) && /fell from 0\.16 s to none over 50 ms/.test(st[1]) && /on opening any of rungs 1–19 none is over 0\.1 s/.test(st[1]) && !/Next: rungs 8, 9 and 11 under 50 ms too/.test(st[1]) &&
      /仲有新嘅：第 10 同 12 級都搬離主線程（第 47 步）/.test(st[2]) && /由 0\.16 秒跌到冇一件超過 50 毫秒/.test(st[2]) && !/下一步：第 8、9 同 11 級都壓到 50 毫秒以下/.test(st[2]),
      'STATUS (EN + 繁中) names step 47 (rungs 10 and 12 off the main thread) shipped with its measure, and no longer step 48 as next');
    ok(st && /Also new: rungs 8, 9 and 11 under 50 ms too \(step 48\)/.test(st[1]) && /fell from 0\.12 s to none over 50 ms/.test(st[1]) && /on opening any of rungs 1–19 none is over 50 ms/.test(st[1]) && !/Next: every pick on rungs 13–39 under 50 ms too/.test(st[1]) &&
      /仲有新嘅：第 8、9 同 11 級都壓到 50 毫秒以下（第 48 步）/.test(st[2]) && /由 0\.12 秒跌到冇一件超過 50 毫秒/.test(st[2]) && !/下一步：第 13–39 級每次揀都壓到 50 毫秒以下/.test(st[2]),
      'STATUS (EN + 繁中) names step 48 (rungs 8, 9 and 11 under 50 ms) shipped with its measure, and no longer step 49 as next');
    ok(st && /Also new: every pick on rungs 13–39 under 50 ms too \(step 49\)/.test(st[1]) && /\(444 clicks\)/.test(st[1]) && /held 55–77 ms on opening rungs 16, 17 and 32–38/.test(st[1]) && /font fallback alone took 44–52 ms/.test(st[1]) && /on any pick on rungs 8–39 and on opening any of rungs 1–39 none is over 50 ms/.test(st[1]) && !/Next: the same on a slow phone's CPU/.test(st[1]) &&
      /仲有新嘅：第 13–39 級每次揀都壓到 50 毫秒以下（第 49 步）/.test(st[2]) && /55–77 毫秒/.test(st[2]) && /44–52 毫秒/.test(st[2]) && !/下一步：喺慢手機嘅 CPU/.test(st[2]),
      'STATUS (EN + 繁中) names step 49 (every pick on rungs 13–39 under 50 ms) shipped with its measure, and no longer step 50 as next');
    ok(st && /Also new: opening any rung under 50 ms on a slow phone's CPU too \(step 50\)/.test(st[1]) && /held the page's thread 81–141 ms/.test(st[1]) && /\(497 clicks\)/.test(st[1]) && /no task is over 50 ms/.test(st[1]) &&
      /仲有新嘅：喺慢手機嘅 CPU 下打開任何一級都壓到 50 毫秒以下（第 50 步）/.test(st[2]) && /81–141 毫秒/.test(st[2]) && /（497 下）/.test(st[2]) && (st[1].match(/Next:/g) || []).length === 1 && (st[2].match(/下一步：/g) || []).length === 1,
      'STATUS (EN + 繁中) names step 50 (opening any rung under 50 ms on a 4× slower CPU) shipped with its measure, and one next step');
    ok(st && /Also new: a lighter first frame \(step 51\)/.test(st[1]) && /its own file \(explorer\.js\)/.test(st[1]) && /Dawn Analytics starts in the page's head/.test(st[1]) && /under 50 ms on 18 of 39 \(before: 4 of 39\) and 51–67 ms on the rest \(before: 52–97\)/.test(st[1]) && /\(497 clicks\) none over 50 ms/.test(st[1]) && /at full speed none over 50 ms on any opening/.test(st[1]) && /by up to 17 ms/.test(st[1]) && !/Next: a first screen that lays out less, then that last 17 ms\./.test(st[1]) &&
      /仲有新嘅：第一幀輕咗（第 51 步）/.test(st[2]) && /（explorer\.js）/.test(st[2]) && /有 18 級少過 50 毫秒（之前 4 級），其餘 51–67 毫秒（之前 52–97）/.test(st[2]) && /（497 下）冇一件超過 50 毫秒/.test(st[2]) && /多咗最多 17 毫秒/.test(st[2]) && !/下一步：第一個畫面排少啲嘢，再壓走最後嗰 17 毫秒。/.test(st[2]) && !/Next: that first frame under 50 ms too/.test(st[1]) && !/下一步：第一幀都壓到 50 毫秒以下/.test(st[2]),
      'STATUS (EN + 繁中) names step 51 (the lighter first frame) shipped with its side-by-side measure, the number and the reason where it is out of reach, and no longer step 52 as next');
    ok(st && /Also new: the first screen's fonts opened ahead of time \(step 52\)/.test(st[1]) && /700 for the page's bold text and 800 for the header's brand name/.test(st[1]) && /takes ~8 ms instead of 15–25/.test(st[1]) && /under 50 ms on 35 of 39 \(before: 7 of 39\) and 52–59 ms on the rest \(before: 51–191\)/.test(st[1]) && /\(497 clicks\) none over 50 ms but one reading \(75 ms, 13 s after opening rung 29, none in 3 reruns;/.test(st[1]) && /at full speed none over 50 ms on any opening \(live: 1 reading of 56 ms on rung 23, none in 3 reruns\)\. Out of reach this step, and why:/.test(st[1]) && /（497 下）得一次超過 50 毫秒（75 毫秒，打開第 29 級後 13 秒，重跑 3 次都冇/.test(st[2]) && !/Next: find what makes that last slice of reading long, and shorten it\./.test(st[1]) &&
      /仲有新嘅：第一個畫面嘅字型預先打開（第 52 步）/.test(st[2]) && /由 15–25 毫秒減到約 8 毫秒/.test(st[2]) && /有 35 級少過 50 毫秒（之前 7 級），其餘 52–59 毫秒（之前 51–191）/.test(st[2]) && /今步未做到嘅同原因/.test(st[2]) && !/下一步：搵出讀頁面最後嗰段點解咁長，再整短佢。/.test(st[2]) &&
      (st[1].match(/Next:/g) || []).length === 1 && (st[2].match(/下一步：/g) || []).length === 1,
      'STATUS (EN + 繁中) names step 52 (the first screen\'s fonts opened ahead of time) shipped with its side-by-side measure, the number and the reason where it is out of reach, and no longer step 53 as next');
    ok(st && /Also new: the explorer's start-up split \(step 53\)/.test(st[1]) && /the browser's own HTML parsing \(no script runs in it/.test(st[1]) && /its function in parentheses/.test(st[1]) && /the ladder's first panel runs in a task of its own/.test(st[1]) &&
      /the start-up task 9 ms \(up to 21; before 26, up to 52\)/.test(st[1]) && /no task in the page's first second over 26 ms \(before 52\)/.test(st[1]) && /\(497 clicks\)/.test(st[1]) && /the page before 2 of 39, this one 4 of 39/.test(st[1]) && !/Next: lay out the page below the explorer in parts/.test(st[1]) &&
      /仲有新嘅：探索器啟動拆開（第 53 步）/.test(st[2]) && /啟動工作 9 毫秒（最多 21；之前 26，最多 52）/.test(st[2]) && /（497 下）/.test(st[2]) && /改之前 39 級有 2 級，而家 4 級/.test(st[2]) && !/下一步：分段排探索器下面嘅頁面/.test(st[2]) &&
      (st[1].match(/Next:/g) || []).length === 1 && (st[2].match(/下一步：/g) || []).length === 1,
      'STATUS (EN + 繁中) names step 53 (the explorer\'s start-up split) shipped with its side-by-side trace, the number and the reason where it is out of reach, and no longer step 54 as next');
    // Step 54: the page below the explorer laid out only where it is seen; step 55 (the ladder panel's first view in parts) next.
    ok(st && /Also new: the page below the explorer laid out only where it is seen \(step 54\)/.test(st[1]) && /stays content-visibility:auto once the boots are done/.test(st[1]) && /that frame's layout 6–7 ms on rung 1 \(before 14–22\)/.test(st[1]) && /21–30 ms \(before 28–41\)/.test(st[1]) && /no frame held past 50 ms on either page, 0 of 39/.test(st[1]) && /\(500 clicks\) none over 50 ms/.test(st[1]) && /move it 52 px/.test(st[1]) && !/Next: lay out the ladder panel's first view in parts/.test(st[1]) &&
      /仲有新嘅：探索器下面嘅頁面只排睇得到嘅部分（第 54 步）/.test(st[2]) && /第 1 級嗰幀排版 6–7 毫秒（之前 14–22）/.test(st[2]) && /（500 下）冇一件超過 50 毫秒/.test(st[2]) && !/下一步：分段排階梯面板嘅第一個畫面/.test(st[2]) &&
      (st[1].match(/Next:/g) || []).length === 1 && (st[2].match(/下一步：/g) || []).length === 1,
      'STATUS (EN + 繁中) names step 54 (the page below the explorer laid out where it is seen) shipped with its side-by-side trace and measure, the reason where it is out of reach, and no longer step 55 as next');
    // Step 55: the ladder panel's first view measured part by part; containment tried and not shipped, with the numbers; step 56 next.
    ok(st && /Also new: the ladder panel's first view measured part by part \(step 55\)/.test(st[1]) && /the panel's first layout is 8–19 ms for 203–217 of the page's 343 layout boxes/.test(st[1]) && /about 60 runs of the open rung's words, 8–12 ms/.test(st[1]) &&
      /the frame the rung's answer lands in: 15–24 ms for only 21 boxes/.test(st[1]) && /the shaping only moved onto the answer's frame, 25–32 ms/.test(st[1]) && /the answer's frame 18–21 ms \(before 15–19, same rounds\)/.test(st[1]) &&
      /0 of 39, at 4× and at full speed/.test(st[1]) && /\(500 clicks\): one at 59 ms \(rung 33, a copy pick\), none in 3 reruns on either page/.test(st[1]) && /--layouts/.test(st[1]) && /--fonts/.test(st[1]) && /load 2\.6–7\.7/.test(st[1]) &&
      !/Next: shape less — the answer's 9 long runs and the panel's 60/.test(st[1]) && !/Next: lay out the ladder panel's first view in parts/.test(st[1]) &&
      /仲有新嘅：逐部分量階梯面板嘅第一個畫面（第 55 步）/.test(st[2]) && /面板第一次排版 8–19 毫秒/.test(st[2]) && /排字只係搬咗去答案嗰幀，25–32 毫秒/.test(st[2]) && /（500 下）：一下 59 毫秒（第 33 級，揀複製品）/.test(st[2]) &&
      !/下一步：少啲排字/.test(st[2]) && (st[1].match(/Next:/g) || []).length === 1 && (st[2].match(/下一步：/g) || []).length === 1,
      'STATUS (EN + 繁中) names step 55 (the ladder panel measured part by part) with its trace, what was tried and not shipped and why, the measure, and no longer step 56 as next');
    // Step 56: the ladder's text shaped with less work; the late layout named for what it is; step 57 next.
    ok(st && /Also new: the ladder's text shaped with less work \(step 56\)/.test(st[1]) && /10–20 ms with ℓ, about 4 without/.test(st[1]) && /is not the rung's answer as step 55 said/.test(st[1]) &&
      /the browser lays content-visibility:auto text out once about a second after load even far off screen/.test(st[1]) && /plus Helvetica Neue and Apple Symbols/.test(st[1]) && /with kerning and ligatures off/.test(st[1]) &&
      /the panel's first layout 7\.4–11\.3 ms, 7\.8 typical \(before 11\.6–22\.8\), the late layout 8\.6–11\.6 ms \(before 15\.9–25\.8\)/.test(st[1]) && /The look holds at 390 and 1440/.test(st[1]) &&
      /\(497 clicks\): none over 50 ms/.test(st[1]) && /none in 3 reruns on either page/.test(st[1]) && /--runs/.test(st[1]) && /--why/.test(st[1]) && /load 3\.5–8\.4/.test(st[1]) &&
      !/Next: the late layout — STATUS's older steps folded into a closed details/.test(st[1]) &&
      /仲有新嘅：階梯嘅字排得慳啲（第 56 步）/.test(st[2]) && /面板第一次排版 7\.4–11\.3 毫秒/.test(st[2]) && /（497 下）：冇一下超過 50 毫秒/.test(st[2]) && !/下一步：遲嗰次排版 — /.test(st[2]) &&
      (st[1].match(/Next:/g) || []).length === 1 && (st[2].match(/下一步：/g) || []).length === 1,
      'STATUS (EN + 繁中) names step 56 (the ladder\'s text shaped with less work) with its trace, the late layout named for what it is, the measure side by side, what is out of reach, and no longer step 57 as next');
    // Step 57: the late layout made small; step 58 (the first layout's font open) next.
    ok(st && /Also new: the late layout made small \(step 57\)/.test(st[1]) && /\(AIPageContentAgent\)/.test(st[1]) && /only text kept out of the page is skipped/.test(st[1]) &&
      /the late layout 0\.5–3\.7 ms in 8 of 9 rounds, the ninth 7\.8, the rule exhibit's own layout in the same frame \(before 15\.2–24\.6\)/.test(st[1]) &&
      /at full speed 0 of 39 on both pages; at 4× 4 of 39 on each/.test(st[1]) && /\(497 clicks, load 3\.0–14\.0\): 2 over 50 ms/.test(st[1]) && /load 2\.8–14\.0 \(other test suites shared this host\)/.test(st[1]) &&
      !/Next: the first layout's font open — at 4× the page's very first layout spends 11–15 ms opening the system font/.test(st[1]) &&
      /仲有新嘅：遲嗰次排版變細（第 57 步）/.test(st[2]) && /遲嗰次排版 0\.5–3\.7 毫秒，9 輪有 8 輪/.test(st[2]) && /（497 下，load 3\.0–14\.0）：2 下超過 50 毫秒/.test(st[2]) && !/下一步：第一次排版開字型/.test(st[2]) &&
      (st[1].match(/Next:/g) || []).length === 1 && (st[2].match(/下一步：/g) || []).length === 1,
      'STATUS (EN + 繁中) names step 57 (the late layout made small) with what the pass is, the side-by-side measure, the numbers out of reach and why, and no longer step 58 as next');
    // Step 58: the first layout's font open found (the header logo's own SVG document) and moved; step 59 next.
    ok(st && /Also new: the first layout's font open found and moved \(step 58\)/.test(st[1]) && /it was the Dawn header's logo, favicon\.svg/.test(st[1]) && /Helvetica Bold, a face the page never uses/.test(st[1]) &&
      /the path alone only moved the open into the page's first layout \(5\.6–13\.4 ms in 3 of 5 rounds\)/.test(st[1]) && /naming system-ui first was no cheaper \(0\.4–14\.7 ms\)/.test(st[1]) && /all four faces in one task took 35–43 ms/.test(st[1]) &&
      /that layout's own font work is 0\.4–3\.5 ms, 0\.4–0\.5 in 8 of 9 rounds \(before 0\.4–8\.7\)/.test(st[1]) && /first contentful paint 118–245 ms \(before 154–229\), not later/.test(st[1]) &&
      /at 4× 0 of 39 on this page, 5 on the page before/.test(st[1]) && /--trace=raw\.json/.test(st[1]) && /load 2\.9–7\.6/.test(st[1]) && /before the head task's timers in 5 of 9 rounds at 4×/.test(st[1]) && /\(9\.7–15\.7 ms; the other 4 rounds 0\.4–3\.9; at full speed 0\.7–6\.7 in 4 rounds\)/.test(st[1]) && !/Next: the regular weight open before the first frame on the live site/.test(st[1]) &&
      /仲有新嘅：搵到第一次排版開字型嘅來源，搬咗佢（第 58 步）/.test(st[2]) && /嗰次排版自己嘅字型工作 0\.4–3\.5 毫秒/.test(st[2]) && /慢 4 倍呢個頁面 0 級，之前嘅頁面 5 級/.test(st[2]) && /9 輪有 5 輪瀏覽器喺 head 嗰幾件工作之前已經畫咗第一幀/.test(st[2]) && !/下一步：真網站上喺第一幀之前開正常粗幼/.test(st[2]) &&
      (st[1].match(/Next:/g) || []).length === 1 && (st[2].match(/下一步：/g) || []).length === 1 && st[1].indexOf("Also new: the first layout's font open") > st[1].indexOf('Also new: the late layout made small'),
      'STATUS (EN + 繁中) names step 58 (the first layout\'s font open found and moved) with where the open was, what was tried and not shipped, the side-by-side measure, what is out of reach on the live site and why, and no longer step 59 as next');
    // Step 59: the regular weight opened where the order is certain (in the head script itself); step 60 next.
    ok(st && /Also new: the regular weight opened where the order is certain \(step 59\)/.test(st[1]) && /2 of 9 rounds \(12\.2 and 16\.7 ms of font work in it; the other 7 rounds 0\.4–6\.3\)/.test(st[1]) && /scripts\/chunk-serve\.mjs/.test(st[1]) &&
      /the first frame before 3 of the 4 timers in 2 of 9 rounds/.test(st[1]) && /The head script now opens 400 itself, in the parser's own task/.test(st[1]) && /took the head's task to 29–38 ms for no gain in the first layout \(0\.4–5\.4 ms\)/.test(st[1]) &&
      /held back 1\.5 s \(the worst order\), the first layout's font work stays 0\.6–4\.0 ms/.test(st[1]) && /the first layout's font work 0\.3–2\.2 ms in 9 of 9 rounds/.test(st[1]) && /the head's task 23–33 ms \(before 10–15\), under 50/.test(st[1]) &&
      /first contentful paint 158–231 ms \(before 97–242\), not later/.test(st[1]) && /0 of 39 over 50 ms on both pages, at 4× and at full speed/.test(st[1]) && /\(500 clicks, load 3\.6–5\.2\): 1 over 50 ms \(rung 29, a copy pick, 78 ms\)/.test(st[1]) &&
      /--order/.test(st[1]) && /--net=latency,kbps/.test(st[1]) && !/Next: the stray picks over 50 ms at 4×/.test(st[1]) &&
      /On the live site after \(4×, 21 rounds, load 2\.4–6\.5\): the timers before the first layout in 21 of 21, its font work 0\.4–3\.7 ms in 20 rounds and 5\.6 in one/.test(st[1]) && /the first frame before the timers in 2 of them and its font work still 0\.6 ms/.test(st[1]) && /one of 21 at 5\.6 ms/.test(st[1]) && /之後喺真網站（慢 4 倍，21 輪，load 2\.4–6\.5）/.test(st[2]) &&
      /仲有新嘅：喺次序肯定嘅地方開正常粗幼（第 59 步）/.test(st[2]) && /head 腳本而家自己開 400/.test(st[2]) && /第一次排版字型工作 9 輪全部 0\.3–2\.2 毫秒/.test(st[2]) && /1 下超過 50 毫秒（第 29 級，揀複製品，78 毫秒）/.test(st[2]) && !/下一步：慢 4 倍零星超過 50 毫秒嘅揀嘢/.test(st[2]) &&
      (st[1].match(/Next:/g) || []).length === 1 && (st[2].match(/下一步：/g) || []).length === 1 && st[1].indexOf('Also new: the regular weight opened') > st[1].indexOf("Also new: the first layout's font open"),
      'STATUS (EN + 繁中) names step 59 (the regular weight opened where the order is certain) with the live order before it, the off-site reproduction, what was tried and not shipped, the side-by-side measure, what is out of reach, and no longer step 60 as next');
    // Step 60: the stray picks caught by the flight recorder and named (host / throttle, not the page); the font look-ups named; step 61 next.
    ok(st && /Also new: the stray picks traced when they happen \(step 60\)/.test(st[1]) && /scripts\/ladder-longtasks\.mjs pick --capture=dir/.test(st[1]) && /scripts\/trace-summary\.mjs reads it/.test(st[1]) &&
      /2 passes \(994 clicks, load 3\.2–5\.1\): 2 over 50 ms, both caught — rung 26, a copy pick, 60\.7 ms, and rung 38, a copy pick, 71\.7 ms/.test(st[1]) &&
      /its script ran 9\.8 and 9\.9 ms of CPU inside a call of 56\.9 and 67\.8 ms, the whole task 13\.5 and 13\.3 ms of CPU/.test(st[1]) && /the host or the 4× throttle took it, not the page's work/.test(st[1]) &&
      /as it is, 14–18 look-ups and 0\.4–3\.6 ms inside the first layout; PingFang HK before Segoe UI, 13–17 and 0\.4–2\.2; Segoe UI and both Noto names left out, 12–15 and 0\.4–3\.5/.test(st[1]) &&
      /not a family\. So the stack stays as it is/.test(st[1]) && /--replace=A=>B/.test(st[1]) && !/Next: count a pick against the page only for the time its thread ran/.test(st[1]) &&
      /仲有新嘅：零星超過 50 毫秒嘅揀嘢，出現嗰陣即刻追蹤（第 60 步）/.test(st[2]) && /兩輪（994 下，load 3\.2–5\.1）：2 下超過 50 毫秒，兩下都捉到/.test(st[2]) && /有 47 同 58 毫秒唔喺 CPU 上/.test(st[2]) && /所以字體次序照舊/.test(st[2]) && !/下一步：揀嘢只按頁面執行緒真正跑咗嘅時間計/.test(st[2]) &&
      (st[1].match(/Next:/g) || []).length === 1 && (st[2].match(/下一步：/g) || []).length === 1 && st[1].indexOf('Also new: the stray picks traced') > st[1].indexOf('Also new: the regular weight opened'),
      'STATUS (EN + 繁中) names step 60 (the stray picks traced when they happen) with the recorder, the 2 of 994 caught and what held them (off the CPU, not the page), the font look-ups named by varying the stack, and no longer step 61 as next');
    // Step 61: a pick counted against the page only for the time its thread ran; the throttle checked; step 62 next.
    ok(st && /Also new: a pick counted against the page only for the time its thread ran \(step 61\)/.test(st[1]) && /scripts\/trace-summary\.mjs gains threadTimes for it/.test(st[1]) &&
      /a fixed loop of 52 ms took 166 ms of wall and 164 of thread at 4×/.test(st[1]) && /one round read 121 ms of wall and 78\.5 of thread: the host held 41 ms of a busy loop/.test(st[1]) &&
      /at 4×, 2 passes \(994 clicks, load 3\.5–4\.8\), 3 over 50 ms of wall \(rung 32: 51\.6, 63\.0 and 71\.6 ms\) and 0 over 50 ms of thread time/.test(st[1]) && /the 51\.6 ms one 49\.4 — the longest of all, once/.test(st[1]) &&
      /At full speed \(497 clicks, load 3\.4–3\.8\): 0 and 0, the longest 25\.2 ms of thread/.test(st[1]) && !/Next: the flight recorder keyed on the thread clock/.test(st[1]) &&
      /仲有新嘅：揀嘢只按頁面執行緒真正跑咗嘅時間計（第 61 步）/.test(st[2]) && /0 下執行緒時間超過 50 毫秒/.test(st[2]) && !/下一步：飛行記錄器改由執行緒時鐘觸發/.test(st[2]) &&
      (st[1].match(/Next:/g) || []).length === 1 && (st[2].match(/下一步：/g) || []).length === 1 && st[1].indexOf('Also new: a pick counted against the page') > st[1].indexOf('Also new: the stray picks traced'),
      'STATUS (EN + 繁中) names step 61 (a pick counted against the page only for its thread time) with the throttle checked, the control, the measure at 4× and full speed (0 over 50 ms of thread time), what is out of reach, and no longer step 62 as next');
    // Step 62: the flight recorder keyed on the thread clock; the 2 picks over 40 ms of thread time named (a major GC's finish, not the pick); step 63 next.
    ok(st && /Also new: the flight recorder keyed on the thread clock \(step 62\)/.test(st[1]) && /scripts\/ladder-longtasks\.mjs pick --capture=dir now cuts its trace after every click/.test(st[1]) &&
      /so a task neither detector reports is kept too/.test(st[1]) && /2 passes \(994 clicks, load 4\.3–23, other sessions shared this host\): 0 over 50 ms of thread time and 1 over 40 — rung 38, a copy pick, 46\.7 ms \(128\.4 of wall\)/.test(st[1]) &&
      /rung 32 in 11 more rounds \(198 clicks\): 1 over 40, a zoom pick, 46\.9 ms \(50\.6 of wall\)/.test(st[1]) && /V8's major garbage collection finishing its incremental marking, in a task of its own the collector schedules/.test(st[1]) &&
      /a live heap of 155–255 MB; 2 in 1,192 clicks/.test(st[1]) && /It fits the 49\.4 ms step 61 saw on rung 32/.test(st[1]) && /ran 13\.8–26\.8 ms of thread time apart from that one/.test(st[1]) &&
      /the control read only 28–47 ms of thread time in 4 rung runs, which failed as they should and were run again/.test(st[1]) && !/Next: a smaller live heap/.test(st[1]) &&
      /仲有新嘅：飛行記錄器改由執行緒時鐘觸發（第 62 步）/.test(st[2]) && /0 下執行緒時間超過 50 毫秒，1 下超過 40 — 第 38 級揀複製品，46\.7 毫秒/.test(st[2]) && /V8 嘅大型垃圾回收收尾漸進標記/.test(st[2]) && !/下一步：細啲嘅活 heap/.test(st[2]) &&
      (st[1].match(/Next:/g) || []).length === 1 && (st[2].match(/下一步：/g) || []).length === 1 && st[1].indexOf('Also new: the flight recorder keyed') > st[1].indexOf('Also new: a pick counted against the page'),
      'STATUS (EN + 繁中) names step 62 (the flight recorder keyed on the thread clock) with the trigger, the measure at 4× (0 over 50 ms of thread time, 2 over 40 caught), what they were (a major GC finishing, not the pick), what is out of reach, and no longer step 63 as next');
    // Step 63: a smaller live heap — what kept it alive (the chain caches), the drop when the view moves, the loop found and fixed, the measure before and after; step 64 next.
    ok(st && /Also new: a smaller live heap \(step 63\)/.test(st[1]) && /scripts\/ladder-longtasks\.mjs pick --heap/.test(st[1]) && /scripts\/heap-summary\.mjs names what keeps it alive/.test(st[1]) &&
      /rung 38's heap grew from 66 MB to 240 MB over its 18 picks \(rung 32 49 to 180, rung 26 17 to 63\)/.test(st[1]) && /The rung 38 snapshot put 174 MB of its 243 in one place/.test(st[1]) && /5\.3 million small arrays/.test(st[1]) &&
      /every chain but the new one and the one shown before is dropped/.test(st[1]) && /comes back in 0\.3–0\.75 s at 4×/.test(st[1]) && /the same picks leave 29, 82 and 110 MB/.test(st[1]) &&
      /2 passes \(958 clicks, load 8–28\): 0 over 40 ms of thread time/.test(st[1]) && /ran 373 times, half under 6\.5 ms, the longest 33\.3 \(33 before this step, 42 in step 62\), none over 40/.test(st[1]) &&
      /At full speed \(497 clicks\): 0 over 40, the longest 20\.9/.test(st[1]) && /the page asked the worker 10,465 times in 40 s/.test(st[1]) && /It was live for about an hour/.test(st[1]) &&
      !/Next: the ladder's tables/.test(st[1]) && /仲有新嘅：細啲嘅活 heap（第 63 步）/.test(st[2]) && /頁面 40 秒問咗 worker 10,465 次/.test(st[2]) && /冇一次超過 40/.test(st[2]) && !/下一步：階梯嘅表/.test(st[2]) &&
      (st[1].match(/Next:/g) || []).length === 1 && (st[2].match(/下一步：/g) || []).length === 1 && st[1].indexOf('Also new: a smaller live heap') > st[1].indexOf('Also new: the flight recorder keyed'),
      'STATUS (EN + 繁中) names step 63 (a smaller live heap) with the measure, what kept the heap alive, the drop, its cost on a revisit, the heap and the collector before and after at 4× and full speed, the loop the first version caused and its fix, what is out of reach, and no longer step 64 as next');
    // Step 64: the ladder's tables keep only what they print — the measure before (the rows pinned 12 chains), the projection, the heap after, the fill and the picks at 4× on the thread clock; step 65 next.
    ok(st && /Also new: the ladder's tables keep only what they print \(step 64\)/.test(st[1]) && /scripts\/ladder-longtasks\.mjs table --heap/.test(st[1]) &&
      /rung 38's heap went from 66 MB open to 337 MB with the table full, and stayed at 337 MB after the view moved on/.test(st[1]) && /the snapshot put 237 MB of it in one place, the table's own list of rows/.test(st[1]) &&
      /found by running every table on all 12 rows behind a recording proxy/.test(st[1]) && /1\.3–15 KB a table instead of 12 chains/.test(st[1]) && /rung 38 drops from 337 to 101 MB, rung 32 from 253 to 76, rung 22 from 37 to 12/.test(st[1]) &&
      /133,337 tasks, 0 over 50 ms of thread time, the longest 33\.7/.test(st[1]) && /Picks on rungs 8–39 at 4× \(497 clicks\): 0 over 40 ms of thread time/.test(st[1]) && /so no rung asks in a loop/.test(st[1]) &&
      /Out of reach this step: the peak/.test(st[1]) && !/Next: let each chain go once its row is kept/.test(st[1]) &&
      /仲有新嘅：階梯嘅表只留佢印出嚟嘅嘢（第 64 步）/.test(st[2]) && /第 38 級由 337 跌到 101 MB/.test(st[2]) && /0 件執行緒時間超過 50 毫秒/.test(st[2]) && !/下一步：每行一留低就放低嗰條 chain/.test(st[2]) &&
      st[1].indexOf("Also new: the ladder's tables keep") > st[1].indexOf('Also new: a smaller live heap'),
      'STATUS (EN + 繁中) names step 64 (the ladder\'s tables keep only what they print) with the measure before, the retainer, the projection and its check, the heap after, the fill and the picks at 4× on the thread clock, the posts settling, what is out of reach, and no longer step 65 as next');
    // Step 65: a full table lets each chain go once its row is kept — the measure (12 held, the view reads one), the reader set, the drop in its own task, the heap with the table full after, the posts, the fill and the picks at 4×; step 66 next.
    ok(st && /Also new: a full table lets each chain go once its row is kept \(step 65\)/.test(st[1]) && /every rung from 21 to 38 held 12 with its table full/.test(st[1]) &&
      /\(rung 38: 339 MB, rung 32: 253, rung 22: 37\) while the view read one/.test(st[1]) && /The drop never runs inside a landing \(step 63's lesson\)/.test(st[1]) &&
      /rung 38 from 339 to 66 MB, rung 32 from 253 to 49, rung 22 from 37 to 8/.test(st[1]) && /Each table posts 12 asks to the worker \(13 on rung 39\), none in a 3 s rest after/.test(st[1]) &&
      /129,292 tasks, 0 over 50 ms of thread time, the longest 39\.2/.test(st[1]) && /Picks on rungs 8–39 at 4× \(497 clicks\): 0 over 40 ms of thread time, the longest 27/.test(st[1]) &&
      /Out of reach this step: the view moving on/.test(st[1]) && !/Next: let the chain shown before go once the new one has landed/.test(st[1]) &&
      /仲有新嘅：表一填滿，每行一留低就放低嗰條 chain（第 65 步）/.test(st[2]) && /第 38 級由 339 跌到 66 MB/.test(st[2]) && /129,292 件工作，0 件執行緒時間超過 50 毫秒/.test(st[2]) && !/下一步：新嗰條一到，就放低之前顯示嗰條/.test(st[2]) &&
      (st[1].match(/Next:/g) || []).length === 1 && (st[2].match(/下一步：/g) || []).length === 1 && st[1].indexOf('Also new: a full table lets each chain go') > st[1].indexOf("Also new: the ladder's tables keep"),
      'STATUS (EN + 繁中) names step 65 (a full table lets each chain go once its row is kept) with the measure, the reader set, the drop in a task of its own and its check, the heap with the table full after, the posts settling, the fill and the picks at 4× and full speed, what is out of reach, and no longer step 66 as next');
    // Step 66: the chain shown before goes once the new one has landed — the measure (two held after a move, nothing reads the old one), the drop in a task after the render, the heap after a move, the posts, the fill and the picks; step 67 next.
    ok(st && /Also new: the chain shown before goes once the new one has landed \(step 66\)/.test(st[1]) && /rung 38: 101 MB against 66 with one, rung 32: 76, rung 22: 12; rung 21: four/.test(st[1]) &&
      /the way double buffering lets the old frame go only once the new one is on screen/.test(st[1]) && /Never on landing \(step 63's lesson\)/.test(st[1]) && /on step 65's page the same checks fail/.test(st[1]) &&
      /rung 38 from 101 to 37 MB, rung 32 from 76 to 28, rung 22 from 12 to 5/.test(st[1]) && /116,171 tasks, 0 over 50 ms of thread time, the longest 32/.test(st[1]) &&
      /Picks on rungs 8–39 at 4× \(497 clicks, rung 21's copy picks and fork picks among them\): 0 over 40 ms of thread time, the longest 30\.3/.test(st[1]) && /At full speed \(497 clicks\): 0 over 40, the longest 25\.5/.test(st[1]) &&
      /Out of reach this step: rung 39 after a move, 54 MB/.test(st[1]) && !/Next: find what holds rung 39's heap once the view moves/.test(st[1]) &&
      /仲有新嘅：新嗰條一到，就放低之前顯示嗰條 chain（第 66 步）/.test(st[2]) && /第 38 級由 101 跌到 37 MB/.test(st[2]) && /116,171 件工作，0 件執行緒時間超過 50 毫秒/.test(st[2]) && !/下一步：搵出第 39 級行開之後留住 heap 嘅係乜/.test(st[2]) &&
      (st[1].match(/Next:/g) || []).length === 1 && (st[2].match(/下一步：/g) || []).length === 1 && st[1].indexOf('Also new: the chain shown before goes') > st[1].indexOf('Also new: a full table lets each chain go'),
      'STATUS (EN + 繁中) names step 66 (the chain shown before goes once the new one has landed) with the measure, the drop after the render and its check, the heap after a move, the posts settling, the fill and the picks at 4× and full speed, what is out of reach, and no longer step 67 as next');
    // Step 67: rung 39 lets go of what its view no longer reads — the measure (54 MB after a move: its own answers and the chain past rung 24), both drops, the heap after, the fill and the picks; step 68 next.
    ok(st && /Also new: rung 39 lets go of what its view no longer reads \(step 67\)/.test(st[1]) && /held 54 MB with one chain, more than with its table full \(29 MB\) or open \(15\)/.test(st[1]) &&
      /rung 39's own answers \(16 MB: all 13 copy × fork answers the worker had sent, while the view read one\)/.test(st[1]) && /the new copy's chain with every rung up to 38 \(23 MB\)/.test(st[1]) &&
      /the worker sends a rung only the chain up to it/.test(st[1]) && /on step 66's page the same checks fail/.test(st[1]) &&
      /rung 39 with its table full from 29 to 15 MB \(the rung open: 15\), after a move from 54 to 9\.5 MB/.test(st[1]) && /123,260 tasks, 0 over 50 ms of thread time, the longest 35\.1/.test(st[1]) &&
      /Picks on rungs 8–39 at 4× \(497 clicks, 496 read on the thread clock/.test(st[1]) && /0 over 40 ms of thread time, the longest 26\.1, half under 17\.5/.test(st[1]) && /At full speed \(497 clicks\): 0 over 40, the longest 15\.6/.test(st[1]) &&
      /Out of reach this step: rung 38 open holds 65 MB/.test(st[1]) && !/Next: measure which parts of rung 38's chain its panel reads\./.test(st[1]) &&
      /仲有新嘅：第 39 級放低畫面唔再讀嘅嘢（第 67 步）/.test(st[2]) && /行開之後由 54 跌到 9\.5 MB/.test(st[2]) && /123,260 件工作，0 件執行緒時間超過 50 毫秒/.test(st[2]) && !/下一步：量第 38 級嘅面板讀佢條 chain 邊幾部分/.test(st[2]) &&
      (st[1].match(/Next:/g) || []).length === 1 && (st[2].match(/下一步：/g) || []).length === 1 && st[1].indexOf('Also new: rung 39 lets go') > st[1].indexOf('Also new: the chain shown before goes'),
      'STATUS (EN + 繁中) names step 67 (rung 39 lets go of what its view no longer reads) with the measure and its retainers, both drops and their check, the heap after, the posts settling, the fill and the picks at 4× and full speed, what is out of reach, and no longer step 68 as next');
    // Step 68: rung 38 keeps the part of its chain its view reads — the measure (65 MB open, the whole chain kept), the recording Proxy (123,033 of 1,542,409 read), the projection and its check, the heap after, the fill and the picks; step 69 next.
    ok(st && /Also new: rung 38 keeps the part of its chain its view reads \(step 68\)/.test(st[1]) && /rung 38 open held 65 MB for the one chain it reads/.test(st[1]) &&
      /every part of the chain from rung 19 to 38 \(1,542,409 objects/.test(st[1]) && /read 123,033 of them/.test(st[1]) && /keep the projection, not the source/.test(st[1]) && /on step 67's page the same checks fail/.test(st[1]) &&
      /rung 38 open from 65 to 7\.2 MB, with its table full 7\.4, after a move from 37 to 4\.8/.test(st[1]) && /119,382 tasks, 0 over 50 ms of thread time, the longest 37\.5/.test(st[1]) &&
      /Picks on rungs 8–39 at 4× \(497 clicks\): 0 over 40 ms of thread time, the longest 26, half under 17\.5/.test(st[1]) && /At full speed \(497 clicks\): 0 over 40, the longest 16\.6/.test(st[1]) &&
      /Out of reach this step: rung 37 open now holds the most, 61 MB/.test(st[1]) && !/Next: give rungs 28–37 only the part of the chain their view reads\./.test(st[1]) &&
      /仲有新嘅：第 38 級只留畫面讀嘅嗰部分 chain（第 68 步）/.test(st[2]) && /第 38 級啱啱打開由 65 跌到 7\.2 MB/.test(st[2]) && /119,382 件工作，0 件執行緒時間超過 50 毫秒/.test(st[2]) && !/下一步：第 28–37 級都只留佢哋畫面讀嘅嗰部分 chain/.test(st[2]) &&
      (st[1].match(/Next:/g) || []).length === 1 && (st[2].match(/下一步：/g) || []).length === 1 && st[1].indexOf('Also new: rung 38 keeps the part') > st[1].indexOf('Also new: rung 39 lets go'),
      'STATUS (EN + 繁中) names step 68 (rung 38 keeps the part of its chain its view reads) with the measure, the recording Proxy, the projection and its check, the heap after, the posts settling, the fill and the picks at 4× and full speed, what is out of reach, and no longer step 69 as next');
    // Step 69: rungs 28–37 keep only the part of their chain their view reads — the measure (61 MB rung 37 open), the recorder, the projections and their check, rung 29's guess, the heap after, the fill and the picks; step 70 next.
    ok(st && /Also new: rungs 28–37 keep only the part of their chain their view reads \(step 69\)/.test(st[1]) && /rung 37 open held 61 MB for the one chain it reads/.test(st[1]) &&
      /scripts\/ladder-longtasks\.mjs record \(new\)/.test(st[1]) && /2\.1 to 9\.7% of the objects \(rung 37: 71,223 of 1,430,697\)/.test(st[1]) && /rung 29's guess waited for rung 28's result/.test(st[1]) && /on step 68's page the same checks fail/.test(st[1]) &&
      /rungs 28–37 open from 20–61 MB to 2\.1–4\.4 MB \(rung 37 from 61 to 4\.4\)/.test(st[1]) && /117,309 tasks, 0 over 50 ms of thread time, the longest 48\.8/.test(st[1]) &&
      /Picks on rungs 8–39 at 4× \(497 clicks\): 0 over 40 ms of thread time, the longest 22\.5, half under 17\.4/.test(st[1]) && /At full speed \(497 clicks\): 0 over 40, the longest 18\.8/.test(st[1]) &&
      /Out of reach this step: rung 27 open now holds the most, 19 MB/.test(st[1]) && !/Next: give rungs 22–27 only the part of the chain their view reads\./.test(st[1]) &&
      /仲有新嘅：第 28–37 級都只留畫面讀嘅嗰部分 chain（第 69 步）/.test(st[2]) && /第 37 級由 61 跌到 4\.4/.test(st[2]) && /117,309 件工作，0 件執行緒時間超過 50 毫秒/.test(st[2]) && !/下一步：第 22–27 級都只留佢哋畫面讀嘅嗰部分 chain/.test(st[2]) &&
      (st[1].match(/Next:/g) || []).length === 1 && (st[2].match(/下一步：/g) || []).length === 1 && st[1].indexOf('Also new: rungs 28–37 keep only') > st[1].indexOf('Also new: rung 38 keeps the part'),
      'STATUS (EN + 繁中) names step 69 (rungs 28–37 keep only the part of their chain their view reads) with the measure, the recorder, the projections and their check, rung 29\'s guess, the heap after, the posts settling, the fill and the picks at 4× and full speed, what is out of reach, and no longer step 70 as next');
    // Step 70: rungs 20–27 keep only the part of their chain their view reads — the measure (19 MB rung 27 open), the recorder, the projections and their check, rung 39's slow answer and the copy that caused it, the heap after, the fill and the picks; step 71 next.
    ok(st && /Also new: rungs 20–27 keep only the part of their chain their view reads \(step 70\)/.test(st[1]) && /rung 27 open held 19 MB, rungs 25 and 26 17\.3, 23 and 24 11\.6, 22 7\.7, 21 5\.5, 20 3\.4/.test(st[1]) &&
      /6 to 22% of the objects on the slowest copy × fork/.test(st[1]) && /rung 24's part keeps what rung 39 reads too/.test(st[1]) && /answered in 41–45 s, not 18–20 s/.test(st[1]) && /2,797 of 2,797 points changed/.test(st[1]) && /on step 69's page the same checks fail/.test(st[1]) &&
      /rungs 20–27 open from 3\.4–19 MB to 1\.5–3\.6 MB \(rung 27 from 19 to 2\.8\)/.test(st[1]) && /rung 39 open from 15\.2 to 7\.2/.test(st[1]) && /112,519 tasks, 0 over 50 ms of thread time, the longest 40\.2/.test(st[1]) &&
      /Picks on rungs 8–39 at 4× \(497 clicks\): 3 over 40 ms of thread time, all on rung 18's turn picks/.test(st[1]) && /rung 18 again three times: 0 over 40, the longest 21\.6/.test(st[1]) && /At full speed \(497 clicks\): 0 over 40, the longest 16\.6/.test(st[1]) &&
      /Out of reach this step: rungs 38 and 39 open now hold the most, 7\.2 MB each/.test(st[1]) && !/Next: give rung 39's own answer only the part its view reads\./.test(st[1]) &&
      /仲有新嘅：第 20–27 級都只留畫面讀嘅嗰部分 chain（第 70 步）/.test(st[2]) && /第 27 級由 19 跌到 2\.8/.test(st[2]) && /112,519 件工作，0 件執行緒時間超過 50 毫秒/.test(st[2]) && !/下一步：第 39 級自己嘅答案都只留畫面讀嘅嗰部分/.test(st[2]) &&
      (st[1].match(/Next:/g) || []).length === 1 && (st[2].match(/下一步：/g) || []).length === 1 && st[1].indexOf('Also new: rungs 20–27 keep only') > st[1].indexOf('Also new: rungs 28–37 keep only'),
      'STATUS (EN + 繁中) names step 70 (rungs 20–27 keep only the part of their chain their view reads) with the measure, the recorder, the projections and their check, rung 39\'s slow answer and its cause, the heap after, the posts settling, the fill and the picks at 4× and full speed, what is out of reach, and no longer step 71 as next');
    // Step 71: rung 39 keeps only the part of rung 24's result its view reads — the measure (7.2 MB open; its answer whole, rung 24's part with rays it never reads), the recorder, the projection and its check, the heap after, the answer time, the fill and the picks; step 72 next.
    ok(st && /Also new: rung 39 keeps only the part of rung 24's result its view reads \(step 71\)/.test(st[1]) && /rung 39 open held 7\.2 MB, with its table full 7\.4, after a move 4\.6/.test(st[1]) &&
      /read 74 paths of the answer/.test(st[1]) && /494,334 of 749,983/.test(st[1]) && /So the answer stays whole: 3\.56 MB of it are its rays \(2\.84 at 64 points a level, 0\.71 at 16\)/.test(st[1]) &&
      /still kept the two ray sets rung 24's own view draws \(2\.12 MB\)/.test(st[1]) && /21,501 of its 464,431 objects/.test(st[1]) && /on step 70's page the same checks fail/.test(st[1]) &&
      /rung 39 open from 7\.2 to 5\.1 MB, with the table full from 7\.4 to 5\.3, after a move from 4\.6 to 3\.4/.test(st[1]) && /the panel prints the same text before and after/.test(st[1]) && /rung 39 answers in 18\.0–18\.6 s \(step 70's page served locally: 18\.5–20\.8\)/.test(st[1]) &&
      /116,405 tasks, 2 over 50 ms of thread time, both on rung 27/.test(st[1]) && /rung 27 again: 0 over 50, the longest 28\.4/.test(st[1]) &&
      /Picks on rungs 8–39 at 4× \(497 clicks\): 3 over 40 ms of thread time, all on rung 39's circle picks/.test(st[1]) && /rung 39 again nine times on the live site: one over 40/.test(st[1]) && /At full speed \(497 clicks\): 0 over 40, the longest 16\.5/.test(st[1]) &&
      /Out of reach this step: rung 38 open now holds the most, 7\.1 MB/.test(st[1]) && !/Next: keep the ladder's rays as flat lists of numbers\./.test(st[1]) &&
      /仲有新嘅：第 39 級只留佢畫面讀嘅第 24 級結果嗰部分（第 71 步）/.test(st[2]) && /第 39 級啱啱打開由 7\.2 跌到 5\.1 MB/.test(st[2]) && /116,405 件工作/.test(st[2]) && !/下一步：階梯嘅射線用平嘅數字列表存。/.test(st[2]) && st[1].indexOf('Also new: rung 39 keeps only the part of rung 24') >= 0,
      'STATUS (EN + 繁中) names step 71 (rung 39 keeps only the part of rung 24\'s result its view reads) with the measure, the recorder, why its answer stays whole, the projection and its check, the heap after, the panel text, the answer time, the posts settling, the fill and the picks at 4× and full speed, what is out of reach; its Next dropped (step 72 shipped)');
    // Step 72: the ladder's rays cross as flat lists of numbers — the measure (rung 38 open 7.0 MB, 4.68 its 64-a-level rays; rung 39's pairs boxed), the flat form and its check, the heap after, the answer time, the fill and the picks; step 73 next.
    ok(st && /Also new: the ladder's rays cross as flat lists of numbers \(step 72\)/.test(st[1]) && /rung 38 open held 7\.0 MB, 4\.68 of it its rays at 64 points a level/.test(st[1]) && /about 44 bytes a point/.test(st[1]) && /about 60 bytes a point\. Two numbers in one flat list take 16\./.test(st[1]) &&
      /one Float64Array, x0, y0, x1, y1/.test(st[1]) && /on step 71's page these checks fail/.test(st[1]) && /rung 38's rays from 4\.68 to 1\.70 MB, rung 39's answer from 3\.56 to 0\.96/.test(st[1]) &&
      /rung 38 open from 7\.1 to 2\.0 MB, with the table full from 7\.4 to 2\.2, after a move from 4\.8 to 2\.2; rung 39 open from 5\.1 to 1\.5, table full 5\.3 to 1\.8, after a move 3\.4 to 1\.8/.test(st[1]) && /the panel prints the same text before and after/.test(st[1]) &&
      /rung 39 answers in 17\.8–18\.0 s locally against 17\.7–18\.1 on step 71's page/.test(st[1]) && /110,885 tasks, 0 over 50 ms of thread time, the longest 32\.7, no major collection/.test(st[1]) && /Picks on rungs 8–39 at 4× \(\d+ clicks\)/.test(st[1]) && /At full speed \(\d+ clicks\)/.test(st[1]) &&
      /Out of reach this step: rung 37 open now holds the most, 4\.4 MB/.test(st[1]) && !/Next: carry rung 37's rays and the other rungs' flat too\./.test(st[1]) &&
      /仲有新嘅：階梯嘅射線用平嘅數字列表傳（第 72 步）/.test(st[2]) && /第 38 級嘅射線由 4\.68 跌到 1\.70 MB/.test(st[2]) && /110,885 件工作/.test(st[2]) && !/下一步：第 37 級同其他級嘅射線都用平列表傳。/.test(st[2]) &&
      (st[1].match(/Next:/g) || []).length === 1 && (st[2].match(/下一步：/g) || []).length === 1,
      'STATUS (EN + 繁中) names step 72 (the ladder\'s rays cross as flat lists of numbers) with the measure, the flat form and its check, the heap after (snapshot and live), the panel text, the answer time, the fill and the picks at 4× and full speed, what is out of reach, and step 73 as the one next step (now in the older steps, its Next dropped)');
    // Step 73: every rung's rays cross as flat lists of numbers — the measure (rung 37 open 4.2 MB, 2.34 its rays; rungs 23–31's ray shares), the flat form, rung 28's count and the check, the heap after (snapshot and live), the panel text, the answer times, the fill and the picks; step 74 next.
    ok(st && /Also new: every rung's rays cross as flat lists of numbers \(step 73\)/.test(st[1]) && /rung 37 open held 4\.2 MB, 2\.34 of it its rays at 32 points a level/.test(st[1]) && /rung 37's rays were 71,944 small \[x, y\] lists, 3\.02 MB/.test(st[1]) &&
      /rung 28's panel counts each ray's points/.test(st[1]) && /with rayPts/.test(st[1]) && /on step 72's page these checks fail/.test(st[1]) && /are 12 flat lists \(1\.09 MB\)/.test(st[1]) &&
      /rungs 21–37 open from 1\.4–4\.4 MB to 1\.2–1\.4 \(rung 37 from 4\.4 to 1\.4\), with the table full from 1\.7–4\.6 to 1\.4–1\.7, after a move from 1\.7–3\.1 to 1\.4–1\.7/.test(st[1]) && /the panel prints the same text before and after on every rung/.test(st[1]) &&
      /rung 37 in 11\.8–14\.1 s against 11\.6–14\.4, rung 39 in 18\.7–19\.7 against 19\.7–23\.6/.test(st[1]) && /112,332 tasks, 0 over 50 ms of thread time, the longest 31\.1, no major collection/.test(st[1]) &&
      /Picks on rungs 8–39 at 4× \(500 clicks\): 0 over 40 ms of thread time, the longest 23\.6/.test(st[1]) && /At full speed \(\d+ clicks\): 0 over 40/.test(st[1]) &&
      /Out of reach this step: the ladder's own results are no longer the largest thing/.test(st[1]) && /Next: find that picture buffer and let it go once it is drawn\./.test(st[1]) &&
      /仲有新嘅：每級嘅射線都用平嘅數字列表傳（第 73 步）/.test(st[2]) && /第 37 級由 4\.4 跌到 1\.4/.test(st[2]) && /112,332 件工作/.test(st[2]) && /下一步：搵出嗰個圖 buffer，畫完就放低佢。/.test(st[2]) &&
      (st[1].match(/Next:/g) || []).length === 1 && (st[2].match(/下一步：/g) || []).length === 1 && st[1].indexOf('Also new: every rung\'s rays cross') > st[1].indexOf('Also new: the ladder\'s rays cross as flat'),
      'STATUS (EN + 繁中) names step 73 (every rung\'s rays cross as flat lists of numbers) with the measure, the flat form, rung 28\'s count and the check, the heap after (snapshot and live), the panel text, the answer times, the fill and the picks at 4× and full speed, what is out of reach, and step 74 as the one next step');
    {
      // Step 64: the step-63 paragraph lives in the older steps now (its Next sentence dropped); the newest span is step 64 alone.
      const nw = /<span id="statusNew" data-en="([^"]*)" data-zh="([^"]*)">/.exec(html) || [], od = /<span id="statusOlder" data-old-en="([^"]*)" data-old-zh="([^"]*)">/.exec(html) || [];
      ok((nw[1] || '').startsWith('Also new: every rung\'s rays cross as flat lists of numbers (step 73)') && (nw[2] || '').startsWith('仲有新嘅：每級嘅射線都用平嘅數字列表傳（第 73 步）') &&
        /as are the rays of rungs 20–36\.$/.test(od[1] || '') && /第 20–36 級嘅射線都係。$/.test(od[2] || '') && !/\(step 72\)/.test(nw[1] || '') &&
        /take 16\. Also new: the ladder's rays cross as flat lists of numbers \(step 72\)/.test(od[1] || '') && /兩個數只係 16。仲有新嘅：階梯嘅射線用平嘅數字列表傳（第 72 步）/.test(od[2] || '') && !/\(step 71\)/.test(nw[1] || '') && !/\(step 70\)/.test(nw[1] || '') &&
        /rung 39 its whole answer beside rung 24's part\. Also new: rung 39 keeps only the part of rung 24's result its view reads \(step 71\)/.test(od[1] || '') && /第 39 級係佢成個答案加第 24 級嗰部分。仲有新嘅：第 39 級只留佢畫面讀嘅第 24 級結果嗰部分（第 71 步）/.test(od[2] || '') &&
        /each the whole chain up to it\. Also new: rungs 20–27 keep only the part of their chain their view reads \(step 70\)/.test(od[1] || '') && /每級都係到佢為止成條 chain。仲有新嘅：第 20–27 級都只留畫面讀嘅嗰部分 chain（第 70 步）/.test(od[2] || '') && /39 to 57 MB the same way\. Also new: rungs 28–37 keep only the part of their chain their view reads \(step 69\)/.test(od[1] || '') && /一樣有 39 到 57 MB。仲有新嘅：第 28–37 級都只留畫面讀嘅嗰部分 chain（第 69 步）/.test(od[2] || '') && !/\(step 69\)/.test(nw[1] || '') &&
        /37 MB for another copy's\. Also new: rung 38 keeps the part of its chain its view reads \(step 68\)/.test(od[1] || '') && /另一個複製品嗰條係 37 MB。仲有新嘅：第 38 級只留畫面讀嘅嗰部分 chain（第 68 步）/.test(od[2] || '') && !/\(step 68\)/.test(nw[1] || '') &&
        /drops\. Also new: rung 39 lets go of what its view no longer reads \(step 67\)/.test(od[1] || '') && /chain 入面。仲有新嘅：第 39 級放低畫面唔再讀嘅嘢（第 67 步）/.test(od[2] || '') && !/\(step 67\)/.test(nw[1] || '') &&
        /rung 38 101 MB against 66 with one\. Also new: the chain shown before goes once the new one has landed \(step 66\)/.test(od[1] || '') && /得一條嗰陣係 66。仲有新嘅：新嗰條一到，就放低之前顯示嗰條 chain（第 66 步）/.test(od[2] || '') && !/\(step 66\)/.test(nw[1] || '') && /in a loop\. Also new: a full table lets each chain go once its row is kept \(step 65\)/.test(od[1] || '') && /不停咁再問。仲有新嘅：表一填滿，每行一留低就放低嗰條 chain（第 65 步）/.test(od[2] || '') && !/\(step 65\)/.test(nw[1] || '') &&
        /0 over 40\. Also new: the ladder's tables keep only what they print \(step 64\)/.test(od[1] || '') && /0 下超過 40。仲有新嘅：階梯嘅表只留佢印出嚟嘅嘢（第 64 步）/.test(od[2] || '') &&
        !/\(step 64\)/.test(nw[1] || '') && !/Next:/.test(od[1] || '') && !/下一步：/.test(od[2] || ''),
        'STATUS: steps 64–72 moved into the older steps (EN + 繁中, their Next dropped), the newest span holds step 73 only');
    }
    {
      // Step 57: what the late layout shapes. The browser's content read (~1.2 s) lays out all text in the page, locked or not, so
      // the shown STATUS is the opening line + the newest step only, its older steps live in attributes, and the shown text after
      // the rule exhibit holds none of the characters step 56 added fallback faces for (a fallback search inside that pass).
      const iS = html.indexOf('<div class="status" id="status">'), iE = html.indexOf('</main>');
      const shown = html.slice(iS, iE).replace(/data-old-(en|zh)="[^"]*"/g, '').replace(/data-(en|zh)="[^"]*"/g, '').replace(/<[^>]*>/g, '');
      const tag = /<span id="statusOlder" data-old-en="([^"]*)" data-old-zh="([^"]*)">/.exec(html) || [];
      ok(iS > 0 && shown.length < 6000 && !/[ℓ∈∝⌈⌉]/.test(shown) && (tag[1] || '').length > 30000 && (tag[2] || '').length > 10000,
        'the text the late layout shapes: STATUS shown + the text after it ' + shown.length + ' characters (was ~39,000), none of ℓ ∈ ∝ ⌈ ⌉; the older steps ' + (tag[1] || '').length + ' characters in attributes');
      ok(/<details id="statusOld"><summary data-en="Earlier steps — rungs 1–39 and the page's steps up to 72 \(tap to read\)" data-zh="[^"]*到第 72 步為止[^"]*">Earlier steps — rungs 1–39 and the page's steps up to 72 \(tap to read\)<\/summary>/.test(html) && !/<details id="statusOld" open/.test(html) && /\n\.status details\{[^}]*\}\.status summary\{cursor:pointer;padding:12px 0;font-weight:700\}/.test(html),
        'STATUS\'s older steps fold under a closed details whose summary names them (EN + 繁中), a 44 px touch row in an already-open weight (700)');
      const ps = fs.readFileSync(path.join(__dirname, 'scripts', 'parser-slice.mjs'), 'utf8');
      ok(/late layout \(STATUS enters\)/.test(ps) && /id='status'/.test(ps) && /dirtyObjects !== e\.args\?\.beginData\?\.totalObjects/.test(ps) && /quads\?\.\[0\] \? e\.args\.endData\.layoutRoots\[0\]\.quads\[0\]\[2\] > 0 : e\.dur > 1000/.test(ps),
        'the tracer\'s --why names the late layout (STATUS added after the first paint, whole-page layouts skipped) and its largest-layout lines work without layout-root boxes');
    }
    {
      // Step 55: the text shown before any language switch is the span's own; it must be data-en, character for character.
      // Step 57: STATUS is now three parts; each shown span = its data-en, and the older steps are shown as nothing (attributes only).
      const sm = ['statusHead', 'statusNew'].map((id) => new RegExp('<span id="' + id + '" data-en="([^"]*)" data-zh="[^"]*">([^<]*)<\\/span>').exec(html));
      ok(sm.every((m) => !!m && m[1].length > 200 && m[2] === m[1]) && /<span id="statusOlder" data-old-en="[^"]{30000,}" data-old-zh="[^"]+"><\/span><\/details>/.test(html),
        'STATUS as first shown = its spans\' data-en, character for character (' + sm.map((m) => m ? m[2].length + ' / ' + m[1].length : '?').join(', ') + '); the older steps (30,000+ characters) are not in the page\'s text');
    }

    {
      // Step 57: the older steps enter the page's text only while #statusOld is open, in the language shown, and leave it on close.
      const src = (/<script>\n(let zh=false;const b=document\.getElementById\('langBtn'\);[^]*?)<\/script>/.exec(html) || [])[1] || '';
      const mk = (ds) => { const h = {}; return { dataset: ds, textContent: '', open: false, addEventListener: (t, f) => { h[t] = f; }, fire: (t) => h[t] && h[t]() }; };
      const lang = mk({}), old = mk({}), older = mk({ oldEn: 'OLD-EN', oldZh: 'OLD-ZH' }), shown = mk({ en: 'NEW-EN', zh: 'NEW-ZH' });
      const doc = { getElementById: (id) => ({ langBtn: lang, statusOld: old, statusOlder: older })[id], querySelectorAll: () => [shown] }, win = {};
      let trail = [];
      try {
        require('vm').runInNewContext(src, { document: doc, window: win });
        const look = () => trail.push(older.textContent || '∅');
        look(); old.open = true; old.fire('toggle'); look(); lang.fire('click'); look();
        old.open = false; old.fire('toggle'); look(); lang.fire('click'); look(); lang.fire('click'); old.open = true; old.fire('toggle'); look();
      } catch (e) { trail = [String(e)]; }
      ok(trail.join() === '∅,OLD-EN,OLD-ZH,∅,∅,OLD-ZH' && shown.textContent === 'NEW-ZH',
        'STATUS\'s older steps: empty while closed, filled on open in the language shown, switched with it, emptied on close (' + trail.join() + ')');
    }
    {
      const rd = fs.readFileSync(path.join(__dirname, 'README.md'), 'utf8'), sl = rd.split('\n').find((l) => l.startsWith('Status:')) || '';
      const en52 = st ? st[1].slice(st[1].indexOf("Also new: the first screen's fonts opened ahead of time")) : '?';
      ok(en52.length > 500 && rd.indexOf(en52) > 0 && !/Next: a first screen that lays out less/.test(rd), "README's Status mirrors STATUS's step-52 paragraph word for word (" + en52.length + ' characters)');
      const en53 = st ? st[1].slice(st[1].indexOf("Also new: the explorer's start-up split")) : '?';
      ok(en53.length > 500 && sl.endsWith(en53), "README's Status line ends with STATUS's step-53 paragraph word for word (" + en53.length + ' characters)');
      const en55 = st ? st[1].slice(st[1].indexOf("Also new: the ladder panel's first view measured part by part")) : '?';
      ok(en55.length > 500 && sl.endsWith(en55) && /\n- Step 55 \(the ladder panel's first view, measured part by part\): `scripts\/parser-slice\.mjs <url> --cpu=4 --after=2500 --layouts`/.test(rd) && /--fonts/.test(rd),
        "README's Status line ends with STATUS's step-55 paragraph word for word (" + en55.length + ' characters); its Step 55 bullet names the tracer\'s --layouts / --fonts');
      const en56 = st ? st[1].slice(st[1].indexOf("Also new: the ladder's text shaped with less work")) : '?';
      ok(en56.length > 500 && sl.endsWith(en56) && /\n- Step 56 \(the ladder's text shaped with less work\): `scripts\/parser-slice\.mjs <url> --cpu=4 --after=2500 --layouts --runs`/.test(rd) && /`--why` lists what was invalidated/.test(rd),
        "README's Status line ends with STATUS's step-56 paragraph word for word (" + en56.length + ' characters); its Step 56 bullet names the tracer\'s --runs / --why');
      const en57 = st ? st[1].slice(st[1].indexOf("Also new: the late layout made small")) : '?';
      ok(en57.length > 500 && sl.endsWith(en57) && /\n- Step 57 \(the late layout made small\): `scripts\/parser-slice\.mjs <url> --cpu=4 --after=2500 --layouts --why` now prints `late layout \(STATUS enters\)`/.test(rd) && /AIPageContentAgent::ContentBuilder::Build/.test(rd),
        "README's Status line ends with STATUS's step-57 paragraph word for word (" + en57.length + ' characters); its Step 57 bullet names the late-layout line and what the pass is');
      const en60 = st ? st[1].slice(st[1].indexOf('Also new: the stray picks traced when they happen')) : '?';
      ok(en60.length > 2000 && sl.endsWith(en60), "README's Status line ends with STATUS's step-60 paragraph word for word (" + en60.length + ' characters)');
      const ps = fs.readFileSync(path.join(__dirname, 'scripts', 'parser-slice.mjs'), 'utf8');
      ok(/RUNS = argv\.includes\('--runs'\)/.test(ps) && /WHY = argv\.includes\('--why'\)/.test(ps) && /invalidationTracking/.test(ps) && /\[--runs\] \[--why\]/.test(ps), 'the tracer takes --runs and --why, and its usage line names them');
    }
    ok(/<script src="\/mandel\.js"><\/script>/.test(html) && fs.existsSync(path.join(__dirname, 'both-worker.js')), 'the worker file ships beside the page (served at /both-worker.js, which mandel.js asks for)');
  }
  // Rung 32: a finer solved ray.
  {
    ok(html.indexOf('id="mRung32Btn"') > html.indexOf('id="mRung31Btn"') && html.indexOf('id="mRung32Btn"') < html.indexOf('id="mRung1"'), 'rung 32 pill sits after rung 31 in the ladder\'s pill row');
    ok(/data-en="32 · A finer solved ray" data-zh="32 · 更幼嘅解出射線"/.test(html), 'rung 32 pill is EN + 繁中');
    ok(/mR32B\.addEventListener\('click',function\(\)\{ex\.setLadder\(32\);\}\)/.test(html) && /ex\.finerGuess\(/.test(html) && /L\.wfiner\b/.test(html) && /if\(d===32\)\{finers\(L\)/.test(html) && /mR32\.hidden=d!==32/.test(html) && /M\.wiggleFiner\(/.test(html) && /M\.finerReady\(/.test(html) && /mfrcp\[ck32\]\.addEventListener\('click',function\(\)\{ex\.reachCopyPick\(/.test(html) && /mfrp\[fk32\]\.addEventListener\('click',function\(\)\{ex\.reachForkPick\(/.test(html) && /mfrd\[dd32\]\.addEventListener\('click',function\(\)\{ex\.reachFly\(/.test(html), 'rung 32 pill, the copy, fork and circle pills (rung 24\'s actions), the guess and the table are wired to mandel.js');
    ok(/<div class="rung" id="mRung32" hidden>/.test(html) && /id="mFinerG" hidden/.test(html) && /<div id="mFinerPlot" hidden>/.test(html) && /id="mFinerReveal" aria-live="polite" data-en="" data-zh="" hidden/.test(html) && /<div id="mFinerAll" hidden>/.test(html) && /<div class="skwait" id="mFinerWait" aria-busy="true" hidden>/.test(html), 'rung 32 starts hidden; its skeleton, guesses, plot, reveal and table hidden until it opens');
    const r32 = html.indexOf('id="mRung32"');
    ok(r32 > html.indexOf('id="mRung31"') && r32 < html.indexOf('id="juliaNote"') && html.lastIndexOf('<div class="rung"', r32) === r32 - '<div class="rung" '.length && html.indexOf('id="mCurveSum"') < r32 && html.indexOf('Solve ℓ* + a(ℓ*) = ℓ outright') < r32 && ['mFinerCopyPick', 'mFinerPick', 'mFinerDec', 'mFinerG'].every((id) => html.indexOf(`id="${id}"`) > r32 && /class="rtools"/.test(html.slice(html.lastIndexOf('<div', html.indexOf(`id="${id}"`)), html.indexOf(`id="${id}"`) + 40))), 'rung 32 sits inside the explorer ladder, after rung 31 (not inside it); its pills are 44px rtools');
    const sec32 = html.slice(r32, html.indexOf('id="juliaNote"'));
    const copies32 = [...sec32.slice(sec32.indexOf('mFinerCopyPick'), sec32.indexOf('mFinerLbl')).matchAll(/data-k="(\d+)" data-n="(\d+)"/g)], forks32 = [...sec32.slice(sec32.indexOf('id="mFinerPick"'), sec32.indexOf('mFinerDecLbl')).matchAll(/data-k="(\d+)" data-n="(\d+)" aria-pressed="false" data-en="([^"]+)" data-zh="([^"]+)"/g)], circ32 = [...sec32.slice(sec32.indexOf('id="mFinerDec"'), sec32.indexOf('mFinerWait')).matchAll(/data-i="(\d+)" aria-pressed="false">([^<]+)</g)];
    ok(copies32.map((x) => x[1] + '.' + x[2]).join() === M.COPY_LIST.map(M.copyKey).join() && forks32.map((x) => x[1] + '.' + x[2]).join() === M.FORK_LIST.map(M.copyKey).join() && circ32.length === 7 && circ32.every((x) => x[2] === M.REACH_LIST[+x[1]] + '×') && circ32.some((x) => +x[1] === 12), 'rung 32 offers exactly mandel.js\'s copies, forks and rung 24\'s circles (the copy\'s edge, 1×, among them)');
    ok(/Traced 16 points a level, does that difference shrink, stay within 0\.1 points, or grow\?/.test(html) && /每層追 16 點，呢個差會收窄、0\.1 個百分點以內唔變，定係拉闊？/.test(html) && /shrinks:\['Shrinks: it was the ruler','收窄：係把尺'\]/.test(html) && /stays:\['Stays within 0\.1 points: it is the prediction\\'s','0\.1 個百分點以內唔變：係預計'\]/.test(html), 'rung 32 asks first (rung 31\'s edge, predicted against measured, given; the finer ray guessed), EN + 繁中');
    const fn32 = html.slice(html.indexOf('function finers('), html.indexOf('function curveName('));
    ok(/mfrw\.hidden=!K\.pending/.test(fn32) && /if\(K\.pending\)\{put\(mfri,'',''\)/.test(fn32) && !/Loading|Working|Tracing|計緊|畫緊/.test(fn32), 'rung 32 shows the skeleton (question lines + 44px pills) while the copy × fork is worked out, no text placeholder');
    const tab32 = html.slice(html.indexOf('function finerTable'), html.indexOf('function finers('));
    ok(/class="sk"><i><\/i>/.test(tab32) && !/Loading|Working out|計緊/.test(tab32) && /M\.chainAsk\(32,p\[0\],p\[1\],\w+RowLanded\)/.test(tab32) && !/setTimeout\(/.test(tab32) && /Math\.abs\(Q\.off\)>0\.05/.test(tab32) && /Q\.ruler>0\.001/.test(tab32), 'rung 32\'s table shows skeleton cells (no text placeholder), asks the worker for each row (chainAsk), never on this thread, marks rows more than 0.05 off and a ruler that moved 0.1%');
    const plot32 = html.slice(html.indexOf('function finerPlot'), html.indexOf('var finerRows'));
    ok(/height:auto" role="img"/.test(plot32) && /\['pred','#f5a623',Q\.predicted/.test(plot32) && /\['meas','#f2f0ea',Q\.measured/.test(plot32) && /c\.was\.meas-1/.test(plot32) && /c\.walk-1/.test(plot32) && /\[0\.05,-0\.05\]/.test(plot32) && /Math\.log10\(v\)\+2\)\/2/.test(plot32), 'rung 32 plot: height from the width, never stretched; both rulers, the second order and all orders on the ray, signed, on rung 24\'s log axis with both 5% lines');
    ok(/The ruler holds still: the solved gaps move by under 0\.1%, every measured miss by under 0\.1 points \(1\/9 · 8\/63's edge: −4\.97% again\)/.test(html) && /0\.65, 0\.77, 0\.57 and 0\.94 against 0\.70, 0\.79, 0\.60 and holds, 3 of 4 within 0\.05/.test(html) && /all 48 circles past 0\.2\. So the edge is the prediction's, not the ruler's/.test(html) && /0\.46 points apart on 7\/15 · 8\/15's 1\/4 fork with 8 points a level, 0\.55 with 16/.test(html) && /10 to 30 points along the ray/.test(html) && /within 0\.01 points of the moved points on every circle of all 12/.test(html) && /−5\.61% at 1\/9 · 8\/63's edge/.test(html) && /1\.13 points past the measured −4\.97%, 0\.49 are higher orders and 0\.64 belong to δ̃ itself/.test(html), 'rung 32 Why states the tested numbers (EN)');
    ok(/把尺企定：解出嘅差郁唔夠 0\.1%/.test(html) && /個邊係預計嘅問題，唔係把尺/.test(html) && /每層 8 點差 0\.46 個百分點，16 點差 0\.55/.test(html) && /−5\.61%/.test(html) && /0\.49 係高階，0\.64 係 δ̃ 本身/.test(html), 'rung 32 Why states the tested numbers (繁中)');
    ok(st && /Also: A finer solved ray \(rung 32\)/.test(st[1]) && /the solved gaps move by under 0\.1%, the edge is −4\.97% again, the second order still −6\.1%/.test(st[1]) && /3 of 4 within 0\.05; sign 48 of 48/.test(st[1]) && /The edge is the prediction's/.test(st[1]) && /up to 0\.55 points apart/.test(st[1]) && /−5\.61% at that edge/.test(st[1]) && /0\.49 are higher orders and 0\.64 rung 30's δ̃ itself/.test(st[1]) &&
      /仲有：更幼嘅解出射線（第 32 級）/.test(st[2]) && /解出嘅差郁唔夠 0\.1%/.test(st[2]) && /個邊係預計嘅問題/.test(st[2]) && /−5\.61%/.test(st[2]), 'STATUS (EN + 繁中) still names rung 32 (a finer solved ray) and its numbers');
  }
  // Rung 30: which way the series leaves.
  {
    ok(html.indexOf('id="mRung30Btn"') > html.indexOf('id="mRung29Btn"') && html.indexOf('id="mRung30Btn"') < html.indexOf('id="mRung1"'), 'rung 30 pill sits after rung 29 in the ladder\'s pill row');
    ok(/data-en="30 · Which way it leaves" data-zh="30 · 級數向邊個方向走"/.test(html), 'rung 30 pill is EN + 繁中');
    ok(/mR30B\.addEventListener\('click',function\(\)\{ex\.setLadder\(30\);\}\)/.test(html) && /ex\.signGuess\(/.test(html) && /L\.wsign\b/.test(html) && /if\(d===30\)\{signs\(L\)/.test(html) && /mR30\.hidden=d!==30/.test(html) && /M\.wiggleSign\(/.test(html) && /M\.signReady\(/.test(html) && /msgcp\[ck30\]\.addEventListener\('click',function\(\)\{ex\.reachCopyPick\(/.test(html) && /msgp\[fk30\]\.addEventListener\('click',function\(\)\{ex\.reachForkPick\(/.test(html) && /msgd\[dd30\]\.addEventListener\('click',function\(\)\{ex\.reachFly\(/.test(html), 'rung 30 pill, the copy, fork and circle pills (rung 24\'s actions), the guess and the table are wired to mandel.js');
    ok(/<div class="rung" id="mRung30" hidden>/.test(html) && /id="mSignG" hidden/.test(html) && /<div id="mSignPlot" hidden>/.test(html) && /id="mSignReveal" aria-live="polite" data-en="" data-zh="" hidden/.test(html) && /<div id="mSignAll" hidden>/.test(html) && /<div class="skwait" id="mSignWait" aria-busy="true" hidden>/.test(html), 'rung 30 starts hidden; its skeleton, guesses, plot, reveal and table hidden until it opens');
    const r30 = html.indexOf('id="mRung30"');
    ok(r30 > html.indexOf('id="mRung29"') && r30 < html.indexOf('id="juliaNote"') && ['mSignCopyPick', 'mSignPick', 'mSignDec', 'mSignG'].every((id) => html.indexOf(`id="${id}"`) > r30 && /class="rtools"/.test(html.slice(html.lastIndexOf('<div', html.indexOf(`id="${id}"`)), html.indexOf(`id="${id}"`) + 40))), 'rung 30 sits inside the explorer ladder, after rung 29; its pills are 44px rtools');
    const sec30 = html.slice(r30, html.indexOf('id="juliaNote"'));
    const copies30 = [...sec30.slice(sec30.indexOf('mSignCopyPick'), sec30.indexOf('mSignLbl')).matchAll(/data-k="(\d+)" data-n="(\d+)"/g)], forks30 = [...sec30.slice(sec30.indexOf('id="mSignPick"'), sec30.indexOf('mSignDecLbl')).matchAll(/data-k="(\d+)" data-n="(\d+)" aria-pressed="false" data-en="([^"]+)" data-zh="([^"]+)"/g)], circ30 = [...sec30.slice(sec30.indexOf('id="mSignDec"'), sec30.indexOf('mSignWait')).matchAll(/data-i="(\d+)" aria-pressed="false">([^<]+)</g)];
    ok(copies30.map((x) => x[1] + '.' + x[2]).join() === M.COPY_LIST.map(M.copyKey).join() && forks30.map((x) => x[1] + '.' + x[2]).join() === M.FORK_LIST.map(M.copyKey).join() && circ30.length === 7 && circ30.every((x) => x[2] === M.REACH_LIST[+x[1]] + '×') && circ30.some((x) => +x[1] === 9) && circ30.some((x) => +x[1] === 10), 'rung 30 offers exactly mandel.js\'s copies, forks and rung 24\'s circles (0.3 and 0.5 among them: the swing through zero)');
    ok(/With the sign, where does the prediction land\?/.test(html) && /加埋正負，個預計會落喺邊？/.test(html) && /close:\['Within 0\.1 of the fine ruler','同幼尺差 0\.1 以內'\]/.test(html) && /better:\['Closer, still more than 0\.1 off','近咗，但仲差多過 0\.1'\]/.test(html) && /worse:\['No closer','冇近到'\]/.test(html), 'rung 30 asks first (rung 29\'s reach and the measured one given, the signed one guessed), EN + 繁中');
    const fn30 = html.slice(html.indexOf('function signs('), html.indexOf('function leaves('));
    ok(/msgw\.hidden=!K\.pending/.test(fn30) && /if\(K\.pending\)\{put\(msgi,'',''\)/.test(fn30) && !/Loading|Working|Tracing|計緊|畫緊/.test(fn30), 'rung 30 shows the skeleton (question lines + 44px pills) while the copy × fork is worked out, no text placeholder');
    const tab30 = html.slice(html.indexOf('function signTable'), html.indexOf('function signs('));
    ok(/class="sk"><i><\/i>/.test(tab30) && !/Loading|Working out|計緊/.test(tab30) && /M\.chainAsk\(30,p\[0\],p\[1\],\w+RowLanded\)/.test(tab30) && !/setTimeout\(/.test(tab30), 'rung 30\'s table shows skeleton cells (no text placeholder) and asks the worker for each row (chainAsk), never on this thread');
    const plot30 = html.slice(html.indexOf('function signPlot'), html.indexOf('var signRows'));
    ok(/height:auto" role="img"/.test(plot30) && /\['pred','#f5a623',Q\.predicted/.test(plot30) && /\['meas','#f2f0ea',Q\.measured/.test(plot30) && /\[0\.05,-0\.05\]/.test(plot30) && /Math\.log10\(v\)\+2\)\/2/.test(plot30), 'rung 30 plot: height from the width, never stretched; signed predicted / measured on rung 24\'s log axis with both 5% lines');
    ok(/the cut moves by Im δ̃ − Re δ̃ · dθ\/d log r/.test(html) && /切點移 Im δ̃ − Re δ̃ · dθ\/d log r/.test(html) && /δ̃ = δ \/ \(1 − \(D − a₂\)ε\)/.test(html), 'rung 30 Why (a turn, a stretch by the winding, over the equation\'s own slope) is EN + 繁中');
    ok(/48 of 48/.test(html) && /48 個中 48 個/.test(html) && /0\.06–0\.09 points on the 1\/2 forks, 0\.09–0\.67 on the 1\/3 forks, 0\.72–0\.98 on the 1\/4 forks/.test(html) && /0\.79, 0\.86 and 0\.58 of the copy and holds on 1\/9 · 8\/63; measured 0\.70, 0\.79, 0\.60 and holds/.test(html) && /rung 29: 0\.10, 0\.17, 0\.23, 0\.25/.test(html) && /reaches 0\.66, 0\.79, 0\.58, 0\.96/.test(html) && /0\.52, 0\.34, 0\.57 and 0\.45/.test(html), 'rung 30 Why states the tested numbers (EN)');
    ok(/0\.79、0\.86、0\.58 走出 5%，1\/9 · 8\/63 企得住；量到 0\.70、0\.79、0\.60/.test(html) && /0\.52、0\.34、0\.57、0\.45/.test(html), 'rung 30 Why states the tested numbers (繁中)');
    ok(st && /Also: Which way the series leaves \(rung 30\)/.test(st[1]) && /48 of 48/.test(st[1]) && /0\.79, 0\.86, 0\.58 of the copy and holds on 1\/9 · 8\/63; measured 0\.70, 0\.79, 0\.60 and holds: all 4 within 0\.1 \(rung 29: 1 of 4\)/.test(st[1]) && /0\.34–0\.57/.test(st[1]) &&
      /仲有：級數向邊個方向走（第 30 級）/.test(st[2]) && /48 個中 48 個/.test(st[2]) && /4 個都喺 0\.1 以內（第 29 級：4 個淨係 1 個）/.test(st[2]) && /0\.34–0\.57/.test(st[2]), 'STATUS (EN + 繁中) keeps the shipped rung 30 (which way the series leaves) and its numbers');
    ok(st && /Also: Where the series leaves, predicted \(rung 29\)/.test(st[1]) && /仲有：預計級數喺邊度走（第 29 級）/.test(st[2]) && !/Next: which way the series leaves/.test(st[1]) && !/下一步：級數向邊個方向走/.test(st[2]), 'STATUS (EN + 繁中) keeps rung 29 as shipped and no longer names step 34 as next');
  }
  // Rung 28: a finer ruler.
  {
    ok(html.indexOf('id="mRung28Btn"') > html.indexOf('id="mRung27Btn"') && html.indexOf('id="mRung28Btn"') < html.indexOf('id="mRung1"'), 'rung 28 pill sits after rung 27 in the ladder\'s pill row');
    ok(/data-en="28 · A finer ruler" data-zh="28 · 幼啲嘅尺"/.test(html), 'rung 28 pill is EN + 繁中');
    ok(/ex\.setLadder\(28\)/.test(html) && /ex\.fineGuess\(/.test(html) && /L\.wfine\b/.test(html) && /if\(d===28\)\{fines\(L\)/.test(html) && /mR28\.hidden=d!==28/.test(html) && /M\.wiggleFine\(/.test(html) && /M\.fineReady\(/.test(html) && /mfncp\[ck28\]\.addEventListener\('click',function\(\)\{ex\.reachCopyPick\(/.test(html) && /mfnp\[fk28\]\.addEventListener\('click',function\(\)\{ex\.reachForkPick\(/.test(html) && /mfnd\[dd28\]\.addEventListener\('click',function\(\)\{ex\.reachFly\(/.test(html), 'rung 28 pill, the copy, fork and circle pills (rung 24\'s actions), the guess and the table are wired to mandel.js');
    ok(/<div class="rung" id="mRung28" hidden>/.test(html) && /id="mFineG" hidden/.test(html) && /<div id="mFinePlot" hidden>/.test(html) && /id="mFineReveal" aria-live="polite" data-en="" data-zh="" hidden/.test(html) && /<div id="mFineAll" hidden>/.test(html) && /<div class="skwait" id="mFineWait" aria-busy="true" hidden>/.test(html), 'rung 28 starts hidden; its skeleton, guesses, plot, reveal and table hidden until it opens');
    const r28 = html.indexOf('id="mRung28"');
    ok(r28 > html.indexOf('id="mRung27"') && r28 < html.indexOf('id="juliaNote"') && ['mFineCopyPick', 'mFinePick', 'mFineDec', 'mFineG'].every((id) => html.indexOf(`id="${id}"`) > r28 && /class="rtools"/.test(html.slice(html.lastIndexOf('<div', html.indexOf(`id="${id}"`)), html.indexOf(`id="${id}"`) + 40))), 'rung 28 sits inside the explorer ladder, after rung 27; its pills are 44px rtools');
    const sec28 = html.slice(r28, html.indexOf('id="juliaNote"'));
    const copies28 = [...sec28.slice(sec28.indexOf('mFineCopyPick'), sec28.indexOf('mFineLbl')).matchAll(/data-k="(\d+)" data-n="(\d+)"/g)], forks28 = [...sec28.slice(sec28.indexOf('id="mFinePick"'), sec28.indexOf('mFineDecLbl')).matchAll(/data-k="(\d+)" data-n="(\d+)" aria-pressed="false" data-en="([^"]+)" data-zh="([^"]+)"/g)], circ28 = [...sec28.slice(sec28.indexOf('id="mFineDec"'), sec28.indexOf('mFineWait')).matchAll(/data-i="(\d+)" aria-pressed="false">([^<]+)</g)];
    ok(copies28.map((x) => x[1] + '.' + x[2]).join() === M.COPY_LIST.map(M.copyKey).join() && forks28.map((x) => x[1] + '.' + x[2]).join() === M.FORK_LIST.map(M.copyKey).join() && circ28.length === 7 && circ28.every((x) => x[2] === M.REACH_LIST[+x[1]] + '×') && circ28.some((x) => +x[1] === 0) && circ28.some((x) => +x[1] === 12), 'rung 28 offers exactly mandel.js\'s copies, forks and rung 24\'s circles from 0.01 to the whole copy');
    ok(/Traced 8 points a level all the way, does that move by more than 0\.05 of the copy\?/.test(html) && /每層 8 點一直畫落去，會唔會郁多過複製品 0\.05？/.test(html) && /out:\['Further out, by more than 0\.05','走遠咗，多過 0\.05'\]/.test(html) && /stays:\['About the same \(within 0\.05\)','差唔多（0\.05 以內）'\]/.test(html) && /'in':\['Nearer in, by more than 0\.05','近咗，多過 0\.05'\]/.test(html), 'rung 28 asks first (the coarse reach given, the move guessed), EN + 繁中');
    // While a copy × fork is worked out: a skeleton shaped like the question (lines + three pills), never a text placeholder.
    const fn28 = html.slice(html.indexOf('function fines('), html.indexOf('function wholeName'));
    ok(/mfnw\.hidden=!K\.pending/.test(fn28) && /if\(K\.pending\)\{put\(mfni,'',''\)/.test(fn28) && !/Loading|Working|Tracing|計緊|畫緊/.test(fn28) && /\.skwait \.skb\{[^}]*height:44px[^}]*animation:shim/.test(html) && /prefers-reduced-motion:reduce\)\{\.skwait \.skl,\.skwait \.skb\{animation:none\}/.test(html), 'rung 28 shows a skeleton (question lines + 44px pills, no shimmer under reduced motion) while its rays are traced, no text placeholder');
    const tab28 = html.slice(html.indexOf('function fineTable'), html.indexOf('function fines('));
    ok(/class="sk"><i><\/i>/.test(tab28) && !/Loading|Working out|計緊/.test(tab28) && /M\.chainAsk\(28,p\[0\],p\[1\],\w+RowLanded\)/.test(tab28) && !/setTimeout\(/.test(tab28), 'rung 28\'s table shows skeleton cells (no text placeholder) while each row is asked of the worker (chainAsk)');
    ok(/height:auto" role="img"/.test(html.slice(html.indexOf('function finePlot'), html.indexOf('var fineRows'))) && /'qsolved','#f5a623'/.test(html) && /'fsolved','#f2f0ea'/.test(html) && /\['ruler','#9a97a3'/.test(html), 'rung 28 plot: height from the width, never stretched; coarse / fine on rung 24\'s log axis');
    ok(/Was rungs 20–27's measuring tape good enough\?/.test(html) && /第 20–27 級把尺夠唔夠準？/.test(html) && /the noise hid no trend and invented none/.test(html) && /冇遮住任何趨勢，亦冇造出任何趨勢/.test(html), 'rung 28 Why (the noise hid no trend and invented none) is EN + 繁中');
    // STATUS's and Why's numbers hold.
    const all28 = M.COPY_LIST.flatMap((c) => M.FORK_LIST.map((f) => M.wiggleFine(c, f))), rg = (xs, d) => Math.min(...xs).toFixed(d) + '–' + Math.max(...xs).toFixed(d);
    const n9 = all28.find((F) => F.c.n === 9 && F.f.n === 2), l4 = all28.filter((F) => F.f.n === 4 && !F.fine.solved.toEdge), mx = (f) => Math.max(...all28.map(f));
    const nums = [rg(all28.map((F) => F.noise * 100), 1), n9.circles.reduce((b, C) => Math.abs(C.ruler - 1) > Math.abs(b.ruler - 1) ? C : b).s, M.reachNum(n9.coarse.first).toFixed(2) + '→' + M.reachNum(n9.fine.first).toFixed(2), rg(l4.map((F) => F.fine.solved.reach), 2), String(mx((F) => Math.max(...M.FINE_ORDERS.map((k) => Math.abs(F.move[k])))) < 0.05), String(mx((F) => Math.abs(F.worst.fine.solved - F.worst.coarse.solved)) < 0.004), String(mx((F) => Math.abs(F.rate.slope.fine - F.rate.slope.coarse)) < 0.002), String(mx((F) => Math.abs(F.rate.climb.fine - F.rate.climb.coarse)) < 0.015), String(mx((F) => F.worst.fine.whole) < 1e-7)];
    ok(nums.join() === '0.1–2.4,0.01,0.46→0.50,0.60–0.79,true,true,true,true,true', 'STATUS\'s and Why\'s rung 28 numbers hold: ' + nums.join(', '));
    ok(st && /Also: A finer ruler \(rung 28\)/.test(st[1]) && /0\.1–2\.4% at worst/.test(st[1]) && /within 0\.13%/.test(st[1]) && /0\.46 → 0\.50/.test(st[1]) && /0\.60–0\.79/.test(st[1]) && /under 0\.002/.test(st[1]) && /under 0\.015/.test(st[1]) && /hid no trend and invented none/.test(st[1]) && /under 10⁻⁷/.test(st[1]) &&
      /仲有：一把更幼嘅尺（第 28 級）/.test(st[2]) && /0\.1–2\.4%/.test(st[2]) && /0\.46 → 0\.50/.test(st[2]) && /0\.60–0\.79/.test(st[2]) && /10⁻⁷/.test(st[2]) && !/New: A finer ruler/.test(st[1]) && !/新：一把更幼嘅尺/.test(st[2]), 'STATUS (EN + 繁中) names the shipped rung 28 (A finer ruler) and its numbers, no longer as the new thing');
    ok(st && !/Next: where the series leaves, predicted/.test(st[1]) && !/下一步：預計級數喺邊度走出/.test(st[2]) && !/Next: a finer ruler/.test(st[1]), 'STATUS (EN + 繁中) no longer names step 32 or 33 as next');
  }
  // Rung 27: the whole equation.
  {
    ok(html.indexOf('id="mRung27Btn"') > html.indexOf('id="mRung26Btn"') && html.indexOf('id="mRung27Btn"') < html.indexOf('id="mRung1"'), 'rung 27 pill sits after rung 26 in the ladder\'s pill row');
    ok(/data-en="27 · The whole equation" data-zh="27 · 成條方程"/.test(html), 'rung 27 pill is EN + 繁中');
    ok(/ex\.setLadder\(27\)/.test(html) && /ex\.wholeGuess\(/.test(html) && /L\.wwhole\b/.test(html) && /if\(d===27\)\{wholes\(L\)/.test(html) && /mR27\.hidden=d!==27/.test(html) && /M\.wiggleWhole\(/.test(html) && /mwhcp\[ck27\]\.addEventListener\('click',function\(\)\{ex\.reachCopyPick\(/.test(html) && /mwhp\[fk27\]\.addEventListener\('click',function\(\)\{ex\.reachForkPick\(/.test(html) && /mwhd\[dd27\]\.addEventListener\('click',function\(\)\{ex\.reachFly\(/.test(html), 'rung 27 pill, the copy, fork and circle pills (rung 24\'s actions), the guess and the table are wired to mandel.js');
    ok(/<div class="rung" id="mRung27" hidden>/.test(html) && /id="mWholeG" hidden/.test(html) && /<div id="mWholePlot" hidden>/.test(html) && /id="mWholeReveal" aria-live="polite" data-en="" data-zh="" hidden/.test(html) && /<div id="mWholeAll" hidden>/.test(html), 'rung 27 starts hidden; its guesses, plot, reveal and table hidden until it opens');
    const r27 = html.indexOf('id="mRung27"');
    ok(r27 > html.indexOf('id="mRung26"') && r27 < html.indexOf('id="juliaNote"') && ['mWholeCopyPick', 'mWholePick', 'mWholeDec', 'mWholeG'].every((id) => html.indexOf(`id="${id}"`) > r27 && /class="rtools"/.test(html.slice(html.lastIndexOf('<div', html.indexOf(`id="${id}"`)), html.indexOf(`id="${id}"`) + 40))), 'rung 27 sits inside the explorer ladder, after rung 26; its pills are 44px rtools');
    const sec27 = html.slice(r27, html.indexOf('id="juliaNote"'));
    const copies27 = [...sec27.slice(sec27.indexOf('mWholeCopyPick'), sec27.indexOf('mWholeLbl')).matchAll(/data-k="(\d+)" data-n="(\d+)"/g)], forks27 = [...sec27.slice(sec27.indexOf('id="mWholePick"'), sec27.indexOf('mWholeDecLbl')).matchAll(/data-k="(\d+)" data-n="(\d+)" aria-pressed="false" data-en="([^"]+)" data-zh="([^"]+)"/g)], circ27 = [...sec27.slice(sec27.indexOf('id="mWholeDec"'), sec27.indexOf('mWholeSay')).matchAll(/data-i="(\d+)" aria-pressed="false">([^<]+)</g)];
    ok(copies27.map((x) => x[1] + '.' + x[2]).join() === M.COPY_LIST.map(M.copyKey).join() && forks27.map((x) => x[1] + '.' + x[2]).join() === M.FORK_LIST.map(M.copyKey).join() && circ27.length === 7 && circ27.every((x) => x[2] === M.REACH_LIST[+x[1]] + '×') && circ27.some((x) => +x[1] === 12), 'rung 27 offers exactly mandel.js\'s copies, forks and rung 24\'s circles out to the whole copy');
    ok(/Worked out whole, does it hold to the whole copy\?/.test(html) && /成條計，會唔會一直去到成個複製品？/.test(html) && /whole:\['Holds within 5% to the whole copy','一直去到成個複製品都喺 5% 以內'\]/.test(html) && /further:\['Leaves 5% further out than the series pieces did'/.test(html) && /same:\['Leaves at about the same place, or nearer'/.test(html), 'rung 27 asks first (the series pieces\' reach given, the whole equation\'s guessed), EN + 繁中');
    const tab27 = html.slice(html.indexOf('function wholeTable'), html.indexOf('function wholes('));
    ok(/class="sk"><i><\/i>/.test(tab27) && !/Loading|Working out|計緊/.test(tab27), 'rung 27\'s table shows skeleton cells (no text placeholder) while rows are worked out');
    ok(/height:auto" role="img"/.test(html.slice(html.indexOf('function wholePlot'), html.indexOf('var wholeRows'))) && /'qsolved','#f5a623'/.test(html) && /'qwhole','#f2f0ea'/.test(html), 'rung 27 plot: height from the width, never stretched; measured / whole / solved on rung 24\'s log axis');
    ok(/Does the 1\/4 forks' last 5–7\.5% close when nothing is expanded\?/.test(html) && /1\/4 分叉最後嗰 5–7\.5%，乜都唔展開會唔會收埋？/.test(html) && /the parameter ray's own definition/.test(html) && /參數射線自己嘅定義/.test(html), 'rung 27 Why (the whole equation is the parameter ray\'s own definition; the expansion ran out) is EN + 繁中');
    // STATUS's and Why's numbers hold.
    const all27 = M.COPY_LIST.flatMap((c) => M.FORK_LIST.map((f) => M.wiggleWhole(c, f))), by = (n) => all27.filter((W) => W.f.n === n);
    const rg = (xs, d) => Math.min(...xs).toFixed(d) + '–' + Math.max(...xs).toFixed(d), l23 = by(2).concat(by(3)).filter((W) => !W.reach.ray.toEdge);
    const nums = [String(all27.every((W) => W.reach.whole.toEdge)), rg(all27.map((W) => W.worst.whole * 100), 1), rg(by(4).map((W) => W.worst.hops * 100), 1), rg(l23.map((W) => W.reach.ray.reach), 2), String(l23.length), rg(all27.map((W) => W.far.stretch), 2), rg(all27.map((W) => Math.abs(W.far.turn * 180 / Math.PI)), 0), String(Math.max(...all27.map((W) => W.self)) < 1.5e-9)];
    ok(nums.join() === 'true,0.1–2.4,2.5–3.4,0.73–0.91,7,0.78–0.90,2–11,true', 'STATUS\'s and Why\'s rung 27 numbers hold: ' + nums.join(', '));
    ok(st && /The whole equation \(rung 27\)/.test(st[1]) && /all 12 copy × fork \(worst 0\.1–2\.4%\)/.test(st[1]) && /worst 2\.5–3\.4%/.test(st[1]) && /0\.73–0\.91 of the copy \(7 of 8\)/.test(st[1]) && /0\.78–0\.90 of rung 18's, turned 2–11°/.test(st[1]) &&
      /成條方程（第 27 級）/.test(st[2]) && /0\.1–2\.4%/.test(st[2]) && /2\.5–3\.4%/.test(st[2]) && /0\.73–0\.91/.test(st[2]) && !/New: The whole equation/.test(st[1]) && !/新：成條方程/.test(st[2]), 'STATUS (EN + 繁中) names the shipped rung 27 (The whole equation) and its numbers, no longer as the new thing');
    ok(st && !/Next: a finer ruler/.test(st[1]) && !/下一步：一把更幼嘅尺/.test(st[2]) && !/Next: the whole equation/.test(st[1]) && !/下一步：成條方程/.test(st[2]), 'STATUS (EN + 繁中) no longer names step 31 or 32 as next');
  }
  // Rung 26: past the edge.
  {
    ok(html.indexOf('id="mRung26Btn"') > html.indexOf('id="mRung25Btn"') && html.indexOf('id="mRung26Btn"') < html.indexOf('id="mRung1"'), 'rung 26 pill sits after rung 25 in the ladder\'s pill row');
    ok(/data-en="26 · Past the edge" data-zh="26 · 過咗邊"/.test(html), 'rung 26 pill is EN + 繁中');
    ok(/ex\.setLadder\(26\)/.test(html) && /ex\.pastGuess\(/.test(html) && /L\.wpast\b/.test(html) && /if\(d===26\)\{pasts\(L\)/.test(html) && /mR26\.hidden=d!==26/.test(html) && /M\.wigglePast\(/.test(html) && /mpecp\[ck26\]\.addEventListener\('click',function\(\)\{ex\.reachCopyPick\(/.test(html) && /mpep\[fk26\]\.addEventListener\('click',function\(\)\{ex\.reachForkPick\(/.test(html) && /mped\[dd26\]\.addEventListener\('click',function\(\)\{ex\.reachFly\(/.test(html), 'rung 26 pill, the copy, fork and circle pills (rung 24\'s actions), the guess and the table are wired to mandel.js');
    ok(/<div class="rung" id="mRung26" hidden>/.test(html) && /id="mPastG" hidden/.test(html) && /<div id="mPastPlot" hidden>/.test(html) && /id="mPastReveal" aria-live="polite" data-en="" data-zh="" hidden/.test(html) && /<div id="mPastAll" hidden>/.test(html), 'rung 26 starts hidden; its guesses, plot, reveal and table hidden until it opens');
    const r26 = html.indexOf('id="mRung26"');
    ok(r26 > html.indexOf('id="mRung25"') && r26 < html.indexOf('id="juliaNote"') && ['mPastCopyPick', 'mPastPick', 'mPastDec', 'mPastG'].every((id) => html.indexOf(`id="${id}"`) > r26 && /class="rtools"/.test(html.slice(html.lastIndexOf('<div', html.indexOf(`id="${id}"`)), html.indexOf(`id="${id}"`) + 40))), 'rung 26 sits inside the explorer ladder, after rung 25; its pills are 44px rtools');
    const sec26 = html.slice(r26, html.indexOf('id="juliaNote"'));
    const copies26 = [...sec26.slice(sec26.indexOf('mPastCopyPick'), sec26.indexOf('mPastLbl')).matchAll(/data-k="(\d+)" data-n="(\d+)"/g)], forks26 = [...sec26.slice(sec26.indexOf('id="mPastPick"'), sec26.indexOf('mPastDecLbl')).matchAll(/data-k="(\d+)" data-n="(\d+)" aria-pressed="false" data-en="([^"]+)" data-zh="([^"]+)"/g)], circ26 = [...sec26.slice(sec26.indexOf('id="mPastDec"'), sec26.indexOf('mPastSay')).matchAll(/data-i="(\d+)" aria-pressed="false">([^<]+)</g)];
    ok(copies26.map((x) => x[1] + '.' + x[2]).join() === M.COPY_LIST.map(M.copyKey).join() && forks26.map((x) => x[1] + '.' + x[2]).join() === M.FORK_LIST.map(M.copyKey).join() && circ26.length === 7 && circ26.every((x) => x[2] === M.REACH_LIST[+x[1]] + '×') && circ26.some((x) => +x[1] > 9), 'rung 26 offers exactly mandel.js\'s copies, forks and rung 24\'s circles, past the edge too');
    ok(/Past it, does it still hold within 5%\?/.test(html) && /過咗邊，仲喺 5% 以內嗎？/.test(html) && /whole:\['Still holds, all the way to the whole copy','照樣啱，一直去到成個複製品'\]/.test(html) && /most:\['Holds most of the way, leaves at half the copy or further out'/.test(html) && /soon:\['Leaves soon past the edge \(before half the copy\)'/.test(html), 'rung 26 asks first (the solved equation\'s miss up to the edge given, past it guessed), EN + 繁中');
    const tab26 = html.slice(html.indexOf('function pastTable'), html.indexOf('function pasts('));
    ok(/class="sk"><i><\/i>/.test(tab26) && !/Loading|Working out|計緊/.test(tab26), 'rung 26\'s table shows skeleton cells (no text placeholder) while rows are worked out');
    ok(/Was the edge real, and what does the solved equation miss\?/.test(html) && /條邊係咪真㗎？/.test(html) && /the miss is 6\.4–8\.3°, the dropped terms 13\.6–31\.7°/.test(html) && /誤差 6\.4–8\.3°，掉咗嗰幾項 13\.6–31\.7°/.test(html), 'rung 26 Why (the 1/4 forks\' miss is the equation\'s own truncation) is EN + 繁中');
    ok(/height:auto" role="img"/.test(html.slice(html.indexOf('function pastPlot'), html.indexOf('var pastRows'))) && /past the edge: now read/.test(html), 'rung 26 plot: height from the width, never stretched; the edge band now read');
    // STATUS's and Why's numbers hold.
    const all26 = M.COPY_LIST.flatMap((c) => M.FORK_LIST.map((f) => M.wigglePast(c, f))), V37 = all26[1], by = (n) => all26.filter((V) => V.f.n === n);
    const rg = (xs, d) => Math.min(...xs).toFixed(d) + '–' + Math.max(...xs).toFixed(d), pc = (x) => (x * 100).toFixed(1), dg = (a) => a * 180 / Math.PI, l4 = by(4).filter((V) => !V.solved.toEdge);
    const nums = [pc(V37.worstBefore), String(V37.lastSize), pc(V37.worst), String(V37.solved.toEdge), rg(by(2).map((V) => V.worst * 100), 1), rg(by(3).map((V) => V.worst * 100), 1), rg(l4.map((V) => V.solved.reach), 2), by(4).filter((V) => V.solved.toEdge).map((V) => V.c.k + '/' + V.c.n).join(), rg(by(4).map((V) => V.worst * 100), 1),
      rg(by(4).flatMap((V) => V.circles.slice(10).map((C) => dg(C.mgap))), 0), rg(by(4).flatMap((V) => V.circles.slice(10).map((C) => dg(C.cutGap))), 0), rg(by(4).map((V) => dg(V.leave.cut)), 1), rg(by(4).map((V) => dg(V.leave.drop)), 1), rg(by(4).map((V) => V.reach.third.reach), 2)];
    ok(nums.join() === '0.7,0.3,2.5,true,2.4–3.0,1.3–2.8,0.60–0.79,1/9,5.0–7.5,106–168,92–101,6.4–8.3,13.6–31.7,0.11–0.11', 'STATUS\'s and Why\'s rung 26 numbers hold: ' + nums.join(', '));
    ok(st && /Past the edge \(rung 26\)/.test(st[1]) && /within 0\.7% up to the edge at 0\.3 of the copy and, read past it, within 2\.5% out to the whole copy/.test(st[1]) && /worst 2\.4–3\.0%/.test(st[1]) && /worst 1\.3–2\.8%/.test(st[1]) && /0\.60–0\.79 of the copy \(1\/9 · 8\/63's holds, at 5\.0%\)/.test(st[1]) && /106–168°/.test(st[1]) && /92–101°/.test(st[1]) &&
      /過咗邊（第 26 級）/.test(st[2]) && /0\.60–0\.79/.test(st[2]) && /2\.4–3\.0%/.test(st[2]) && /13\.6–31\.7°/.test(st[2]), 'STATUS (EN + 繁中) names the shipped rung 26 (Past the edge) and its numbers');
  }
  // Rung 25: the third order.
  {
    ok(html.indexOf('id="mRung25Btn"') > html.indexOf('id="mRung24Btn"') && html.indexOf('id="mRung25Btn"') < html.indexOf('id="mRung1"'), 'rung 25 pill sits after rung 24 in the ladder\'s pill row');
    ok(/data-en="25 · The third order" data-zh="25 · 三階"/.test(html), 'rung 25 pill is EN + 繁中');
    ok(/ex\.setLadder\(25\)/.test(html) && /ex\.thirdGuess\(/.test(html) && /L\.wthird\b/.test(html) && /if\(d===25\)\{thirds\(L\)/.test(html) && /mR25\.hidden=d!==25/.test(html) && /M\.wiggleThird\(/.test(html) && /mthcp\[ck25\]\.addEventListener\('click',function\(\)\{ex\.reachCopyPick\(/.test(html) && /mthp\[fk25\]\.addEventListener\('click',function\(\)\{ex\.reachForkPick\(/.test(html) && /mthd\[dd25\]\.addEventListener\('click',function\(\)\{ex\.reachFly\(/.test(html), 'rung 25 pill, the copy, fork and circle pills (rung 24\'s actions), the guess and the table are wired to mandel.js');
    ok(/<div class="rung" id="mRung25" hidden>/.test(html) && /id="mThirdG" hidden/.test(html) && /<div id="mThirdPlot" hidden>/.test(html) && /id="mThirdReveal" aria-live="polite" data-en="" data-zh="" hidden/.test(html) && /<div id="mThirdAll" hidden>/.test(html), 'rung 25 starts hidden; its guesses, plot, reveal and table hidden until it opens');
    const r25 = html.indexOf('id="mRung25"'), sec25 = (id) => html.slice(html.indexOf(`id="${id}"`), html.indexOf('</div>', html.indexOf(`id="${id}"`)));
    ok(r25 > html.indexOf('id="mRung24"') && r25 < html.indexOf('id="juliaNote"') && ['mThirdCopyPick', 'mThirdPick', 'mThirdDec', 'mThirdG'].every((id) => html.indexOf(`id="${id}"`) > r25 && /class="rtools"/.test(html.slice(html.lastIndexOf('<div', html.indexOf(`id="${id}"`)), html.indexOf(`id="${id}"`) + 40))), 'rung 25 sits inside the explorer ladder, after rung 24; its pills are 44px rtools');
    const copies25 = [...sec25('mThirdCopyPick').matchAll(/class="fly" data-k="(\d+)" data-n="(\d+)"[^>]*>([^<]+)</g)], forks25 = [...sec25('mThirdPick').matchAll(/class="fly" data-k="(\d+)" data-n="(\d+)"[^>]*data-en="([^"]+)" data-zh="([^"]+)"/g)], circ25 = [...sec25('mThirdDec').matchAll(/class="fly" data-i="(\d+)"[^>]*>([^<]+)</g)];
    ok(copies25.map((x) => x[1] + '.' + x[2]).join() === M.COPY_LIST.map(M.copyKey).join() && forks25.map((x) => x[1] + '.' + x[2]).join() === M.FORK_LIST.map(M.copyKey).join() && forks25.every((x) => x[3] === `${x[1]}/${x[2]} bulb` && x[4] === `${x[1]}/${x[2]} 泡泡`) && circ25.length === 7 && circ25.every((x) => x[2] === M.REACH_LIST[+x[1]] + '×'), 'rung 25 offers exactly mandel.js\'s copies, forks (EN + 繁中) and rung 24\'s circles');
    ok(/where does the third order leave 5%, against the second\?/.test(html) && /三階喺邊度走出 5%，同二階比？/.test(html) && /nearer:\['Nearer in \(under 0\.8× as far\)','近啲（少過 0\.8 倍咁遠）'\]/.test(html) && /same:\['About the same place \(0\.8–1\.25×\)','差唔多同一個地方（0\.8–1\.25 倍）'\]/.test(html) && /further:\['Further out \(1\.25× or more\)','再遠啲（1\.25 倍或以上）'\]/.test(html), 'rung 25 asks first (the second order\'s reach given, the third order\'s guessed), EN + 繁中');
    const tab25 = html.slice(html.indexOf('function thirdTable'), html.indexOf('function thirds('));
    ok(/class="sk"><i><\/i>/.test(tab25) && !/Loading|Working out|計緊/.test(tab25), 'rung 25\'s table shows skeleton cells (no text placeholder) while rows are worked out');
    ok(/Why does the third order help the 1\/2 forks and not the 1\/3 forks\?/.test(html) && /點解三階幫到 1\/2 分叉，幫唔到 1\/3 分叉？/.test(html) && /\|\(D − a₂\)λη\| is 0\.35–0\.40: the wall/.test(html) && /0\.35–0\.40：就係呢道牆/.test(html), 'rung 25 Why (the wall is Lambert W\'s radius, 1/e) is EN + 繁中');
    ok(/height:auto" role="img"/.test(html.slice(html.indexOf('function thirdPlot'), html.indexOf('var thirdRows'))), 'rung 25 plot: height from the width, never stretched');
    // STATUS's and Why's numbers hold.
    const all25 = M.COPY_LIST.flatMap((c) => M.FORK_LIST.map((f) => M.wiggleThird(c, f))), T37 = all25[1], by = (n) => all25.filter((T) => T.f.n === n);
    const rg = (xs, d) => Math.min(...xs).toFixed(d) + '–' + Math.max(...xs).toFixed(d), pc = (x) => (x * 100).toFixed(1);
    const nums = [T37.third.reach.toFixed(2), T37.second.reach.toFixed(2), rg(by(2).map((T) => T.third.reach), 2), rg(by(2).map((T) => T.second.reach), 2), rg(by(2).map((T) => T.first.reach), 2), rg(by(3).map((T) => T.third.reach), 2), rg(by(3).map((T) => T.second.reach), 2),
      String(by(4).every((T) => T.third.toEdge)), Math.max(...all25.map((T) => T.atReach.f3)).toFixed(4), Math.max(...all25.map((T) => T.atReach.e2)).toFixed(3), rg(by(2).concat(by(3)).map((T) => T.wall.third), 2), rg(by(3).map((T) => T.wall.second), 2), rg(by(2).map((T) => T.wall.second), 2), rg(by(4).map((T) => T.duAt(0.1)), 2),
      pc(Math.max(...by(2).map((T) => T.worst))), pc(Math.max(...by(3).concat(by(4)).map((T) => T.worst))), rg(all25.map((T) => T.dReach), 2)];
    ok(nums.join() === '0.18,0.18,0.42–0.53,0.24–0.29,0.36–0.50,0.16–0.18,0.18–0.20,true,0.0004,0.004,0.35–0.40,0.38–0.39,0.23–0.24,0.40–0.43,3.0,1.4,0.10–0.12', 'STATUS\'s and Why\'s rung 25 numbers hold: ' + nums.join(', '));
    ok(st && /Also: The third order/.test(st[1]) && /leaves 5% at 0\.18 of the copy, where the second order left too/.test(st[1]) && /it leaves at 0\.42–0\.53, the second order at 0\.24–0\.29, the first at 0\.36–0\.50/.test(st[1]) && /0\.16–0\.18 against 0\.18–0\.20/.test(st[1]) && /\|\(D − a₂\)λη\| = 0\.35–0\.40/.test(st[1]) && /within 3\.1% out to the whole copy/.test(st[1]) && /0\.10–0\.12/.test(st[1]) &&
      /仲有：三階/.test(st[2]) && /0\.42–0\.53/.test(st[2]) && /0\.16–0\.18 對 0\.18–0\.20/.test(st[2]) && /0\.35–0\.40/.test(st[2]) && !/New: The third order/.test(st[1]) && !/新：三階/.test(st[2]), 'STATUS (EN + 繁中) names the shipped rung 25 (The third order) and its numbers, no longer as new');
  }
  // Rung 24: the series' reach.
  {
    ok(html.indexOf('id="mRung24Btn"') > html.indexOf('id="mRung23Btn"') && html.indexOf('id="mRung24Btn"') < html.indexOf('id="mRung1"'), 'rung 24 pill sits after rung 23 in the ladder\'s pill row');
    ok(/data-en="24 · The series' reach" data-zh="24 · 級數去到幾遠"/.test(html), 'rung 24 pill is EN + 繁中');
    ok(/ex\.setLadder\(24\)/.test(html) && /ex\.reachCopyPick\(/.test(html) && /ex\.reachForkPick\(/.test(html) && /ex\.reachFly\(/.test(html) && /ex\.reachGuess\(/.test(html) && /L\.wreach\b/.test(html) && /if\(d===24\)\{reaches\(L\)/.test(html) && /mR24\.hidden=d!==24/.test(html) && /M\.wiggleReach\(/.test(html), 'rung 24 pill, the copy, fork and circle pills, the guess and the table are wired to mandel.js');
    ok(/<div class="rung" id="mRung24" hidden>/.test(html) && /id="mReachG" hidden/.test(html) && /<div id="mReachPlot" hidden>/.test(html) && /id="mReachReveal" aria-live="polite" data-en="" data-zh="" hidden/.test(html) && /<div id="mReachAll" hidden>/.test(html), 'rung 24 starts hidden; its guesses, plot, reveal and table hidden until it opens');
    const r24 = html.indexOf('id="mRung24"'), sec24 = (id) => html.slice(html.indexOf(`id="${id}"`), html.indexOf('</div>', html.indexOf(`id="${id}"`)));
    ok(r24 > html.indexOf('id="mRung23"') && r24 < html.indexOf('id="juliaNote"') && ['mReachCopyPick', 'mReachPick', 'mReachDec', 'mReachG'].every((id) => html.indexOf(`id="${id}"`) > r24 && /class="rtools"/.test(html.slice(html.lastIndexOf('<div', html.indexOf(`id="${id}"`)), html.indexOf(`id="${id}"`) + 40))), 'rung 24 sits inside the explorer ladder, after rung 23; its pills are 44px rtools');
    const copies24 = [...sec24('mReachCopyPick').matchAll(/class="fly" data-k="(\d+)" data-n="(\d+)"[^>]*>([^<]+)</g)], forks24 = [...sec24('mReachPick').matchAll(/class="fly" data-k="(\d+)" data-n="(\d+)"[^>]*data-en="([^"]+)" data-zh="([^"]+)"/g)], circ24 = [...sec24('mReachDec').matchAll(/class="fly" data-i="(\d+)"[^>]*>([^<]+)</g)];
    ok(copies24.map((x) => x[1] + '.' + x[2]).join() === M.COPY_LIST.map(M.copyKey).join() && forks24.map((x) => x[1] + '.' + x[2]).join() === M.FORK_LIST.map(M.copyKey).join() && forks24.every((x) => x[3] === `${x[1]}/${x[2]} bulb` && x[4] === `${x[1]}/${x[2]} 泡泡`) && circ24.length === 7 && circ24.every((x) => x[2] === M.REACH_LIST[+x[1]] + '×') && circ24.some((x) => +x[1] === M.REACH_START), 'rung 24 offers exactly mandel.js\'s copies, forks (EN + 繁中) and circles (labels = REACH_LIST, 0.1 among them)');
    ok(/how much further does it hold within 5%\?/.test(html) && /佢仲可以喺 5% 以內去到幾遠？/.test(html) && /barely:\['Barely further \(under 1\.5×\)','差唔多冇得再遠（少過 1\.5 倍）'\]/.test(html) && /two:\['About 2× further \(1\.5–3×\)','遠大約 2 倍（1\.5–3 倍）'\]/.test(html) && /more:\['3× further or more','遠 3 倍或以上'\]/.test(html) && /edge:\['All the way to the edge','一直去到邊'\]/.test(html), 'rung 24 asks first (the 0.1 circle given, how much further guessed), EN + 繁中');
    const tab24 = html.slice(html.indexOf('function reachTable'), html.indexOf('function reaches('));
    ok(/class="sk"><i><\/i>/.test(tab24) && !/Loading|Working out|計緊/.test(tab24), 'rung 24\'s table shows skeleton cells (no text placeholder) while rows are worked out');
    ok(/Where does each order run out, and why there\?/.test(html) && /每個階喺邊度唔夠，點解喺嗰度？/.test(html) && /0\.09–0\.12 on all 12/.test(html) && /12 個全部 0\.09–0\.12/.test(html), 'rung 24 Why (where each order runs out; how the reach scales) is EN + 繁中');
    ok(/height:auto" role="img"/.test(html.slice(html.indexOf('function reachPlot'), html.indexOf('var reachRows'))), 'rung 24 plot: height from the width, never stretched');
    // STATUS's and Why's numbers hold.
    const all24 = M.COPY_LIST.flatMap((c) => M.FORK_LIST.map((f) => M.wiggleReach(c, f))), X37 = all24[1], dg = (a) => (a * 180 / Math.PI).toFixed(2), by = (n) => all24.filter((X) => X.f.n === n);
    const rg = (xs, d) => Math.min(...xs).toFixed(d) + '–' + Math.max(...xs).toFixed(d), mean = (xs) => xs.reduce((a, b) => a + b, 0) / xs.length, c15 = X37.circles[7], c20 = X37.circles[8];
    const nums = [X37.second.reach.toFixed(2), dg(c15.mgap), dg(c15.second), dg(c20.mgap), dg(c20.second), c20.r2.toFixed(2), X37.first.reach.toFixed(3), rg(by(3).map((X) => X.second.reach), 2), rg(by(2).map((X) => X.second.reach), 2), rg(by(2).map((X) => X.first.reach), 2), rg(by(3).map((X) => X.first.reach), 3), rg(by(4).map((X) => X.first.reach), 3), rg(all24.map((X) => X.dReach), 2),
      (mean(by(3).map((X) => X.dCopy)) / mean(by(2).map((X) => X.dCopy))).toFixed(1), (mean(by(2).map((X) => X.second.reach)) / mean(by(3).map((X) => X.second.reach))).toFixed(1), String(by(4).every((X) => X.second.toEdge && X.lastSize === 0.1 && X.edgeSize === 0.15)), all24[0].circles[9].r1.toFixed(2), all24[0].circles[9].r2.toFixed(2)];
    ok(nums.join() === '0.18,28.15,29.08,32.04,34.00,0.94,0.018,0.18–0.20,0.24–0.29,0.36–0.50,0.016–0.021,0.013–0.024,0.09–0.12,1.8,1.4,true,0.97,0.93', 'STATUS\'s and Why\'s rung 24 numbers hold: ' + nums.join(', '));
    ok(st && /Also: The series' reach/.test(st[1]) && /out to 0\.18 of the copy \(0\.15: measured 28\.15°, second order 29\.08°; 0\.2: 32\.04° against 34\.00°, 0\.94\), the first order only to 0\.018/.test(st[1]) && /0\.18–0\.20 of the copy on the 1\/3 forks and 0\.24–0\.29 on the 1\/2 forks/.test(st[1]) && /to 0\.36–0\.50/.test(st[1]) && /\|D\| · ε at the reach stays at 0\.09–0\.12/.test(st[1]) &&
      /仲有：級數去到幾遠/.test(st[2]) && /去到複製品 0\.18/.test(st[2]) && /0\.09–0\.12/.test(st[2]) && !/New: The series' reach/.test(st[1]) && !/新：級數去到幾遠/.test(st[2]), 'STATUS (EN + 繁中) names the shipped rung 24 (The series\' reach) and its numbers, no longer as new');
  }
  // Rung 23: the wiggle's second order.
  {
    ok(html.indexOf('id="mRung23Btn"') > html.indexOf('id="mRung22Btn"') && html.indexOf('id="mRung23Btn"') < html.indexOf('id="mRung1"'), 'rung 23 pill sits after rung 22 in the ladder\'s pill row');
    ok(/data-en="23 · The wiggle's second order" data-zh="23 · 擺動嘅二階"/.test(html), 'rung 23 pill is EN + 繁中');
    ok(/ex\.setLadder\(23\)/.test(html) && /ex\.secondCopyPick\(/.test(html) && /ex\.secondForkPick\(/.test(html) && /ex\.secondFly\(/.test(html) && /ex\.secondGuess\(/.test(html) && /L\.wsecond\b/.test(html) && /if\(d===23\)\{seconds\(L\)/.test(html) && /mR23\.hidden=d!==23/.test(html) && /M\.wiggleSecond\(/.test(html), 'rung 23 pill, the copy, fork and circle pills, the guess and the table are wired to mandel.js');
    ok(/<div class="rung" id="mRung23" hidden>/.test(html) && /id="mSecondG" hidden/.test(html) && /<div id="mSecondPlot" hidden>/.test(html) && /id="mSecondReveal" aria-live="polite" data-en="" data-zh="" hidden/.test(html) && /<div id="mSecondAll" hidden>/.test(html), 'rung 23 starts hidden; its guesses, plot, reveal and table hidden until it opens');
    const r23 = html.indexOf('id="mRung23"'), sec23 = (id) => html.slice(html.indexOf(`id="${id}"`), html.indexOf('</div>', html.indexOf(`id="${id}"`)));
    ok(r23 > html.indexOf('id="mRung22"') && r23 < html.indexOf('id="juliaNote"') && ['mSecondCopyPick', 'mSecondPick', 'mSecondDec', 'mSecondG'].every((id) => html.indexOf(`id="${id}"`) > r23 && /class="rtools"/.test(html.slice(html.lastIndexOf('<div', html.indexOf(`id="${id}"`)), html.indexOf(`id="${id}"`) + 40))), 'rung 23 sits inside the explorer ladder, after rung 22; its pills are 44px rtools');
    const copies23 = [...sec23('mSecondCopyPick').matchAll(/class="fly" data-k="(\d+)" data-n="(\d+)"[^>]*>([^<]+)</g)], forks23 = [...sec23('mSecondPick').matchAll(/class="fly" data-k="(\d+)" data-n="(\d+)"[^>]*data-en="([^"]+)" data-zh="([^"]+)"/g)], decs23 = [...sec23('mSecondDec').matchAll(/class="fly" data-d="(\d)"[^>]*>([^<]+)</g)];
    ok(copies23.map((x) => x[1] + '.' + x[2]).join() === M.COPY_LIST.map(M.copyKey).join() && forks23.map((x) => x[1] + '.' + x[2]).join() === M.FORK_LIST.map(M.copyKey).join() && forks23.every((x) => x[3] === `${x[1]}/${x[2]} bulb` && x[4] === `${x[1]}/${x[2]} 泡泡`) && decs23.map((x) => x[2]).join() === 'r,r/10,r/100,r/10³,r/10⁴', 'rung 23 offers exactly mandel.js\'s copies, forks (EN + 繁中) and five circles');
    ok(/With the ε² terms, measured \/ predicted…/.test(html) && /加埋 ε² 嗰幾項，量到 \/ 預計…/.test(html) && /barely:\['Barely moves it','差唔多唔郁'\]/.test(html) && /part:\['Closer, but still off','近咗，但仲差啲'\]/.test(html) && /close:\['Closes the gap \(within 5%\)','追返（5% 以內）'\]/.test(html) && /over:\['Overshoots','超過咗'\]/.test(html), 'rung 23 asks first (the first order\'s miss given, what ε² does guessed), EN + 繁中');
    const tab23 = html.slice(html.indexOf('function secondTable'), html.indexOf('function seconds('));
    ok(/class="sk"><i><\/i>/.test(tab23) && !/Loading|Working out|計緊/.test(tab23), 'rung 23\'s table shows skeleton cells (no text placeholder) while rows are worked out');
    ok(/Why does the cross term do it, and not D's own drift\?/.test(html) && /點解做到嘅係交叉項，唔係 D 自己嘅偏差？/.test(html) && /1\.30–1\.34 to 1\.03–1\.05/.test(html) && /1\.30–1\.34 變 1\.03–1\.05/.test(html), 'rung 23 Why (the cross term, not the drift) is EN + 繁中');
    ok(/height:auto" role="img"/.test(html.slice(html.indexOf('function secondPlot'), html.indexOf('var secondRows'))), 'rung 23 plot: height from the width, never stretched');
    const S37 = M.wiggleSecond({ k: 3, n: 7 }, { k: 1, n: 3 }), C0 = S37.circles[0], dg = (a) => (a * 180 / Math.PI).toFixed(2), all23 = M.COPY_LIST.flatMap((c) => M.FORK_LIST.map((f) => M.wiggleSecond(c, f)));
    const rng = (xs) => Math.min(...xs).toFixed(2) + '–' + Math.max(...xs).toFixed(2), q4 = all23.filter((S) => S.f.n === 4);
    const nums = [dg(C0.mgap), dg(C0.gaps.first), S37.firstBig.toFixed(2), dg(C0.pgap), S37.big.toFixed(2), rng(all23.map((S) => S.firstBig)), rng(all23.map((S) => S.big)), rng(q4.map((S) => S.firstBig)), rng(q4.map((S) => S.big)), rng(all23.flatMap((S) => S.circles.map((C) => C.ratio)))];
    ok(nums.join() === '20.13,17.36,1.16,20.39,0.99,0.99–1.34,0.98–1.05,1.30–1.34,1.03–1.05,0.98–1.05', 'STATUS\'s rung 23 numbers hold: ' + nums.join(', '));
    ok(st && /Also: The wiggle's second order/.test(st[1]) && /measured 20\.13°, first order 17\.36° \(measured \/ predicted 1\.16\), second order 20\.39° \(0\.99\)/.test(st[1]) && /0\.99–1\.34 becomes 0\.98–1\.05 \(the 1\/4 forks 1\.30–1\.34 → 1\.03–1\.05\)/.test(st[1]) && /on all five circles 0\.98–1\.05/.test(st[1]) &&
      /仲有：擺動嘅二階/.test(st[2]) && /二階 20\.39°（0\.99）/.test(st[2]) && /0\.99–1\.34 變成 0\.98–1\.05/.test(st[2]) && !/下一步：擺動嘅二階/.test(st[2]) && !/Next: the wiggle's second order/.test(st[1]), 'STATUS (EN + 繁中) names the shipped rung 23 (The wiggle\'s second order) and its numbers, not as next or new');
  }
  // Rung 22: the wiggle's start.
  {
    ok(html.indexOf('id="mRung22Btn"') > html.indexOf('id="mRung21Btn"') && html.indexOf('id="mRung22Btn"') < html.indexOf('id="mRung1"'), 'rung 22 pill sits after rung 21 in the ladder\'s pill row');
    ok(/data-en="22 · The wiggle's start" data-zh="22 · 擺動嘅起點"/.test(html), 'rung 22 pill is EN + 繁中');
    ok(/ex\.setLadder\(22\)/.test(html) && /ex\.startCopyPick\(/.test(html) && /ex\.startForkPick\(/.test(html) && /ex\.startFly\(/.test(html) && /ex\.startGuess\(/.test(html) && /L\.wstart\b/.test(html) && /if\(d===22\)\{starts\(L\)/.test(html) && /mR22\.hidden=d!==22/.test(html) && /M\.wiggleStart\(/.test(html), 'rung 22 pill, the copy, fork and circle pills, the guess and the table are wired to mandel.js');
    ok(/<div class="rung" id="mRung22" hidden>/.test(html) && /id="mStartG" hidden/.test(html) && /<div id="mStartPlot" hidden>/.test(html) && /id="mStartReveal" aria-live="polite" data-en="" data-zh="" hidden/.test(html) && /<div id="mStartAll" hidden>/.test(html), 'rung 22 starts hidden; its guesses, plot, reveal and table hidden until it opens');
    const r22 = html.indexOf('id="mRung22"'), sec22 = (id) => html.slice(html.indexOf(`id="${id}"`), html.indexOf('</div>', html.indexOf(`id="${id}"`)));
    ok(r22 > html.indexOf('id="mRung21"') && r22 < html.indexOf('id="juliaNote"') && ['mStartCopyPick', 'mStartPick', 'mStartDec', 'mStartG'].every((id) => html.indexOf(`id="${id}"`) > r22 && /class="rtools"/.test(html.slice(html.lastIndexOf('<div', html.indexOf(`id="${id}"`)), html.indexOf(`id="${id}"`) + 40))), 'rung 22 sits inside the explorer ladder, after rung 21; its pills are 44px rtools');
    const copies22 = [...sec22('mStartCopyPick').matchAll(/class="fly" data-k="(\d+)" data-n="(\d+)"[^>]*>([^<]+)</g)], forks22 = [...sec22('mStartPick').matchAll(/class="fly" data-k="(\d+)" data-n="(\d+)"[^>]*data-en="([^"]+)" data-zh="([^"]+)"/g)], decs22 = [...sec22('mStartDec').matchAll(/class="fly" data-d="(\d)"[^>]*>([^<]+)</g)];
    ok(copies22.map((x) => x[1] + '.' + x[2]).join() === M.COPY_LIST.map(M.copyKey).join() && forks22.map((x) => x[1] + '.' + x[2]).join() === M.FORK_LIST.map(M.copyKey).join() && forks22.every((x) => x[3] === `${x[1]}/${x[2]} bulb` && x[4] === `${x[1]}/${x[2]} 泡泡`) && decs22.map((x) => x[2]).join() === 'r,r/10,r/100,r/10³,r/10⁴', 'rung 22 offers exactly mandel.js\'s copies, forks (EN + 繁中) and five circles');
    ok(/The Mandelbrot set\\'s gap on the same circle is…/.test(html) && /Mandelbrot 集合喺同一個圈嘅差係…/.test(html) && /few:\['A few times bigger \(2–5×\)','大幾倍（2–5 倍）'\]/.test(html) && /less:\['Smaller','細啲'\]/.test(html) && /ten:\['Ten times bigger or more','大十倍或以上'\]/.test(html), 'rung 22 asks first (the Julia gap given, the Mandelbrot gap guessed), EN + 繁中');
    const tab22 = html.slice(html.indexOf('function startTable'), html.indexOf('function starts('));
    ok(/class="sk"><i><\/i>/.test(tab22) && !/Loading|Working out|計緊/.test(tab22), 'rung 22\'s table shows skeleton cells (no text placeholder) while rows are worked out');
    ok(/Why does the biggest circle miss\?/.test(html) && /點解最大嗰個圈差咗？/.test(html), 'rung 22 Why (the first order runs out on the biggest circle) is EN + 繁中');
    ok(/height:auto" role="img"/.test(html.slice(html.indexOf('function startPlot'), html.indexOf('var startRows'))), 'rung 22 plot: height from the width, never stretched');
  }
  // Rung 21: the wiggle's log.
  ok(html.indexOf('id="mRung21Btn"') > html.indexOf('id="mRung20Btn"') && html.indexOf('id="mRung21Btn"') < html.indexOf('id="mRung1"'), 'rung 21 pill sits after rung 20 in the ladder\'s pill row');
  ok(/data-en="21 · The wiggle's log" data-zh="21 · 擺動嘅 log"/.test(html), 'rung 21 pill is EN + 繁中');
  ok(/ex\.setLadder\(21\)/.test(html) && /ex\.logCopyPick\(/.test(html) && /ex\.logForkPick\(/.test(html) && /ex\.logFly\(/.test(html) && /ex\.logGuess\(/.test(html) && /L\.wlog\b/.test(html) && /if\(d===21\)\{logs\(L\)/.test(html) && /mR21\.hidden=d!==21/.test(html) && /M\.wiggleLog\(/.test(html), 'rung 21 pill, the copy, fork and circle pills, the guess and the table are wired to mandel.js');
  ok(/<div class="rung" id="mRung21" hidden>/.test(html) && /id="mLogG" hidden/.test(html) && /<div id="mLogPlot" hidden>/.test(html) && /id="mLogReveal" aria-live="polite" data-en="" data-zh="" hidden/.test(html) && /<div id="mLogAll" hidden>/.test(html), 'rung 21 starts hidden; its guesses, plot, reveal and table hidden until it opens');
  const r21 = html.indexOf('id="mRung21"'), sec21 = (id) => html.slice(html.indexOf(`id="${id}"`), html.indexOf('</div>', html.indexOf(`id="${id}"`)));
  ok(r21 > r20 && r21 < html.indexOf('id="juliaNote"') && ['mLogCopyPick', 'mLogPick', 'mLogDec', 'mLogG'].every((id) => html.indexOf(`id="${id}"`) > r21 && /class="rtools"/.test(html.slice(html.lastIndexOf('<div', html.indexOf(`id="${id}"`)), html.indexOf(`id="${id}"`) + 40))), 'rung 21 sits inside the explorer ladder, after rung 20; its pills are 44px rtools');
  const copies21 = [...sec21('mLogCopyPick').matchAll(/class="fly" data-k="(\d+)" data-n="(\d+)"[^>]*>([^<]+)</g)], forks21 = [...sec21('mLogPick').matchAll(/class="fly" data-k="(\d+)" data-n="(\d+)"[^>]*data-en="([^"]+)" data-zh="([^"]+)"/g)], decs21 = [...sec21('mLogDec').matchAll(/class="fly" data-d="(\d)"[^>]*>([^<]+)</g)];
  ok(copies21.map((x) => x[1] + '.' + x[2]).join() === M.COPY_LIST.map(M.copyKey).join() && forks21.map((x) => x[1] + '.' + x[2]).join() === M.FORK_LIST.map(M.copyKey).join() && forks21.every((x) => x[3] === `${x[1]}/${x[2]} bulb` && x[4] === `${x[1]}/${x[2]} 泡泡`) && decs21.map((x) => x[2]).join() === 'r,r/10,r/100,r/10³,r/10⁴', 'rung 21 offers exactly mandel.js\'s copies, forks (EN + 繁中) and five circles');
  ok(/Whose gap \/ r climbs fastest per decade\?/.test(html) && /邊個嘅差 \/ r 每個十倍升得最快？/.test(html) && /\['All the same','全部一樣'\]/.test(html), 'rung 21 asks whose gap / r climbs fastest first, EN + 繁中');
  ok(/class="sk"><i><\/i>/.test(html) && /\.ltab td\.sk i\{[^}]*animation:shim/.test(html) && /prefers-reduced-motion:reduce\)\{\.ltab td\.sk i\{animation:none\}/.test(html) && !/Loading…/.test(html.slice(r21, html.indexOf('</div>', html.indexOf('id="mLogAll"')))), 'rung 21\'s table shows skeleton cells (not text) while rows are worked out; no shimmer under reduced motion');
  ok(/Why does the bracket matter\?/.test(html) && /點解要個括號？/.test(html) && /1\.1× to 1\.8×/.test(html) && /1\.1 至 1\.8 倍/.test(html), 'rung 21 Why (the right two cuts) is EN + 繁中');
  const L37 = M.wiggleLog({ k: 3, n: 7 }, { k: 1, n: 3 }), all21 = M.COPY_LIST.flatMap((c) => M.FORK_LIST.map((f) => M.wiggleLog(c, f))), rs21 = all21.map((q) => q.ratio), sk21 = all21.map((q) => q.measured / (q.drift * Math.LN10 / Math.log(q.size)));
  ok(L37.drift.toFixed(1) === '41.0' && L37.loops.toFixed(1) === '8.1' && L37.predicted.toFixed(3) === '0.689' && L37.climb.toFixed(3) === '0.661' && L37.ratio.toFixed(2) === '0.96' && Math.min(...rs21).toFixed(2) === '0.86' && Math.max(...rs21).toFixed(2) === '1.14' && Math.min(...sk21).toFixed(1) === '1.1' && Math.max(...sk21).toFixed(1) === '1.8', 'STATUS\'s numbers hold: 3/7 · 4/7\'s 1/3 fork |ρ′/ρ| 41.0, 8.1 trips, predicted 0.689, measured 0.661, ratio 0.96; all 12: 0.86–1.14; bare sketch 1.1–1.8×');
  ok(st && /Also: The wiggle's log/.test(st[1]) && /Also: How fast the wiggle dies/.test(st[1]) && /predicted 0\.689 per decade, measured 0\.661 \(measured \/ predicted 0\.96\)/.test(st[1]) && /0\.86–1\.14, within 15%/.test(st[1]) && /undershoots by 1\.1–1\.8×/.test(st[1]) && !/Next: the wiggle's log/.test(st[1]) &&
    /仲有：擺動嘅 log/.test(st[2]) && /預計每個十倍升 0\.689，量到 0\.661/.test(st[2]) && /0\.86–1\.14/.test(st[2]) && !/下一步：擺動嘅 log/.test(st[2]), 'STATUS (EN + 繁中) names the shipped rung 21 (The wiggle\'s log) and its numbers, not as next');
  ok(st && /Also: The wiggle's start/.test(st[1]) && /the Julia gap is 9\.56°, the Mandelbrot gap 20\.13° \(2\.10×\), predicted 17\.36° \(measured \/ predicted 1\.16\)/.test(st[1]) && /0\.94–1\.04, within 7%/.test(st[1]) && /0\.99–1\.34/.test(st[1]) && !/Next: the wiggle's start/.test(st[1]) &&
    /仲有：擺動嘅起點/.test(st[2]) && /Julia 嘅差 9\.56°，Mandelbrot 嘅差 20\.13°/.test(st[2]) && /0\.94–1\.04/.test(st[2]) && /0\.99–1\.34/.test(st[2]) && !/下一步：擺動嘅起點/.test(st[2]), 'STATUS (EN + 繁中) names the shipped rung 22 (The wiggle\'s start) and its numbers, not as next');
  {
    const G37 = M.wiggleStart({ k: 3, n: 7 }, { k: 1, n: 3 }), C0 = G37.circles[0], dg = (a) => (a * 180 / Math.PI).toFixed(2), all22 = M.COPY_LIST.flatMap((c) => M.FORK_LIST.map((f) => M.wiggleStart(c, f)));
    const rlo = Math.min(...all22.map((G) => G.rest[0])), rhi = Math.max(...all22.map((G) => G.rest[1])), flo = Math.min(...all22.map((G) => G.first)), fhi = Math.max(...all22.map((G) => G.first));
    ok(dg(C0.jgap) === '9.56' && dg(C0.mgap) === '20.13' && dg(C0.pgap) === '17.36' && G37.against.toFixed(2) === '2.10' && G37.first.toFixed(2) === '1.16' && dg(G37.circles[1].mgap) === '3.38' && dg(G37.circles[1].pgap) === '3.28' && rlo.toFixed(2) === '0.94' && rhi.toFixed(2) === '1.04' && flo.toFixed(2) === '0.99' && fhi.toFixed(2) === '1.34', `STATUS's rung 22 numbers hold: Julia ${dg(C0.jgap)}°, Mandelbrot ${dg(C0.mgap)}°, predicted ${dg(C0.pgap)}°; ${rlo.toFixed(2)}–${rhi.toFixed(2)}, biggest ${flo.toFixed(2)}–${fhi.toFixed(2)}`);
    ok(/1\.14–1\.18×/.test(html) && /1\.30–1\.34×/.test(html) && /\(0\.99–1\.01\)/.test(html) && [1, 2].every((n) => { const fs = all22.filter((G) => G.f.n === n + 2).map((G) => G.first); return n === 1 ? fs.every((x) => x > 1.13 && x < 1.185) : fs.every((x) => x > 1.295 && x < 1.345); }) && all22.filter((G) => G.f.n === 2).every((G) => G.first > 0.985 && G.first < 1.015), 'rung 22 Why\'s per-fork numbers on the biggest circle hold (1/2: 0.99–1.01, 1/3: 1.14–1.18, 1/4: 1.30–1.34)');
  }
  ok(/The wiggle's log \(rung 21\)/.test(readme) && /0\.86–1\.14/.test(readme) && !/Next: the wiggle's log/.test(readme), 'README status names rung 21 shipped');
  ok(/The wiggle's start \(rung 22\)/.test(readme) && /0\.94–1\.04/.test(readme) && /0\.99–1\.34/.test(readme) && !/Next: the wiggle's start/.test(readme) && /- Rung 22:/.test(readme), 'README status names rung 22 shipped');
  ok(/The wiggle's second order \(rung 23\)/.test(readme) && /0\.98–1\.05/.test(readme) && !/Next: the wiggle's second order/.test(readme) && /- Rung 23:/.test(readme), 'README status names rung 23 shipped');
  ok(/The series' reach \(rung 24\)/.test(readme) && /0\.18–0\.20/.test(readme) && /0\.24–0\.29/.test(readme) && /0\.09–0\.12/.test(readme) && !/Next: the series' reach/.test(readme) && /- Rung 24:/.test(readme), 'README status names rung 24 shipped');
  ok(/The third order \(rung 25\)/.test(readme) && /0\.42–0\.53/.test(readme) && /0\.16–0\.18/.test(readme) && /Lambert's W/.test(readme) && !/Next: the third order/.test(readme) && /- Rung 25:/.test(readme), 'README status names rung 25 shipped');
  ok(/Past the edge \(rung 26\)/.test(readme) && /0\.60–0\.79/.test(readme) && /2\.4–3\.0%/.test(readme) && /1\.3–2\.8%/.test(readme) && !/Next: past the edge/.test(readme) && /- Rung 26:/.test(readme), 'README status names rung 26 shipped');
  ok(/A finer ruler \(rung 28\)/.test(readme) && /0\.1–2\.4%/.test(readme) && /0\.46 → 0\.50/.test(readme) && !/Next: where the series leaves, predicted/.test(readme) && !/Next: a finer ruler/.test(readme) && /- Rung 28:/.test(readme), 'README status names rung 28 shipped');
  ok(/Where the series leaves, predicted \(rung 29\)/.test(readme) && /0\.62–0\.82/.test(readme) && /0\.60–0\.79/.test(readme) && /1 of 4 within 0\.1/.test(readme) && !/Next: which way the series leaves/.test(readme) && /- Rung 29:/.test(readme), 'README status names rung 29 shipped and step 34 next');
  ok(/Which way the series leaves \(rung 30\)/.test(readme) && /48 of 48/.test(readme) && /0\.79, 0\.86, 0\.58/.test(readme) && /all 4 within 0\.1/.test(readme) && !/Next: the cut's own curvature/.test(readme) && /- Rung 30:/.test(readme), 'README status names rung 30 shipped and step 35 no longer next');
  ok(/The cut's own curvature \(rung 31\)/.test(readme) && /92% and 76%/.test(readme) && /0\.65, 0\.77, 0\.57, 0\.94/.test(readme) && /3 of 4 within 0\.05/.test(readme) && !/Next: a finer solved ray/.test(readme) && /- Rung 31:/.test(readme), 'README status names rung 31 shipped and step 36 no longer next');
  ok(/A finer solved ray \(rung 32\)/.test(readme) && /the edge is the prediction's, not the ruler's/.test(readme) && /−5\.61%/.test(readme) && /0\.49 are higher orders and 0\.64/.test(readme) && /- Rung 32:/.test(readme), 'README status names rung 32 shipped');
  ok(/The dropped terms solved in \(rung 33\)/.test(readme) && /−5\.84%, 0\.87 points from the measured −4\.97%/.test(readme) && /nearer than δ̃ on 6 of 12/.test(readme) && /sign 46 of 48/.test(readme) && !/Next: the dropped terms' own next order/.test(readme) && /- Rung 33:/.test(readme), 'README status names rung 33 shipped and step 38 no longer next');
  ok(/The dropped terms' next order \(rung 34\)/.test(readme) && /−4\.65%, 0\.32 points from the measured −4\.97%, within 0\.5/.test(readme) && /1\.14–2\.02× its third on all four 1\/4 forks/.test(readme) && /1 of 4 within 0\.05; sign 48 of 48/.test(readme) && !/Next: the η side whole/.test(readme) && /- Rung 34:/.test(readme), 'README status names rung 34 shipped, step 39 no longer next');
  ok(/The η side whole \(rung 35\)/.test(readme) && /within 0\.11 points of the measured \(−7\.04\/−7\.04, −7\.52\/−7\.54, −6\.22\/−6\.32, −4\.87\/−4\.97%\)/.test(readme) && /reaches 0\.71, 0\.79, 0\.60, holds against 0\.70, 0\.79, 0\.60, holds \(all 4 within 0\.05\)/.test(readme) && /sign 48 of 48/.test(readme) && /- Rung 35:/.test(readme), 'README status names rung 35 shipped');
  ok(/The ε side whole \(rung 36\)/.test(readme) && /land on the measured at the copy's edge \(−7\.04\/−7\.04, −7\.54\/−7\.54, −6\.31\/−6\.32, −4\.97\/−4\.97%\)/.test(readme) && /reaches 0\.70, 0\.79, 0\.60, holds against 0\.70, 0\.79, 0\.60, holds \(each within 0\.001\)/.test(readme) && /every circle of all 12 within 0\.094 points/.test(readme) && !/Next: the ε side whole/.test(readme) && /- Rung 36:/.test(readme), 'README status names rung 36 shipped');
  ok(/The ruler checked \(rung 37\)/.test(readme) && /every circle of all 12 drops from up to 0\.094 points to under 0\.00001/.test(readme) && /up to 0\.031 points \(1\/5 · 4\/15's 1\/2 fork at 0\.01×\)/.test(readme) && /The last 0\.09 points were the ruler/.test(readme) && !/Next: the ruler's limit/.test(readme) && !/Next: the ruler checked/.test(readme) && /- Rung 37:/.test(readme), 'README status names rung 37 shipped, step 42 no longer next');
  ok(/The ruler's limit \(rung 38\)/.test(readme) && /107 of 108 verdicts stand on every ruler/.test(readme) && /rung 36 on 1\/5 · 4\/15's 1\/2 fork \(worst circle 0\.094 → 0\.035 points/.test(readme) && /103 of 156 circles monotone: no single 1\/S²/.test(readme) && !/Next: both rulers' limit/.test(readme) && /- Rung 38:/.test(readme), 'README status names rung 38 shipped and step 43 (both rulers\' limit) next');
  ok(/Also new: every rung's rays cross as flat lists of numbers \(step 73\)/.test(readme) && /- Step 73 \(every rung's rays cross as flat lists of numbers\)/.test(readme) && /`rayPts\(ray\)`/.test(readme) && !/Next: carry rung 37's rays/.test(readme) && /Next: find that picture buffer and let it go once it is drawn\./.test(readme),
    'README mirrors STATUS step 73 (Next: the picture buffer) and names its tools');
  ok(/Both rulers' limit \(rung 39\)/.test(readme) && /within 0\.000003 points/.test(readme) && /predicted∞ − measured∞ is under 0\.000001 points on every circle of all 12/.test(readme) && /16-a-level chord, not a miss of the whole equation/.test(readme) && /Also new: the chain in the worker \(step 44\)/.test(readme) && !/Next: the rest of the chain in the worker/.test(readme) && /Also new: the rest of the chain in the worker \(step 45\)/.test(readme) && !/Next: rungs 13–19 in the worker too/.test(readme) && /Also new: rungs 13–19 in the worker too \(step 46\)/.test(readme) && !/Next: rungs 10 and 12 off the main thread too/.test(readme) && /Also new: rungs 10 and 12 off the main thread too \(step 47\)/.test(readme) && !/Next: rungs 8, 9 and 11 under 50 ms too/.test(readme) && /Also new: rungs 8, 9 and 11 under 50 ms too \(step 48\)/.test(readme) && !/Next: every pick on rungs 13–39 under 50 ms too/.test(readme) && /Also new: every pick on rungs 13–39 under 50 ms too \(step 49\)/.test(readme) && !/Next: the same on a slow phone's CPU/.test(readme) && /Also new: opening any rung under 50 ms on a slow phone's CPU too \(step 50\)/.test(readme) && !/Next: that first frame under 50 ms too/.test(readme) && /Also new: a lighter first frame \(step 51\)/.test(readme) && !/Next: a first screen that lays out less, then that last 17 ms\./.test(readme) && /Also new: the first screen's fonts opened ahead of time \(step 52\)/.test(readme) && !/Next: find what makes that last slice of reading long, and shorten it\./.test(readme) && /Also new: the explorer's start-up split \(step 53\)/.test(readme) && !/Next: lay out the page below the explorer in parts/.test(readme) && /Also new: the page below the explorer laid out only where it is seen \(step 54\)/.test(readme) && !/Next: lay out the ladder panel's first view in parts/.test(readme) && /Also new: the ladder panel's first view measured part by part \(step 55\)/.test(readme) && !/Next: shape less/.test(readme) && /Also new: the ladder's text shaped with less work \(step 56\)/.test(readme) && !/Next: the late layout/.test(readme) && /Also new: the late layout made small \(step 57\)/.test(readme) && !/Next: the first layout's font open/.test(readme) && /Also new: the first layout's font open found and moved \(step 58\)/.test(readme) && !/Next: the regular weight open before the first frame on the live site/.test(readme) && /- Step 58 \(the first layout's font open found and moved\)/.test(readme) && /Also new: the regular weight opened where the order is certain \(step 59\)/.test(readme) && !/Next: the stray picks over 50 ms at 4×/.test(readme) && /Also new: the stray picks traced when they happen \(step 60\)/.test(readme) && !/Next: count a pick against the page only for the time its thread ran/.test(readme) && /Also new: a pick counted against the page only for the time its thread ran \(step 61\)/.test(readme) && !/Next: the flight recorder keyed on the thread clock/.test(readme) && /Also new: the flight recorder keyed on the thread clock \(step 62\)/.test(readme) && !/Next: a smaller live heap/.test(readme) && /Also new: a smaller live heap \(step 63\)/.test(readme) && !/Next: the ladder's tables/.test(readme) && /Also new: the ladder's tables keep only what they print \(step 64\)/.test(readme) && !/Next: let each chain go once its row is kept/.test(readme) && /Also new: a full table lets each chain go once its row is kept \(step 65\)/.test(readme) && !/Next: let the chain shown before go once the new one has landed/.test(readme) && /Also new: the chain shown before goes once the new one has landed \(step 66\)/.test(readme) && !/Next: find what holds rung 39's heap once the view moves/.test(readme) && /Also new: rung 39 lets go of what its view no longer reads \(step 67\)/.test(readme) && !/Next: measure which parts of rung 38's chain its panel reads\./.test(readme) && /Also new: rung 38 keeps the part of its chain its view reads \(step 68\)/.test(readme) && !/Next: give rungs 28–37 only the part of the chain their view reads\./.test(readme) && /Also new: rungs 28–37 keep only the part of their chain their view reads \(step 69\)/.test(readme) && !/Next: give rungs 22–27 only the part of the chain their view reads\./.test(readme) && /Also new: rungs 20–27 keep only the part of their chain their view reads \(step 70\)/.test(readme) && !/Next: give rung 39's own answer only the part its view reads\./.test(readme) && /Also new: rung 39 keeps only the part of rung 24's result its view reads \(step 71\)/.test(readme) && !/Next: keep the ladder's rays as flat lists of numbers\./.test(readme) && /Also new: the ladder's rays cross as flat lists of numbers \(step 72\)/.test(readme) && !/Next: carry rung 37's rays and the other rungs' flat too\./.test(readme) && /- Step 72 \(the ladder's rays cross as flat lists of numbers\)/.test(readme) && /`rayTrace\(ray, P, far, to\)`/.test(readme) && /- Step 71 \(rung 39 keeps only the part of rung 24's result its view reads\): `scripts\/ladder-longtasks\.mjs <base> <out\.json> record 39`/.test(readme) && /`VIEW_KEEP\.reach39`/.test(readme) && /- Step 70 \(rungs 20–27 keep only the part of their chain their view reads\): `scripts\/ladder-longtasks\.mjs <base> <out\.json> record 20,…,27,39`/.test(readme) && /- Step 69 \(rungs 28–37 keep only the part of their chain their view reads\): `scripts\/ladder-longtasks\.mjs <base> <out\.json> record 28,…,37`/.test(readme) && /- Step 68 \(rung 38 keeps the part of its chain its view reads\): `scripts\/ladder-longtasks\.mjs <base> <out\.json> open 38 --heap --snapshot=<dir>`/.test(readme) && /- Step 67 \(rung 39 lets go of what its view no longer reads\): `scripts\/ladder-longtasks\.mjs <base> <out\.json> table 39 --heap --snapshot=<dir>`/.test(readme) && /- Step 66 \(the chain shown before goes once the new one has landed\): `scripts\/ladder-longtasks\.mjs <base> <out\.json> table 21,…,39 --heap`/.test(readme) && /`postsMovedAtRest`/.test(readme) && /- Step 65 \(a full table lets each chain go once its row is kept\): `scripts\/ladder-longtasks\.mjs <base> <out\.json> table 21,…,39 --heap`/.test(readme) && /`M\.rowKeep\(name, result, copy, fork\)`/.test(readme) && /- Step 64 \(the ladder's tables keep only what they print\): `scripts\/ladder-longtasks\.mjs <base> <out\.json> table 22,…,39 --heap/.test(readme) && /`M\.rowKeep\(name, result\)`/.test(readme) && /- Step 63 \(a smaller live heap\): `scripts\/ladder-longtasks\.mjs <base> <out\.json> pick 26,32,38,39 --heap \[--snapshot=<dir>\]`/.test(readme) && /`scripts\/heap-summary\.mjs`/.test(readme) && /`majorGc\(events, marks\)`/.test(readme) && /- Step 62 \(the flight recorder keyed on the thread clock\): `scripts\/ladder-longtasks\.mjs <base> <out\.json> pick 8,…,39 --cpu=4 --capture=<dir> \[--capture-ms=40\]`/.test(readme) && /`summarizeTask\(events, mark, winUs, 'thread'\)`/.test(readme) && /- Step 61 \(a pick counted against the page only for the time its thread ran\): `scripts\/ladder-longtasks\.mjs <base> <out\.json> pick 8,…,39 \[--cpu=4\]`/.test(readme) && /`threadTimes\(events, marks\)`/.test(readme) && /- Step 60 \(the stray picks traced when they happen\): `scripts\/ladder-longtasks\.mjs <base> <out\.json> pick 8,…,39 --cpu=4 --capture=<dir>`/.test(readme) && /`scripts\/trace-summary\.mjs`/.test(readme) && /--replace=A=>B/.test(readme) && /- Step 59 \(the regular weight opened where the order is certain\)/.test(readme) && /`scripts\/chunk-serve\.mjs/.test(readme) && /- Step 54 \(the page below the explorer laid out where it is seen\)/.test(readme) && /- Step 53 \(the explorer's start-up split\)/.test(readme) && /`scripts\/parser-slice\.mjs/.test(readme) && /- Step 52 \(the first screen's fonts opened ahead of time\)/.test(readme) && /- Step 51 \(the first frame under 50 ms on a 4× slower CPU\)/.test(readme) && /- `explorer\.js` — /.test(readme) && /- Step 50 \(opening any rung under 50 ms on a 4× slower CPU\)/.test(readme) && /- Step 49 \(every pick on rungs 13–39 under 50 ms\)/.test(readme) && /- Step 48 \(rungs 8, 9 and 11 under 50 ms\)/.test(readme) && /- Step 47 \(rungs 10 and 12 off the main thread\)/.test(readme) && /- Step 46 \(rungs 13–19 in the worker\)/.test(readme) && /- Step 44 \(the chain in the worker\)/.test(readme) && /- Step 45 \(the rest of the chain in the worker\)/.test(readme) && /`scripts\/ladder-longtasks\.mjs`/.test(readme) && /- Rung 39:/.test(readme) && /`both-worker\.js` — the ladder's Web Worker \(one for rungs 8–12 and 13–39\)/.test(readme), 'README status names rung 39, steps 44–54 (the page below the explorer laid out where it is seen) shipped, step 55 (the ladder panel measured part by part) done, step 56 (the ladder\'s text shaped with less work) done, step 57 (the late layout made small) done, step 58 (the first layout\'s font open found and moved) done, step 59 (the regular weight opened where the order is certain) done, step 60 (the stray picks traced when they happen) done, step 61 (a pick counted by its thread time) next; explorer.js and parser-slice.mjs listed');
  ok(/The whole equation \(rung 27\)/.test(readme) && /0\.1–2\.4%/.test(readme) && /2\.5–3\.4%/.test(readme) && /0\.73–0\.91/.test(readme) && !/Next: a finer ruler/.test(readme) && !/Next: the whole equation/.test(readme) && /- Rung 27:/.test(readme), 'README status names rung 27 shipped and step 32 next');
  // Every element handle in the explorer's script is declared once (a second `mks=` once sent rung 5's words into rung 14's panel).
  const decl = (html.match(/var mdB=\$\('mdBtn'\)[^;]*;/) || [''])[0], names = [...decl.matchAll(/[,\s](\w+)=(?:\$\(|document\.)/g)].map((x) => x[1]);
  ok(names.length > 100 && names.length === new Set(names).size, 'every explorer element handle is declared once (' + names.length + ' names)');
  ok(/mks=\$\('mSpokeSay'\)/.test(decl) && /mkS=\$\('mTipSay'\)/.test(decl), 'rung 5 keeps mks (mSpokeSay); rung 14 says through its own mkS (mTipSay)');
  // Every bilingual element carries both languages.
  const pairs = html.match(/data-en="[^"]*"/g).length, zhs = html.match(/data-zh="[^"]*"/g).length;
  ok(pairs === zhs, 'every data-en has a data-zh');
}

// --- gestures: bindGestures drives every exhibit canvas (tap, drag, pinch, wheel, keys, long press) ---
// A fake canvas + a fake clock + a manual timer queue, so each gesture is replayed exactly.
{
  const realNow = Date.now, realST = global.setTimeout, realCT = global.clearTimeout;
  let now = 1000, timers = [], tid = 0;
  Date.now = () => now;
  global.setTimeout = (fn, ms) => { timers.push({ id: ++tid, at: now + ms, fn }); return tid; };
  global.clearTimeout = (id) => { timers = timers.filter((t) => t.id !== id); };
  const advance = (ms) => { now += ms; const due = timers.filter((t) => t.at <= now); timers = timers.filter((t) => t.at > now); due.forEach((t) => t.fn()); };
  if (typeof navigator === 'undefined') global.navigator = {};
  const W = 390, H = 488, RECT = { left: 10, top: 20 };
  function rig(extra) {
    const on = {}, sets = [], canvas = {
      addEventListener: (t, fn) => { on[t] = fn; },
      getBoundingClientRect: () => RECT,
      setPointerCapture: () => {}
    };
    const st = { view: M.HOME, sets, presses: [], keys: [] };
    M.bindGestures(canvas, Object.assign({
      view: () => st.view, dims: () => [W, H],
      set: (v, settle) => { st.view = v; sets.push({ v, settle }); },
      zoomAt: M.zoomAt, pan: M.pan, home: M.homeOf
    }, extra ? extra(st) : {}));
    const ev = (o) => Object.assign({ pointerId: 1, button: 0, clientX: 0, clientY: 0, defaultPrevented: false, preventDefault() { this.defaultPrevented = true; } }, o);
    // x, y are canvas-local; the rig adds the canvas offset the way a browser event carries it.
    st.down = (id, x, y, b) => on.pointerdown(ev({ pointerId: id, clientX: x + RECT.left, clientY: y + RECT.top, button: b || 0 }));
    st.move = (id, x, y) => on.pointermove(ev({ pointerId: id, clientX: x + RECT.left, clientY: y + RECT.top }));
    st.up = (id) => on.pointerup(ev({ pointerId: id }));
    st.cancel = (id) => on.pointercancel(ev({ pointerId: id }));
    st.wheel = (x, y, dy, mode) => { const e = ev({ clientX: x + RECT.left, clientY: y + RECT.top, deltaY: dy, deltaMode: mode || 0 }); on.wheel(e); return e; };
    st.key = (k) => { const e = ev({ key: k }); on.keydown(e); return e; };
    st.context = () => { const e = ev({}); on.contextmenu(e); return e; };
    return st;
  }
  const sameView = (a, b) => near(a.x, b.x, 1e-12) && near(a.y, b.y, 1e-12) && near(a.z, b.z, 1e-9);
  const keepsPoint = (v0, v1, px, py) => {
    const a = M.pxToComplex(v0, px, py, W, H), b = M.pxToComplex(v1, px, py, W, H), u = M.unitsPerPx(v1, W, H);
    return near(a.re, b.re, u) && near(a.im, b.im, u);
  };

  // Quick tap: zoom 2x at the tapped (canvas-local) point, settled.
  {
    const s = rig();
    s.down(1, 100, 150); advance(120); s.up(1);
    ok(s.sets.length === 1 && s.sets[0].settle === true && near(s.view.z, M.HOME.z * 2, 1e-9), 'tap zooms in 2x, settled');
    ok(keepsPoint(M.HOME, s.view, 100, 150), 'tap zoom keeps the tapped point (canvas offset removed)');
  }
  // o.tap takes a quick tap when it says so (the open ladder picks a point); otherwise the tap zooms.
  {
    const s = rig((st) => ({ tap: (x, y) => { st.presses.push([x, y]); return true; } }));
    s.down(1, 100, 150); advance(120); s.up(1);
    ok(s.sets.length === 0 && s.presses.length === 1 && s.presses[0][0] === 100 && s.presses[0][1] === 150 && sameView(s.view, M.HOME), 'o.tap handling a tap gets canvas-local x, y and blocks the 2x zoom');
    const s2 = rig((st) => ({ tap: () => false }));
    s2.down(1, 100, 150); advance(120); s2.up(1);
    ok(s2.sets.length === 1 && near(s2.view.z, M.HOME.z * 2, 1e-9), 'o.tap declining a tap leaves the 2x zoom');
    const s3 = rig((st) => ({ tap: () => { st.presses.push(1); return true; } }));
    s3.down(1, 100, 150); s3.move(1, 160, 200); advance(50); s3.up(1);
    ok(s3.presses.length === 0, 'a drag never reaches o.tap');
  }
  // Finger wobble under 6px is still a tap; the wobble does not pan.
  {
    const s = rig();
    s.down(1, 100, 150); s.move(1, 103, 152); advance(100); s.up(1);
    ok(s.sets.length === 1 && s.sets[0].settle && near(s.view.z, M.HOME.z * 2, 1e-9), 'under-6px wobble still taps, no pan');
    ok(keepsPoint(M.HOME, s.view, 100, 150), 'wobble tap zooms at the press point, not the wobbled one');
  }
  // A slow press with no move is not a tap: it only settles.
  {
    const s = rig();
    s.down(1, 100, 150); advance(400); s.up(1);
    ok(s.sets.length === 1 && s.sets[0].settle && sameView(s.view, M.HOME), 'slow press (>350ms) does not zoom, only settles');
  }
  // One-finger drag pans live (unsettled), the picture follows the finger, then lifting settles.
  {
    const s = rig();
    const grab = M.pxToComplex(M.HOME, 100, 150, W, H);
    s.down(1, 100, 150); s.move(1, 120, 160); s.move(1, 160, 200);
    ok(s.sets.length === 2 && s.sets.every((x) => x.settle === false), 'drag pans live, unsettled');
    const at = M.complexToPx(s.view, grab.re, grab.im, W, H);
    // The move that crosses the 6px tap threshold pans its whole delta: the grabbed point stays under the finger.
    ok(near(at.px, 160, 1e-6) && near(at.py, 200, 1e-6), 'dragged point stays under the finger');
    advance(50); s.up(1);
    ok(s.sets.length === 3 && s.sets[2].settle === true && near(s.view.z, M.HOME.z, 1e-12), 'lifting a drag settles, never tap-zooms');
  }
  // Pinch: two fingers spread to double their distance = 2x zoom about their midpoint.
  {
    const s = rig();
    s.down(1, 150, 240); s.down(2, 250, 240);
    const mid = M.pxToComplex(M.HOME, 200, 240, W, H);
    s.move(1, 100, 240); s.move(2, 300, 240);
    ok(near(s.view.z, M.HOME.z * 2, 1e-9), 'pinch spreading to 2x distance zooms 2x');
    const m = M.complexToPx(s.view, mid.re, mid.im, W, H);
    ok(near(m.px, 200, 1e-6) && near(m.py, 240, 1e-6), 'pinch keeps the point between the fingers under them');
    ok(s.sets.every((x) => x.settle === false), 'pinch updates live, unsettled');
    // Lift one finger: no tap zoom. The other finger then pans without a jump.
    const n0 = s.sets.length, z = s.view.z;
    s.up(1);
    ok(s.sets.length === n0, 'lifting one pinch finger does nothing yet');
    const before = s.view;
    s.move(2, 310, 250);
    const at = M.pxToComplex(before, 300, 240, W, H), p = M.complexToPx(s.view, at.re, at.im, W, H);
    ok(near(s.view.z, z, 1e-9) && near(p.px, 310, 1e-6) && near(p.py, 250, 1e-6), 'after a pinch the remaining finger pans, no zoom jump');
    s.up(2);
    ok(s.sets[s.sets.length - 1].settle === true && near(s.view.z, z, 1e-9), 'lifting the last pinch finger settles without tap-zooming');
  }
  // Quick two-finger tap is a pinch, never a 2x tap zoom.
  {
    const s = rig();
    s.down(1, 150, 240); s.down(2, 250, 240); advance(80); s.up(2); s.up(1);
    ok(s.view.z === M.HOME.z, 'quick two-finger tap does not tap-zoom');
  }
  // pointercancel ends a gesture like pointerup; an unknown pointer is ignored.
  {
    const s = rig();
    s.up(9); s.cancel(9);
    ok(s.sets.length === 0, 'up/cancel for a pointer never pressed is ignored');
    s.down(1, 100, 150); s.move(1, 130, 150); s.cancel(1);
    ok(s.sets[s.sets.length - 1].settle === true, 'pointercancel settles a drag');
    s.move(1, 200, 200);
    ok(s.sets.length === 2, 'moves after the pointer ended are ignored');
  }
  // Long press: after 500ms with no move it hands the press point to longPress; handled = no tap/settle.
  {
    const s = rig((st) => ({ longPress: (x, y) => { st.presses.push([x, y]); return true; } }));
    s.down(1, 120, 130); advance(499);
    ok(s.presses.length === 0, 'long press does not fire before 500ms');
    advance(1);
    ok(s.presses.length === 1 && s.presses[0][0] === 120 && s.presses[0][1] === 130, 'long press fires at 500ms with the canvas-local point');
    s.up(1);
    ok(s.sets.length === 0, 'a handled long press is not also a tap or a settle');
  }
  {
    const s = rig((st) => ({ longPress: () => { st.presses.push(1); return false; } }));
    s.down(1, 120, 130); advance(600); s.up(1);
    ok(s.presses.length === 1 && s.sets.length === 1 && s.sets[0].settle && s.view.z === M.HOME.z, 'unhandled long press falls back to a settle (no zoom)');
  }
  {
    const s = rig((st) => ({ longPress: () => { st.presses.push(1); return true; } }));
    s.down(1, 120, 130); advance(100); s.move(1, 140, 130); advance(600);
    ok(s.presses.length === 0, 'moving cancels the long press');
    s.up(1);
    s.down(1, 120, 130, 2); advance(600); s.up(1);
    ok(s.presses.length === 0, 'right / other buttons never long-press');
    s.down(1, 120, 130); advance(100); s.up(1); advance(600);
    ok(s.presses.length === 0, 'a quick tap cancels the pending long press');
    s.down(1, 120, 130); advance(100); s.down(2, 200, 130); advance(600);
    ok(s.presses.length === 0, 'a second finger cancels the long press');
  }
  // Wheel: zoom at the cursor by exp(-deltaY * k), live, then one settle 160ms after the last tick.
  {
    const s = rig();
    const e = s.wheel(80, 90, -100);
    ok(e.defaultPrevented, 'wheel does not scroll the page');
    ok(near(s.view.z, M.HOME.z * Math.exp(100 * 0.0018), 1e-9) && s.sets[0].settle === false, 'pixel wheel zooms by exp(-deltaY * 0.0018), unsettled');
    ok(keepsPoint(M.HOME, s.view, 80, 90), 'wheel zoom keeps the point under the cursor');
    const z1 = s.view.z;
    s.wheel(80, 90, 3, 1);
    ok(near(s.view.z, z1 * Math.exp(-3 * 0.05), 1e-9), 'line-mode wheel (deltaMode 1) zooms by exp(-deltaY * 0.05)');
    advance(100); s.wheel(80, 90, -10); advance(159);
    ok(s.sets.every((x) => !x.settle), 'wheel settle is debounced');
    advance(1);
    ok(s.sets.filter((x) => x.settle).length === 1, 'wheel settles once, 160ms after the last tick');
  }
  // Keyboard: arrows pan 40px, + / = and - / _ zoom 2x at the centre, 0 / Home go home; others go to o.key.
  {
    const s = rig((st) => ({ key: (k) => { st.keys.push(k); return k === 'j'; } }));
    const c0 = M.pxToComplex(M.HOME, W / 2, H / 2, W, H);
    for (const [k, dx, dy] of [['ArrowLeft', 40, 0], ['ArrowRight', -40, 0], ['ArrowUp', 0, 40], ['ArrowDown', 0, -40]]) {
      s.view = M.HOME;
      const e = s.key(k), p = M.complexToPx(s.view, c0.re, c0.im, W, H);
      ok(e.defaultPrevented && s.sets[s.sets.length - 1].settle && near(p.px, W / 2 + dx, 1e-6) && near(p.py, H / 2 + dy, 1e-6), `${k} pans the picture 40px, settled`);
    }
    for (const [k, f] of [['+', 2], ['=', 2], ['-', 0.5], ['_', 0.5]]) {
      s.view = M.normalize({ x: -0.5, y: 0.1, z: 8 });
      const v0 = s.view, e = s.key(k);
      ok(e.defaultPrevented && near(s.view.z, 8 * f, 1e-9) && keepsPoint(v0, s.view, W / 2, H / 2), `"${k}" zooms ${f}x about the centre`);
    }
    for (const k of ['0', 'Home']) {
      s.view = M.normalize({ x: -0.5, y: 0.1, z: 8 });
      s.key(k);
      ok(M.isHome(s.view), `"${k}" goes home`);
    }
    s.view = M.normalize({ x: 0.1, y: 0.1, z: 4, j: 1, cx: -0.8, cy: 0.156 });
    s.key('0');
    ok(M.isHome(s.view) && s.view.j === 1 && s.view.cx === -0.8, '"0" in Julia mode goes to the whole Julia set, same c');
    const n = s.sets.length, eh = s.key('j'), eu = s.key('q');
    ok(s.keys.join() === 'j,q' && eh.defaultPrevented && !eu.defaultPrevented && s.sets.length === n, 'other keys go to o.key; only handled ones block the browser default');
    const s2 = rig(), e2 = s2.key('Tab');
    ok(!e2.defaultPrevented && s2.sets.length === 0, 'unknown key without o.key is left to the browser (Tab still moves focus)');
  }
  ok(rig().context().defaultPrevented, 'contextmenu is blocked on the canvas (long press = no callout)');

  Date.now = realNow; global.setTimeout = realST; global.clearTimeout = realCT;
}

// --- URL number parsing: only plain decimal numbers are accepted from a link ---
{
  for (const s of ['0', '-1', '1.5', '-0.75', '2e3', '1E-9', '12345678901234567']) ok(M.num(s) === Number(s), `num accepts "${s}"`);
  for (const s of [undefined, null, '', ' 1', '1 ', '0x10', 'Infinity', 'NaN', '1e', '--1', '+1', '1,5', '1.2.3']) ok(Number.isNaN(M.num(s)), `num rejects ${JSON.stringify(s)}`);
  ok(Number.isNaN(M.num(5)), 'num rejects non-strings (only URL text is parsed)');
  // Clamp contract and normalize idempotence (a normalized view is a fixed point).
  ok(M.clamp(5, 0, 1) === 1 && M.clamp(-5, 0, 1) === 0 && M.clamp(0.5, 0, 1) === 0.5, 'clamp bounds both ends');
  for (const v of [{ x: 1e9, y: -1e9, z: 1e30 }, { x: -1e9, y: 1e9, z: 1e-30 }, { x: 9, y: 9, z: 9, j: 1, cx: 1e9, cy: -1e9 }]) {
    const n1 = M.normalize(v), n2 = M.normalize(n1);
    ok(JSON.stringify(n1) === JSON.stringify(n2) && n1.z >= M.MIN_ZOOM && n1.z <= M.MAX_ZOOM && Object.values(n1).every(Number.isFinite), 'normalize pins wild views to finite limits, idempotently: ' + JSON.stringify(v));
  }
  const jw = M.normalize({ x: 0, y: 0, z: 1, j: 1, cx: 1e9, cy: -1e9 });
  ok(M.parseState(M.serializeState(jw)).cx === jw.cx, 'a clamped Julia c round-trips through the URL');
}

// --- Step 64: the ladder's 12-row tables keep only what they print ---
// Each table row used to be the rung's whole result, which holds its chain: rung 38's full table pinned 12 chains (237 of
// 337 MB after the view moved on). explorer.js now files M.rowKeep(name, result): the leaf paths ROW_KEEP names, copied by
// value. The seam: every table, run from explorer.js' own source in a vm on all 12 rows, prints the same EN and 繁中 text
// from the kept rows as from the whole results; a kept row shares no object with its result and is small.
{
  const vm = require('vm'), esrc = fs.readFileSync(path.join(__dirname, 'explorer.js'), 'utf8');
  const TABLES = [['log', 'wiggleLog', 'logTable'], ['start', 'wiggleStart', 'startTable'], ['second', 'wiggleSecond', 'secondTable'], ['reach', 'wiggleReach', 'reachTable'],
    ['third', 'wiggleThird', 'thirdTable'], ['past', 'wigglePast', 'pastTable'], ['whole', 'wiggleWhole', 'wholeTable'], ['fine', 'wiggleFine', 'fineTable'], ['leave', 'wiggleLeave', 'leaveTable'],
    ['sign', 'wiggleSign', 'signTable'], ['curve', 'wiggleCurve', 'curveTable'], ['finer', 'wiggleFiner', 'finerTable'], ['solved', 'wiggleSolved', 'solvedTable'], ['fourth', 'wiggleFourth', 'fourthTable'],
    ['eta', 'wiggleEta', 'etaTable'], ['eps', 'wiggleEps', 'epsTable'], ['ruler', 'wiggleRuler', 'rulerTable'], ['limit', 'wiggleLimit', 'limitAll'], ['both', 'wiggleBoth', 'bothAll']];
  // A top-level `function name(…){…}` or one-line `var name=…;` of explorer.js, by name.
  const defOf = (name) => {
    let i = esrc.indexOf('\nfunction ' + name + '(');
    if (i >= 0) { i++; let d = 0, j = esrc.indexOf('{', i); for (; j < esrc.length; j++) { if (esrc[j] === '{') d++; else if (esrc[j] === '}' && --d === 0) break; } return esrc.slice(i, j + 1); }
    i = esrc.indexOf('\nvar ' + name + '='); return i >= 0 ? esrc.slice(i + 1, esrc.indexOf('\n', i + 1)) : null;
  };
  // Run one table function as the page does once its 12 rows are in (each name it reads that explorer.js defines is
  // pulled in; the rest are its elements, stand-ins that keep innerHTML and put()'s text); returns what it printed.
  const runTable = ([n, , fn], MM, zh) => {
    const defs = new Set([fn]), els = new Set();
    for (let t = 0; t < 80; t++) {
      const code = [...defs].map(defOf).join('\n') + `\nvar ${n}Rows=null;function ${n}RowLanded(){}\n` + [...els].map((e) => `var ${e}=__el();`).join('') + `\n${fn}(__K);`;
      const ctx = { M: MM, window: { __zh: zh }, ex: { ladder: () => ({ md: 0 }) }, __el: () => ({ innerHTML: '', textContent: '', dataset: {} }), __K: { c: M.COPY_LIST[0], f: M.FORK_LIST[2], guess: 'x' } };
      try { vm.runInNewContext(code, ctx); return [...els].sort().map((e) => [e, ctx[e].innerHTML, ctx[e].dataset.en, ctx[e].dataset.zh, ctx[e].textContent]); }
      catch (e) { const m = /^(\w+) is not defined/.exec(e.message); if (!m) return 'threw: ' + e.message; (defOf(m[1]) ? defs : els).add(m[1]); }
    }
    return 'unresolved';
  };
  const whole = Object.create(M); whole.rowKeep = (n, Q) => Q;
  const shares = (k, Q) => { const seen = []; const walk = (a, b) => { if (!a || typeof a !== 'object') return; if (a === b) seen.push(1); Object.keys(a).forEach((key) => walk(a[key], b && typeof b === 'object' ? b[key] : undefined)); }; walk(k, Q); return seen.length; };
  const page = readPage(), bad = [], small = [];
  for (const T of TABLES) {
    const [n, wfn, fn] = T, rows = [];
    M.COPY_LIST.forEach((c) => M.FORK_LIST.forEach((f) => rows.push(M[wfn](c, f))));
    const a = [false, true].map((zh) => runTable(T, whole, zh)), b = [false, true].map((zh) => runTable(T, M, zh));
    const filled = Array.isArray(a[0]) && a[0].some((x) => /<tr/.test(x[1])) && a[0].some((x) => x[2] && /All 12|12 /.test(x[2]));
    const kept = rows.map((Q) => M.rowKeep(n, Q)), bytes = JSON.stringify(kept).length;
    small.push(n + ' ' + bytes);
    if (!filled || JSON.stringify(a) !== JSON.stringify(b) || kept.some((K, i) => shares(K, rows[i]) || K === rows[i]) || bytes > 20000
      || page.indexOf(`${n}Rows[i]=M.rowKeep('${n}',M.${wfn}(p[0],p[1]),p[0],p[1])`) < 0) bad.push(n + (filled ? '' : ' (table not filled: ' + String(a[0]).slice(0, 120) + ')'));
  }
  ok(bad.length === 0 && Object.keys(M.ROW_KEEP).length === 19, 'every 12-row table (rungs 21–39) files M.rowKeep(name, result) and prints the same EN and 繁中 text from the kept rows as from the whole results; a kept row shares no object with its result (' + small.join(', ') + ' bytes for 12)' + (bad.length ? ': ' + bad.join(', ') : ''));
  ok(M.rowKeep('log', null) === null && M.rowKeep('limit', undefined) === undefined, 'a row not yet worked out stays null');
  let threw = ''; try { M.rowKeep('limit', { reads: { 8: { 28: { right: new Array(1000).fill(0) } } } }); } catch (e) { threw = e.message; }
  let none = ''; try { M.rowKeep('nope', {}); } catch (e) { none = e.message; }
  ok(/holds over 256 values/.test(threw) && /no table nope/.test(none), 'a kept leaf that is a whole chain (over 256 values) or a table rowKeep does not know throws, never pins it quietly: ' + threw + ' / ' + none);
}

// --- Step 65: a full table lets each chain go once its row is kept ---
// Step 64's rows keep only what they print, but step 63's rule still kept every chain that landed while the view stayed: a
// full table held 12 chains (rung 38: 338 MB live). The view's readers are now named (chainShow's forks, chainReads) and a
// kept row tells the page its chain is no longer read (rowKeep(name, Q, c, f)); a task after the landing (chainFlush) drops
// it unless the view reads it. The seams, on mandel.js' own source in a vm with a stand-in Worker and a hand-run timer queue.
{
  const vm = require('vm'), msrc = fs.readFileSync(path.join(__dirname, 'mandel.js'), 'utf8');
  const make = () => {
    const posted = [], tasks = [];
    class W { constructor() { W.last = this; } postMessage(m) { posted.push(m.md + ':' + m.c.n + '/' + m.f.n); } }
    const ctx = { setTimeout: (fn) => { tasks.push(fn); return tasks.length; }, Worker: W }; vm.createContext(ctx); vm.runInContext(msrc, ctx);
    const P = ctx.OpenMathMandel, run = () => { let n = 0; while (tasks.length && n++ < 1000) tasks.shift()(); return n; };
    const answer = (md, c, g) => W.last.onmessage({ data: { md, c, f: g, S: { slim: true, c, f: g, caches: { wiggle: { tag: 'w' }, log: { tag: 'g' }, ruler: { tag: 'r' }, limit: { tag: 'l' } } } } });
    return { P, posted, run, answer };
  };
  const K = (c, g) => M.copyKey(c) + '|' + M.copyKey(g), all = [];
  M.COPY_LIST.forEach((c) => M.FORK_LIST.forEach((g) => all.push([c, g])));
  const [A, B] = M.COPY_LIST, f = M.FORK_LIST[0];
  // A table as explorer.js runs one: keep each ready row (rowKeep with its copy × fork), ask the rest with one stable callback.
  const table = (P, md, rows, name) => { const fill = () => { all.forEach(([c, g], i) => { if (!rows[i] && P.chainReady(md, c, g)) rows[i] = P.rowKeep(name, { order: { early: 1, late: 2, mono: 1, of: 1 }, move: 0, changed: [], reads: {}, climb: 1, drift: 0, predicted: 1, ratio: 1 }, c, g); });
    all.forEach(([c, g], i) => { if (!rows[i]) P.chainAsk(md, c, g, fill); }); }; return fill; };
  // 1. Rung 38: view on A × f, a stale render's ask (rung 37 on a row's copy × fork) out beside the table's. The table fills
  //    in 12 replies, each asked once; after the flush only the chain on show is held; a dropped row's chain is asked again
  //    (sent once more), never stalled by an ask left marked; the chain on show is never dropped.
  {
    const { P, posted, run, answer } = make(), rows = all.map(() => null), fill = table(P, 38, rows, 'limit');
    P.chainShow(A, f); P.chainAsk(38, A, f, () => {}); P.chainAsk(37, B, f, () => {});
    fill(); const asked = posted.length;
    let replies = 0; while (replies < 60 && rows.some((r) => !r)) { const i = rows.findIndex((r) => !r); answer(38, all[i][0], all[i][1]); replies++; }
    const heldBefore = P.chainHeld().length, flushes = run(), held = P.chainHeld(), reads = P.chainReads();
    const before = posted.length; P.chainAsk(37, B, f, () => {}); P.chainAsk(38, B, f, () => {}); const reasked = posted.slice(before);
    fill(); run(); const quiet = posted.length === before + reasked.length;
    ok(asked === 13 && replies === 12 && rows.every(Boolean) && heldBefore === 12 && flushes === 1 && held.join() === K(A, f) && reads.join() === K(A, f) && P.limitReady(A, f) && !P.limitReady(B, f) &&
      reasked.join() === '37:5/2,38:5/2' && quiet,
      'a full table lets each row\'s chain go once its row is kept (12 held while landing → 1 after one flush task: the chain on show), each row asked once, a dropped chain re-sent when asked (both rungs\' asks), the full table asks nothing more: ' + JSON.stringify([asked, replies, heldBefore, flushes, held, reasked]));
  }
  // 2. Rung 21: the view reads every fork of its copy (chainShow's forks); those three stay through the table, the other 9 go;
  //    a fork picked on the same copy keeps the other forks (no re-ask), a new copy drops them.
  {
    const { P, posted, run, answer } = make(), rows = all.map(() => null), fill = table(P, 21, rows, 'log');
    P.chainShow(A, f, M.FORK_LIST); fill();
    let replies = 0; while (replies < 60 && rows.some((r) => !r)) { const i = rows.findIndex((r) => !r); answer(21, all[i][0], all[i][1]); replies++; }
    run(); const held = P.chainHeld().slice().sort().join(), forks = M.FORK_LIST.map((g) => K(A, g)).sort().join(), reads = P.chainReads().slice().sort().join();
    P.chainShow(A, M.FORK_LIST[1], M.FORK_LIST); const held2 = P.chainHeld().slice().sort().join();
    P.chainShow(B, f, M.FORK_LIST); const held3 = P.chainHeld().slice().sort().join();
    ok(replies === 12 && rows.every(Boolean) && posted.length === 12 && held === forks && reads === forks && held2 === forks && held3 === [K(A, M.FORK_LIST[1])].join(),
      'rung 21: the three forks of the copy on show stay through a full table, the other 9 rows\' chains go; a fork picked on that copy keeps the other two; a new copy keeps only the one shown before: ' + JSON.stringify([held, held2, held3]));
  }
  // 3. No worker: nothing is dropped and no task is queued (chainWork fills the caches here; nothing calls chainPut).
  {
    const tasks = [], ctx = { setTimeout: (fn) => tasks.push(fn) }; vm.createContext(ctx); vm.runInContext(msrc, ctx);
    const P = ctx.OpenMathMandel; P.rowKeep('log', { climb: 1 }, A, f);
    ok(tasks.length === 0 && P.chainHeld().length === 0, 'with no worker a kept row drops nothing and queues no task');
  }
  // 4. The source: rowKeep passes the row's copy × fork to rowDone, the drop runs in its own task (never inside a landing),
  //    keeps whatever chainReads names; the ladder names rung 21's forks; explorer.js' 19 tables pass p[0], p[1].
  const esrc = fs.readFileSync(path.join(__dirname, 'explorer.js'), 'utf8');
  ok(/function rowKeep\(name, Q, c, f\) \{\n    if \(!Q \|\| typeof Q !== 'object'\) return Q;\n    if \(c && f\) rowDone\(c, f\);/.test(msrc) && /if \(!chainFlushing\) \{ chainFlushing = true; setTimeout\(chainFlush, 0\); \}/.test(msrc) &&
    /if \(i < 0 \|\| reads\.indexOf\(k\) >= 0\) return; chainUsed\.splice\(i, 1\); chainDrop\(k\);/.test(msrc) && (esrc.match(/Rows\[i\]=M\.rowKeep\('[a-z]+',M\.wiggle[A-Za-z]*\(p\[0\],p\[1\]\),p\[0\],p\[1\]\);/g) || []).length === 19,
    'mandel.js: a kept row names its copy × fork, its chain is dropped in a task of its own unless the view reads it; explorer.js: all 19 tables pass the row\'s copy × fork');
}

// --- Step 66: the chain shown before goes once the new one has landed ---
// Step 65 left two chains held once the view moved: the new one on show and the one shown before it (step 63 kept it while
// the new one was on its way; live, rung 38 101 MB against 66 with one). Measured: once the new chain has landed and been
// drawn nothing reads the one before (every render reads copyNow() × forkNow(); rung 21 its copy's forks), and posts stay
// 0 in a rest after it. chainShow, on the render that finds the chain on show landed, schedules chainFlush; the flush
// forgets chainWas and drops it unless the view reads it, in a task of its own (never on landing: step 63's lesson).
{
  const vm = require('vm'), msrc = fs.readFileSync(path.join(__dirname, 'mandel.js'), 'utf8');
  const make = () => {
    const posted = [], tasks = [];
    class W { constructor() { W.last = this; } postMessage(m) { posted.push(m.md + ':' + m.c.n + '/' + m.f.n); } }
    const ctx = { setTimeout: (fn) => { tasks.push(fn); return tasks.length; }, Worker: W }; vm.createContext(ctx); vm.runInContext(msrc, ctx);
    const P = ctx.OpenMathMandel, run = () => { let n = 0; while (tasks.length && n++ < 1000) tasks.shift()(); return n; };
    const answer = (md, c, g) => W.last.onmessage({ data: { md, c, f: g, S: { slim: true, c, f: g, caches: { wiggle: { tag: 'w' }, log: { tag: 'g' }, limit: { tag: 'l' } } } } });
    return { P, posted, tasks, run, answer };
  };
  const K = (c, g) => M.copyKey(c) + '|' + M.copyKey(g), [A, B] = M.COPY_LIST, [f, f2] = M.FORK_LIST;
  // 1. Rung 38: A on show and landed; B picked. While B is on its way A stays (the double buffer) and no task is queued;
  //    B's landing drops nothing; the render it triggers queues one task, and that task drops A. Re-renders ask nothing more.
  {
    const { P, posted, tasks, run, answer } = make(), render = (c) => { P.chainShow(c, f); if (!P.limitReady(c, f)) P.chainAsk(38, c, f, () => render(c)); };
    render(A); answer(38, A, f); run();
    const heldA = P.chainHeld().join();
    render(B); render(B); const waiting = P.chainHeld().join(), queuedWaiting = tasks.length, readsWaiting = P.chainReads().slice().sort().join();
    answer(38, B, f); const landed = P.chainHeld().slice().sort().join(), queued = tasks.length, flushes = run();
    const held = P.chainHeld().join(), reads = P.chainReads().join(), p0 = posted.length;
    render(B); render(B); const queuedAfter = tasks.length, quiet = posted.length === p0;
    render(A); const reasked = posted.slice(p0).join();
    ok(heldA === K(A, f) && waiting === K(A, f) && queuedWaiting === 0 && readsWaiting === [K(A, f), K(B, f)].sort().join() && landed === [K(A, f), K(B, f)].sort().join() && queued === 1 && flushes === 1 &&
      held === K(B, f) && reads === K(B, f) && queuedAfter === 0 && quiet && reasked === '38:' + A.n + '/' + f.n && !P.limitReady(A, f),
      'the chain shown before stays while the new one is on its way, the landing drops nothing, one task after the render that drew the new one drops it (2 held → 1), re-renders ask and queue nothing, a pick back re-sends it once: ' + JSON.stringify([waiting, landed, queued, held, reads, reasked]));
  }
  // 2. Rung 21: the view reads every fork of its copy. A new copy: A's forks go (the one shown before once B × f has landed);
  //    a fork picked on B keeps B × f (it is one of the forks the view reads), so the one shown before is not dropped then.
  {
    const { P, run, answer } = make(), show = (c, g) => { P.chainShow(c, g, M.FORK_LIST); M.FORK_LIST.forEach((h) => { if (!P.chainReady(21, c, h)) P.chainAsk(21, c, h, () => {}); }); };
    show(A, f); M.FORK_LIST.forEach((g) => answer(21, A, g)); show(A, f); run();
    const heldA = P.chainHeld().length;
    show(B, f); answer(21, B, f); show(B, f); run(); const held1 = P.chainHeld().join();
    show(B, f2); answer(21, B, f2); show(B, f2); run(); const held2 = P.chainHeld().slice().sort().join();
    ok(heldA === 3 && held1 === K(B, f) && held2 === [K(B, f), K(B, f2)].sort().join() && P.chainReads().indexOf(K(B, f)) >= 0,
      'rung 21: a new copy drops the old copy\'s forks once its own landed (3 → 1); a fork picked on that copy keeps the fork shown before (the view still reads it): ' + JSON.stringify([held1, held2]));
  }
  // 3. No worker: moving the view queues no task and drops nothing (nothing lands through chainPut).
  {
    const tasks = [], ctx = { setTimeout: (fn) => tasks.push(fn) }; vm.createContext(ctx); vm.runInContext(msrc, ctx);
    const P = ctx.OpenMathMandel; P.chainShow(A, f); P.chainShow(B, f); P.chainShow(B, f);
    ok(tasks.length === 0 && P.chainHeld().length === 0, 'with no worker a view move queues no task');
  }
  // 4. The source: chainShow schedules the flush only once the chain on show has landed; chainFlush forgets chainWas then.
  ok(/if \(chainWas && chainUsed\.indexOf\(key\) >= 0\) chainLater\(\);/.test(msrc) &&
    /chainFlushing = false;\n    if \(chainWas && chainUsed\.indexOf\(chainShown\) >= 0\) \{ if \(chainWas !== chainShown && chainAlso\.indexOf\(chainWas\) < 0\) chainSpent\.push\(chainWas\); chainWas = null; \}/.test(msrc),
    'mandel.js: chainShow queues chainFlush once the chain on show has landed; the flush lets the one shown before go unless the view reads it');
}

// --- Step 67: rung 39's own results go the way chains go ---
// Live (rung 39, a copy picked after its table filled: table --heap --snapshot) the page held 53.9 MB against 29.2 with the
// table full: bothCache 15.7 MB (all 13 bothSlim results; the view read one) sat outside the chain drop, and the new copy's
// chain came with every rung up to 38 (25 MB) though rung 39's view reads rung 24's entry only. A rung-39 reply now lands
// through bothLand (chainKeep), and chainDrop deletes its bothCache entry: a kept row, a view moved on and the flush let it go.
{
  const vm = require('vm'), msrc = fs.readFileSync(path.join(__dirname, 'mandel.js'), 'utf8');
  const make = () => {
    const posted = [], tasks = [];
    class W { constructor() { W.last = this; } postMessage(m) { posted.push((m.md === undefined ? 39 : m.md) + ':' + m.c.n + '/' + m.f.n); } }
    const ctx = { setTimeout: (fn) => { tasks.push(fn); return tasks.length; }, Worker: W }; vm.createContext(ctx); vm.runInContext(msrc, ctx);
    const P = ctx.OpenMathMandel, run = () => { let n = 0; while (tasks.length && n++ < 1000) tasks.shift()(); return n; };
    const both = (c, g) => W.last.onmessage({ data: { c, f: g, B: { slim: true, c, f: g, at: 1, choices: { right: 'under' }, ms: { 16: 1, 64: 2 }, order: { early: 1, late: 2 }, rung38: 0.1, worst: 0.01 } } });
    const chain = (md, c, g) => W.last.onmessage({ data: { md, c, f: g, S: { slim: true, c, f: g, caches: { wiggle: { tag: 'w' }, reach: { tag: 'r' } } } } });
    return { P, posted, tasks, run, both, chain };
  };
  const K = (c, g) => M.copyKey(c) + '|' + M.copyKey(g), all = [];
  M.COPY_LIST.forEach((c) => M.FORK_LIST.forEach((g) => all.push([c, g])));
  const [A, B] = M.COPY_LIST, f = M.FORK_LIST[0];
  // 1. Rung 39 as the ladder runs it: the view on A × f asks its result and rung 24's entry; the table keeps each ready row
  //    and asks the rest. Full table + flush: only A × f's result and chain held. B picked: A stays while B is on its way,
  //    B's landing drops nothing (its callback's render queues the one task), that task drops A's result and chain; a rest asks nothing.
  {
    const { P, posted, tasks, run, both, chain } = make(), rows = all.map(() => null);
    const render = (c) => { P.chainShow(c, f); if (!P.bothReady(c, f)) P.bothAsk(c, f, () => render(c)); if (!P.chainReady(24, c, f)) P.chainAsk(24, c, f, () => render(c)); };
    const fill = () => { all.forEach(([c, g], i) => { if (!rows[i] && P.bothReady(c, g)) rows[i] = P.rowKeep('both', P.wiggleBoth(c, g), c, g); }); all.forEach(([c, g], i) => { if (!rows[i]) P.bothAsk(c, g, fill); }); };
    render(A); both(A, f); chain(24, A, f); run();
    fill(); let replies = 0; while (replies < 60 && rows.some((r) => !r)) { const i = rows.findIndex((r) => !r); both(all[i][0], all[i][1]); replies++; }
    const heldFull = P.chainHeld().length, flushes = run(), heldTable = P.chainHeld().join(), boths = all.filter(([c, g]) => P.bothReady(c, g)).length;
    render(B); const askedB = posted.slice(-2).join(), waiting = P.chainHeld().slice().sort().join(), bothAWaiting = P.bothReady(A, f);
    both(B, f); chain(24, B, f); const landed = P.chainHeld().slice().sort().join(), queuedOnLanding = tasks.length;
    render(B); run(); const held = P.chainHeld().join(), p0 = posted.length; render(B); run(); const quiet = posted.length === p0;
    ok(replies === 11 && rows.every(Boolean) && heldFull === 12 && flushes >= 1 && heldTable === K(A, f) && boths === 1 &&
      askedB === '39:' + B.n + '/' + f.n + ',24:' + B.n + '/' + f.n && waiting === K(A, f) && bothAWaiting && landed === [K(A, f), K(B, f)].sort().join() && queuedOnLanding === 1 &&
      held === K(B, f) && !P.bothReady(A, f) && P.bothReady(B, f) && P.chainReady(24, B, f) && !P.chainReady(24, A, f) && quiet,
      'rung 39: a full table lets each row\'s result go once its row is kept (12 held → 1: the view\'s), a new copy keeps the old one until its own has landed and been drawn, then one task drops it (result and chain), a rest asks nothing: ' + JSON.stringify([replies, heldFull, flushes, heldTable, boths, askedB, waiting, bothAWaiting, landed, queuedOnLanding, held, P.bothReady(A, f), P.bothReady(B, f), P.chainReady(24, B, f), P.chainReady(24, A, f), quiet]));
  }
  // 2. No worker: bothPut on this thread holds nothing, a kept row and a view move drop nothing and queue no task.
  {
    const tasks = [], ctx = { setTimeout: (fn) => tasks.push(fn) }; vm.createContext(ctx); vm.runInContext(msrc, ctx);
    const P = ctx.OpenMathMandel; P.bothPut(A, f, { slim: true, worst: 0 }); P.chainShow(A, f); P.rowKeep('both', { worst: 0 }, A, f); P.chainShow(B, f);
    ok(tasks.length === 0 && P.chainHeld().length === 0 && P.bothReady(A, f), 'with no worker a rung-39 result is never dropped and no task is queued');
  }
  // 3. The source: a worker's rung-39 reply lands through bothLand (chainKeep), and chainDrop deletes its bothCache entry.
  ok(/else if \(d\.S\) chainPut\(d\.c, d\.f, d\.S\); else bothLand\(d\.c, d\.f, d\.B\);/.test(msrc) && /function bothLand\(c, f, S\) \{ bothPut\(c, f, S\); chainKeep\(c, f\); \}/.test(msrc) &&
    /CHAIN\.forEach\(function \(n\) \{ delete chainCaches\[n\]\[k\]; \}\);\n    delete bothCache\[k\];/.test(msrc),
    'mandel.js: a rung-39 reply is held like a chain (bothLand → chainKeep) and dropped with it (chainDrop → bothCache)');
  // 4. The worker's chain reply for rung md carries the entries up to md's own, no higher (rung 39's view asks rung 24 and
  //    must not get rungs 25–38 a table worked out); with no md every entry, as before.
  {
    const ctx = { setTimeout: () => 0 }; vm.createContext(ctx); vm.runInContext(msrc, ctx); const P = ctx.OpenMathMandel;
    P.chainPut(A, f, { slim: true, c: A, f, caches: { wiggle: { t: 'w' }, rate: { t: 'r' }, reach: { t: 'x' }, third: { t: '3' }, limit: { t: 'l' } } });
    const n24 = P.chainSlim(A, f, 24).names.join(), n25 = P.chainSlim(A, f, 25).names.join(), n38 = P.chainSlim(A, f, 38).names.join(), nAll = P.chainSlim(A, f).names.join();
    const back = P.unpackGraph(structuredClone(P.chainSlim(A, f, 24).pack)).root;
    const wsrc = fs.readFileSync(path.join(__dirname, 'both-worker.js'), 'utf8');
    // step 70: rungs 24 and 25 now get their view's projection alone too (VIEW_KEEP reach, third): still nothing above the rung
    ok(n24 === 'reach' && n25 === 'third' && n38 === 'limit' && nAll === 'wiggle,rate,reach,third,limit' && back.reach.view === true && !('t' in back.reach) && !('limit' in back) && !('third' in back) &&
      /M\.chainWork\(d\.md, c, f\); var S = M\.chainSlim\(c, f, d\.md(, d\.by)?\);/.test(wsrc),
      'the worker sends a rung only the chain up to it (rung 24: not rung 25–38\'s entries; steps 68–70: rungs 20–38 their view\'s projection alone), every entry with no rung named: ' + JSON.stringify([n24, n25, n38, nAll]));
  }
}

// --- Step 68: rung 38 keeps the part of its chain its view reads ---
// Live, rung 38 open held 65.4 MB with the one chain it reads (1/9 · 8/63's 1/4 fork): the worker sent every entry from
// wiggle to limit (1,542,409 objects) and the page kept them whole. A recording Proxy over that reply (open, guess, table,
// every side, depth, zoom and circle pick) found the panel, guess handler, picture and table read 123,033 of them. The
// worker now answers a rung-38 ask with VIEW_KEEP's projection of the limit entry alone (viewKeep, copied by value,
// view: true). The seams: limits() from explorer.js prints the same EN and 繁中 text from the projection as from the
// whole entry; every path the picture reads is equal; the projection shares no object and is a small part; chainSlim(…, 38)
// sends it alone; wiggleBoth never builds on it.
{
  const vm = require('vm'), esrc = fs.readFileSync(path.join(__dirname, 'explorer.js'), 'utf8'), msrc = fs.readFileSync(path.join(__dirname, 'mandel.js'), 'utf8');
  const defOf = (name) => {
    let i = esrc.indexOf('\nfunction ' + name + '(');
    if (i >= 0) { i++; let d = 0, j = esrc.indexOf('{', i); for (; j < esrc.length; j++) { if (esrc[j] === '{') d++; else if (esrc[j] === '}' && --d === 0) break; } return esrc.slice(i, j + 1); }
    i = esrc.indexOf('\nvar ' + name + '='); return i >= 0 ? esrc.slice(i + 1, esrc.indexOf('\n', i + 1)) : null;
  };
  // limits(L) as the page runs it once guessed (pulling in each name explorer.js defines; the rest are element stand-ins).
  const runLimits = (K, zh) => {
    const defs = new Set(['limits']), els = new Set();
    for (let t = 0; t < 120; t++) {
      const code = [...defs].map(defOf).join('\n') + '\nvar limitRows=null;\n' + [...els].map((e) => `var ${e}=__el();`).join('') + '\nlimits({ wlimit: __K });';
      const ctx = { M, window: { __zh: zh }, ex: { ladder: () => ({ md: 0 }) }, __el: () => ({ innerHTML: '', textContent: '', dataset: {}, hidden: false, setAttribute() {} }), __K: K };
      try { vm.runInNewContext(code, ctx); return [...els].sort().map((e) => [e, ctx[e].innerHTML, ctx[e].dataset.en, ctx[e].dataset.zh, ctx[e].textContent]); }
      catch (e) { const m = /^(\w+) is not defined/.exec(e.message); if (!m) return 'threw: ' + e.message; (defOf(m[1]) ? defs : els).add(m[1]); }
    }
    return 'unresolved';
  };
  const count = (o) => { const seen = new Set(), st = [o]; while (st.length) { const x = st.pop(); if (!x || typeof x !== 'object' || seen.has(x)) continue; seen.add(x); for (const k in x) st.push(x[k]); } return seen; };
  const bad = [], sizes = [];
  for (const c of M.COPY_LIST) for (const f of M.FORK_LIST) {
    const Q = M.wiggleLimit(c, f); if (!Q) { bad.push('no rung 38 for ' + c.n + '/' + f.n); continue; }
    const V = M.viewKeep('limit', Q), K = (Z, d, g) => ({ j: 0, c, f, Q: Z, pending: false, d, circle: d >= 0 ? Z.circles[d] : null, picked: true, forkPicked: true, guess: g, ids: ['stand', 'one', 'more'], right: g === Z.choices.right });
    const tag = c.n + '/' + f.n;
    for (const [d, g] of [[-1, null], [4, 'stand'], [0, 'one'], [12, 'more']]) for (const zh of [false, true]) {
      const a = runLimits(K(Q, d, g), zh), b = runLimits(K(V, d, g), zh);
      if (!Array.isArray(a) || JSON.stringify(a) !== JSON.stringify(b)) bad.push(tag + ' text ' + d + ' ' + g + ' ' + zh + ': ' + String(a).slice(0, 120) + ' | ' + String(b).slice(0, 120));
      else if (g !== null && !a.some((x) => /<tr/.test(x[1]))) bad.push(tag + ' table not drawn');
    }
    // what the picture reads (mandel.js: R20 = RT.R, RT.circle, RT.Q.Ep.rays, RT.Q.rays64) and the row the table keeps
    const same = (x, y) => JSON.stringify(x, flatPairs) === JSON.stringify(y, flatPairs);
    // step 72: the picture draws the same points (rayTrace, the 4×-canvas cut at several sizes) from the flat rays as from the pairs
    const drawnSame = (F, R, P) => [1e-4, 1e-3, 1e-2, 0.1, 10].every((far) => F.length === R.length && F.every((ry, i) => { const a = [], b = []; M.rayTrace(ry, P, far, (x, y, n) => a.push(x, y, n)); M.rayTrace(R[i], P, far, (x, y, n) => b.push(x, y, n)); return a.length === b.length && a.every((v, j) => Object.is(v, b[j])); }));
    if (!['point', 'circles', 'choices', 'reads', 'order', 'changed'].every((k) => same(V[k], Q[k])) || !same(V.rays64, M.rayFlats(Q.rays64)) || !same(V.Ep.rays, M.rayFlats(Q.Ep.rays)) || !drawnSame(V.rays64, Q.rays64, Q.point) || !drawnSame(V.Ep.rays, Q.Ep.rays, Q.point) || !same(V.S.X.C, Q.S.X.C) ||
      !['mrays', 'point', 'size', 'turn', 'decades'].every((k) => same(V.R[k], Q.R[k])) || !same(M.rowKeep('limit', V), M.rowKeep('limit', Q))) bad.push(tag + ' paths differ');
    const all = count(Q), kept = count(V);
    if (V.view !== true || [...kept].some((o) => all.has(o)) || 'Ru' in V || 'Et' in V || 'F' in V || 'T' in V || kept.size * 4 > all.size) bad.push(tag + ' not a small, unshared projection: ' + kept.size + ' of ' + all.size);
    sizes.push(tag + ' ' + kept.size + '/' + all.size);
  }
  ok(bad.length === 0, 'rung 38: its view\'s projection (VIEW_KEEP) prints the same panel, guess, reveal and tables (EN and 繁中, 4 views a copy × fork) and the same picture paths as the whole entry, and shares no object with it (' + sizes.join(', ') + ')' + (bad.length ? ': ' + bad.slice(0, 4).join('; ') : ''));
  ok(M.viewKeep('limit', null) === null && (() => { try { M.viewKeep('nope', {}); return false; } catch (e) { return /no view nope/.test(e.message); } })(), 'viewKeep: a rung not yet worked out stays null, an unknown view throws');
  // The worker's reply for rung 38: the projection alone, unpacked whole on the page and filed as the limit entry; rung 37 still
  // gets its chain; wiggleBoth (the only page-side reader of the limit entry past the view) drops a projection first.
  {
    const ctx = { setTimeout: () => 0 }; vm.createContext(ctx); vm.runInContext(msrc, ctx); const P = ctx.OpenMathMandel;
    const [A] = M.COPY_LIST, f = M.FORK_LIST[0], Q = { c: A, f, choices: { right: 'stand' }, rays64: [[[0, 1], [2, 3]]], Ru: { heavy: [[1, 2]] }, Et: { rays: [] }, R: { mrays: [[[4, 5]]], point: [1, 2], top: 9 } };
    P.chainPut(A, f, { slim: true, c: A, f, caches: { wiggle: { t: 'w' }, ruler: { t: 'u' }, limit: Q } });
    const S38 = P.chainSlim(A, f, 38), S37 = P.chainSlim(A, f, 37), back = P.unpackGraph(structuredClone(S38.pack)).root.limit;
    const P2ctx = { setTimeout: () => 0 }; vm.createContext(P2ctx); vm.runInContext(msrc, P2ctx); const P2 = P2ctx.OpenMathMandel;
    P2.chainPut(A, f, { slim: true, c: A, f, pack: P.chainSlim(A, f, 38).pack });
    ok(S38.names.join() === 'limit' && back.view === true && back.rays64.length === 1 && Object.prototype.toString.call(back.rays64[0]) === '[object Float64Array]' && Array.from(back.rays64[0]).join() === '0,1,2,3' && !('Ru' in back) && !('Et' in back) && back.R.top === undefined && Object.prototype.toString.call(back.R.mrays[0]) === '[object Float64Array]' && back.R.mrays[0][1] === 5 &&
      S37.names.join() === 'ruler' && P.chainSlim(A, f, 27).names.join() === 'wiggle' && P2.limitReady(A, f) && P2.wiggleLimit(A, f).view === true && !P2.chainReady(37, A, f) &&
      /chainWhole\('limit', key\);\n    var Li = wiggleLimit\(c, f\);/.test(msrc) &&
      /if \(own && VIEW_KEEP\[own\] && key in chainCaches\[own\]\) caches\[own\] = viewKeep\(own, chainCaches\[own\]\[key\]\);/.test(msrc),
      'chainSlim(c, f, 38) sends the view\'s projection alone (no ruler, no Et, no R.top), the page files it as rung 38\'s entry and asks rung 37 anew (step 69: rung 37 its own projection, rung 27 the chain up to it); wiggleBoth drops a projection before working rung 39 out: ' + JSON.stringify([S38.names, S37.names]));
  }
  // The measure: ladder-longtasks open --heap [--snapshot=<dir>] reads the heap and names the retainers with the rung open.
  const lsrc = fs.readFileSync(path.join(__dirname, 'scripts', 'ladder-longtasks.mjs'), 'utf8');
  ok(/open-md\$\{md\}\.heapsnapshot/.test(lsrc) && /res\.heldOpen = await T\.ev\('window\.OpenMathMandel\.chainHeld\(\)'\)/.test(lsrc), 'ladder-longtasks open --heap --snapshot=<dir>: the heap, the chains held and the retainers with the rung open');
}

// --- Step 69: rungs 28–37 keep only the part of their chain their view reads ---
// Live, rung 37 open held 61.4 MB with the one chain it reads, rungs 30–36 38.7–57.4 MB the same way. ladder-longtasks record
// (a recording Proxy over each landed entry; open, guess, table, every copy, fork, side, depth, zoom and circle pick) found
// each rung's view reads its own entry alone, and of it a small part: VIEW_KEEP fine … ruler. The seams: the panel (EN and
// 繁中, 4 views, reveal and table) prints the same text from the projection as from the whole entry on all 12 copy × fork;
// the picture's paths and the table's row are equal; the projection shares no object and is a small part; chainSlim(…, md)
// sends it alone; every builder one rung up drops a projection before building on it (chainWhole), and a page-side build
// over a projection gives the whole numbers.
{
  const vm = require('vm'), esrc = fs.readFileSync(path.join(__dirname, 'explorer.js'), 'utf8'), msrc = fs.readFileSync(path.join(__dirname, 'mandel.js'), 'utf8');
  const defOf = (name) => {
    let i = esrc.indexOf('\nfunction ' + name + '(');
    if (i >= 0) { i++; let d = 0, j = esrc.indexOf('{', i); for (; j < esrc.length; j++) { if (esrc[j] === '{') d++; else if (esrc[j] === '}' && --d === 0) break; } return esrc.slice(i, j + 1); }
    i = esrc.indexOf('\nvar ' + name + '='); return i >= 0 ? esrc.slice(i + 1, esrc.indexOf('\n', i + 1)) : null;
  };
  // [panel, ladder key, the entry's own field on it, aliases the ladder hands on (mandel.js L.w*), guesses, picture paths]
  const RUNGS = {
    28: ['fines', 'wfine', 'F', ['T', 'S', 'R'], ['out', 'stays', 'in'], ['rays']],
    29: ['leaves', 'wleave', 'L', ['F', 'T', 'S', 'R'], ['further', 'close', 'nearer'], ['T.rays.solved', 'F.rays']],
    30: ['signs', 'wsign', 'G', ['F', 'T', 'S', 'R'], ['close', 'better', 'worse'], ['rays', 'moved']],
    31: ['curves', 'wcurve', 'Q', ['G', 'F', 'T', 'S', 'R'], ['close', 'better', 'worse'], ['G.rays', 'G.moved']],
    32: ['finers', 'wfiner', 'Q', ['Cv', 'G', 'F', 'T', 'S', 'R'], ['shrinks', 'stays', 'grows'], ['rays', 'moved']],
    33: ['solveds', 'wsolved', 'Q', ['Fr', 'F', 'T', 'S', 'R'], ['close', 'better', 'worse'], ['Fr.rays', 'rays']],
    34: ['fourths', 'wfourth', 'Q', ['Sv', 'F', 'T', 'S', 'R'], ['close', 'better', 'worse'], ['Sv.rays', 'rays']],
    35: ['etas', 'weta', 'Q', ['Fo', 'Sv', 'F', 'T', 'S', 'R'], ['close', 'better', 'worse'], ['Fo.rays', 'rays']],
    36: ['epss', 'weps', 'Q', ['Et', 'Fo', 'F', 'T', 'S', 'R'], ['under', 'stays', 'grows'], ['Et.rays', 'rays']],
    37: ['rulers', 'wruler', 'Q', ['Ep', 'Et', 'F', 'T', 'S', 'R'], ['under', 'stays', 'grows'], ['Ep.rays', 'rays32']]
  };
  const FN = { 28: 'wiggleFine', 29: 'wiggleLeave', 30: 'wiggleSign', 31: 'wiggleCurve', 32: 'wiggleFiner', 33: 'wiggleSolved', 34: 'wiggleFourth', 35: 'wiggleEta', 36: 'wiggleEps', 37: 'wiggleRuler' };
  const runPanel = (fn, lk, K, zh) => {
    const defs = new Set([fn]), els = new Set();
    for (let t = 0; t < 160; t++) {
      const code = [...defs].map(defOf).join('\n') + '\n' + [...els].map((e) => `var ${e}=__el();`).join('') + `\n${fn}({ ${lk}: __K });`;
      const ctx = { M, window: { __zh: zh }, ex: { ladder: () => ({ md: 0 }) }, __el: () => ({ innerHTML: '', textContent: '', dataset: {}, hidden: false, clientWidth: 360, setAttribute() {} }), __K: K };
      try { vm.runInNewContext(code, ctx); return [...els].sort().map((e) => [e, ctx[e].innerHTML, ctx[e].dataset.en, ctx[e].dataset.zh, ctx[e].textContent, ctx[e].hidden]); }
      catch (e) { const m = /^(\w+) is not defined/.exec(e.message); if (!m) return 'threw: ' + e.message; (defOf(m[1]) ? defs : els).add(m[1]); }
    }
    return 'unresolved';
  };
  const at = (Q, p) => p.split('.').reduce((v, k) => (v == null ? v : v[k]), Q), same = (x, y) => JSON.stringify(x, flatPairs) === JSON.stringify(y, flatPairs);
  const count = (o) => { const seen = new Set(), st = [o]; while (st.length) { const x = st.pop(); if (!x || typeof x !== 'object' || seen.has(x)) continue; seen.add(x); for (const k in x) st.push(x[k]); } return seen; };
  for (const md of Object.keys(RUNGS).map(Number)) {
    const [fn, lk, own, alias, ids, pic] = RUNGS[md], n = M.CHAIN_RUNGS[md], bad = [], sizes = [];
    if (!M.VIEW_KEEP[n]) { ok(false, `rung ${md}: VIEW_KEEP names ${n}`); continue; }
    const pairs = []; for (const c of M.COPY_LIST) for (const f of M.FORK_LIST) pairs.push([c, f, M[FN[md]](c, f)]);  // every row ready: the table draws from M both ways
    for (const [c, f, Q] of pairs) {
      const tag = c.n + '/' + f.n; if (!Q) { bad.push('no rung ' + md + ' for ' + tag); continue; }
      const V = M.viewKeep(n, Q);
      const K = (Z, d, g) => { const k = { j: 0, c, f, pending: false, d, circle: d >= 0 ? Z.circles[d] : null, picked: true, forkPicked: true, guess: g, ids, right: g === Z.choices.right }; k[own] = Z; alias.forEach((a) => { k[a] = Z[a]; }); return k; };
      for (const [d, g] of [[-1, null], [2, ids[0]], [0, ids[1]], [Q.circles.length - 1, ids[2]]]) for (const zh of [false, true]) {
        const a = runPanel(fn, lk, K(Q, d, g), zh), b = runPanel(fn, lk, K(V, d, g), zh);
        if (!Array.isArray(a) || JSON.stringify(a) !== JSON.stringify(b)) bad.push(tag + ' text ' + d + ' ' + g + ' ' + zh + ': ' + String(a).slice(0, 100) + ' | ' + String(b).slice(0, 100));
        else if (g !== null && !a.some((x) => /<tr/.test(x[1]))) bad.push(tag + ' table not drawn');
      }
      // what the picture reads (mandel.js: R20 = RT.R, RT.circle, pred20) and the row the table keeps
      if (!pic.every((p) => same(at(V, p), at(Q, p))) || !['mrays', 'point', 'size', 'turn'].every((k) => same(V.R[k], Q.R[k])) || !same(V.circles, Q.circles) || !same(M.rowKeep(n, V), M.rowKeep(n, Q))) bad.push(tag + ' paths differ');
      const all = count(Q), kept = count(V);
      if (V.view !== true || [...kept].some((o) => all.has(o)) || kept.size * 8 > all.size) bad.push(tag + ' not a small, unshared projection: ' + kept.size + ' of ' + all.size);
      sizes.push(tag + ' ' + kept.size + '/' + all.size);
    }
    ok(bad.length === 0, `rung ${md}: its view's projection (VIEW_KEEP ${n}) prints the same panel, guess, reveal and table (EN and 繁中, 4 views a copy × fork) and the same picture paths and row as the whole entry, and shares no object with it (${sizes.slice(-4).join(', ')} …)` + (bad.length ? ': ' + bad.slice(0, 3).join('; ') : ''));
  }
  // chainSlim(c, f, md) sends rung md's projection alone; every builder one rung up drops a projection first (chainWhole).
  {
    const ctx = { setTimeout: () => 0 }; vm.createContext(ctx); vm.runInContext(msrc, ctx); const P = ctx.OpenMathMandel;
    const [A] = M.COPY_LIST, f = M.FORK_LIST[0], caches = {};
    M.CHAIN.forEach((k) => { caches[k] = { t: k, circles: [{ s: 1 }], heavy: [[1, 2]] }; });
    P.chainPut(A, f, { slim: true, c: A, f, caches });
    const names = Object.fromEntries(Object.keys(RUNGS).map((md) => [md, P.chainSlim(A, f, +md).names.join()]));
    const back = P.unpackGraph(structuredClone(P.chainSlim(A, f, 37).pack)).root.ruler;
    const guards = [['leave', 'fine', 'F'], ['sign', 'leave', 'L'], ['curve', 'sign', 'G'], ['finer', 'curve', 'Cv'], ['solved', 'finer', 'Fr'], ['fourth', 'solved', 'Sv'], ['eta', 'fourth', 'Fo'], ['eps', 'eta', 'Et'], ['ruler', 'eps', 'Q'], ['limit', 'ruler', 'Ru']]
      .filter(([o, b, v]) => !new RegExp(`chainWhole\\('${b}', key\\);[^\\n]*\\n    var ${v} = wiggle${b[0].toUpperCase() + b.slice(1)}\\(c, f\\); if \\(!${v}\\) return \\(${o}Cache\\[key\\] = null\\);`).test(msrc)).map((x) => x[0]);
    ok(Object.keys(RUNGS).every((md) => names[md] === M.CHAIN_RUNGS[md]) && back.view === true && JSON.stringify(back.circles) === '[{"s":1}]' && !('heavy' in back) && !('t' in back) &&
      P.chainSlim(A, f, 27).names.join() === 'whole' && guards.length === 0 &&
      /function chainWhole\(n, key\) \{ var C = chainCaches\[n\]; if \(C && C\[key\] && C\[key\]\.view\) delete C\[key\]; \}/.test(msrc),
      'chainSlim(c, f, md) sends rungs 28–37 their view\'s projection alone (step 70: rung 27 too); wiggleLeave … wiggleLimit each drop a projection below them before building (chainWhole)' + (guards.length ? '; unguarded: ' + guards.join(',') : '') + ': ' + JSON.stringify(names));
  }
  // A page-side build over a projection (the worker gone): rung 37's projection filed, then wiggleLimit on this thread gives
  // the whole numbers (it drops the projection, works rung 37 out whole), and rung 37's own entry is whole after it.
  {
    const ctx = { setTimeout: () => 0 }; vm.createContext(ctx); vm.runInContext(msrc, ctx); const P = ctx.OpenMathMandel;
    const c = { k: 3, n: 7 }, f = { k: 1, n: 2 }, W = require(path.join(__dirname, 'mandel.js'));
    P.chainPut(c, f, { slim: true, c, f, pack: W.chainSlim(c, f, 37).pack });
    const was = P.wiggleRuler(c, f).view === true, L = P.wiggleLimit(c, f), Ru = P.wiggleRuler(c, f);
    const sameDeep = (a, b, seen = new Map(), p = '') => {
      if (typeof a === 'function') return typeof b === 'function' ? null : p + ' (function lost)';
      if (a === null || typeof a !== 'object') return Object.is(a, b) ? null : `${p}: ${a} vs ${b}`;
      if (b === null || typeof b !== 'object' || Array.isArray(a) !== Array.isArray(b)) return p + ' (shape)';
      if (seen.has(a)) return seen.get(a) === b ? null : p + ' (sharing lost)';
      seen.set(a, b);
      const ka = Object.keys(a), kb = Object.keys(b);
      if (ka.length !== kb.length || ka.some((k, i) => k !== kb[i])) return p + ' (keys)';
      for (const k of ka) { if (k === 'ms') continue; const d = sameDeep(a[k], b[k], seen, p + '.' + k); if (d) return d; }
      return null;
    };
    const dL = sameDeep(M.wiggleLimit(c, f), L);
    ok(was && Ru.view === undefined && dL === null, 'with no worker, wiggleLimit over a filed rung-37 projection drops it and builds on the whole entry: the same numbers as the whole chain (timings aside)' + (dL ? ': first difference at ' + dL : ''));
  }
  // Each rung's guess handler (and its ladder view) asks for its own entry, never one below it: a rung-29 guess once checked
  // rung 28's fineReady, which a projection reply does not file (live check after step 69's first build: the guess did nothing).
  {
    const RD = { 28: 'fineReady', 29: 'leaveReady', 30: 'signReady', 31: 'curveReady', 32: 'finerReady', 33: 'solvedReady', 34: 'fourthReady', 35: 'etaReady', 36: 'epsReady', 37: 'rulerReady', 38: 'limitReady' };
    const wrong = Object.keys(RD).filter((md) => {
      const g = new RegExp(`if \\(md !== ${md} \\|\\| \\w+Guess !== null \\|\\| !(\\w+)\\(copyNow\\(\\), forkNow\\(\\)\\)`).exec(msrc), v = new RegExp(`ok${md} = (\\w+)\\(cm${md}, fm${md}\\)`).exec(msrc);
      return !g || g[1] !== RD[md] || !v || v[1] !== RD[md];
    });
    ok(wrong.length === 0, 'rungs 28–38: the guess handler and the ladder view each check the rung\'s own entry (rung 29: leaveReady, not fineReady)' + (wrong.length ? '; wrong on ' + wrong.join(',') : ''));
  }
  // The measure: ladder-longtasks record patches mandel.js in flight (nothing shipped) and names the paths each view reads.
  const lsrc = fs.readFileSync(path.join(__dirname, 'scripts', 'ladder-longtasks.mjs'), 'utf8');
  ok(/open\|table\|pick\|record/.test(lsrc) && /Fetch\.fulfillRequest/.test(lsrc) && /window\.__rec\(S\.caches\)/.test(lsrc) && msrc.includes(lsrc.match(/const REC_ANCHOR = '([^\n]*)';/)[1]) && !/__rec/.test(msrc),
    'ladder-longtasks record: chainPut\'s anchor is in mandel.js, the hook is patched in flight, and mandel.js ships no __rec');
}

// --- Step 70: rungs 20–27 keep only the part of their chain their view reads ---
// Live after step 69, rungs 20–27 still got the whole chain up to the rung (rung 27 open 19.0 MB, 25 and 26 17.3, 23 and 24
// 11.6). ladder-longtasks record over rungs 20–27 and 39 found each view reads its own entry alone (rung 21: the log entry of
// each of its copy's forks; rung 39: rung 24's reach entry), none written: VIEW_KEEP rate … whole. The seams: the panel (EN
// and 繁中, 4 views, reveal and table) prints the same text from the projection as from the whole entry on all 12 copy × fork;
// the table's row is equal; rung 39's reads of the reach entry are kept; the projection shares no object and is a small
// part; chainSlim(…, md) sends it alone; every builder one rung up drops a projection first, and a page-side build over
// projections gives the whole numbers.
{
  const vm = require('vm'), esrc = fs.readFileSync(path.join(__dirname, 'explorer.js'), 'utf8'), msrc = fs.readFileSync(path.join(__dirname, 'mandel.js'), 'utf8');
  const defOf = (name) => {
    let i = esrc.indexOf('\nfunction ' + name + '(');
    if (i >= 0) { i++; let d = 0, j = esrc.indexOf('{', i); for (; j < esrc.length; j++) { if (esrc[j] === '{') d++; else if (esrc[j] === '}' && --d === 0) break; } return esrc.slice(i, j + 1); }
    i = esrc.indexOf('\nvar ' + name + '='); return i >= 0 ? esrc.slice(i + 1, esrc.indexOf('\n', i + 1)) : null;
  };
  // [panel, ladder key, the entry's own field on it, aliases the ladder hands on (mandel.js L.*), guesses (null: the entry's own choices), circles (else decades)]
  const RUNGS = {
    20: ['rates', 'rate', 'R', [], null, false],
    21: ['logs', 'wlog', 'G', ['R'], null, false],
    22: ['starts', 'wstart', 'G', ['R'], ['less', 'same', 'few', 'ten'], false],
    23: ['seconds', 'wsecond', 'S', ['G', 'R'], ['barely', 'part', 'close', 'over'], false],
    24: ['reaches', 'wreach', 'X', ['S', 'R'], ['barely', 'two', 'more', 'edge'], true],
    25: ['thirds', 'wthird', 'T', ['S', 'R'], ['nearer', 'same', 'further'], true],
    26: ['pasts', 'wpast', 'V', ['T', 'S', 'R'], ['whole', 'most', 'soon'], true],
    27: ['wholes', 'wwhole', 'W', ['T', 'S', 'R'], ['whole', 'further', 'same'], true]
  };
  const FN = { 20: 'wiggleRate', 21: 'wiggleLog', 22: 'wiggleStart', 23: 'wiggleSecond', 24: 'wiggleReach', 25: 'wiggleThird', 26: 'wigglePast', 27: 'wiggleWhole' };
  const runPanel = (fn, lk, K, zh) => {
    const defs = new Set([fn]), els = new Set();
    for (let t = 0; t < 160; t++) {
      const code = [...defs].map(defOf).join('\n') + '\n' + [...els].map((e) => `var ${e}=__el();`).join('') + `\n${fn}({ ${lk}: __K });`;
      const ctx = { M, window: { __zh: zh }, ex: { ladder: () => ({ md: 0 }) }, __el: () => ({ innerHTML: '', textContent: '', dataset: {}, hidden: false, clientWidth: 360, setAttribute() {} }), __K: K };
      try { vm.runInNewContext(code, ctx); return [...els].sort().map((e) => [e, ctx[e].innerHTML, ctx[e].dataset.en, ctx[e].dataset.zh, ctx[e].textContent, ctx[e].hidden]); }
      catch (e) { const m = /^(\w+) is not defined/.exec(e.message); if (!m) return 'threw: ' + e.message; (defOf(m[1]) ? defs : els).add(m[1]); }
    }
    return 'unresolved';
  };
  const same = (x, y) => JSON.stringify(x, flatPairs) === JSON.stringify(y, flatPairs);
  const count = (o) => { const seen = new Set(), st = [o]; while (st.length) { const x = st.pop(); if (!x || typeof x !== 'object' || seen.has(x)) continue; seen.add(x); for (const k in x) st.push(x[k]); } return seen; };
  for (const md of Object.keys(RUNGS).map(Number)) {
    const [fn, lk, own, alias, ids0, circ] = RUNGS[md], n = M.CHAIN_RUNGS[md], bad = [], sizes = [];
    if (!M.VIEW_KEEP[n]) { ok(false, `rung ${md}: VIEW_KEEP names ${n}`); continue; }
    for (const c of M.COPY_LIST) for (const f of M.FORK_LIST) {
      const tag = c.n + '/' + f.n, Q = M[FN[md]](c, f); if (!Q) { bad.push('no rung ' + md + ' for ' + tag); continue; }
      const V = M.viewKeep(n, Q), view = (Z) => (md === 21 ? (h) => (h === f ? Z : M.viewKeep(n, M.wiggleLog(c, h))) : null);
      const ids = md === 20 ? Q.choices.map((q) => q.id) : md === 21 ? M.FORK_LIST.map(M.copyKey).concat(['same']) : ids0;
      const K = (Z, d, g, whole) => {
        const k = { j: 0, c, f, pending: false, d, picked: true, forkPicked: true, guess: g, ids };
        k[own] = Z; alias.forEach((a) => { k[a] = Z[a]; });
        if (circ) k.circle = d >= 0 ? Z.circles[d] : null;
        if (md === 20) k.right = g === 'less';
        else if (md === 21) {
          // rung 21 reads the log entry of every fork of its copy (mandel.js logChoices and drifts): each one whole, or each its projection
          const Ls = M.FORK_LIST.map((h) => (whole ? M.wiggleLog(c, h) : view(Z)(h))), best = Ls.reduce((a, L) => (L.predicted > a.predicted ? L : a));
          k.choices = g !== null ? { forks: Ls, right: M.copyKey(best.f), ids } : null; k.right = k.choices ? g === k.choices.right : false;
          k.drifts = M.FORK_LIST.map((h, i) => ({ f: h, drift: Ls[i].drift, size: Ls[i].size }));
        } else k.right = g !== null ? g === Z.choices.right : false;
        return k;
      };
      const last = circ ? Q.circles.length - 1 : M.RATE_DECADES;
      for (const [d, g] of [[-1, null], [2, ids[0]], [0, ids[1]], [last, ids[ids.length - 1]]]) for (const zh of [false, true]) {
        const a = runPanel(fn, lk, K(Q, d, g, true), zh), b = runPanel(fn, lk, K(V, d, g, false), zh);
        if (!Array.isArray(a) || JSON.stringify(a) !== JSON.stringify(b)) bad.push(tag + ' text ' + d + ' ' + g + ' ' + zh + ': ' + String(a).slice(0, 100) + ' | ' + String(b).slice(0, 100));
      }
      // what the picture reads (R's rays, point, size and turn) and the row the table keeps
      const R0 = md === 20 ? Q : Q.R, R1 = md === 20 ? V : V.R;
      if (!['mrays', 'point', 'size', 'turn'].every((k) => same(R1[k], R0[k])) || (M.ROW_KEEP[n] && !same(M.rowKeep(n, V), M.rowKeep(n, Q)))) bad.push(tag + ' paths differ');
      const all = count(Q), kept = count(V);
      if (V.view !== true || [...kept].some((o) => all.has(o)) || kept.size * 4 > all.size) bad.push(tag + ' not a small, unshared projection: ' + kept.size + ' of ' + all.size);
      sizes.push(tag + ' ' + kept.size + '/' + all.size);
    }
    ok(bad.length === 0, `rung ${md}: its view's projection (VIEW_KEEP ${n}) prints the same panel, guess, reveal and table (EN and 繁中, 4 views a copy × fork${md === 21 ? ', every fork\'s log entry' : ''}) and the same picture paths and row as the whole entry, and shares no object with it (${sizes.slice(-3).join(', ')} …)` + (bad.length ? ': ' + bad.slice(0, 3).join('; ') : ''));
  }
  // Rung 39 reads rung 24's entry (chainAsk(24)): the reach projection keeps every path its picture and circles read (ladder-longtasks record 39).
  {
    const REC39 = ['R.mrays', 'R.point', 'R.size', 'R.turn', 'circles.*.mcuts', 'circles.*.mcuts2', 'circles.*.r'];
    const at = (Q, p) => p.split('.').reduce((v, k) => (v == null ? v : k === '*' ? v : Array.isArray(v) && k !== 'length' ? v.map((x) => x[k]) : v[k]), Q);
    const bad = [];
    for (const c of M.COPY_LIST) for (const f of M.FORK_LIST) { const X = M.wiggleReach(c, f), V = M.viewKeep('reach', X); REC39.forEach((p) => { if (!same(at(V, p), at(X, p)) || at(X, p) === undefined) bad.push(c.n + '/' + f.n + ' ' + p); }); }
    ok(bad.length === 0 && /if \(!r39\) bothReachAsk\(cm39, fm39, chainLanded\);/.test(msrc), 'rung 39: the reach projection rung 24 sends keeps what rung 39\'s view reads of it (rays, point, size, turn, each circle\'s cuts and r)' + (bad.length ? ': ' + bad.slice(0, 4).join('; ') : ''));
  }
  // chainSlim(c, f, md) sends rungs 20–27 their projection alone; every builder one rung up drops a projection first (chainWhole).
  {
    const ctx = { setTimeout: () => 0 }; vm.createContext(ctx); vm.runInContext(msrc, ctx); const P = ctx.OpenMathMandel;
    const [A] = M.COPY_LIST, f = M.FORK_LIST[0], caches = {};
    M.CHAIN.forEach((k) => { caches[k] = { t: k, circles: [{ s: 1 }], heavy: [[1, 2]] }; });
    P.chainPut(A, f, { slim: true, c: A, f, caches });
    const names = Object.fromEntries(Object.keys(RUNGS).map((md) => [md, P.chainSlim(A, f, +md).names.join()]));
    const backs = Object.keys(RUNGS).map((md) => P.unpackGraph(structuredClone(P.chainSlim(A, f, +md).pack)).root[M.CHAIN_RUNGS[md]]);
    const guards = [['log', 'rate', 'R'], ['start', 'rate', 'R'], ['second', 'start', 'G'], ['reach', 'second', 'S'], ['third', 'reach', 'X'], ['past', 'third', 'T'], ['whole', 'past', 'V'], ['fine', 'whole', 'W']]
      .filter(([o, b, v]) => !new RegExp(`chainWhole\\('${b}', key\\);[^\\n]*\\n    var ${v} = wiggle${b[0].toUpperCase() + b.slice(1)}\\(c, f\\); if \\(!${v}\\) return \\(${o}Cache\\[key\\] = null\\);`).test(msrc)).map((x) => x[0]);
    const logGuard = /chainWhole\('log', key\);[^\n]*\n    var V = W\.V, X = V\.X, R = V\.R, P = V\.point, pair = V\.pair, Lg = wiggleLog\(c, f\);/.test(msrc);
    ok(Object.keys(RUNGS).every((md) => names[md] === M.CHAIN_RUNGS[md]) && backs.every((b) => b.view === true && !('heavy' in b) && !('t' in b)) && P.chainSlim(A, f).names.length === M.CHAIN.length && guards.length === 0 && logGuard,
      'chainSlim(c, f, md) sends rungs 20–27 their view\'s projection alone (no md: every entry); wiggleLog … wiggleFine each drop a projection below them before building (chainWhole), wiggleFine rung 21\'s log too' + (guards.length ? '; unguarded: ' + guards.join(',') : '') + (logGuard ? '' : '; log unguarded') + ': ' + JSON.stringify(names));
  }
  // A page-side build over projections (the worker gone): every one of rungs 20–27's projections filed, then wiggleFine on this
  // thread gives the whole numbers (each builder drops the projection below it and works it out whole), and the entries are whole after.
  {
    const ctx = { setTimeout: () => 0 }; vm.createContext(ctx); vm.runInContext(msrc, ctx); const P = ctx.OpenMathMandel;
    const c = { k: 3, n: 7 }, f = { k: 1, n: 2 }, W = require(path.join(__dirname, 'mandel.js'));
    Object.keys(RUNGS).forEach((md) => P.chainPut(c, f, { slim: true, c, f, pack: W.chainSlim(c, f, +md).pack }));
    const was = Object.keys(RUNGS).every((md) => P[FN[md]](c, f).view === true), Fi = P.wiggleFine(c, f);
    const sameDeep = (a, b, seen = new Map(), p = '') => {
      if (typeof a === 'function') return typeof b === 'function' ? null : p + ' (function lost)';
      if (a === null || typeof a !== 'object') return Object.is(a, b) ? null : `${p}: ${a} vs ${b}`;
      if (b === null || typeof b !== 'object' || Array.isArray(a) !== Array.isArray(b)) return p + ' (shape)';
      if (seen.has(a)) return seen.get(a) === b ? null : p + ' (sharing lost)';
      seen.set(a, b);
      const ka = Object.keys(a), kb = Object.keys(b);
      if (ka.length !== kb.length || ka.some((k, i) => k !== kb[i])) return p + ' (keys)';
      for (const k of ka) { if (k === 'ms') continue; const d = sameDeep(a[k], b[k], seen, p + '.' + k); if (d) return d; }
      return null;
    };
    const dF = sameDeep(M.wiggleFine(c, f), Fi), after = Object.keys(RUNGS).filter((md) => P[FN[md]](c, f).view);
    ok(was && dF === null && after.length === 0, 'with no worker, wiggleFine over filed rung 20–27 projections drops each and builds on whole entries: the same numbers as the whole chain (timings aside), every entry whole after' + (dF ? ': first difference at ' + dF : '') + (after.length ? '; still a projection: ' + after.join(',') : ''));
  }
  // Each rung's guess handler and ladder view check the rung's own entry (rung 21: every fork's), never one below it.
  {
    const wrong = [22, 23, 24, 25, 26, 27].filter((md) => !new RegExp(`if \\(md !== ${md} \\|\\| \\w+Guess !== null \\|\\| !chainReady\\(${md}, copyNow\\(\\), forkNow\\(\\)\\)`).test(msrc) || !new RegExp(`ok${md} = chainReady\\(${md}, cm${md}, fm${md}\\)`).test(msrc));
    ok(wrong.length === 0 && /var R = md === 20 && chainReady\(20, copyNow\(\), forkNow\(\)\) && wiggleRate\(copyNow\(\), forkNow\(\)\);/.test(msrc) && /FORK_LIST\.every\(function \(f\) \{ return chainReady\(21, copyNow\(\), f\); \}\)/.test(msrc),
      'rungs 20–27: the guess handler and the ladder view each check the rung\'s own entry (rung 21: every fork\'s log)' + (wrong.length ? '; wrong on ' + wrong.join(',') : ''));
  }
  // The copy leaves the source's [x, y] pairs as V8 made them (double elements): viewKeep / rowKeep read an array's elements with
  // .at(), as packGraph does (step 45). A keyed load there turned every pair of rung 24's rays into object elements in the
  // worker, before rung 39 was worked out (chainAsk(24) is asked first): rung 39 answered in 41–45 s, not 18–20 s (live A/B).
  {
    const code = `const fs = require('fs'), vm = require('vm'), ctx = { setTimeout: () => 0 }; vm.createContext(ctx); vm.runInContext(fs.readFileSync(${JSON.stringify(path.join(__dirname, 'mandel.js'))}, 'utf8'), ctx);
      const P = ctx.OpenMathMandel, c = { k: 3, n: 7 }, f = { k: 1, n: 2 }, X = P.wiggleReach(c, f), pairs = [];
      const walk = (v, d) => { if (!Array.isArray(v) || d > 6) return; if (v.length === 2 && typeof v[0] === 'number') { pairs.push(v); return; } v.forEach((x) => walk(x, d + 1)); };
      walk(X.S.rays.cross, 0); walk(X.S.rays.first, 0); walk(X.R.mrays, 0);
      const dbl = () => pairs.filter((q) => %HasDoubleElements(q)).length, before = dbl();
      const V = P.viewKeep('reach', X); P.viewKeep('reach', X); P.rowKeep('reach', X);
      const holes = P.viewKeep('rate', { mrays: [[1, 2], , [3, 4, 5]], X: { C: { hi: [1, 2], lo: [3, 4] } } });
      console.log(JSON.stringify({ n: pairs.length, before, after: dbl(), hole: !(1 in holes.mrays) && holes.mrays.length === 3 && holes.mrays[2].join() === '3,4,5' && holes.mrays[0].join() === '1,2' }));`;
    let r = {}; try { r = JSON.parse(require('child_process').execFileSync(process.execPath, ['--allow-natives-syntax', '-e', code], { encoding: 'utf8' })); } catch (e) { r = { err: e.message.slice(0, 200) }; }
    ok(r.n > 1000 && r.before > 1000 && r.after === r.before && r.hole === true && /var a0 = v\.length === 2 \? v\.at\(0\) : null, a1 = v\.length === 2 \? v\.at\(1\) : null;\n      if \(typeof a0 === 'number' && typeof a1 === 'number'\) \{ if \(\(n\.k \+= 2\)/.test(msrc),
      'viewKeep / rowKeep leave rung 24\'s [x, y] pairs with double elements (' + r.before + ' of ' + r.n + ' before, ' + r.after + ' after; step 69\'s keyed copy turned them all), holes kept' + (r.err ? ': ' + r.err : ''));
  }
  // The measure: record waits for a 12-row table only where the rung has one, and counts each landed entry's objects beside the ones read.
  const lsrc = fs.readFileSync(path.join(__dirname, 'scripts', 'ladder-longtasks.mjs'), 'utf8');
  ok(/Date\.now\(\) - t1 > 5000 && !\(await T\.ev\(`!!document\.querySelector\('#mRung\$\{md\} tbody tr'\)`\)\)\) break;/.test(lsrc) && /res\.all = await T\.ev\('window\.__recAll'\)/.test(lsrc) && !/__rec/.test(msrc),
    'ladder-longtasks record: a rung with no 12-row table (20, 21) is not waited on, each entry\'s objects are counted beside the ones read; mandel.js ships no __rec');
}

// --- Step 71: rung 39 reads rung 24's entry through the narrower projection its view reads ---
// Live after step 70, rung 39 open held 7.0 MB: its own answer 3.56 MB (rays64 2.84, rays16 0.71, circles 0.01: the picture
// draws every ray to 4× the canvas, so it keeps them all) and rung 24's reach projection, whose S.rays.cross and .first (2.12 MB)
// rung 39 never reads (ladder-longtasks record 39: R's rays, point, size and turn, each circle's cuts and r, and the bare alias S).
// The seams: VIEW_KEEP.reach39 keeps those paths (view: 39); chainSlim(…, 24, 39) sends it alone; it serves rung 39 only
// (chainReady(24) refuses it, a wider reply replaces it, a narrower one never replaces a wider); with no worker chainWork(24)
// drops it and works the entry out whole; the ladder view, worker and record measure are wired to it.
{
  const vm = require('vm'), msrc = fs.readFileSync(path.join(__dirname, 'mandel.js'), 'utf8'), wsrc = fs.readFileSync(path.join(__dirname, 'both-worker.js'), 'utf8');
  const same = (x, y) => JSON.stringify(x, flatPairs) === JSON.stringify(y, flatPairs);
  const REC39 = ['R.mrays', 'R.point', 'R.size', 'R.turn', 'circles.*.mcuts', 'circles.*.mcuts2', 'circles.*.r'];
  const at = (Q, p) => p.split('.').reduce((v, k) => (v == null ? v : k === '*' ? v : Array.isArray(v) && k !== 'length' ? v.map((x) => x[k]) : v[k]), Q);
  const count = (o) => { const seen = new Set(), st = [o]; while (st.length) { const x = st.pop(); if (!x || typeof x !== 'object' || seen.has(x)) continue; seen.add(x); for (const k in x) st.push(x[k]); } return seen; };
  const bad = [], sizes = [], weigh = (set) => [...set].reduce((a, o) => a + (ArrayBuffer.isView(o) ? o.length >> 1 : 1), 0);  // step 73: a flat ray weighs its points
  for (const c of M.COPY_LIST) for (const f of M.FORK_LIST) {
    const X = M.wiggleReach(c, f), V = M.viewKeep('reach39', X), W = M.viewKeep('reach', X), tag = c.n + '/' + f.n;
    REC39.forEach((p) => { if (at(X, p) === undefined || !same(at(V, p), at(X, p))) bad.push(tag + ' ' + p); });
    const kept = count(V), wide = count(W), all = count(X);
    if (V.view !== 39 || 'S' in V || [...kept].some((o) => all.has(o)) || weigh(kept) * 2 > weigh(wide)) bad.push(tag + ' not a small, unshared projection: ' + weigh(kept) + ' of ' + weigh(wide));
    sizes.push(tag + ' ' + weigh(kept) + '/' + weigh(wide));
  }
  ok(bad.length === 0 && /reach39: 'R\.mrays R\.point R\.size R\.turn circles\.\*\.mcuts circles\.\*\.mcuts2 circles\.\*\.r'/.test(msrc),
    'rung 39: VIEW_KEEP.reach39 keeps every path its view reads of rung 24\'s entry, the same values, no S, view: 39, sharing no object, under half of rung 24\'s own projection (' + sizes.slice(-3).join(', ') + ' …)' + (bad.length ? ': ' + bad.slice(0, 4).join('; ') : ''));
  // the worker's side and the page's filing
  {
    const ctx = { setTimeout: () => 0 }; vm.createContext(ctx); vm.runInContext(msrc, ctx); const P = ctx.OpenMathMandel;
    const c = { k: 3, n: 7 }, f = { k: 1, n: 2 }, Wm = require(path.join(__dirname, 'mandel.js'));
    Wm.wiggleReach(c, f);
    const narrow = Wm.chainSlim(c, f, 24, 39), wide = Wm.chainSlim(c, f, 24), back = P.unpackGraph(structuredClone(narrow.pack)).root.reach;
    const r = [];
    r.push(narrow.names.join() === 'reach' && back.view === 39 && !('S' in back));
    P.chainPut(c, f, { slim: true, c, f, pack: Wm.chainSlim(c, f, 24, 39).pack });
    r.push(P.bothReachReady(c, f) === true && P.chainReady(24, c, f) === false && P.wiggleReach(c, f).view === 39);
    P.chainPut(c, f, { slim: true, c, f, pack: wide.pack });
    r.push(P.chainReady(24, c, f) === true && P.wiggleReach(c, f).view === true && 'S' in P.wiggleReach(c, f));
    P.chainPut(c, f, { slim: true, c, f, pack: Wm.chainSlim(c, f, 24, 39).pack });
    r.push(P.wiggleReach(c, f).view === true);  // a narrower reply never replaces a wider one
    // with no worker: chainWork(24) drops a filed rung-39 projection and works the entry out whole
    const ctx2 = { setTimeout: () => 0 }; vm.createContext(ctx2); vm.runInContext(msrc, ctx2); const P2 = ctx2.OpenMathMandel;
    P2.chainPut(c, f, { slim: true, c, f, pack: Wm.chainSlim(c, f, 24, 39).pack });
    const Xw = P2.chainWork(24, c, f);
    r.push(Xw && Xw.view === undefined && P2.chainReady(24, c, f) === true && same(Xw.point, Wm.wiggleReach(c, f).point) && Xw.circles.length === Wm.wiggleReach(c, f).circles.length);
    ok(r.every(Boolean), 'chainSlim(c, f, 24, 39) sends the reach39 projection alone; filed, it serves rung 39 (bothReachReady) but not rung 24 (chainReady(24) false), a wider reply replaces it, a narrower one never replaces a wider; with no worker chainWork(24) drops it and works the entry out whole: ' + JSON.stringify(r));
  }
  ok(/r39 = bothReachReady\(cm39, fm39\)/.test(msrc) && /if \(!r39\) bothReachAsk\(cm39, fm39, chainLanded\);/.test(msrc) && /ok24 = chainReady\(24, cm24, fm24\)/.test(msrc) &&
    /ladderAsk\('24b\|' \+ chainKey\(c, f\), \{ md: 24, by: 39, c: c, f: f \}/.test(msrc) && /M\.chainSlim\(c, f, d\.md, d\.by\)/.test(wsrc),
    'rung 39\'s view checks bothReachReady and asks { md: 24, by: 39 } (its own ask key), rung 24\'s view still checks chainReady(24); the worker passes by on to chainSlim');
  // rung 39's own answer stays whole: its view reads every ray (drawn to 4× the canvas at any zoom), the circles and the summary
  {
    const B = M.bothSlim(M.wiggleBoth(M.COPY_LIST[0], M.FORK_LIST[0])), n = count(B).size, rays = count(B.rays16).size + count(B.rays64).size;
    // step 72: each ray is one Float64Array now, so the rays are a few objects holding every point (pts: the points they hold)
    const isF = (a) => Object.prototype.toString.call(a) === '[object Float64Array]', pts = (rs) => rs.reduce((t, a) => t + a.length / 2, 0), W = M.wiggleBoth(M.COPY_LIST[0], M.FORK_LIST[0]);
    ok(B && B.rays64.every(isF) && B.rays16.every(isF) && pts(B.rays64) === W.rays64.reduce((t, r) => t + r.length, 0) && pts(B.rays16) === W.pred[16].rays.reduce((t, r) => t + r.length, 0),
      'rung 39\'s own answer keeps rays16 and rays64 whole, every point (' + pts(B.rays64) + ' + ' + pts(B.rays16) + ' points, one Float64Array a ray): its picture reads every ray');
  }
  // the worker copies reach39 before it works rung 39 out (bothReachAsk is asked first): the source's [x, y] pairs keep their double elements (step 70's lesson)
  {
    const code = `const fs = require('fs'), vm = require('vm'), ctx = { setTimeout: () => 0 }; vm.createContext(ctx); vm.runInContext(fs.readFileSync(${JSON.stringify(path.join(__dirname, 'mandel.js'))}, 'utf8'), ctx);
      const P = ctx.OpenMathMandel, c = { k: 3, n: 7 }, f = { k: 1, n: 2 }; P.chainWork(24, c, f); const X = P.wiggleReach(c, f), pairs = [];
      const walk = (v, d) => { if (!Array.isArray(v) || d > 6) return; if (v.length === 2 && typeof v[0] === 'number') { pairs.push(v); return; } v.forEach((x) => walk(x, d + 1)); };
      walk(X.R.mrays, 0); X.circles.forEach((C) => { walk(C.mcuts, 0); walk(C.mcuts2, 0); });
      const dbl = () => pairs.filter((q) => %HasDoubleElements(q)).length, before = dbl(); P.chainSlim(c, f, 24, 39);
      console.log(JSON.stringify({ n: pairs.length, before, after: dbl() }));`;
    let r = {}; try { r = JSON.parse(require('child_process').execFileSync(process.execPath, ['--allow-natives-syntax', '-e', code], { encoding: 'utf8' })); } catch (e) { r = { err: e.message.slice(0, 200) }; }
    ok(r.n > 500 && r.before === r.n && r.after === r.before, 'chainSlim(c, f, 24, 39) leaves rung 24\'s [x, y] pairs with double elements (' + r.before + ' of ' + r.n + ' before, ' + r.after + ' after)' + (r.err ? ': ' + r.err : ''));
  }
  const lsrc = fs.readFileSync(path.join(__dirname, 'scripts', 'ladder-longtasks.mjs'), 'utf8');
  ok(msrc.includes(lsrc.match(/const BOTH_ANCHOR = '([^\n]*)';/)[1]) && /window\.__rec\(\{ both: S \}\)\.both/.test(lsrc) && msrc.includes(lsrc.match(/const REC_ANCHOR = '([^\n]*)';/)[1]) && !/__rec/.test(msrc),
    'ladder-longtasks record: bothLand\'s anchor is in mandel.js too, rung 39\'s answer is wrapped as entry "both" in flight; mandel.js ships no __rec');
}

// --- Step 72: the ladder's rays cross the seam as flat lists of numbers ---
// Measured (open 38,39 --heap --snapshot on step 71's page): rung 38 open 7.0 MB, its 64-a-level rays 4.68 (137,950 small
// [x, y] arrays); rung 39 4.9 MB, its rays64 2.84 (each pair's numbers boxed by the structured clone). rayFlat makes one
// Float64Array a ray (x0, y0, x1, y1, …): bothSlim's rays16 / rays64 and rung 38's projection (VIEW_FLAT: rays64, Ep.rays)
// cross that way; packGraph carries a Float64Array (op f64); bothTransfer hands its buffers over; rayTrace draws either form.
{
  const vm = require('vm'), msrc = fs.readFileSync(path.join(__dirname, 'mandel.js'), 'utf8'), wsrc = fs.readFileSync(path.join(__dirname, 'both-worker.js'), 'utf8');
  const lsrc = fs.readFileSync(path.join(__dirname, 'scripts', 'ladder-longtasks.mjs'), 'utf8');
  const isF = (a) => Object.prototype.toString.call(a) === '[object Float64Array]';
  // rayFlat: the same numbers (−0, NaN kept), a flat ray handed back as is; rayTrace: the same calls from both forms
  const pr = [[1, -0], [NaN, 2.5], [3, 4], [-1e-300, 1e300]], fl = M.rayFlat(pr);
  ok(isF(fl) && fl.length === 8 && Object.is(fl[1], -0) && Number.isNaN(fl[2]) && fl[7] === 1e300 && M.rayFlat(fl) === fl && M.rayFlat([]).length === 0 && M.rayFlats(null) === null,
    'rayFlat: one Float64Array a ray, x0, y0, x1, y1, … (−0, NaN, extremes kept); a flat ray is handed back as is');
  const tr = (ry, P, far) => { const o = []; M.rayTrace(ry, P, far, (x, y, n) => o.push(x, y, n)); return o; };
  const ray = Array.from({ length: 40 }, (_, i) => [Math.cos(i) * (40 - i), Math.sin(i) * (40 - i)]), cuts = [0.5, 5, 20, 39.5, 100];
  ok(cuts.every((far) => { const a = tr(ray, [0, 0], far), b = tr(M.rayFlat(ray), [0, 0], far); return a.length && a.length === b.length && a.every((v, j) => Object.is(v, b[j])) && a[2] === 0; }) &&
    tr(ray, [0, 0], 20)[0] === ray[ray.findLastIndex((z) => Math.hypot(z[0], z[1]) > 20)][0] && tr(ray, [0, 0], 20).length === 3 * (40 - ray.findLastIndex((z) => Math.hypot(z[0], z[1]) > 20)),
    'rayTrace draws the same points from a flat ray as from its pairs, from the last point past the 4×-canvas cut inward (n from 0)');
  // packGraph carries a Float64Array as its own (unpacked as a Float64Array, its numbers kept, a shared one kept shared)
  const f1 = new Float64Array([1, -0, NaN, Infinity]), G = M.unpackGraph(structuredClone(M.packGraph({ a: [f1, f1], b: [[1, 2]], c: 3 }))).root;
  ok(isF(G.a[0]) && G.a[0] === G.a[1] && G.a[0].length === 4 && Object.is(G.a[0][1], -0) && Number.isNaN(G.a[0][2]) && G.a[0][3] === Infinity && G.b[0].join() === '1,2' && G.c === 3 &&
    (() => { try { M.packGraph({ x: new Int32Array(2) }); return false; } catch (e) { return /cannot carry/.test(e.message); } })(),
    'packGraph carries a Float64Array (op f64) and unpackGraph gives back its own Float64Array, shared kept shared; another typed array throws');
  // bothTransfer: the flat rays' buffers (fresh copies, not the worker's pairs); the worker posts them as its transfer list
  const c = { k: 3, n: 7 }, f = { k: 1, n: 2 }, Bw = M.wiggleBoth(c, f), S = M.bothSlim(Bw), T = M.bothTransfer(S);
  ok(T.length === S.rays16.length + S.rays64.length && T.every((b) => b instanceof ArrayBuffer) && S.rays64.every((a, i) => T.includes(a.buffer) && a !== Bw.rays64[i]) && M.bothTransfer(null).length === 0 &&
    /else \{ var B = M\.bothSlim\(M\.wiggleBoth\(c, f\)\); self\.postMessage\(\{ c: c, f: f, B: B \}, M\.bothTransfer\(B\)\); \}/.test(wsrc),
    'bothTransfer lists the flat rays\' buffers (' + T.length + '), and both-worker.js posts rung 39\'s answer with them transferred (no copy)');
  {
    const posted = [], ctx = { setTimeout, structuredClone };
    ctx.self = ctx; ctx.postMessage = (m, t) => posted.push([structuredClone(m, { transfer: t || [] }), (t || []).length]);
    ctx.importScripts = () => vm.runInContext(msrc, ctx);
    vm.createContext(ctx); vm.runInContext(wsrc, ctx); ctx.onmessage({ data: { c, f } });
    const B = posted[0] && posted[0][0].B;
    ok(posted.length === 1 && posted[0][1] === T.length && B.rays64.every(isF) && B.rays64.every((a, i) => a.length === S.rays64[i].length && a.every((v, j) => Object.is(v, S.rays64[i][j]))),
      'the worker\'s rung-39 reply survives its transfer: every flat ray lands whole (' + (posted[0] ? posted[0][1] : 0) + ' buffers)');
  }
  // rung 38's projection carries rays64 and Ep.rays flat; the page files the packed reply with them flat
  {
    const Q = { c, f, choices: { right: 'stand' }, rays64: [[[0, 1], [2, 3]], [[4, 5]]], Ep: { rays: [[[6, 7]]] }, R: { mrays: [[[8, 9]]], point: [1, 2] } };
    const V = M.viewKeep('limit', Q), ctx = { setTimeout: () => 0 }; vm.createContext(ctx); vm.runInContext(msrc, ctx); const P = ctx.OpenMathMandel;
    P.chainPut(c, f, { slim: true, c, f, caches: { limit: Q } });
    const back = M.unpackGraph(structuredClone(P.chainSlim(c, f, 38).pack)).root.limit;
    ok(V.rays64.every(isF) && Array.from(V.rays64[0]).join() === '0,1,2,3' && isF(V.Ep.rays[0]) && isF(V.R.mrays[0]) && Array.isArray(Q.R.mrays[0][0]) && Q.rays64[0][0].join() === '0,1' &&
      back.rays64.every(isF) && Array.from(back.rays64[1]).join() === '4,5' && isF(back.Ep.rays[0]) && /limit: 'rays64 Ep\.rays R\.mrays'/.test(msrc),
      'viewKeep(\'limit\') carries rays64, Ep.rays and (step 73) R.mrays flat (VIEW_FLAT; the source untouched), and they cross packGraph flat');
  }
  // the picture reads every ray through rayTrace (rung 20's rays and every predicted set), no [x, y] read of its own
  const dl = msrc.slice(msrc.indexOf('var draw20 = function'), msrc.indexOf("[[R20o, '#f5a623'], [R20i, '#f2f0ea']]"));
  ok((dl.match(/rayTrace\(ry, P20, far20, draw20\);/g) || []).length === 2 && !/ry\[n0\]|ry\.slice\(s0\)/.test(dl), 'the ladder picture draws R.mrays and every predicted ray set through rayTrace (either form, the same 4×-canvas cut)');
  // flattening touches no pair: the worker's own rays keep their double elements (steps 45, 70)
  {
    const code = `const M = require(${JSON.stringify(path.join(__dirname, 'mandel.js'))}), c = { k: 3, n: 7 }, f = { k: 1, n: 2 }, B = M.wiggleBoth(c, f), L = M.wiggleLimit(c, f);
      const pairs = [].concat(...B.rays64, ...B.pred[16].rays, ...L.rays64, ...L.Ep.rays), dbl = () => pairs.filter((q) => %HasDoubleElements(q)).length, before = dbl();
      M.bothSlim(B); M.viewKeep('limit', L); console.log(JSON.stringify({ n: pairs.length, before, after: dbl() }));`;
    let r = {}; try { r = JSON.parse(require('child_process').execFileSync(process.execPath, ['--allow-natives-syntax', '-e', code], { encoding: 'utf8' })); } catch (e) { r = { err: e.message.slice(0, 200) }; }
    ok(r.n > 1000 && r.before === r.n && r.after === r.before, 'bothSlim and viewKeep(\'limit\') flatten the rays and leave every [x, y] pair with double elements (' + r.before + ' of ' + r.n + ' before, ' + r.after + ' after)' + (r.err ? ': ' + r.err : ''));
    const rf = msrc.slice(msrc.indexOf('function rayFlat('), msrc.indexOf('function rayFlats('));
    ok(!/\b(ry|z)\[(i|0|1)\]/.test(rf), 'rayFlat reads each pair with .at(), no keyed load');
  }
  ok(/typeof v!=='object'\|\|ArrayBuffer\.isView\(v\)\)return v;/.test(lsrc), 'ladder-longtasks record hands a flat ray back unwrapped (a typed array refuses a Proxy as this)');
}

// Step 73: every rung's view projection carries its ray lists flat (VIEW_FLAT: R.mrays, which every rung 20–39 draws, and each
// predicted set the picture draws), not rung 38's alone. Measured (open 20,…,37 --heap --snapshot, step 72's page): the ray
// lists were the largest part of most rungs' open heap (rungs 23, 24, 26: 2.12 MB of 3.4; 37: rays32 2.34 of 4.2).
{
  const M = require(path.join(__dirname, 'mandel.js')), msrc = fs.readFileSync(path.join(__dirname, 'mandel.js'), 'utf8'), esrc = fs.readFileSync(path.join(__dirname, 'explorer.js'), 'utf8');
  const FN = { rate: 'wiggleRate', log: 'wiggleLog', start: 'wiggleStart', second: 'wiggleSecond', reach: 'wiggleReach', third: 'wiggleThird', past: 'wigglePast', whole: 'wiggleWhole', fine: 'wiggleFine', leave: 'wiggleLeave',
    sign: 'wiggleSign', curve: 'wiggleCurve', finer: 'wiggleFiner', solved: 'wiggleSolved', fourth: 'wiggleFourth', eta: 'wiggleEta', eps: 'wiggleEps', ruler: 'wiggleRuler', limit: 'wiggleLimit', reach39: 'wiggleReach' };
  // what the picture draws of each rung's entry (mandel.js pred20 and R20.mrays), as paths into the entry
  const DRAWN = { rate: 'mrays', log: 'R.mrays', start: 'R.mrays rays.bend', second: 'R.mrays rays.first rays.cross', reach: 'R.mrays S.rays.first S.rays.cross', third: 'R.mrays S.rays.cross rays.cross3',
    past: 'R.mrays T.rays.cross3 T.rays.solved', whole: 'R.mrays T.rays.solved rays.whole', fine: 'R.mrays rays', leave: 'R.mrays T.rays.solved F.rays', sign: 'R.mrays rays moved', curve: 'R.mrays G.rays G.moved',
    finer: 'R.mrays rays moved', solved: 'R.mrays Fr.rays rays', fourth: 'R.mrays Sv.rays rays', eta: 'R.mrays Fo.rays rays', eps: 'R.mrays Et.rays rays', ruler: 'R.mrays Ep.rays rays32', limit: 'R.mrays Ep.rays rays64', reach39: 'R.mrays' };
  const at = (Q, p) => p.split('.').reduce((v, k) => (v == null ? v : v[k]), Q), isF = (a) => Object.prototype.toString.call(a) === '[object Float64Array]';
  const tr = (ry, P, far) => { const o = []; M.rayTrace(ry, P, far, (x, y, n) => o.push(x, y, n)); return o.join(); };
  const names = Object.keys(M.VIEW_KEEP), bad = [];
  ok(names.every((n) => DRAWN[n] && M.VIEW_FLAT && M.VIEW_FLAT[n] && DRAWN[n].split(' ').every((p) => M.VIEW_FLAT[n].split(' ').includes(p))),
    'VIEW_FLAT names a flat list for every VIEW_KEEP view (' + names.length + '), every ray set its picture draws among them');
  let rays = 0;
  for (const n of names) for (const c of M.COPY_LIST) for (const f of M.FORK_LIST) {
    const Q = M[FN[n]](c, f), V = M.viewKeep(n, Q), P = Q.R ? Q.R.point : Q.point, tag = n + ' ' + c.n + '/' + f.n;
    for (const p of DRAWN[n].split(' ')) {
      const a = at(Q, p), b = at(V, p);
      if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) { bad.push(tag + ' ' + p + ' missing'); continue; }
      a.forEach((ry, i) => { rays++; if (!isF(b[i]) || M.rayPts(b[i]) !== ry.length || ![1e-3, 0.1, 10].every((far) => tr(ry, P, far) === tr(b[i], P, far))) bad.push(tag + ' ' + p + '.' + i); });
      if (!Array.isArray(a[0][0])) bad.push(tag + ' ' + p + ' source flattened');
    }
  }
  ok(bad.length === 0 && rays > 1000, 'every rung 20–39 view, all 12 copy × fork: each drawn ray crosses as a Float64Array, rayPts counts its points, and rayTrace draws the same points from it as from the source pairs at three cuts (' + rays + ' rays; the source untouched)' + (bad.length ? ': ' + bad.slice(0, 4).join('; ') : ''));
  ok(M.rayPts([[1, 2], [3, 4], [5, 6]]) === 3 && M.rayPts(new Float64Array([1, 2, 3, 4, 5, 6])) === 3 && M.rayPts([]) === 0 && M.rayPts(new Float64Array(0)) === 0, 'rayPts: the points a ray holds, either form');
  ok(/np=F\.rays\.map\(M\.rayPts\)/.test(esrc) && /cp=F\.R\.mrays\.map\(M\.rayPts\)/.test(esrc) && !/F\.rays\.map\(function\(r\)\{return r\.length;\}\)/.test(esrc), 'rung 28\'s panel counts each ray\'s points with rayPts (a flat ray\'s length is twice its points)');
  // the flat rays cross the seam packed (packGraph f64) and land flat; the worker's own pairs keep their double elements
  {
    const c = { k: 3, n: 7 }, f = { k: 1, n: 2 }, back = M.unpackGraph(structuredClone(M.chainSlim(c, f, 37).pack)).root.ruler;
    ok(back.view === true && back.rays32.every(isF) && back.Ep.rays.every(isF) && back.R.mrays.every(isF), 'chainSlim(c, f, 37) carries rung 37\'s rays32, Ep.rays and R.mrays flat through packGraph');
    const code = `const M = require(${JSON.stringify(path.join(__dirname, 'mandel.js'))}), c = { k: 3, n: 7 }, f = { k: 1, n: 2 };
      const E = { reach: M.wiggleReach(c, f), sign: M.wiggleSign(c, f), ruler: M.wiggleRuler(c, f) };
      const pairs = [].concat(...E.reach.R.mrays, ...E.reach.S.rays.cross, ...E.sign.moved, ...E.sign.rays, ...E.ruler.rays32, ...E.ruler.Ep.rays), dbl = () => pairs.filter((q) => %HasDoubleElements(q)).length, before = dbl();
      M.viewKeep('reach', E.reach); M.viewKeep('reach39', E.reach); M.viewKeep('sign', E.sign); M.viewKeep('ruler', E.ruler); console.log(JSON.stringify({ n: pairs.length, before, after: dbl() }));`;
    let r = {}; try { r = JSON.parse(require('child_process').execFileSync(process.execPath, ['--allow-natives-syntax', '-e', code], { encoding: 'utf8' })); } catch (e) { r = { err: e.message.slice(0, 200) }; }
    ok(r.n > 1000 && r.before === r.n && r.after === r.before, 'viewKeep of rungs 24, 30, 37 (and rung 39\'s reach39) flattens the rays and leaves every source [x, y] pair with double elements (' + r.before + ' of ' + r.n + ' before, ' + r.after + ' after)' + (r.err ? ': ' + r.err : ''));
  }
}

Promise.all(asyncChecks).then(() => {
  console.log(`${passed} passed, ${failed} failed`);
  process.exit(failed ? 1 : 0);
});
