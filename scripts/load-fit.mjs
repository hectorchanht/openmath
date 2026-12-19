#!/usr/bin/env node
// Step 96: does a page's final picture slow less with the machine's load when it runs fewer drawing workers? Reads one or more
// scripts/final-rotate.mjs out folders (<label>-<round>.json + load.json, the host's 1-minute load taken before each run) and,
// per label, fits each run's final median (ms) against that load by least squares: final ≈ a + b · load. b is the ms a picture
// loses per unit of load; with threads > free cores (oversubscription) b should grow with the worker count. Also the slope's
// standard error, Spearman's rank correlation, and for each label against the first one whether its slope is lower by more than
// twice the two slopes' combined standard error ("lower beyond the noise").
//   node scripts/load-fit.mjs <outdir> [<outdir> …]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { median } from './step-split.mjs';

const r2 = (x) => (x == null || !isFinite(x) ? null : Math.round(x * 100) / 100);

// pts: [{ x, y }] → { n, a, b, se, r2 } (least squares y = a + b x; se: the slope's standard error; null when x does not vary)
export function fit(pts) {
  const n = pts.length;
  if (n < 2) return null;
  const mx = pts.reduce((s, p) => s + p.x, 0) / n, my = pts.reduce((s, p) => s + p.y, 0) / n;
  const sxx = pts.reduce((s, p) => s + (p.x - mx) ** 2, 0), sxy = pts.reduce((s, p) => s + (p.x - mx) * (p.y - my), 0);
  const syy = pts.reduce((s, p) => s + (p.y - my) ** 2, 0);
  if (!sxx) return null;
  const b = sxy / sxx, a = my - b * mx, sse = pts.reduce((s, p) => s + (p.y - a - b * p.x) ** 2, 0);
  return { n, a, b, se: n > 2 ? Math.sqrt(sse / (n - 2) / sxx) : null, r2: syy ? 1 - sse / syy : null };
}

// average ranks (ties share their mean rank), 1-based
export function ranks(v) {
  const idx = v.map((x, i) => [x, i]).sort((p, q) => p[0] - q[0]), r = new Array(v.length);
  for (let i = 0; i < idx.length;) {
    let j = i; while (j + 1 < idx.length && idx[j + 1][0] === idx[i][0]) j++;
    for (let k = i; k <= j; k++) r[idx[k][1]] = (i + j) / 2 + 1;
    i = j + 1;
  }
  return r;
}

export function spearman(xs, ys) {
  const ry = ranks(ys), f = fit(ranks(xs).map((x, i) => ({ x, y: ry[i] })));
  return f && f.r2 != null ? Math.sign(f.b) * Math.sqrt(Math.max(0, f.r2)) : null;
}

// load.json entries + a reader (label, round, dir) → final-split out object → { label: [{ round, load, final }] }
export function runs(log, read) {
  const by = {};
  for (const e of log) {
    const j = read(e);
    if (!j) continue;
    const fin = j.rungs.flatMap((r) => r.clicks.map((c) => c.fs).filter(Boolean)).map((s) => s.finalMs);
    if (!fin.length) continue;
    (by[e.label] = by[e.label] || []).push({ round: e.round, load: e.load, final: median(fin) });
  }
  return by;
}

// a, b: fit() results → { lower, diff, noise }: lower when b's slope is below a's by more than 2 · √(se_a² + se_b²)
export function slopeLower(a, b) {
  if (!a || !b || a.se == null || b.se == null) return null;
  const diff = a.b - b.b, noise = 2 * Math.sqrt(a.se ** 2 + b.se ** 2);
  return { lower: diff > noise, diff: r2(diff), noise: r2(noise) };
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1]);
if (isMain) {
  const dirs = process.argv.slice(2);
  if (!dirs.length) { console.error('usage: node scripts/load-fit.mjs <outdir> [<outdir> …]'); process.exit(2); }
  const by = {};
  for (const d of dirs) {
    const log = JSON.parse(fs.readFileSync(path.join(d, 'load.json'), 'utf8'));
    const got = runs(log, (e) => { const f = path.join(d, `${e.label}-${e.round}.json`); return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : null; });
    for (const l in got) by[l] = (by[l] || []).concat(got[l]);
  }
  const labels = Object.keys(by), F = {};
  for (const l of labels) {
    const R = by[l], f = (F[l] = fit(R.map((r) => ({ x: r.load, y: r.final })))), rho = spearman(R.map((r) => r.load), R.map((r) => r.final));
    console.log(`${l}: ${R.length} runs, load ${r2(Math.min(...R.map((r) => r.load)))}–${r2(Math.max(...R.map((r) => r.load)))}; final ≈ ${f ? r2(f.a) : '?'} + ${f ? r2(f.b) : '?'} · load ms (slope se ${f ? r2(f.se) : '?'}, r² ${f ? r2(f.r2) : '?'}); Spearman ${r2(rho)}`);
  }
  for (const l of labels.slice(1)) {
    const v = slopeLower(F[labels[0]], F[l]);
    console.log(`${l} vs ${labels[0]}: ${v ? `slope ${v.diff} ms per unit load lower (noise ${v.noise}): ${v.lower ? 'lower beyond the noise' : 'not lower beyond the noise'}` : 'no slope to compare'}`);
  }
}
