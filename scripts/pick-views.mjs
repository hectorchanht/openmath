#!/usr/bin/env node
// Step 92: which view each pick of a rung lands on. Opens the rung (?md=<md>&mc=1.9&mt=1.4) in headless Chrome at 390 × 844 2x,
// clicks every button of its #m<Stem>CopyPick, #m<Stem>Pick and #m<Stem>Dec groups in turn (waiting for the stage to go idle)
// and prints location.search after each: the searches scripts/hop-split.cjs, row-split.cjs and band-bench.cjs take.
// <stem> is the rung's group stem (scripts/ladder-longtasks.mjs STEM: 22 → Start, 34 → Fourth, 39 → Both …).
//   node scripts/pick-views.mjs <base> <md> <stem> [port = 9471]
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';

export const GROUPS = ['CopyPick', 'Pick', 'Dec'];
export const rungUrl = (base, md) => `${base.replace(/\/+$/, '')}/?md=${md}&mc=1.9&mt=1.4`;
const isMain = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname);
if (isMain) {
  const [base, md, stem, portArg] = process.argv.slice(2);
  if (!base || !/^https?:\/\//.test(base) || !(+md > 0) || !/^[A-Z][A-Za-z]+$/.test(stem || '')) { console.error('usage: node scripts/pick-views.mjs <base url> <md> <Stem> [port]'); process.exit(2); }
  const port = +(portArg || 9471), sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const udd = fs.mkdtempSync(path.join(os.tmpdir(), 'om-pv-'));
  const ch = spawn(process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${udd}`, '--no-first-run', 'about:blank'], { stdio: 'ignore' });
  try {
    let v; for (let i = 0; i < 100 && !v; i++) { try { v = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json(); } catch { await sleep(100); } }
    const t = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' })).json();
    const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise((r) => ws.addEventListener('open', r));
    let id = 0; const pend = new Map();
    ws.addEventListener('message', (e) => { const m = JSON.parse(e.data); if (pend.has(m.id)) { pend.get(m.id)(m.result); pend.delete(m.id); } });
    const send = (method, params = {}) => new Promise((r) => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
    const ev = async (e) => (await send('Runtime.evaluate', { expression: e, returnByValue: true })).result.value;
    await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
    await send('Page.navigate', { url: rungUrl(base, md) });
    const idle = `(function(){var s=document.getElementById('stage');return document.readyState==='complete'&&s&&s.getAttribute('aria-busy')==='false';})()`;
    for (let i = 0; i < 600 && !(await ev(idle)); i++) await sleep(100);
    await sleep(1500);
    console.log(JSON.stringify({ group: 'open', i: 0, search: await ev('location.search') }));
    for (const g of GROUPS) {
      const sel = JSON.stringify(`#m${stem}${g} .fly`), n = await ev(`document.querySelectorAll(${sel}).length`);
      for (let i = 0; i < n; i++) {
        const ok = await ev(`(function(){var b=document.querySelectorAll(${sel})[${i}];if(!b||b.disabled||b.offsetParent===null)return 0;b.click();return 1;})()`);
        if (!ok) { console.log(JSON.stringify({ group: g, i, search: null })); continue; }
        await sleep(150); for (let k = 0; k < 600 && !(await ev(idle)); k++) await sleep(50);
        console.log(JSON.stringify({ group: g, i, search: await ev('location.search') }));
      }
    }
  } finally { ch.kill(); }
}
