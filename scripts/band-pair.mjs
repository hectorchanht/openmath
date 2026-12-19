#!/usr/bin/env node
// Step 97: under a busy machine, does every band run slower, or are a few cut off their core for long? Reads scripts/final-split.mjs
// out files made with --raw: a quiet set and a loaded set of the same picks (final-rotate.mjs runs of one page). Each sharp band is
// named by its rung, click and rows, and its ms is its drawing time inside the worker's slice (scripts/slow-worker.mjs bandMs).
// A band's rows shift a little from run to run (a band ends where its slice's time runs out), so the twin is built per row:
// each row's ms (its band's ms spread over the band's rows, slow-worker.mjs rowMs), the median of that row over the quiet runs.
//   twin    the band's quiet twin: the sum of its rows' quiet medians (bands with a row no quiet run drew, or a twin under MIN
//           ms, left out)
//   ratio   a loaded band's ms over its twin (paired: the same work, so only the machine differs)
//   excess  ms − twin; the bands over OVER × their twin are the long cut-offs, and `held` is the share of all excess they hold
// The control: each quiet band against the median of the other quiet runs (its own run left out), the spread a quiet machine has.
// Where the cut-offs fall: the bands over OVER× per drawing worker (one worker cut off, or all alike), and per click the tail
// an ideal re-issue of a late band to an idle worker could take off at most: the last worker's finish minus the second last's
// (bound: no cost to redraw, the idle worker never cut off itself), and minus the median of the others' (bound for any
// rebalancing at all).
// Verdict: "few" when the bands over OVER× hold at least HOLD of the excess (preemption: a re-issue of a late band could help),
// else "even" (every band slower alike: a slower core, frequency or shared cache, which no hand-out of bands can fix).
//   node scripts/band-pair.mjs <quiet out.json,…> <loaded out.json,…>
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { median } from './step-split.mjs';
import { bandMs, rowMs } from './slow-worker.mjs';
import { perWorker } from './busy-wall.mjs';

export const MIN = 0.3, OVER = 2, HOLD = 0.5;
const r2 = (x) => (x == null || !isFinite(x) ? null : Math.round(x * 100) / 100);
const r1 = (x) => (x == null || !isFinite(x) ? null : Math.round(x * 10) / 10);
export const quant = (a, q) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.min(s.length - 1, Math.floor(q * s.length))] : null; };

// One run (final-split out object) → { 'md:click': [{ y, h, ms }] }, the sharp bands of the picture that finished, on each click
// with fs and raw
export function runBands(run) {
  const o = {};
  for (const r of run.rungs) r.clicks.forEach((c, i) => {
    if (c.fs && c.raw) o[`${r.md}:${i}`] = bandMs(c.raw, c.fs.id).map(({ w, y, h, ms }) => ({ w, y, h, ms }));
  });
  return o;
}

// runs: [{ click: bands }] → { click: { row: median ms } } (skip: the index of a run to leave out)
export function twins(runs, skip = -1) {
  const all = {};
  runs.forEach((m, j) => { if (j !== skip) for (const k in m) (all[k] = all[k] || []).push(rowMs(m[k])); });
  const t = {};
  for (const k in all) {
    const rows = {}, ys = new Set(all[k].flatMap((o) => Object.keys(o)));
    for (const y of ys) rows[y] = median(all[k].map((o) => o[y]).filter((x) => x != null));
    t[k] = rows;
  }
  return t;
}

// A band's twin from a click's row medians (null when one of its rows has none)
export function twinOf(rows, b) {
  if (!rows) return null;
  let s = 0;
  for (let y = b.y; y < b.y + b.h; y++) { if (rows[y] == null) return null; s += rows[y]; }
  return s;
}

// One run → per click { second, others }: the last worker's finish minus the second last's, and minus the median of the others'
export function tails(run) {
  const out = [];
  for (const r of run.rungs) for (const c of r.clicks) {
    if (!c.fs || !c.raw) continue;
    const e = perWorker(c.raw, c.fs.id).map((x) => x.last).sort((a, b) => a - b);
    if (e.length > 1) out.push({ second: e[e.length - 1] - e[e.length - 2], others: e[e.length - 1] - median(e.slice(0, -1)) });
  }
  return out;
}

// pairs: [{ ms, twin }] → the side's spread and where its excess sits
export function spread(pairs) {
  const P = pairs.filter((p) => p.twin >= MIN && p.ms != null), R = P.map((p) => p.ms / p.twin), byW = [];
  const ex = P.map((p) => p.ms - p.twin), total = ex.reduce((a, x) => a + x, 0), over = P.filter((p) => p.ms > OVER * p.twin);
  for (const p of over) if (p.w != null) byW[p.w] = (byW[p.w] || 0) + 1;
  const overEx = over.reduce((a, p) => a + p.ms - p.twin, 0), sumMs = P.reduce((a, p) => a + p.ms, 0), sumTwin = P.reduce((a, p) => a + p.twin, 0);
  return { bands: P.length, ratio: r2(median(R)), p10: r2(quant(R, 0.1)), p25: r2(quant(R, 0.25)), p75: r2(quant(R, 0.75)), p90: r2(quant(R, 0.9)),
    sumX: r2(sumMs / sumTwin), over: over.length, overPct: r2(100 * over.length / P.length), overMs: r1(overEx), excessMs: r1(total),
    held: total > 0 ? r2(overEx / total) : null, overByWorker: Array.from(byW, (x) => x || 0) };
}

// quiet, loaded: [{ key: ms }] per run → { control, loaded, verdict }
export function pair(quiet, loaded) {
  const t = twins(quiet), L = [], C = [];
  const add = (to, m, tw) => { for (const k in m) for (const b of m[k]) { const x = twinOf(tw[k], b); if (x != null) to.push({ ms: b.ms, twin: x, w: b.w }); } };
  for (const m of loaded) add(L, m, t);
  quiet.forEach((m, j) => add(C, m, twins(quiet, j)));
  const control = spread(C), load = spread(L);
  return { control, loaded: load, verdict: load.held == null ? null : load.held >= HOLD ? 'few' : 'even' };
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1]);
if (isMain) {
  const a = process.argv.slice(2);
  if (a.length !== 2) { console.error('usage: node scripts/band-pair.mjs <quiet out.json,…> <loaded out.json,…>  (final-split.mjs --raw out files)'); process.exit(2); }
  const J = a.map((s) => s.split(',').map((f) => JSON.parse(fs.readFileSync(f, 'utf8'))));
  const res = pair(J[0].map(runBands), J[1].map(runBands)), line = (l, s) => console.log(`${l}: ${s.bands} bands; ratio median ${s.ratio} (p10 ${s.p10}, p25 ${s.p25}, p75 ${s.p75}, p90 ${s.p90}); summed ms ${s.sumX}x; `
    + `${s.over} bands over ${OVER}x their twin (${s.overPct}%), holding ${s.overMs} of ${s.excessMs} ms excess (${s.held == null ? '-' : r1(100 * s.held) + '%'}); over ${OVER}x per worker ${s.overByWorker.join(' / ')}`);
  line('quiet vs other quiet runs', res.control); line('loaded vs quiet twin', res.loaded);
  ['quiet', 'loaded'].forEach((l, k) => {
    const T = J[k].flatMap(tails), m = (f) => r1(median(T.map(f))), q = (f) => r1(quant(T.map(f), 0.9));
    console.log(`${l} tail an ideal re-issue could take off: last minus second last worker median ${m((t) => t.second)} ms (p90 ${q((t) => t.second)}); last minus the others' median ${m((t) => t.others)} (p90 ${q((t) => t.others)}); ${T.length} clicks`);
  });
  console.log(res.verdict === 'few' ? `verdict: few — the bands over ${OVER}x hold at least ${HOLD * 100}% of the excess (long cut-offs from the core)` : res.verdict === 'even' ? `verdict: even — the bands over ${OVER}x hold under ${HOLD * 100}% of the excess (every band slower alike)` : 'verdict: none (no excess)');
}
