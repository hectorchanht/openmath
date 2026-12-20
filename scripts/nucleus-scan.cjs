#!/usr/bin/env node
// Step 104: minibrot nuclei near a point, to pick deep views (sa-wasm / floor-claim). Newton's method on f_p(c) = z_p(c) with
// z_0 = 0 (as Kalles Fraktaler's nucleus finder), from seeded random starts in a box of half-width r round (x0, y0) (on the
// real axis when y0 = 0), for each period p in [pmin, pmax]. A root is kept only when z_p is ~0 there and no smaller divisor q
// of p is (the true period). size = 1 / |dz_p/dc| at the nucleus: a rough scale only (a minibrot is often far smaller).
//   node scripts/nucleus-scan.cjs <x0> <y0> <r> <pmin> <pmax> [tries = 30]   → "p cx cy size" lines, smallest size first
function orbit(cx, cy, p) {
  let zx = 0, zy = 0, dx = 0, dy = 0;
  for (let k = 0; k < p; k++) {
    const ndx = 2 * (zx * dx - zy * dy) + 1, ndy = 2 * (zx * dy + zy * dx); dx = ndx; dy = ndy;
    const nx = zx * zx - zy * zy + cx; zy = 2 * zx * zy + cy; zx = nx;
    if (zx * zx + zy * zy > 1e8) return null;
  }
  return { zx, zy, dx, dy };
}
function nucleus(cx, cy, p) {
  for (let it = 0; it < 200; it++) {
    const s = orbit(cx, cy, p); if (!s) return null;
    const den = s.dx * s.dx + s.dy * s.dy, sx = (s.zx * s.dx + s.zy * s.dy) / den, sy = (s.zy * s.dx - s.zx * s.dy) / den;
    cx -= sx; cy -= sy; if (Math.hypot(sx, sy) < 1e-18) break;
  }
  const s = orbit(cx, cy, p); if (!s || Math.hypot(s.zx, s.zy) > 1e-12) return null;
  for (let q = 1; q < p; q++) if (p % q === 0) { const t = orbit(cx, cy, q); if (t && Math.hypot(t.zx, t.zy) < 1e-9) return null; }
  return { cx, cy, p, size: 1 / Math.hypot(s.dx, s.dy) };
}
function scan(x0, y0, r, pmin, pmax, tries = 30, seed = 7) {
  const out = new Map(), rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let p = pmin; p <= pmax; p++) for (let t = 0; t < tries; t++) {
    const n = nucleus(x0 + (rnd() * 2 - 1) * r, y0 + (y0 ? (rnd() * 2 - 1) * r : 0), p);
    if (n) out.set(n.cx.toPrecision(14) + ',' + n.cy.toPrecision(14), n);
  }
  return [...out.values()].sort((a, b) => a.size - b.size);
}
module.exports = { orbit, nucleus, scan };
if (require.main === module) {
  const a = process.argv.slice(2).map(Number);
  if (a.length < 5 || a.some((v) => !Number.isFinite(v))) { console.error('usage: node scripts/nucleus-scan.cjs <x0> <y0> <r> <pmin> <pmax> [tries = 30]'); process.exit(2); }
  for (const n of scan(...a)) console.log(n.p, n.cx, n.cy, n.size.toExponential(2));
}
