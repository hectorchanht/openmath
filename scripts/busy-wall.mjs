#!/usr/bin/env node
// Step 95: does a page's drawing workers' work cost more, or do they only finish later? Reads scripts/final-split.mjs out
// files made with --raw (several runs a side) and, per click and per drawing worker of the picture that finished:
//   busy  the sum of its drawing slices (draw-worker.js tick handler runs, timed inside the worker: a thread taken off its
//         core in the middle of a slice counts here, so preemption and a slower core both grow busy)
//   wall  its first slice's start to its last band's post
//   gap   wall − busy: the worker between slices — waiting for its inbox, or ready and not scheduled
// Per side, over every click: the summed busy of all workers (the same picture is the same work, so it compares pages with
// different worker counts), the busiest worker's busy and wall, the last worker's gap, and busy / wall of every worker.
// The compare line says, for B against A, whether the summed busy grew (by more than GROW) and whether the gap grew (by more
// than GAP ms): busy grown = the work itself cost more (preemption, cache, slower core); gap only = the workers waited.
//   node scripts/busy-wall.mjs <A label> <A out.json,…> [<B label> <B out.json,…>] …
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { median } from './step-split.mjs';

export const GROW = 1.05, GAP = 1;
const p90 = (a) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.floor(0.9 * s.length)] : null; };
const r1 = (x) => (x == null || !isFinite(x) ? null : Math.round(x * 10) / 10);
const r2 = (x) => (x == null || !isFinite(x) ? null : Math.round(x * 100) / 100);

// One click (raw + fs from final-split): each drawing worker's { w, busy, wall, gap, last } for picture fs.id (workers with no band
// of it left out)
export function perWorker(raw, id) {
  const out = [];
  for (let w = 0; w < raw.slices.length; w++) {
    const mine = raw.bands.filter((b) => b.w === w && b.id === id);
    if (!mine.length) continue;
    const last = Math.max(...mine.map((b) => b.post)), sl = raw.slices[w].filter((s) => s[1] <= last + 0.5 && s[0] >= -0.5);
    if (!sl.length) continue;
    const busy = sl.reduce((a, s) => a + s[1] - s[0], 0), wall = last - sl[0][0];
    out.push({ w, busy, wall, gap: Math.max(0, wall - busy), last });
  }
  return out;
}

// One click → { sum, maxBusy, maxWall, lastGap, ratio } (lastGap: the gap of the worker whose last post is latest)
export function clickCost(ws) {
  if (!ws.length) return null;
  const lastW = ws.reduce((a, b) => (b.last > a.last ? b : a));
  return { sum: ws.reduce((a, x) => a + x.busy, 0), maxBusy: Math.max(...ws.map((x) => x.busy)), maxWall: Math.max(...ws.map((x) => x.wall)),
    lastGap: lastW.gap, ratio: median(ws.map((x) => (x.wall > 0 ? x.busy / x.wall : 1))), n: ws.length };
}

// runs: final-split out objects → the side's medians and p90s
export function sideCost(runs) {
  const C = [];
  for (const j of runs) for (const r of j.rungs) for (const c of r.clicks) {
    if (!c.fs || !c.raw) continue;
    const k = clickCost(perWorker(c.raw, c.fs.id));
    if (k) C.push(k);
  }
  const m = (k) => r1(median(C.map((c) => c[k]))), q = (k) => r1(p90(C.map((c) => c[k])));
  return { clicks: C.length, workers: median(C.map((c) => c.n)), sum: m('sum'), sumP90: q('sum'), maxBusy: m('maxBusy'), maxBusyP90: q('maxBusy'),
    maxWall: m('maxWall'), maxWallP90: q('maxWall'), lastGap: m('lastGap'), lastGapP90: q('lastGap'), ratio: r2(median(C.map((c) => c.ratio))) };
}

// a, b: sideCost results → { busyX, gapUp, busyGrew, gapGrew }
export function compare(a, b) {
  const busyX = r2(b.sum / a.sum), gapUp = r1(b.lastGap - a.lastGap);
  return { busyX, gapUp, busyGrew: busyX > GROW, gapGrew: gapUp > GAP };
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1]);
if (isMain) {
  const a = process.argv.slice(2);
  if (a.length < 2 || a.length % 2) { console.error('usage: node scripts/busy-wall.mjs <A label> <A out.json,…> [<B label> <B out.json,…>] …'); process.exit(2); }
  const sides = [];
  for (let i = 0; i < a.length; i += 2) sides.push([a[i], sideCost(a[i + 1].split(',').map((f) => JSON.parse(fs.readFileSync(f, 'utf8'))))]);
  for (const [l, s] of sides) console.log(`${l}: ${s.clicks} clicks, ${s.workers} workers; summed busy median ${s.sum} ms (p90 ${s.sumP90}); busiest worker busy ${s.maxBusy} (p90 ${s.maxBusyP90}), wall ${s.maxWall} (p90 ${s.maxWallP90}); last worker's gap ${s.lastGap} (p90 ${s.lastGapP90}); busy/wall ${s.ratio}`);
  for (const [l, s] of sides.slice(1)) {
    const v = compare(sides[0][1], s);
    console.log(`${l} vs ${sides[0][0]}: summed busy ${v.busyX}x, last worker's gap ${v.gapUp >= 0 ? '+' : ''}${v.gapUp} ms: ${v.busyGrew ? 'the work itself cost more' : 'the work cost the same'}${v.gapGrew ? ', and the workers waited longer between slices' : ''}`);
  }
}
