#!/usr/bin/env node
// Step 98: the ship gate for a different drawing-worker count, from two scripts/final-rotate.mjs out folders of the same labels
// (one taken on a quiet machine, one with the machine loaded), each label a count (?dw=N). Per label, quiet and loaded: the
// final picture's median and p90 over every click (scripts/final-ab.mjs side) and the slowdown, loaded median over quiet (the
// share of the processor a busy machine takes from the picture: with the scheduler sharing by thread, more workers should lose
// less). Each label against the base (the page's default count) passes only when
//   loaded  its median and p90 are both below the base's by more than the base's loaded run medians spread (max − min), and
//   quiet   its median is not above the base's by more than the base's quiet run medians spread.
// Also, for information only (not the gate): the rounds paired, each label's run against the base's run of the same round (taken
// next to each other by final-rotate.mjs, so a load that drifts falls on both), how many rounds it was faster in, and the sign
// test's two-sided p (all rounds faster in 6 of 6: p 0.031; step 99: in 12 of 12 p 0.00049, two significant figures under 0.001).
//   node scripts/count-gate.mjs <quiet dir> <loaded dir> <base label> <label> [<label> …]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { side, verdict } from './final-ab.mjs';

const r1 = (x) => (x == null || !isFinite(x) ? null : Math.round(x * 10) / 10);
const r2 = (x) => (x == null || !isFinite(x) ? null : Math.round(x * 100) / 100);

// The final-split out objects of one label in one folder (<label>-<round>.json, rounds in order)
export function readLabel(dir, label) {
  const re = new RegExp(`^${label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}-(\\d+)\\.json$`);
  return fs.readdirSync(dir).map((f) => [f, re.exec(f)]).filter(([, m]) => m).sort((a, b) => a[1][1] - b[1][1])
    .map(([f]) => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')));
}

// quiet, loaded: final-ab side() results → { slow } (loaded median over quiet)
export function slowdown(quiet, loaded) { return r2(loaded.final / quiet.final); }

// base, b: { quiet, loaded } side() results → { pass, loaded: verdict, quietRise, quietSpread, quietOk }
export function gate(base, b) {
  const lv = verdict(base.loaded, b.loaded), quietSpread = r1(Math.max(...base.quiet.runs) - Math.min(...base.quiet.runs));
  const quietRise = r1(b.quiet.final - base.quiet.final), quietOk = quietRise <= quietSpread;
  return { pass: lv.beyond && quietOk, loaded: lv, quietRise, quietSpread, quietOk };
}

// base, b: per-round run medians (side().runs, rounds in order) → { faster, rounds, p } (two-sided sign test, ties left out)
export function paired(base, b) {
  const d = base.map((x, i) => (b[i] == null || x == null ? 0 : Math.sign(x - b[i]))).filter((x) => x), n = d.length, k = d.filter((x) => x > 0).length;
  const choose = (n, r) => { let c = 1; for (let i = 1; i <= r; i++) c = (c * (n - r + i)) / i; return c; };
  let tail = 0; for (let i = 0; i <= Math.min(k, n - k); i++) tail += choose(n, i);
  // step 99: a p under 0.001 keeps two significant figures (12 of 12 is 0.00049, not 0)
  const p = n ? Math.min(1, (2 * tail) / 2 ** n) : null;
  return { faster: k, rounds: n, p: p == null ? null : p < 0.001 ? +p.toPrecision(2) : Math.round(p * 1000) / 1000 };
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1]);
if (isMain) {
  const [qd, ld, base, ...labels] = process.argv.slice(2);
  if (!qd || !ld || !base || !labels.length) { console.error('usage: node scripts/count-gate.mjs <quiet dir> <loaded dir> <base label> <label> [<label> …]'); process.exit(2); }
  const S = {};
  for (const l of [base, ...labels]) {
    const q = readLabel(qd, l), d = readLabel(ld, l);
    if (!q.length || !d.length) { console.error(`no runs for ${l} in ${q.length ? ld : qd}`); process.exit(1); }
    S[l] = { quiet: side(q), loaded: side(d) };
    const s = S[l];
    console.log(`${l}: quiet ${s.quiet.clicks} clicks median ${s.quiet.final} ms p90 ${s.quiet.finalP90} (runs ${s.quiet.runs.join(' / ')}); loaded ${s.loaded.clicks} clicks median ${s.loaded.final} p90 ${s.loaded.finalP90} (runs ${s.loaded.runs.join(' / ')}); slowdown ${slowdown(s.quiet, s.loaded)}x`);
  }
  for (const l of labels) {
    const g = gate(S[base], S[l]);
    const pq = paired(S[base].quiet.runs, S[l].quiet.runs), pl = paired(S[base].loaded.runs, S[l].loaded.runs);
    console.log(`${l} vs ${base} round by round: faster in ${pq.faster} of ${pq.rounds} quiet (sign test p ${pq.p}), ${pl.faster} of ${pl.rounds} loaded (p ${pl.p})`);
    console.log(`${l} vs ${base}: loaded ${g.loaded.drop} ms lower at the median, ${g.loaded.dropP90} at p90 (${base}'s loaded spread ${g.loaded.runSpread}: ${g.loaded.beyond ? 'beyond' : 'not beyond'}); quiet ${g.quietRise} ms higher (${base}'s quiet spread ${g.quietSpread}: ${g.quietOk ? 'not slower' : 'slower'}) → ${g.pass ? 'PASS' : 'fail'}`);
  }
}
