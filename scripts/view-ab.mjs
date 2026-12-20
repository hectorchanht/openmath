#!/usr/bin/env node
// Step 109: final-ab's verdict per view, from one scripts/final-rotate.mjs out folder of two labels. final-ab.mjs and
// count-gate.mjs pool every view of a run; a change that saves time on some views and none on others (the series start past
// the joint line: about a quarter on edge views, nothing where the inside dominates) needs its verdict view by view. Per view
// (a rung of final-split, its md or ?search): each side's final median / p90 and run medians (final-ab side() on that rung
// alone), final-ab's rule (B's median and p90 both below A's by more than A's run medians spread: "beyond the spread"), and,
// for information, the rounds paired (B's run median against A's of the same round, taken next to each other) with the
// two-sided sign test (count-gate paired()).
// Step 110: --paired adds count-gate's pairedGate() per view (sign test p < 0.05 and B's median lower) as the verdict line.
//   node scripts/view-ab.mjs <dir> <A label> <B label> [--json] [--paired]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { side, verdict } from './final-ab.mjs';
import { readLabel, paired, pairedGate } from './count-gate.mjs';

// runs: final-split out objects → the md of each rung, in the first run's order
export function views(runs) { return runs.length ? runs[0].rungs.map((r) => r.md) : []; }

// runs of one label → the same runs with only the rung `md` kept
export function only(runs, md) { return runs.map((j) => ({ ...j, rungs: j.rungs.filter((r) => r.md === md) })); }

// a, b: final-split out objects of the two labels (rounds in order) → [{ md, a, b, verdict, paired }]
export function perView(a, b) {
  return views(a).map((md) => {
    const A = side(only(a, md)), B = side(only(b, md));
    return { md, a: A, b: B, verdict: verdict(A, B), paired: paired(A.runs, B.runs), pairedGate: pairedGate(A, B) };
  });
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1]);
if (isMain) {
  const [dir, la, lb] = process.argv.slice(2).filter((x) => x !== '--json' && x !== '--paired');
  if (!dir || !la || !lb) { console.error('usage: node scripts/view-ab.mjs <dir> <A label> <B label> [--json] [--paired]'); process.exit(2); }
  const a = readLabel(dir, la), b = readLabel(dir, lb);
  if (!a.length || !b.length) { console.error(`no runs for ${a.length ? lb : la} in ${dir}`); process.exit(1); }
  const R = perView(a, b);
  if (process.argv.includes('--json')) { console.log(JSON.stringify(R, null, 1)); process.exit(0); }
  for (const r of R) {
    console.log(`${r.md}`);
    for (const [l, s] of [[la, r.a], [lb, r.b]]) console.log(`  ${l}: ${s.clicks} clicks, final median ${s.final} ms, p90 ${s.finalP90}; run medians ${s.runs.join(' / ')}`);
    console.log(`  ${lb} vs ${la}: ${r.verdict.drop} ms lower at the median, ${r.verdict.dropP90} at p90; ${la}'s run medians spread ${r.verdict.runSpread}: ${r.verdict.beyond ? 'beyond the spread' : 'not beyond the spread'}; ${lb} faster in ${r.paired.faster} of ${r.paired.rounds} rounds (sign test p ${r.paired.p})`);
    if (process.argv.includes('--paired')) console.log(`  paired rule (p < 0.05 and median lower): ${r.pairedGate.pass ? 'PASS' : 'fail'}`);
  }
}
