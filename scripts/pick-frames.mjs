#!/usr/bin/env node
// Step 81: what the pick's own task spends on the page's frame. Reads the files `ladder-longtasks.mjs … pick <md> --capture=<dir>
// --capture-ms=0` keeps (one per click) and, for each click, the main-thread task with the most thread time: its thread ms,
// the self time of script, style (UpdateLayoutTree, its elementCount), layout (Layout, beginData dirtyObjects / totalObjects),
// pre-paint and paint inside it; then per page and per kind of pick (the button's group: CopyPick, Pick, Dec…) the medians.
//   node scripts/pick-frames.mjs <capture dir A> [<capture dir B> …]
//   node scripts/pick-frames.mjs --layouts <capture dir A> [<capture dir B> …]
//     every Layout in the kept windows with 20–45 dirty objects: the median ms and the median page size (totalObjects), so a
//     bigger layout tree and a dearer layout can be told apart at the same dirty count
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const median = (a) => { const s = [...a].sort((x, y) => x - y), n = s.length; return n ? (n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2) : null; };
const RUN = /^(RunTask|ThreadControllerImpl::RunTask)$/, SCRIPT = /^(FunctionCall|EvaluateScript|v8\.callFunction|TimerFire|FireAnimationFrame|EventDispatch)$/;

// One kept click: { traceEvents, sel } → the task with the most thread time and what its stages cost (ms), or null.
export function clickFrame(j) {
  const ev = j.traceEvents || [];
  const mains = new Set(ev.filter((e) => e.ph === 'M' && e.name === 'thread_name' && e.args && e.args.name === 'CrRendererMain').map((e) => e.pid + ':' + e.tid));
  const X = ev.filter((e) => e.ph === 'X' && typeof e.dur === 'number' && mains.has(e.pid + ':' + e.tid));
  const runs = X.filter((e) => RUN.test(e.name));
  const top = runs.filter((t) => !runs.some((o) => o !== t && o.pid === t.pid && o.tid === t.tid && o.ts <= t.ts && o.ts + o.dur >= t.ts + t.dur && o.dur > t.dur));
  const T = top.reduce((a, t) => (a && (a.tdur || 0) >= (t.tdur || 0) ? a : t), null);
  if (!T) return null;
  const inn = X.filter((e) => e !== T && e.pid === T.pid && e.tid === T.tid && e.ts >= T.ts && e.ts + e.dur <= T.ts + T.dur);
  const of = (n) => inn.filter((e) => e.name === n), ms = (a) => a.reduce((s, e) => s + e.dur, 0) / 1000;
  const outer = inn.filter((e) => SCRIPT.test(e.name) && !inn.some((o) => o !== e && SCRIPT.test(o.name) && o.ts <= e.ts && o.ts + o.dur >= e.ts + e.dur && o.dur > e.dur));
  const lay = of('Layout').map((e) => (e.args && e.args.beginData) || {});
  return {
    kind: String(j.sel || '').split(' ')[0].replace(/^#m[A-Z][a-z]*/, '') || '?',
    ms: (T.tdur != null ? T.tdur : T.dur) / 1000, script: ms(outer), style: ms(of('UpdateLayoutTree')), layout: ms(of('Layout')), prepaint: ms(of('PrePaint')), paint: ms(of('Paint')),
    elements: of('UpdateLayoutTree').reduce((s, e) => s + ((e.args && e.args.elementCount) || 0), 0),
    dirty: lay.reduce((s, b) => s + (b.dirtyObjects || 0), 0), total: lay.length ? Math.max(...lay.map((b) => b.totalObjects || 0)) : null,
  };
}

// Per page (a list of clickFrame results): the medians over all clicks and per kind.
export function framesSummary(rows) {
  const pick = (rs) => ({ n: rs.length, ms: median(rs.map((r) => r.ms)), script: median(rs.map((r) => r.script)), render: median(rs.map((r) => r.style + r.layout + r.prepaint + r.paint)), elements: median(rs.map((r) => r.elements)), dirty: median(rs.map((r) => r.dirty)) });
  const kinds = {};
  for (const r of rows) (kinds[r.kind] ||= []).push(r);
  const tot = rows.map((r) => r.total).filter((x) => x);
  return { all: pick(rows), pageObjects: tot.length ? [Math.min(...tot), Math.max(...tot)] : null, kinds: Object.fromEntries(Object.entries(kinds).map(([k, v]) => [k, pick(v)])) };
}

// Every Layout in a page's kept windows with lo–hi dirty objects: { n, ms, total } (medians).
export function layoutsAt(files, lo = 20, hi = 45) {
  const L = [];
  for (const j of files) for (const e of j.traceEvents || []) {
    const b = e.ph === 'X' && e.name === 'Layout' && e.args && e.args.beginData;
    if (b && b.dirtyObjects >= lo && b.dirtyObjects <= hi) L.push([e.dur / 1000, b.totalObjects]);
  }
  return { n: L.length, ms: median(L.map((x) => x[0])), total: median(L.map((x) => x[1])) };
}

const read = (dir) => fs.readdirSync(dir).filter((f) => /^md\d+-\d+\.json$/.test(f)).map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')));
if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const args = process.argv.slice(2), lays = args.includes('--layouts'), dirs = args.filter((a) => !a.startsWith('--'));
  if (!dirs.length) { console.error('usage: node scripts/pick-frames.mjs [--layouts] <capture dir> …'); process.exit(2); }
  const r1 = (x) => (x == null ? '-' : (Math.round(x * 100) / 100).toString());
  for (const d of dirs) {
    const files = read(d);
    if (lays) { const l = layoutsAt(files); console.log(`${d}: ${l.n} layouts with 20–45 dirty objects, median ${r1(l.ms)} ms in a page of ${r1(l.total)} objects`); continue; }
    const s = framesSummary(files.map(clickFrame).filter(Boolean)), line = (k, v) => `  ${k}: ${v.n} clicks, ms ${r1(v.ms)}, script ${r1(v.script)}, render ${r1(v.render)}, elements ${r1(v.elements)}, dirty ${r1(v.dirty)}`;
    console.log(`${d}: page ${s.pageObjects ? s.pageObjects.join('–') : '-'} objects`);
    console.log(line('all', s.all));
    for (const [k, v] of Object.entries(s.kinds)) console.log(line(k, v));
  }
}
