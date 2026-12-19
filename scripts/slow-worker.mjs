#!/usr/bin/env node
// Step 93: how often one of the drawing workers is slow for a whole picture, and whether its rows are all slower (a worker on
// a slower core: every band it draws takes longer) or one band of its own is costly. Reads scripts/final-split.mjs out files
// made with --raw (the same picks, several runs), and per click:
//   busy   each worker's busy ms (its drawing slices); the click is a slow-worker click when the busiest worker's busy is at
//          least SLOW × the median of the others'
//   rows   each sharp row's ms: a band's ms is from the end of the worker's last post in the same slice (or the slice's start)
//          to its own post, spread over its rows
//   ratio  for the slow worker's sharp bands: their rows' ms over the median ms of the same rows in every run (the same view,
//          the same rows: the work is the same, only the core differs); uniform when its lowest band ratio is still ≥ LOW
//   node scripts/slow-worker.mjs <out.json> <out.json> …
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { median } from './step-split.mjs';

export const SLOW = 1.15, LOW = 1.05;
const r2 = (x) => (x == null || !isFinite(x) ? null : +x.toFixed(2));

// Each sharp band of picture id: { w, y, h, ms } (ms: its drawing time inside the worker's slice)
export function bandMs(raw, id) {
  const out = [];
  for (let w = 0; w < raw.slices.length; w++) {
    const sl = raw.slices[w], mine = raw.bands.filter((b) => b.w === w && b.id === id).sort((a, b) => a.post - b.post);
    let si = -1, last = null;
    for (const b of mine) {
      const at = sl.findIndex((s) => b.post >= s[0] - 0.05 && b.post <= s[1] + 0.05);
      if (at < 0) { last = null; continue; }
      const from = at === si && last != null ? last : sl[at][0];
      si = at; last = b.post;
      if (b.pass === 1) out.push({ w, y: b.y, h: b.h, ms: Math.max(0, b.post - from) });
    }
  }
  return out;
}

// The ms of each row (bands spread evenly over their rows), as an object row → ms
export function rowMs(bands) {
  const r = {};
  for (const b of bands) for (let y = b.y; y < b.y + b.h; y++) r[y] = (r[y] || 0) + b.ms / b.h;
  return r;
}

// A click's slow worker: { k, over } when the busiest worker's busy ≥ SLOW × the median of the others' (else null)
export function slowOne(busy) {
  if (!busy || busy.length < 2) return null;
  const k = busy.indexOf(Math.max(...busy)), rest = busy.filter((_, i) => i !== k), over = busy[k] / median(rest);
  return over >= SLOW ? { k, over } : null;
}

// runs: [{ file, rungs }] (final-split out files) → per click key (md:index) every run's row ms; then each run's slow clicks
export function analyse(runs) {
  const rows = {}, clicks = [];
  for (const run of runs) for (const r of run.rungs) r.clicks.forEach((c, i) => {
    if (!c.fs || !c.raw) return;
    const key = r.md + ':' + i, bands = bandMs(c.raw, c.fs.id);
    (rows[key] = rows[key] || []).push(rowMs(bands));
    clicks.push({ file: run.file, md: r.md, key, busy: c.fs.busyAll, finalMs: c.fs.finalMs, bands });
  });
  const med = {};
  for (const key in rows) {
    const m = {}, ys = new Set(rows[key].flatMap((o) => Object.keys(o)));
    for (const y of ys) m[y] = median(rows[key].map((o) => o[y]).filter((x) => x != null));
    med[key] = m;
  }
  return clicks.map((c) => {
    const s = slowOne(c.busy);
    if (!s) return { ...c, slow: null };
    const ratios = c.bands.filter((b) => b.w === s.k && b.ms > 0.3).map((b) => {
      let ref = 0; for (let y = b.y; y < b.y + b.h; y++) ref += med[c.key][y] || 0;
      return ref > 0 ? b.ms / ref : null;
    }).filter((x) => x != null);
    return { ...c, slow: { k: s.k, over: s.over, ratioMed: median(ratios), ratioMin: Math.min(...ratios), ratioMax: Math.max(...ratios), bands: ratios.length, uniform: ratios.length > 0 && Math.min(...ratios) >= LOW } };
  });
}

export function summary(res) {
  const by = {};
  for (const c of res) {
    const k = c.file + ' md ' + c.md, o = (by[k] = by[k] || { clicks: 0, slow: 0, uniform: 0, over: [], ratioMed: [], ratioMin: [], finalSlow: [], finalNorm: [] });
    o.clicks++;
    if (c.slow) { o.slow++; if (c.slow.uniform) o.uniform++; o.over.push(c.slow.over); o.ratioMed.push(c.slow.ratioMed); o.ratioMin.push(c.slow.ratioMin); o.finalSlow.push(c.finalMs); } else o.finalNorm.push(c.finalMs);
  }
  for (const k in by) { const o = by[k]; by[k] = { clicks: o.clicks, slow: o.slow, uniform: o.uniform, over: r2(median(o.over)), ratioMed: r2(median(o.ratioMed)), ratioMin: r2(o.ratioMin.length ? Math.min(...o.ratioMin) : null), finalSlow: r2(median(o.finalSlow)), finalNorm: r2(median(o.finalNorm)) }; }
  return by;
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1]);
if (isMain) {
  const files = process.argv.slice(2);
  if (!files.length) { console.error('usage: node scripts/slow-worker.mjs <out.json> <out.json> …  (final-split.mjs --raw out files)'); process.exit(2); }
  const runs = files.map((f) => ({ file: path.basename(f), rungs: JSON.parse(fs.readFileSync(f, 'utf8')).rungs }));
  const res = analyse(runs), by = summary(res);
  for (const k in by) console.log(k + ': ' + JSON.stringify(by[k]));
  const all = res.filter((c) => c.slow);
  console.log(`all: ${res.length} clicks, ${all.length} with a slow worker (busiest ≥ ${SLOW}× the others' median), ${all.filter((c) => c.slow.uniform).length} of them uniform (every band ≥ ${LOW}× the same rows' median); `
    + `busy over others median ${r2(median(all.map((c) => c.slow.over)))}, band ratio median ${r2(median(all.map((c) => c.slow.ratioMed)))}; final ${r2(median(all.map((c) => c.finalMs)))} ms slow vs ${r2(median(res.filter((c) => !c.slow).map((c) => c.finalMs)))} ms not`);
}
