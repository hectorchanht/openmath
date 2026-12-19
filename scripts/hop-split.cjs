#!/usr/bin/env node
// Step 92: where a view's escape loop spends its hops. For a view (a search) the page's own picture (scripts/band-bench.cjs
// picture) is walked pixel by pixel with escape()'s loop, and each pixel is put in the one way that loop ends:
//   bulb    the main cardioid or the period-2 bulb (bigBulbs: no hop at all)
//   repeat  back exactly on Brent's saved point (step 86: never escapes, stopped early)
//   max     still bounded at maxIter (inside, or too slow to tell: every hop up to maxIter paid)
//   escape  past |z|² = 256 after i hops (its smooth count is escape()'s own)
// Per way: pixels and hops, their share of all hops, and the escapers' hop count (min, median, p90, max). Plus how far a
// series approximation (Kalles Fraktaler, cubic in dc) taken at the view centre stays within tol of its linear term for the
// view's farthest corner: the hops a deep-zoom renderer could skip for every pixel at once (an upper bound; it changes the low
// bits of each pixel, so the picture would not stay byte for byte). Julia views: no bulbs, z starts at the pixel, no SA.
//   node scripts/hop-split.cjs <mandel.js> <search[;search…]> [tol,tol,… = 1e-3,1e-6,1e-9]
// mandel.js's escape / escapeJulia loop, one pixel, with the way it ended: the same sums in the same order, so r2 and i give
// escape()'s smooth count exactly (test.js checks it).
const PERIOD_FIRST = 8;
function bigBulbs(cx, cy) {
  const q = (cx - 0.25) * (cx - 0.25) + cy * cy;
  return q * (q + (cx - 0.25)) <= 0.25 * cy * cy || (cx + 1) * (cx + 1) + cy * cy <= 0.0625;
}
function ends(zx, zy, cx, cy, maxIter, julia) {
  if (!julia && bigBulbs(cx, cy)) return { how: 'bulb', i: 0, r2: 0 };
  let x = zx, y = zy, x2 = x * x, y2 = y * y, i = 0, sx = x, sy = y, lim = PERIOD_FIRST;
  while (i < maxIter && x2 + y2 <= 256) {
    y = 2 * x * y + cy;
    x = x2 - y2 + cx;
    x2 = x * x; y2 = y * y;
    i++;
    if (x === sx && y === sy) return { how: 'repeat', i, r2: x2 + y2 };
    if (i === lim) { sx = x; sy = y; lim += lim; }
  }
  return { how: i >= maxIter ? 'max' : 'escape', i, r2: x2 + y2 };
}
const smooth = (e) => (e.how === 'escape' ? e.i + 1 - Math.log(Math.log(Math.sqrt(e.r2))) / Math.LN2 : -1);
const q = (s, f) => (s.length ? s[Math.min(s.length - 1, Math.floor(f * s.length))] : null);
// tally(p): every sharp pixel of picture p (the sums drawBand's sharp pass uses: cy = im0 − (row + ½)·u, re = re0 + (col + ½)·u)
function tally(p) {
  if (p.tl) throw new Error('turned views (rungs 18–19) are not walked');
  const by = { bulb: [0, 0], repeat: [0, 0], max: [0, 0], escape: [0, 0] }, hops = new Uint32Array(p.cw * p.ch), J = !!(p.v && p.v.j);
  let ne = 0;
  for (let r = 0; r < p.ch; r++) {
    const cy = p.im0 - (r + 0.5) * p.u;
    for (let c = 0; c < p.cw; c++) {
      const re = p.re0 + (c + 0.5) * p.u, e = J ? ends(re, cy, p.v.cx, p.v.cy, p.maxIter, true) : ends(0, 0, re, cy, p.maxIter, false);
      by[e.how][0]++; by[e.how][1] += e.i;
      if (e.how === 'escape') hops[ne++] = e.i;
    }
  }
  const all = by.bulb[1] + by.repeat[1] + by.max[1] + by.escape[1], esc = hops.subarray(0, ne).sort(), out = { pixels: p.cw * p.ch, hops: all };
  for (const k in by) out[k] = { pixels: by[k][0], hops: by[k][1], share: all ? +(by[k][1] / all).toFixed(3) : 0 };
  out.escapeHops = { min: q(esc, 0), median: q(esc, 0.5), p90: q(esc, 0.9), max: ne ? esc[ne - 1] : null };
  return out;
}
// saReach(cx, cy, r, maxIter, tols): reference orbit Z at the centre with A = dZ/dc, B, C (Z_{n+1} = Z_n² + c: A' = 2ZA + 1,
// B' = 2ZB + A², C' = 2ZC + 2AB); for each tol the last hop n where |C|·r³ ≤ tol·|A|·r (the cubic term still tiny for every
// pixel within r of the centre), and the hop the reference itself escapes.
function saReach(cx, cy, r, maxIter, tols) {
  let zx = 0, zy = 0, ax = 0, ay = 0, bx = 0, by = 0, Cx = 0, Cy = 0, n = 0;
  const reach = {};
  for (const t of tols) reach[t] = null;
  while (n < maxIter && zx * zx + zy * zy <= 256) {
    const nCx = 2 * (zx * Cx - zy * Cy) + 2 * (ax * bx - ay * by), nCy = 2 * (zx * Cy + zy * Cx) + 2 * (ax * by + ay * bx);
    const nBx = 2 * (zx * bx - zy * by) + ax * ax - ay * ay, nBy = 2 * (zx * by + zy * bx) + 2 * ax * ay;
    const nAx = 2 * (zx * ax - zy * ay) + 1, nAy = 2 * (zx * ay + zy * ax);
    const t = zx * zx - zy * zy + cx; zy = 2 * zx * zy + cy; zx = t;
    ax = nAx; ay = nAy; bx = nBx; by = nBy; Cx = nCx; Cy = nCy; n++;
    for (const tol of tols) if (reach[tol] === null && Math.hypot(Cx, Cy) * r * r * r > tol * Math.hypot(ax, ay) * r) reach[tol] = n - 1;
  }
  for (const tol of tols) if (reach[tol] === null) reach[tol] = n;
  return { reach, refEscape: n, A: [ax, ay] };
}
module.exports = { ends, smooth, tally, saReach, bigBulbs };
if (require.main === module) {
  const [file, searches, tolArg] = process.argv.slice(2);
  if (!file || searches == null) { console.error('usage: node scripts/hop-split.cjs <mandel.js> <search[;search…]> [tol,tol,…]'); process.exit(2); }
  const tols = (tolArg || '1e-3,1e-6,1e-9').split(',').map(Number), { picture } = require('./band-bench.cjs');
  for (const search of searches.split(';')) {
    const { p } = picture(file, search), out = { search, maxIter: p.maxIter, ...tally(p) };
    if (!(p.v && p.v.j)) { const s = saReach(p.re0 + (p.cw / 2) * p.u, p.im0 - (p.ch / 2) * p.u, Math.hypot(p.cw, p.ch) / 2 * p.u, p.maxIter, tols); out.sa = { reach: s.reach, refEscape: s.refEscape }; }
    console.log(JSON.stringify(out));
  }
}
