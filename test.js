// OpenMath tests — `node test.js`. Fails (exit 1) if the explorer's seams break:
// the math (Mandelbrot + Julia), the no-stretch view, zoom anchoring, URL = state, and the page wiring + STATUS truth.
'use strict';
const fs = require('fs');
const path = require('path');
const M = require('./mandel.js');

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
