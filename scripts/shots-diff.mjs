#!/usr/bin/env node
// Step 79: compare two pages' --shots runs (scripts/ladder-longtasks.mjs … table … --shots=<dir>), rung by rung.
//   node scripts/shots-diff.mjs <dir A> <dir B>
// Before the guess the two pages must show the same screen (the PNG byte for byte), the same scroll height and the same
// accessibility tree (role and name of every node not ignored); any difference there fails the run (exit 1) and names it.
// With the table full it reports the same three (a Worker's millisecond count in the text may differ run to run: named, not failed).
import fs from 'node:fs';
import path from 'node:path';
const [a, b] = process.argv.slice(2);
if (!a || !b) { console.error('usage: shots-diff.mjs <dir A> <dir B>'); process.exit(2); }
const read = (d) => Object.fromEntries(fs.readdirSync(d).filter((f) => /^md\d+\.json$/.test(f)).map((f) => { const j = JSON.parse(fs.readFileSync(path.join(d, f), 'utf8')); return [j.md, j]; }));
const A = read(a), B = read(b), mds = Object.keys(A).filter((k) => k in B).map(Number).sort((x, y) => x - y);
if (!mds.length) { console.error('no rung in both'); process.exit(1); }
const axDiff = (x, y) => { const out = []; const n = Math.max(x.length, y.length); for (let i = 0; i < n && out.length < 3; i++) if (JSON.stringify(x[i]) !== JSON.stringify(y[i])) out.push([i, x[i], y[i]]); return out; };
let bad = 0;
for (const md of mds) {
  const line = [];
  for (const when of ['pre', 'post']) {
    const x = A[md][when], y = B[md][when], same = { png: x.png === y.png, scrollHeight: x.scrollHeight === y.scrollHeight, ax: x.ax === y.ax };
    const ok = same.png && same.scrollHeight && same.ax;
    if (when === 'pre' && !ok) bad++;
    line.push(`${when === 'pre' ? 'before the guess' : 'table full'} ${ok ? 'same' : 'DIFFERS'} (png ${same.png ? 'same' : x.png.slice(0, 8) + ' ≠ ' + y.png.slice(0, 8)}, scrollHeight ${x.scrollHeight}${same.scrollHeight ? '' : ' ≠ ' + y.scrollHeight}, ax ${x.axNodes}${same.ax ? '' : ' ≠ ' + y.axNodes + ' ' + JSON.stringify(axDiff(x.axTree || [], y.axTree || []))})`);
  }
  console.log(`md ${md}: ${line.join('; ')}`);
}
console.log(bad ? `${bad} rung(s) differ before the guess` : `all ${mds.length} rungs the same before the guess`);
process.exit(bad ? 1 : 0);
