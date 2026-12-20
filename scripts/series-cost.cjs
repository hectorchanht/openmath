#!/usr/bin/env node
// Step 109: what the series start costs where it saves nothing. For a view (a search) on a mandel.js that has the series
// (branch experiment-step108-series-ship: seriesFor, seriesStart), the page's own sharp pass (drawBand(p, 1, 0, ch), the
// picture the page posts to its drawing worker, scripts/band-bench.cjs picture) timed with the series on and off in turn,
// `reps` pairs, plus seriesFor alone (the reference orbit and A, B, C: a fresh p each time) and, when the file counts them,
// the rows drawn again from hop 0 (a pixel ended at or before N). Prints one JSON line a view: { search, N, on, off, saved,
// seriesForMs, rows, back, load }; on / off the medians (ms), saved = 1 − on / off, load the host's 1-minute load before it.
//   node scripts/series-cost.cjs <mandel.js> <search[;search…]> [reps = 7]
const path = require('path'), { performance: perf } = require('perf_hooks'), { picture } = require('./band-bench.cjs');
const med = (a) => { const s = [...a].sort((x, y) => x - y); return s[s.length >> 1]; };
const r1 = (x) => Math.round(x * 10) / 10, r3 = (x) => Math.round(x * 1000) / 1000;

function cost(file, search, reps) {
  const load = +require('os').loadavg()[0].toFixed(2), { R, p: p0 } = picture(file, search);
  if (!R.seriesFor || !R.seriesStart) throw new Error(file + ' has no series start (seriesFor / seriesStart)');
  const fresh = () => JSON.parse(JSON.stringify(p0)), on = [], off = [], sf = [];
  R.seriesStart(true); R.drawBand(fresh(), 1, 0, p0.ch);  // warm both modules
  R.seriesStart(false); R.drawBand(fresh(), 1, 0, p0.ch);
  let last = null;
  for (let r = 0; r < reps; r++) for (const s of r % 2 ? [false, true] : [true, false]) {  // the order turned each pair
    R.seriesStart(s); const p = fresh(), t = perf.now(); R.drawBand(p, 1, 0, p.ch); (s ? on : off).push(perf.now() - t);
    if (s) last = p.sa;
  }
  R.seriesStart(true);
  for (let r = 0; r < reps; r++) { const p = fresh(), t = perf.now(); R.seriesFor(p); sf.push(perf.now() - t); }
  const sa = R.seriesFor(fresh());
  return { search, cw: p0.cw, ch: p0.ch, maxIter: p0.maxIter, N: sa ? sa.n : null, on: r1(med(on)), off: r1(med(off)), saved: r3(1 - med(on) / med(off)),
    seriesForMs: r3(med(sf)), rows: last && last.rows != null ? last.rows : null, back: last && last.back != null ? last.back : null, load };
}
module.exports = { cost };
if (require.main === module) {
  const [file, searches, reps] = process.argv.slice(2);
  if (!file || !searches) { console.error('usage: node scripts/series-cost.cjs <mandel.js> <search[;search…]> [reps = 7]'); process.exit(2); }
  for (const s of searches.split(';')) console.log(JSON.stringify(cost(path.resolve(file), s, +(reps || 7))));
}
