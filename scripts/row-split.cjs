#!/usr/bin/env node
// Step 91: how evenly the sharp pass's rows fall to n drawing workers, by band height. For a view (a search) the page's own
// picture (scripts/band-bench.cjs picture) is drawn one sharp row at a time in Node (drawBand(p, 1, r, 1), the fastest of
// `reps`), then each band height bh is read as mandel.js drawSlices hands rows out: band b = rows b·bh … b·bh + bh − 1 to
// worker b mod n. Per height: each worker's ms, the last worker's lead over the first (spread) and the last over the mean
// (the part of the final picture the split itself costs).
//   node scripts/row-split.cjs <mandel.js> <search[;search…]> [n = 4] [bh,bh,… = 32,16,8] [reps = 3]
const owner = (r, n, bh) => Math.floor(r / bh) % n;  // the worker drawSlices gives row r: band floor(r / bh), worker band mod n
const share = (rowMs, n, bh) => {  // rowMs[r] → each worker's sum under drawSlices' cyclic bands of bh rows
  const w = new Array(n).fill(0);
  for (let r = 0; r < rowMs.length; r++) w[owner(r, n, bh)] += rowMs[r];
  return w;
};
const spread = (w) => { const mx = Math.max(...w), mn = Math.min(...w), mean = w.reduce((a, b) => a + b, 0) / w.length; return { max: mx, spread: mx - mn, overMean: mx - mean }; };
module.exports = { owner, share, spread };
if (require.main === module) {
  const [file, searches, nArg, bhArg, repsArg] = process.argv.slice(2);
  if (!file || searches == null) { console.error('usage: node scripts/row-split.cjs <mandel.js> <search[;search…]> [n] [bh,bh,…] [reps]'); process.exit(2); }
  const n = +(nArg || 4), bhs = (bhArg || '32,16,8').split(',').map(Number), reps = +(repsArg || 3);
  const { picture } = require('./band-bench.cjs'), { performance: perf } = require('perf_hooks'), f1 = (x) => +x.toFixed(1);
  for (const search of searches.split(';')) {
    const { R, p } = picture(file, search), rowMs = [];
    for (let r = 0; r < p.ch; r++) {
      let best = Infinity;
      for (let i = 0; i < reps; i++) { const t = perf.now(); R.drawBand(p, 1, r, 1); best = Math.min(best, perf.now() - t); }
      rowMs.push(best);
    }
    const total = rowMs.reduce((a, b) => a + b, 0), out = { search, rows: p.ch, totalMs: f1(total), ideal: f1(total / n) };
    for (const bh of bhs) { const w = share(rowMs, n, bh), s = spread(w); out['bh' + bh] = { workers: w.map(f1), max: f1(s.max), spread: f1(s.spread), overMean: f1(s.overMean) }; }
    console.log(JSON.stringify(out));
  }
}
