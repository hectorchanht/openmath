#!/usr/bin/env node
// Step 90: what each extra drawing worker costs to start, in Chrome (CDP). For each count N the page opens with ?dw=N and
// this marks, per worker, the page's `new Worker` and the worker's { ready } message (mandel.js loaded in it and its wasm
// compiled), on one clock; then each worker's JS heap (Runtime.getHeapUsage) once the page is idle, and the boot picture's
// time (navigation → the stage first idle).
//   node scripts/worker-boot.mjs <base> <out.json> <n,n,…> [port] [--runs=3] [--cpu=4] [--headful]
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { median } from './step-split.mjs';

// The page's probe: each `new Worker` (its url, the time) and the time its first { ready } message arrives.
export const BOOT_PROBE = `window.__wb=[];(function(){var Wk=window.Worker;if(!Wk)return;var T=performance.timeOrigin,now=function(){return T+performance.now();};`
  + `window.Worker=function(u,o){var r={url:String(u),made:now(),ready:null},w=new Wk(u,o);window.__wb.push(r);`
  + `w.addEventListener('message',function(e){if(e.data&&e.data.ready&&r.ready==null)r.ready=now();});return w;};window.Worker.prototype=Wk.prototype;})();`;

// One page's boot: per drawing worker, made → ready (ms) and its heap (bytes); null where it never said ready.
export function bootOf(wb, heaps) {
  const dr = wb.filter((w) => /draw-worker/.test(w.url));
  return dr.map((w, i) => ({ k: i, ms: w.ready == null ? null : w.ready - w.made, heap: heaps[i] == null ? null : heaps[i] }));
}

export function summarize(rows) {
  const by = {};
  for (const r of rows) (by[r.n] = by[r.n] || []).push(r);
  const out = {};
  for (const n in by) {
    const R = by[n], all = R.flatMap((r) => r.boot);
    out[n] = { runs: R.length, workers: median(R.map((r) => r.boot.length)), bootMed: median(all.map((b) => b.ms).filter((x) => x != null)),
      lastReady: median(R.map((r) => Math.max(...r.boot.map((b) => b.ms ?? Infinity)))), heapPerWorkerMB: median(all.map((b) => b.heap).filter((x) => x != null)) / 1048576,
      firstIdle: median(R.map((r) => r.firstIdle)) };
  }
  return out;
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1]);
if (isMain) {
  const argv = process.argv.slice(2), opt = (k) => { const a = argv.find((x) => x.startsWith(`--${k}=`)); return a ? +a.slice(k.length + 3) : null; };
  const CPU = opt('cpu') || 1, RUNS = opt('runs') || 3;
  const [base, out, nList, portArg] = argv.filter((a) => !a.startsWith('--'));
  if (!base || !out || !nList) { console.error('usage: node scripts/worker-boot.mjs <base> <out.json> <n,n,…> [port] [--runs=3] [--cpu=4] [--headful]'); process.exit(2); }
  const ns = nList.split(',').map(Number), port = +(portArg || 9438), B = base.replace(/\/+$/, '');
  const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
  const udd = fs.mkdtempSync(path.join(os.tmpdir(), 'om-boot-'));
  const HEAD = argv.includes('--headful') ? ['--window-size=420,900'] : ['--headless=new'];
  const chrome = spawn(CHROME, [...HEAD, `--remote-debugging-port=${port}`, `--user-data-dir=${udd}`, '--no-first-run', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', 'about:blank'], { stdio: 'ignore' });
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  let ver; for (let i = 0; i < 100 && !ver; i++) { try { ver = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json(); } catch { await sleep(100); } }
  const ws = new WebSocket(ver.webSocketDebuggerUrl); await new Promise((r) => ws.addEventListener('open', r));
  let id = 0; const pend = new Map(), errs = []; let workers = [];
  const send = (method, params = {}, sessionId) => new Promise((res, rej) => { const i = ++id; pend.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params, sessionId })); });
  ws.addEventListener('message', (ev) => { const m = JSON.parse(ev.data); if (m.id && pend.has(m.id)) { const p = pend.get(m.id); pend.delete(m.id); m.error ? p.rej(new Error(JSON.stringify(m.error))) : p.res(m.result); }
    else if (m.method === 'Target.attachedToTarget' && m.params.targetInfo.type === 'worker') { if (/draw-worker/.test(m.params.targetInfo.url)) workers.push(m.params.sessionId); }
    else if (m.method === 'Runtime.exceptionThrown') errs.push(String(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text).slice(0, 300)); });
  const rows = [];
  try {
    for (let r = 0; r < RUNS; r++) for (const n of ns) {
      workers = [];
      const { targetId } = await send('Target.createTarget', { url: 'about:blank' }), { sessionId: S } = await send('Target.attachToTarget', { targetId, flatten: true });
      const ev = async (e) => (await send('Runtime.evaluate', { expression: e, returnByValue: true }, S)).result.value;
      await send('Runtime.enable', {}, S); await send('Page.enable', {}, S);
      await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true }, S);
      if (CPU > 1) await send('Emulation.setCPUThrottlingRate', { rate: CPU }, S);
      await send('Target.setAutoAttach', { autoAttach: true, waitForDebuggerOnStart: false, flatten: true }, S);
      await send('Page.addScriptToEvaluateOnNewDocument', { source: BOOT_PROBE }, S);
      const t0 = Date.now(); await send('Page.navigate', { url: `${B}/?dw=${n}` }, S);
      const idle = `(function(){var s=document.getElementById('stage');return document.readyState==='complete'&&s&&s.getAttribute('aria-busy')==='false';})()`;
      while (Date.now() - t0 < 60000 && !(await ev(idle))) await sleep(20);
      const firstIdle = Date.now() - t0;
      await sleep(2000);
      const heaps = [];
      for (const w of workers) heaps.push(await send('Runtime.getHeapUsage', {}, w).then((h) => h.usedSize, () => null));
      const boot = bootOf(await ev('window.__wb'), heaps);
      rows.push({ n, run: r, firstIdle, boot });
      console.log(`n ${n} run ${r}: ${boot.length} workers, made → ready ${boot.map((b) => b.ms == null ? '—' : b.ms.toFixed(1)).join(' / ')} ms, heap ${boot.map((b) => b.heap == null ? '—' : (b.heap / 1048576).toFixed(2)).join(' / ')} MB, first idle ${firstIdle} ms`);
      await send('Target.closeTarget', { targetId });
    }
    const summary = summarize(rows);
    for (const n in summary) { const s = summary[n]; console.log(`n ${n}: ${s.runs} runs, ${s.workers} workers, boot median ${s.bootMed?.toFixed(1)} ms (last ready ${s.lastReady?.toFixed(1)}), heap per worker ${s.heapPerWorkerMB.toFixed(2)} MB, first idle ${s.firstIdle} ms`); }
    fs.writeFileSync(out, JSON.stringify({ base, cpu: CPU, headful: HEAD[0] !== '--headless=new', errors: errs, rows, summary }, null, 1));
    if (errs.length) console.log('errors:', errs);
  } finally { ws.close(); chrome.kill(); await sleep(300); fs.rmSync(udd, { recursive: true, force: true }); }
}
