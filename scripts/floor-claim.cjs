#!/usr/bin/env node
// Step 104: the series against the one-ulp noise floor, view by view. Reads the jsonl `scripts/sa-wasm.cjs --1x` prints (one
// line a view) and, for each view the series ran on, sets the series' numbers beside the larger and the smaller of its two
// one-ulp floors (the page's own picture with the centre one ulp up along x, then y): moved pixels at 2x and at 1x, FLIP mean,
// p99 and pixels over 0.5 (2x and 1x), the worst 8 × 8 SSIM window, N and the ms saved. The claim tested (step 104's brief):
//   "series ≤ the larger one-ulp floor on every view, by moved count (2x and 1x) and FLIP mean (2x and 1x)"
// and the stricter one beside it, the same against the smaller floor. A view where the series did not run (sa none) or a floor
// moved nothing while the series moved something (then one ulp is no yardstick there: rerun with --floor-k) fails the claim
// and is named; a measure where both floors and the series all move nothing holds (0 ≤ 0) and is listed in zero.
// Step 105: a line run with --floor-down carries two more floors (xd, yd: the centre moved down); the larger and the smaller
// floor are then taken over all four, so the floor is not one-sided (a line without them reads as in step 104).
//   node scripts/floor-claim.cjs <deep-ca.jsonl> [--json]
const fs = require('fs');
const KEYS = [['moved2x', (e) => e.x2.moved], ['moved1x', (e) => e.x1.moved], ['flip2x', (e) => e.x2.flip.mean], ['flip1x', (e) => e.x1.flip.mean]];

// row(o): one view's numbers; ok / okMin: the claim against the larger / the smaller floor; why: what failed.
function row(o) {
  const z = +new URLSearchParams(String(o.search).replace(/^\?/, '')).get('z');
  const r = { search: o.search, z, maxIter: o.maxIter, sa: o.sa, N: o.N, load: o.load };
  if (o.sa !== 'used' || !o.eye || !o.eye.floor || !o.eye.floor.x || !o.eye.floor.y) return { ...r, ok: false, okMin: false, why: o.sa !== 'used' ? 'no series: ' + (o.why || o.sa) : 'no floor (run with --1x)' };
  const s = o.eye.series, fx = o.eye.floor.x, fy = o.eye.floor.y, why = [], whyMin = [], zero = [];
  const fd = o.eye.floor.xd && o.eye.floor.yd ? [o.eye.floor.xd, o.eye.floor.yd] : [];
  r.saving = o.saving; r.ms = o.ms; r.floorK = o.floorK || 1; r.floors = 2 + fd.length;
  for (const [k, f] of KEYS) {
    const a = f(s), bx = f(fx), by = f(fy), all = [bx, by, ...fd.map(f)], hi = Math.max(...all), lo = Math.min(...all);
    r[k] = { series: a, floorX: bx, floorY: by, ...(fd.length ? { floorXd: f(fd[0]), floorYd: f(fd[1]) } : {}), hi, lo };
    if (!(hi > 0)) { if (a > 0) why.push(k + ': the floor moves nothing'); else zero.push(k); }
    else if (!(a <= hi)) why.push(`${k}: ${a} > ${hi}`);
    if (!(a <= lo)) whyMin.push(`${k}: ${a} > ${lo}`);
  }
  r.p99 = { series: [s.x2.flip.p99, s.x1.flip.p99], floorX: [fx.x2.flip.p99, fx.x1.flip.p99], floorY: [fy.x2.flip.p99, fy.x1.flip.p99] };
  r.over05 = { series: [s.x2.flip.over['0.5'], s.x1.flip.over['0.5']], floorX: [fx.x2.flip.over['0.5'], fx.x1.flip.over['0.5']], floorY: [fy.x2.flip.over['0.5'], fy.x1.flip.over['0.5']] };
  r.ssimWorst = { series: [s.x2.ssim.worst, s.x1.ssim.worst], floorX: [fx.x2.ssim.worst, fx.x1.ssim.worst], floorY: [fy.x2.ssim.worst, fy.x1.ssim.worst] };
  // how far under (< 1) or over (> 1) the larger floor the series sits, by 1x moved count
  r.ratio1x = +(s.x1.moved / r.moved1x.hi).toFixed(3); r.ratio2x = +(s.x2.moved / r.moved2x.hi).toFixed(3);
  return { ...r, ok: why.length === 0, okMin: whyMin.length === 0, why: why.join('; '), whyMin: whyMin.join('; '), zero };
}
function claim(lines) {
  const rows = lines.map(row);
  return { views: rows.length, ok: rows.length > 0 && rows.every((r) => r.ok), okMin: rows.length > 0 && rows.every((r) => r.okMin),
    failed: rows.filter((r) => !r.ok).map((r) => r.search), failedMin: rows.filter((r) => !r.okMin).map((r) => r.search), rows };
}
const read = (file) => fs.readFileSync(file, 'utf8').split('\n').filter((l) => l.trim()).map((l) => JSON.parse(l));
module.exports = { row, claim, read, KEYS };
if (require.main === module) {
  const file = process.argv.slice(2).find((a) => !a.startsWith('--'));
  if (!file) { console.error('usage: node scripts/floor-claim.cjs <deep-ca.jsonl> [--json]'); process.exit(2); }
  const c = claim(read(file));
  if (process.argv.includes('--json')) { console.log(JSON.stringify(c)); process.exit(0); }
  const n = (v) => (typeof v === 'number' ? v.toLocaleString('en-US') : String(v));
  for (const r of c.rows) {
    const q = new URLSearchParams(r.search.replace(/^\?/, '')), at = `${q.get('x')}, ${q.get('y')} z ${r.z.toExponential(1)}`;
    if (!r.moved2x) { console.log(`${at}: ${r.why}`); continue; }
    console.log(`${at}: N ${r.N}, ${r.ms.control} → ${r.ms.series} ms (${Math.round(r.saving * 100)}%), load ${r.load}` +
      ` | moved 2x ${n(r.moved2x.series)} vs ${n(r.moved2x.floorX)} / ${n(r.moved2x.floorY)}, 1x ${n(r.moved1x.series)} vs ${n(r.moved1x.floorX)} / ${n(r.moved1x.floorY)}` +
      ` | FLIP mean 2x ${r.flip2x.series} vs ${r.flip2x.floorX} / ${r.flip2x.floorY}, 1x ${r.flip1x.series} vs ${r.flip1x.floorX} / ${r.flip1x.floorY}` +
      ` | p99 1x ${r.p99.series[1]} vs ${r.p99.floorX[1]} / ${r.p99.floorY[1]} | >0.5 2x ${r.over05.series[0]} vs ${r.over05.floorX[0]} / ${r.over05.floorY[0]}` +
      ` | SSIM worst 1x ${r.ssimWorst.series[1]} vs ${r.ssimWorst.floorX[1]} / ${r.ssimWorst.floorY[1]} | ${r.ok ? 'under the larger floor' : 'OVER: ' + r.why}${r.okMin ? ', under both' : ''}${r.zero.length ? ' (floor and series both 0: ' + r.zero.join(', ') + ')' : ''}`);
  }
  const k = (c.rows.find((r) => r.floorK) || {}).floorK || 1, u = k === 1 ? 'one-ulp' : k + '-ulp';
  console.log(`claim (series ≤ the larger ${u} floor on every view, moved 2x / 1x and FLIP mean 2x / 1x): ` + (c.ok ? `holds on all ${c.views} views` : `fails on ${c.failed.length} of ${c.views} views`) +
    `; against the smaller floor: ${c.okMin ? 'holds on all' : 'fails on ' + c.failedMin.length}`);
}
