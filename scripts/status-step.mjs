#!/usr/bin/env node
// Step 81: STATUS's turn of a step, the same every step. The newest step's paragraph (#statusNew: data-en, data-zh and the
// span's own text) moves to the end of #statusOlder's data-old-en / data-old-zh with its Next sentence dropped, the new step's
// paragraph takes its place, the older steps' summary counts one step more, and README.en.md's Status line drops the old Next and
// ends with the new English paragraph. Nothing else in either file changes.
//   node scripts/status-step.mjs <step> <new en.txt> <new zh.txt> [--root=<dir>]
//     <step>: the new step's number (the summary then reads "up to <step − 1>"); the two files hold the new paragraphs
//     (one line each). Refuses (exit 1, nothing written) when the shown span is not its data-en, the newest paragraph has no
//     single Next, the new one has none or holds ℓ ∈ ∝ ⌈ ⌉, or the summary does not read "up to <step − 2>".
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const EN_NEXT = / Next: [^]*$/, ZH_NEXT = /下一步：[^]*$/;
export function statusStep(html, readme, step, en, zh) {
  const fail = (m) => { throw new Error(m); };
  if (/[ℓ∈∝⌈⌉]/.test(en + zh)) fail('the new paragraph holds ℓ ∈ ∝ ⌈ ⌉');
  if ((en.match(/ Next: /g) || []).length !== 1 || (zh.match(/下一步：/g) || []).length !== 1 || /"/.test(en + zh)) fail('the new paragraph needs one Next (EN + 繁中) and no double quote');
  const nw = /<span id="statusNew" data-en="([^"]*)" data-zh="([^"]*)">([^<]*)<\/span>/.exec(html);
  if (!nw || nw[3] !== nw[1]) fail('#statusNew is not one span whose text is its data-en');
  const [oldEn, oldZh] = [nw[1], nw[2]];
  if ((oldEn.match(/ Next: /g) || []).length !== 1 || (oldZh.match(/下一步：/g) || []).length !== 1) fail('the newest paragraph has no single Next');
  const keepEn = oldEn.replace(EN_NEXT, ''), keepZh = oldZh.replace(ZH_NEXT, '');
  let h = html.replace(nw[0], () => `<span id="statusNew" data-en="${en}" data-zh="${zh}">${en}</span>`);
  h = h.replace(/(<span id="statusOlder" data-old-en=")([^"]*)(" data-old-zh=")([^"]*)(")/, (m, a, e, b, z, c) => `${a}${e} ${keepEn}${b}${z}${keepZh}${c}`);
  const was = step - 2, now = step - 1;
  if ((h.match(new RegExp(`steps up to ${was} \\(tap to read\\)`, 'g')) || []).length !== 2 || (h.match(new RegExp(`到第 ${was} 步為止`, 'g')) || []).length !== 1) fail(`the summary does not read "up to ${was}"`);
  h = h.split(`steps up to ${was} (tap to read)`).join(`steps up to ${now} (tap to read)`).split(`到第 ${was} 步為止`).join(`到第 ${now} 步為止`);
  const lines = readme.split('\n'), i = lines.findIndex((l) => l.startsWith('Status:'));
  if (i < 0 || !lines[i].endsWith(oldEn.match(EN_NEXT)[0])) fail("README.en.md's Status line does not end with the newest paragraph's Next");
  lines[i] = lines[i].slice(0, lines[i].length - oldEn.match(EN_NEXT)[0].length) + ' ' + en;
  return { html: h, readme: lines.join('\n') };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const args = process.argv.slice(2), root = (args.find((a) => a.startsWith('--root=')) || '--root=.').slice(7), pos = args.filter((a) => !a.startsWith('--'));
  if (pos.length !== 3 || !(+pos[0] > 2)) { console.error('usage: node scripts/status-step.mjs <step> <new en.txt> <new zh.txt> [--root=<dir>]'); process.exit(2); }
  const rd = (f) => fs.readFileSync(f, 'utf8'), one = (f) => rd(f).trim();
  try {
    const r = statusStep(rd(path.join(root, 'index.html')), rd(path.join(root, 'README.en.md')), +pos[0], one(pos[1]), one(pos[2]));
    fs.writeFileSync(path.join(root, 'index.html'), r.html); fs.writeFileSync(path.join(root, 'README.en.md'), r.readme);
    console.log(`STATUS: step ${pos[0]} is the newest; step ${pos[0] - 1} moved into the older steps, its Next dropped; README.en.md's Status line follows`);
  } catch (e) { console.error('status-step: ' + e.message); process.exit(1); }
}
