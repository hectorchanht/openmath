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
// Step 110: --paired (opt-in) swaps the loaded half of the gate for the rounds paired: a label passes loaded when the sign test
// over its rounds against the base's (each round's run medians, taken next to each other) gives p < 0.05 AND its loaded final
// median is lower than the base's. Why: Georges, Buytaert & Eeckhout 2007 ("Statistically rigorous Java performance
// evaluation") reject the min/max spread as a test, since one outlier run widens it without bound; a busy host's run-to-run
// spread (steps 99, 100, 108, 109: 9 … 350 ms) swamps any drop, while the paired rounds cancel a load that drifts over both
// sides of a round. The sign test assumes nothing about the noise's shape (heavy-tailed under load), only that the rounds are
// paired. The quiet half (not slower beyond the base's quiet spread) stays as it is.
//   node scripts/count-gate.mjs <quiet dir> <loaded dir> <base label> <label> [<label> …] [--paired]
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
// opts.paired (step 110): the loaded half passes on pairedGate() instead of beyond the spread
export function gate(base, b, opts = {}) {
  const lv = verdict(base.loaded, b.loaded), pg = opts.paired ? pairedGate(base.loaded, b.loaded) : null, quietSpread = r1(Math.max(...base.quiet.runs) - Math.min(...base.quiet.runs));
  const quietRise = r1(b.quiet.final - base.quiet.final), quietOk = quietRise <= quietSpread;
  return { pass: (pg ? pg.pass : lv.beyond) && quietOk, loaded: lv, paired: pg, quietRise, quietSpread, quietOk };
}

// base, b: side() results of one condition → { pass, p, faster, rounds, lower } — the step 110 paired rule: the sign test's
// two-sided p under 0.05 and b's final median lower than the base's (faster in most rounds but slower at the median fails)
export const PAIRED_P = 0.05;
export function pairedGate(base, b) {
  const pr = paired(base.runs, b.runs), lower = b.final < base.final;
  return { ...pr, lower, pass: pr.p != null && pr.p < PAIRED_P && lower };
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
  const usePaired = process.argv.includes('--paired');
  const [qd, ld, base, ...labels] = process.argv.slice(2).filter((x) => x !== '--paired');
  if (!qd || !ld || !base || !labels.length) { console.error('usage: node scripts/count-gate.mjs <quiet dir> <loaded dir> <base label> <label> [<label> …] [--paired]'); process.exit(2); }
  const S = {};
  for (const l of [base, ...labels]) {
    const q = readLabel(qd, l), d = readLabel(ld, l);
    if (!q.length || !d.length) { console.error(`no runs for ${l} in ${q.length ? ld : qd}`); process.exit(1); }
    S[l] = { quiet: side(q), loaded: side(d) };
    const s = S[l];
    console.log(`${l}: quiet ${s.quiet.clicks} clicks median ${s.quiet.final} ms p90 ${s.quiet.finalP90} (runs ${s.quiet.runs.join(' / ')}); loaded ${s.loaded.clicks} clicks median ${s.loaded.final} p90 ${s.loaded.finalP90} (runs ${s.loaded.runs.join(' / ')}); slowdown ${slowdown(s.quiet, s.loaded)}x`);
  }
  for (const l of labels) {
    const g = gate(S[base], S[l], { paired: usePaired });
    const pq = paired(S[base].quiet.runs, S[l].quiet.runs), pl = paired(S[base].loaded.runs, S[l].loaded.runs);
    console.log(`${l} vs ${base} round by round: faster in ${pq.faster} of ${pq.rounds} quiet (sign test p ${pq.p}), ${pl.faster} of ${pl.rounds} loaded (p ${pl.p})`);
    console.log(`${l} vs ${base}: loaded ${g.loaded.drop} ms lower at the median, ${g.loaded.dropP90} at p90 (${base}'s loaded spread ${g.loaded.runSpread}: ${g.loaded.beyond ? 'beyond' : 'not beyond'}); quiet ${g.quietRise} ms higher (${base}'s quiet spread ${g.quietSpread}: ${g.quietOk ? 'not slower' : 'slower'})${g.paired ? `; paired rule: p ${g.paired.p} ${g.paired.p < PAIRED_P ? '<' : '≥'} ${PAIRED_P}, median ${g.paired.lower ? 'lower' : 'not lower'}` : ''} → ${g.pass ? 'PASS' : 'fail'}`);
  }
}
