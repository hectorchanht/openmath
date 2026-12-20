#!/usr/bin/env node
// Step 105: screen candidate deep views before a `scripts/sa-wasm.cjs --1x` measure (fast: one control draw per view, no
// floors, no reps). Per view, one JSON line: maxIter, the share of pixels inside (a view all inside, or with no colour edge,
// shows the series nothing), the share on a steep colour edge (movedMap's EDGE), distinct colours (every 7th pixel), N (the
// series' skip count, sa-bench's coeffs, test ca, tol 1e-6) and pixels that end before N (sa-wasm then refuses the view).
// Banded / turned views are named and skipped. `usable` is true when the view is not all inside, has edges and N > 0 with
// no pixel ending before it.
//   node scripts/view-screen.cjs <mandel.js> <search[;search…]> [tol = 1e-6]
const path = require('path');
const SW = require('./sa-wasm.cjs'), SB = require('./sa-bench.cjs'), { picture } = require('./band-bench.cjs');

function screen(file, search, tol = 1e-6) {
  const { R, p } = picture(file, search);
  if (p.flat || p.tl) return { search, usable: false, why: p.flat ? 'banded' : 'turned' };
  const J = !!(p.v && p.v.j), M = SW.modules(R), ctl = SW.draw(R, M, p, null, true);
  let inside = 0; for (const v of ctl.ns) if (v < 0) inside++;
  const kx = p.re0 + (p.cw / 2) * p.u, ky = p.im0 - (p.ch / 2) * p.u, rr = Math.hypot(p.cw, p.ch) / 2 * p.u;
  const s = SB.coeffs(J, J ? p.v.cx : 0, J ? p.v.cy : 0, kx, ky, rr, p.maxIter, tol, 'ca');
  let early = 0; for (const v of ctl.ns) if (v >= 0 && Math.floor(v) < s.n) early++;
  const edge = SW.movedMap(ctl.rgba, ctl.rgba, null, null, p.cw, p.ch).edge.allShare, colours = new Set();
  for (let k = 0; k < ctl.rgba.length; k += 4 * 7) colours.add((ctl.rgba[k] << 16) | (ctl.rgba[k + 1] << 8) | ctl.rgba[k + 2]);
  const share = +(inside / ctl.ns.length).toFixed(3);
  return { search, maxIter: p.maxIter, inside: share, edge, colours: colours.size, N: s.n, endsBeforeN: early, usable: share < 1 && edge > 0 && s.n > 0 && early === 0 };
}
module.exports = { screen };
if (require.main === module) {
  const [file, searches, tol] = process.argv.slice(2);
  if (!file || searches == null) { console.error('usage: node scripts/view-screen.cjs <mandel.js> <search[;search…]> [tol = 1e-6]'); process.exit(2); }
  for (const s of searches.split(';')) console.log(JSON.stringify(screen(path.resolve(file), s, tol ? +tol : 1e-6)));
}
