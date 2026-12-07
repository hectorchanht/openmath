// OpenMath tests — `node test.js`. Fails (exit 1) if the explorer's seams break:
// the math, the no-stretch view, zoom anchoring, URL = state, and the page wiring + STATUS truth.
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
  ok(/<meta property="og:image" content="https:\/\/openmath\.dawnstudio\.app\/og\.png">/.test(html) && fs.existsSync(path.join(__dirname, 'og.png')), 'link media card present (og:image exists)');
  // Every bilingual element carries both languages.
  const pairs = html.match(/data-en="[^"]*"/g).length, zhs = html.match(/data-zh="[^"]*"/g).length;
  ok(pairs === zhs, 'every data-en has a data-zh');
}

console.log(`${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
