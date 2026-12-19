#!/usr/bin/env node
// Step 95: several pages measured in turn with scripts/final-split.mjs, the order reversed every round (A B C, C B A, …) so a
// drift in the machine's load falls on every page alike, and the host load (1-minute average) written down before each run.
//   node scripts/final-rotate.mjs <outdir> <rounds> <md,md,…> <label>=<base>[,--flag…] … [-- <flags for every run>]
//     e.g. main=http://localhost:8195,--workers=4 d3=http://localhost:8196,--workers=3 -- --cpu=4 --headful --raw
// Writes <outdir>/<label>-<round>.json (and .txt, final-split's own lines) and <outdir>/load.json: [{ label, round, load }].
// Then: node scripts/final-ab.mjs / scripts/busy-wall.mjs on the files of each label.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

// The run order of round r (1-based): as given in odd rounds, reversed in even ones
export function order(labels, r) { return r % 2 ? [...labels] : [...labels].reverse(); }

// "label=base,--flag,…" → { label, base, flags }
export function variant(s) {
  const i = s.indexOf('='), [base, ...flags] = s.slice(i + 1).split(',');
  return i > 0 && base ? { label: s.slice(0, i), base, flags } : null;
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1]);
if (isMain) {
  const argv = process.argv.slice(2), dd = argv.indexOf('--'), own = dd < 0 ? argv : argv.slice(0, dd), common = dd < 0 ? [] : argv.slice(dd + 1);
  const [outdir, rounds, mds, ...vs] = own, V = vs.map(variant);
  if (!outdir || !(+rounds >= 1) || !mds || !V.length || V.some((v) => !v)) {
    console.error('usage: node scripts/final-rotate.mjs <outdir> <rounds> <md,md,…> <label>=<base>[,--flag…] … [-- <flags for every run>]'); process.exit(2);
  }
  fs.mkdirSync(outdir, { recursive: true });
  const fsp = path.join(path.dirname(fileURLToPath(import.meta.url)), 'final-split.mjs'), lp = path.join(outdir, 'load.json');
  const log = fs.existsSync(lp) ? JSON.parse(fs.readFileSync(lp, 'utf8')) : [];
  for (let r = 1; r <= +rounds; r++) for (const label of order(V.map((v) => v.label), r)) {
    const v = V.find((x) => x.label === label), out = path.join(outdir, `${label}-${r}.json`);
    log.push({ label, round: r, load: +os.loadavg()[0].toFixed(2) }); fs.writeFileSync(lp, JSON.stringify(log, null, 1));
    const res = spawnSync(process.execPath, [fsp, v.base, out, mds, ...v.flags, ...common], { encoding: 'utf8' });
    fs.writeFileSync(path.join(outdir, `${label}-${r}.txt`), (res.stdout || '') + (res.stderr || ''));
    console.log(`${label} round ${r}: load ${log[log.length - 1].load}, exit ${res.status}`);
  }
}
