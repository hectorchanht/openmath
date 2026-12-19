#!/usr/bin/env node
// Step 94: two pages' final pictures side by side, from scripts/final-split.mjs out files (several runs a side, taken in turn).
// Per side, over every click of every run: the final picture's median and p90 (ms from the click to the last sharp band put),
// the finish spread (the last drawing worker's last post minus the first's) median and p90, the last worker's idle median;
// and each run's own final median, so a difference can be set against the run-to-run spread. The verdict line says whether
// B's final median and p90 are both below A's by more than the spread of A's run medians (max − min): "beyond the spread".
//   node scripts/final-ab.mjs <A label> <A out.json,…> <B label> <B out.json,…>
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { median } from './step-split.mjs';

const p90 = (a) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.floor(0.9 * s.length)] : null; };
const r1 = (x) => (x == null || !isFinite(x) ? null : Math.round(x * 10) / 10);

// runs: final-split out objects ({ rungs: [{ clicks: [{ fs }] }] }) → { clicks, final, finalP90, spread, spreadP90, idle, runs }
export function side(runs) {
  const per = runs.map((j) => j.rungs.flatMap((r) => r.clicks.map((c) => c.fs).filter(Boolean)));
  const all = per.flat();
  return {
    clicks: all.length,
    final: r1(median(all.map((s) => s.finalMs))), finalP90: r1(p90(all.map((s) => s.finalMs))),
    spread: r1(median(all.map((s) => s.lastDone - s.otherDone))), spreadP90: r1(p90(all.map((s) => s.lastDone - s.otherDone))),
    idle: r1(median(all.map((s) => s.idle))),
    runs: per.map((S) => r1(median(S.map((s) => s.finalMs)))),
  };
}

// a, b: side() results → { beyond, drop, dropP90, runSpread }: beyond when both drops exceed A's run-to-run spread
export function verdict(a, b) {
  const runSpread = r1(Math.max(...a.runs) - Math.min(...a.runs)), drop = r1(a.final - b.final), dropP90 = r1(a.finalP90 - b.finalP90);
  return { beyond: drop > runSpread && dropP90 > runSpread, drop, dropP90, runSpread };
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1]);
if (isMain) {
  const [la, fa, lb, fb] = process.argv.slice(2);
  if (!la || !fa || !lb || !fb) { console.error('usage: node scripts/final-ab.mjs <A label> <A out.json,…> <B label> <B out.json,…>'); process.exit(2); }
  const load = (l) => l.split(',').map((f) => JSON.parse(fs.readFileSync(f, 'utf8')));
  const A = side(load(fa)), B = side(load(fb)), v = verdict(A, B);
  for (const [l, s] of [[la, A], [lb, B]]) console.log(`${l}: ${s.clicks} clicks, final median ${s.final} ms, p90 ${s.finalP90}; finish spread median ${s.spread}, p90 ${s.spreadP90}; last worker idle ${s.idle}; run medians ${s.runs.join(' / ')}`);
  console.log(`${lb} vs ${la}: final ${v.drop} ms lower at the median, ${v.dropP90} at p90; ${la}'s run medians spread ${v.runSpread} ms: ${v.beyond ? 'beyond the spread' : 'not beyond the spread'}`);
}
