#!/usr/bin/env node
// Step 80: two pages' picks side by side, one rung at a time with the pages in turn (so a host's load falls on both alike).
//   node scripts/pick-ab.mjs <base A> <base B> <out dir> 22,23,…,39 [--cpu=4] [--label=A,B] [--port=19301]
//     runs scripts/ladder-longtasks.mjs pick <md> for A then B on each rung (CDP ports port and port+1, never shared),
//     keeps <out dir>/<label>-<md>.json and .log, then prints the summary below
//   node scripts/pick-ab.mjs --summarize <out dir> [--label=A,B]
//     per rung and per page: the longest click (pageMs: thread time, the CPU throttle's spin included) and the median; over
//     all rungs: clicks, longest, median, p90 and how many over 25 ms; a rung a page has no file for is shown as '-'
// Run it on a quiet host (load under 5): step 79's picks read 21.9–32.1 ms on a loaded one and 21.1–25.6 on a quiet one.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const median = (a) => { const s = [...a].sort((x, y) => x - y), n = s.length; return n ? (n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2) : null; };
const p90 = (a) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.floor(0.9 * s.length)] : null; };
const r1 = (x) => (x === null ? null : Math.round(x * 10) / 10);

// Reads <dir>/<label>-<md>.json for every md found; returns { rungs: [{ md, [label]: { max, median, clicks } | null }], totals }.
export function summarize(dir, labels) {
  const mds = new Set();
  for (const f of fs.readdirSync(dir)) { const m = /^(.+)-(\d+)\.json$/.exec(f); if (m && labels.includes(m[1])) mds.add(+m[2]); }
  const all = Object.fromEntries(labels.map((l) => [l, []])), rungs = [];
  for (const md of [...mds].sort((a, b) => a - b)) {
    const row = { md };
    for (const l of labels) {
      const f = path.join(dir, `${l}-${md}.json`);
      let r = null;
      try { r = JSON.parse(fs.readFileSync(f, 'utf8'))[String(md)]; } catch { r = null; }
      const p = r && Array.isArray(r.clicks) ? r.clicks.map((c) => c.pageMs).filter((x) => typeof x === 'number') : [];
      row[l] = p.length ? { max: r1(Math.max(...p)), median: r1(median(p)), clicks: p.length } : null;
      all[l].push(...p);
    }
    rungs.push(row);
  }
  const totals = Object.fromEntries(labels.map((l) => { const p = all[l]; return [l, { clicks: p.length, max: p.length ? r1(Math.max(...p)) : null, median: r1(median(p)), p90: r1(p90(p)), over25: p.filter((x) => x > 25).length }]; }));
  return { rungs, totals };
}

function print(S, labels) {
  for (const row of S.rungs) console.log(row.md + ' ' + labels.map((l) => (row[l] ? `${l} max ${row[l].max} median ${row[l].median}` : `${l} -`)).join(' | '));
  for (const l of labels) { const t = S.totals[l]; console.log(`${l}: ${t.clicks} clicks, longest ${t.max}, median ${t.median}, p90 ${t.p90}, over 25 ms ${t.over25}`); }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const argv = process.argv.slice(2), opt = (k, d) => { const a = argv.find((x) => x.startsWith(`--${k}=`)); return a ? a.slice(k.length + 3) : d; };
  const labels = opt('label', 'A,B').split(','), pos = argv.filter((a) => !a.startsWith('--'));
  if (labels.length !== 2) { console.error('--label takes two names'); process.exit(2); }
  if (argv.includes('--summarize')) { if (!pos[0]) { console.error('usage: pick-ab.mjs --summarize <out dir>'); process.exit(2); } print(summarize(pos[0], labels), labels); process.exit(0); }
  const [baseA, baseB, dir, list] = pos;
  if (!baseA || !baseB || !dir || !list) { console.error('usage: pick-ab.mjs <base A> <base B> <out dir> 22,23,… [--cpu=4] [--label=A,B] [--port=19301]'); process.exit(2); }
  fs.mkdirSync(dir, { recursive: true });
  const cpu = opt('cpu', ''), port = +opt('port', 19301), lt = path.join(path.dirname(fileURLToPath(import.meta.url)), 'ladder-longtasks.mjs');
  for (const md of list.split(',').map(Number)) {
    [[baseA, labels[0], port], [baseB, labels[1], port + 1]].forEach(([base, l, p]) => {
      const out = path.join(dir, `${l}-${md}.json`), args = [lt, base.replace(/\/$/, ''), out, 'pick', String(md), String(p)].concat(cpu ? [`--cpu=${cpu}`] : []);
      const r = spawnSync(process.execPath, args, { encoding: 'utf8' });
      fs.writeFileSync(path.join(dir, `${l}-${md}.log`), (r.stdout || '') + (r.stderr || ''));
      console.log(`${md} ${l} exit ${r.status}`);
    });
  }
  print(summarize(dir, labels), labels);
}
