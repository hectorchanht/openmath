#!/usr/bin/env node
// Step 105: where the deep-view series line sits. Reads one or more jsonl files `scripts/sa-wasm.cjs --1x [--floor-down]` prints
// and, with floor-claim.cjs's row per view (the series at or under the larger floor, by moved 2x / 1x and FLIP mean 2x / 1x;
// over all four floors when the line carries the down ones), tests the candidate gates a view must pass to take the series:
//   zoom  "z ≥ <z>"  (default 1e7): holds when every view at or past that zoom holds the claim
//   skip  "N ≥ <k>"  k from the data: one more than the largest N of a view that fails (the smallest k with every view at
//                    or past it holding); with no view failing, the smallest N seen
// Each gate is printed with the views it lets through, the ones it keeps out, and whether every view it lets through holds.
// A view the same search measured twice (several files) counts once, the later file's line kept.
//   node scripts/series-gate.cjs <a.jsonl> [b.jsonl …] [--z=1e7] [--json]
const FC = require('./floor-claim.cjs');

function rows(lines) {
  const by = new Map();
  for (const o of lines) by.set(o.search, o);
  return [...by.values()].map(FC.row);
}
// gate(rows, pass): the views it lets through (pass true), keeps out, and its verdict (every view let through holds, and at
// least one is let through).
function gate(rs, pass) {
  const through = rs.filter(pass), out = rs.filter((r) => !pass(r)), fail = through.filter((r) => !r.ok);
  return { through: through.length, out: out.length, holds: through.length > 0 && fail.length === 0, failed: fail.map((r) => r.search),
    outFailed: out.filter((r) => !r.ok).length, savedMed: med(through.map((r) => r.saving)) };
}
function med(a) { const s = a.filter((v) => typeof v === 'number').sort((x, y) => x - y); return s.length ? s[s.length >> 1] : null; }
// smallestK(rows): the smallest k so every view with N ≥ k holds the claim.
function smallestK(rs) {
  const used = rs.filter((r) => typeof r.N === 'number' && r.N > 0), bad = used.filter((r) => !r.ok);
  return bad.length ? Math.max(...bad.map((r) => r.N)) + 1 : Math.min(...used.map((r) => r.N));
}
function gates(lines, z = 1e7) {
  const rs = rows(lines), k = smallestK(rs);
  return { views: rs.length, failed: rs.filter((r) => !r.ok).map((r) => ({ search: r.search, z: r.z, N: r.N, why: r.why })),
    zoom: { z, ...gate(rs, (r) => r.z >= z) }, skip: { k, ...gate(rs, (r) => r.N >= k) }, rows: rs };
}
module.exports = { rows, gate, smallestK, gates };
if (require.main === module) {
  const files = process.argv.slice(2).filter((a) => !a.startsWith('--')), zf = process.argv.find((a) => a.startsWith('--z='));
  if (!files.length) { console.error('usage: node scripts/series-gate.cjs <a.jsonl> [b.jsonl …] [--z=1e7] [--json]'); process.exit(2); }
  const g = gates(files.flatMap(FC.read), zf ? +zf.slice(4) : 1e7);
  if (process.argv.includes('--json')) { console.log(JSON.stringify(g)); process.exit(0); }
  const n = (v) => v.toLocaleString('en-US');
  for (const r of [...g.rows].sort((a, b) => (a.N || 0) - (b.N || 0))) {
    const q = new URLSearchParams(r.search.replace(/^\?/, ''));
    console.log(`N ${String(r.N).padStart(4)}  z ${r.z.toExponential(0)}  ${q.get('x')}, ${q.get('y')}: ` + (r.moved2x ? `moved 2x ${n(r.moved2x.series)} vs floor ${n(r.moved2x.lo)}–${n(r.moved2x.hi)} (${r.floors} floors), 1x ${n(r.moved1x.series)} vs ${n(r.moved1x.lo)}–${n(r.moved1x.hi)}, saved ${Math.round(r.saving * 100)}%, ` : '') + (r.ok ? 'holds' : 'OVER: ' + r.why));
  }
  const say = (name, x) => `${name}: lets ${x.through} through, keeps ${x.out} out (${x.outFailed} of them over); ` + (x.holds ? `every view through holds (median saved ${Math.round(x.savedMed * 100)}%)` : `fails on ${x.failed.length}: ${x.failed.join(' ')}`);
  console.log(`${g.views} views, ${g.failed.length} over the larger floor`);
  console.log(say(`gate z ≥ ${g.zoom.z.toExponential(0)}`, g.zoom));
  console.log(say(`gate N ≥ ${g.skip.k}`, g.skip));
}
