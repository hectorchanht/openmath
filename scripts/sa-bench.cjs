#!/usr/bin/env node
// Step 101: the cubic series approximation (Kalles Fraktaler style) measured in Node, no page change. For a view (a search)
// the page's own picture (scripts/band-bench.cjs picture) is drawn three ways:
//   page   mandel.js drawBand(p, 1, 0, ch): the bytes the page puts on its canvas (wasm loop and palette where Node has them)
//   plain  escape / escapeJulia per pixel in JS + mandel.js colour (pixelColour's own path): must equal page byte for byte
//   sa     a reference orbit Z at the view centre with A, B, C (z_n ≈ Z_n + A·δ + B·δ² + C·δ³, δ = the pixel's offset from the
//          centre: in c for the Mandelbrot set, in z0 for a Julia set); every pixel starts at hop N from the series, then runs
//          escape's own loop from there (same sums, same tests; Brent's saved point first taken at the next save hop past N)
// N is the last hop where the series' own validity test holds for the view's farthest corner r: |C_n|·r³ ≤ tol·|B_n|·r²
// (the cubic term tiny against the quadratic), the reference still bounded. Where N = 0, or a pixel ends before hop N (the
// test was blind), the series is not used (none).
// Prints one JSON line per view: N, the pixels' hops (min, median), the hops skipped (per pixel and the share of all hops),
// the RGBA bytes and pixels that differ from the page's (and the largest byte step), the canvas SHA-1 both ways, and wall ms (median of reps) plain vs sa.
// Banded (rung 3) and turned (rungs 18–19) views: none (their colour is not the smooth count / not a plain grid).
// --test=ca: step 92's hop-split test instead, |C|·r³ ≤ tol·|A|·r (the cubic against the linear term: reaches further);
// --test=fixed: N = tol hops whatever the test says (a probe: does even a short skip move bytes?).
//   node scripts/sa-bench.cjs <mandel.js> <search[;search…]> [tol = 1e-6] [reps = 3] [--test=cb|ca|fixed]
const crypto = require('crypto');
const PERIOD_FIRST = 8;
const sha1 = (b) => crypto.createHash('sha1').update(b).digest('hex');
const med = (a) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[s.length >> 1] : null; };

// coeffs(julia, cx, cy, kx, ky, r, maxIter, tol): the reference orbit from the centre and the series up to the last valid hop.
// Mandelbrot: Z0 = 0, A0 = 0; A' = 2ZA + 1. Julia: Z0 = centre, A0 = 1; A' = 2ZA. Both: B' = 2ZB + A², C' = 2ZC + 2AB.
// The centre: c = (kx, ky) for the Mandelbrot set; z0 = (kx, ky) with c = (cx, cy) fixed for a Julia set.
function coeffs(julia, cx, cy, kx, ky, r, maxIter, tol, test) {
  let zx = julia ? kx : 0, zy = julia ? ky : 0, ax = julia ? 1 : 0, ay = 0, bx = 0, by = 0, Cx = 0, Cy = 0, n = 0;
  const ccx = julia ? cx : kx, ccy = julia ? cy : ky;
  let best = { n: 0, zx, zy, ax, ay, bx, by, Cx, Cy };
  while (n < maxIter) {
    const nCx = 2 * (zx * Cx - zy * Cy) + 2 * (ax * bx - ay * by), nCy = 2 * (zx * Cy + zy * Cx) + 2 * (ax * by + ay * bx);
    const nBx = 2 * (zx * bx - zy * by) + ax * ax - ay * ay, nBy = 2 * (zx * by + zy * bx) + 2 * ax * ay;
    const nAx = 2 * (zx * ax - zy * ay) + (julia ? 0 : 1), nAy = 2 * (zx * ay + zy * ax);
    const t = zx * zx - zy * zy + ccx; zy = 2 * zx * zy + ccy; zx = t;
    ax = nAx; ay = nAy; bx = nBx; by = nBy; Cx = nCx; Cy = nCy; n++;
    if (zx * zx + zy * zy > 256) break;                                  // the reference escaped: no hop past here
    if (test === 'fixed' ? n > tol : test === 'ca' ? Math.hypot(Cx, Cy) * r * r > tol * Math.hypot(ax, ay)
      : Math.hypot(Cx, Cy) * r > tol * Math.hypot(bx, by)) break;       // cb: |C|r³ > tol·|B|r², the cubic no longer small
    best = { n, zx, zy, ax, ay, bx, by, Cx, Cy };
  }
  return best;
}

// One pixel from hop N: z = Z + Aδ + Bδ² + Cδ³, then escape's loop; returns { n: smooth count or -1, i: hops in all }.
function fromSeries(s, dx, dy, cx, cy, maxIter) {
  const d2x = dx * dx - dy * dy, d2y = 2 * dx * dy, d3x = d2x * dx - d2y * dy, d3y = d2x * dy + d2y * dx;
  let x = s.zx + (s.ax * dx - s.ay * dy) + (s.bx * d2x - s.by * d2y) + (s.Cx * d3x - s.Cy * d3y);
  let y = s.zy + (s.ax * dy + s.ay * dx) + (s.bx * d2y + s.by * d2x) + (s.Cx * d3y + s.Cy * d3x);
  let x2 = x * x, y2 = y * y, i = s.n, sx = NaN, sy = NaN, lim = PERIOD_FIRST;
  while (lim <= i) lim += lim;
  while (i < maxIter && x2 + y2 <= 256) {
    y = 2 * x * y + cy;
    x = x2 - y2 + cx;
    x2 = x * x; y2 = y * y;
    i++;
    if (x === sx && y === sy) return { n: -1, i };
    if (i === lim) { sx = x; sy = y; lim += lim; }
  }
  if (i >= maxIter) return { n: -1, i };
  return { n: i + 1 - Math.log(Math.log(Math.sqrt(x2 + y2))) / Math.LN2, i };
}
function bigBulbs(cx, cy) {
  const q = (cx - 0.25) * (cx - 0.25) + cy * cy;
  return q * (q + (cx - 0.25)) <= 0.25 * cy * cy || (cx + 1) * (cx + 1) + cy * cy <= 0.0625;
}
// The escape loop counting hops (escape / escapeJulia's own sums): for the hop tally only.
function hopsOf(zx, zy, cx, cy, maxIter) {
  let x = zx, y = zy, x2 = x * x, y2 = y * y, i = 0, sx = x, sy = y, lim = PERIOD_FIRST;
  while (i < maxIter && x2 + y2 <= 256) {
    y = 2 * x * y + cy; x = x2 - y2 + cx; x2 = x * x; y2 = y * y; i++;
    if (x === sx && y === sy) return i;
    if (i === lim) { sx = x; sy = y; lim += lim; }
  }
  return i;
}

// draw(R, p, s): the sharp picture as RGBA. s null: plain (R.escape / R.escapeJulia per pixel); else from the series s.
function draw(R, p, s) {
  const v = p.v, J = !!(v && v.j), out = new Uint8Array(p.cw * p.ch * 4), kx = p.re0 + (p.cw / 2) * p.u, ky = p.im0 - (p.ch / 2) * p.u;
  for (let r = 0, o = 0; r < p.ch; r++) {
    const im = p.im0 - (r + 0.5) * p.u;
    for (let c = 0; c < p.cw; c++, o += 4) {
      const re = p.re0 + (c + 0.5) * p.u;
      let n;
      if (!s) n = J ? R.escapeJulia(re, im, v.cx, v.cy, p.maxIter) : R.escape(re, im, p.maxIter);
      else if (!J && bigBulbs(re, im)) n = -1;
      else n = fromSeries(s, re - kx, im - ky, J ? v.cx : re, J ? v.cy : im, p.maxIter).n;
      const col = n < 0 && p.lit ? R.nightColour(R.sampleLoop(v, re, im, p.maxIter)) : R.colour(n);
      out[o] = col[0]; out[o + 1] = col[1]; out[o + 2] = col[2]; out[o + 3] = 255;
    }
  }
  return out;
}
function diff(a, b) {
  let bytes = 0, px = 0, most = 0;
  for (let o = 0; o < a.length; o += 4) {
    let d = 0;
    for (let k = 0; k < 4; k++) if (a[o + k] !== b[o + k]) { d++; most = Math.max(most, Math.abs(a[o + k] - b[o + k])); }
    bytes += d; if (d) px++;
  }
  return { bytes, pixels: px, most };
}

// measure(R, p, tol, reps): one view's numbers (see the head of this file).
function measure(R, p, tol, reps, test) {
  const { performance: perf } = require('perf_hooks');
  if (R.seriesStart) R.seriesStart(false);  // step 108: "page" is the byte-exact picture (a mandel.js with the series start: off)
  const page = Uint8Array.from(R.drawBand(p, 1, 0, p.ch)), plain = draw(R, p, null), J = !!(p.v && p.v.j);
  const out = { cw: p.cw, ch: p.ch, maxIter: p.maxIter, pageSha: sha1(page), plainSame: diff(page, plain).bytes === 0 };
  // Every pixel's hops (bulbs 0), to say what share N is
  const hops = new Uint32Array(p.cw * p.ch); let all = 0, k = 0, nb = 0;
  for (let r = 0; r < p.ch; r++) {
    const im = p.im0 - (r + 0.5) * p.u;
    for (let c = 0; c < p.cw; c++, k++) {
      const re = p.re0 + (c + 0.5) * p.u;
      hops[k] = J ? hopsOf(re, im, p.v.cx, p.v.cy, p.maxIter) : bigBulbs(re, im) ? 0 : hopsOf(0, 0, re, im, p.maxIter);
      if (!J && bigBulbs(re, im)) nb++;
      all += hops[k];
    }
  }
  const hs = hops.slice().sort();
  out.hops = { all, min: hs[nb], median: hs[(nb + hs.length) >> 1], bulb: nb };
  if (p.flat || p.tl) { out.sa = 'none'; out.why = p.flat ? 'banded' : 'turned'; return out; }
  const kx = p.re0 + (p.cw / 2) * p.u, ky = p.im0 - (p.ch / 2) * p.u, rr = Math.hypot(p.cw, p.ch) / 2 * p.u;
  const t0 = perf.now(), s = coeffs(J, J ? p.v.cx : 0, J ? p.v.cy : 0, kx, ky, rr, p.maxIter, tol, test), refMs = perf.now() - t0;
  out.N = s.n; out.refMs = +refMs.toFixed(2);
  if (!s.n) { out.sa = 'none'; out.why = 'validity fails at hop 1'; return out; }
  // A pixel that would end before N cannot start at N: then the test was blind and the series is not used for the view. It
  // happens at a Julia set's centre z0 = 0, a critical point: A = C = 0 at every hop (the series is even in δ), so |C| ≤ tol·|B|
  // always holds while the quartic term, which the cubic test never sees, runs away.
  out.endsBeforeN = 0; for (let q = 0; q < hops.length; q++) if (hops[q] && hops[q] < s.n) out.endsBeforeN++;
  if (out.endsBeforeN) { out.sa = 'none'; out.why = out.endsBeforeN + ' pixels end before hop N: the test is blind here'; return out; }
  const sa = draw(R, p, s), d = diff(page, sa);
  out.sa = 'used'; out.skipped = { perPixel: s.n, share: all ? +((s.n * (hops.length - nb)) / all).toFixed(3) : 0 };
  out.saSha = sha1(sa); out.diffBytes = d.bytes; out.diffPixels = d.pixels; out.diffMost = d.most; out.same = d.bytes === 0;
  const tp = [], ts = [];
  for (let q = 0; q < reps; q++) {
    let t = perf.now(); draw(R, p, null); tp.push(perf.now() - t);
    t = perf.now(); draw(R, p, coeffs(J, J ? p.v.cx : 0, J ? p.v.cy : 0, kx, ky, rr, p.maxIter, tol, test)); ts.push(perf.now() - t);
  }
  out.ms = { plain: +med(tp).toFixed(1), sa: +med(ts).toFixed(1) };
  return out;
}
module.exports = { coeffs, fromSeries, draw, diff, measure };
if (require.main === module) {
  const test = (process.argv.find((a) => a.startsWith('--test=')) || '--test=cb').slice(7);
  const [file, searches, tolArg, repArg] = process.argv.slice(2).filter((a) => !a.startsWith('--test='));
  if (!file || searches == null) { console.error('usage: node scripts/sa-bench.cjs <mandel.js> <search[;search…]> [tol = 1e-6] [reps = 3] [--test=cb|ca|fixed]'); process.exit(2); }
  const { picture } = require('./band-bench.cjs'), tol = +(tolArg || 1e-6), reps = +(repArg || 3), os = require('os');
  for (const search of searches.split(';')) {
    const { R, p } = picture(file, search), load = +os.loadavg()[0].toFixed(2);
    console.log(JSON.stringify({ search, test, tol, load, ...measure(R, p, tol, reps, test) }));
  }
}
