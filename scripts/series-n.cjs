#!/usr/bin/env node
// Step 106: a view's skip count N (sa-wasm.cjs's series start: sa-bench's coeffs, the view's centre and farthest corner) without
// drawing it, at several tolerances and maxIter scales, so a view can be picked by N before the long measure, and so it shows
// whether the line "N ≥ k" moves when tol or maxIter does. maxIter only caps N (coeffs stops at n < maxIter), so N moves with
// maxIter only where it reaches the cap; tol moves it through the validity test |C|·r² ≤ tol·|A| (--test=ca).
// Prints one JSON line per view: { search, z, maxIter, N: { "<tol>@<scale>": n, … } }.
//   node scripts/series-n.cjs <mandel.js> <search[;search…]> [--tol=1e-6,1e-7] [--iter=0.5,1,2] [--test=ca]
const SB = require('./sa-bench.cjs');

// nOf(p, tol, scale, test): N for the view p (band-bench's picture) with maxIter scaled.
function nOf(p, tol, scale = 1, test = 'ca') {
  const J = !!(p.v && p.v.j), kx = p.re0 + (p.cw / 2) * p.u, ky = p.im0 - (p.ch / 2) * p.u, rr = Math.hypot(p.cw, p.ch) / 2 * p.u;
  return SB.coeffs(J, J ? p.v.cx : 0, J ? p.v.cy : 0, kx, ky, rr, Math.round(p.maxIter * scale), tol, test).n;
}
function table(p, tols, scales, test = 'ca') {
  const N = {};
  for (const t of tols) for (const s of scales) N[`${t}@${s}`] = nOf(p, t, s, test);
  return N;
}
module.exports = { nOf, table };
if (require.main === module) {
  const flag = (k, d) => { const a = process.argv.find((x) => x.startsWith('--' + k + '=')); return a ? a.slice(k.length + 3) : d; };
  const [file, searches] = process.argv.slice(2).filter((a) => !a.startsWith('--'));
  if (!file || searches == null) { console.error('usage: node scripts/series-n.cjs <mandel.js> <search[;search…]> [--tol=1e-6,1e-7] [--iter=0.5,1,2] [--test=ca]'); process.exit(2); }
  const tols = flag('tol', '1e-6,1e-7').split(',').map(Number), scales = flag('iter', '0.5,1,2').split(',').map(Number), test = flag('test', 'ca');
  const { picture } = require('./band-bench.cjs');
  for (const search of searches.split(';').filter(Boolean)) {
    const { p } = picture(file, search);
    console.log(JSON.stringify({ search, z: +new URLSearchParams(search.replace(/^\?/, '')).get('z'), maxIter: p.maxIter, N: table(p, tols, scales, test) }));
  }
}
