#!/usr/bin/env node
// Step 44's measure (step 45: rungs 20–27 and 39 too; step 47: rungs 1–12, bare ?md=N, a 3 s window at least): does any ladder rung hold the page's main thread? Headless Chrome (CDP), 390 px, a fresh tab per rung.
//   node scripts/ladder-longtasks.mjs <base url> <out.json> open  28,29,…  [port]
//     long tasks from navigation until the rung answers (+1.5 s), time to answer, panel text before and after a guess
//     (answered: the rung's skeleton hidden, or none, as on a page from before step 45, and its guess buttons drawn)
//   node scripts/ladder-longtasks.mjs <base url> <out.json> pick  8,9,10,11,12  [port]
//     step 48: on a bare ?md=N, click every pick (and step / open) button in turn, the longest task from each click
//     until 1.2 s after it (the panel answered), and the panel text after it (rungs 8 and 9: each pick again on the Julia set)
//   node scripts/ladder-longtasks.mjs <base url> <out.json> table 28,29,…  [port]
//     guess, wait for the 12-row table, panel text with the table, the longest task while it filled (4 tabs at once)
// Each rung opens on 1/9 · 8/63's 1/4 fork (mc=1.9&mt=1.4), the slowest copy × fork. Needs Google Chrome; node ≥ 22.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
const [base, out, mode, mdList, portArg] = process.argv.slice(2);
if (!base || !out || !/^(open|table|pick)$/.test(mode || '') || !mdList) { console.error('usage: ladder-longtasks.mjs <base> <out.json> open|table|pick <md,md,…> [port]'); process.exit(2); }
const mds = mdList.split(',').map(Number), port = +(portArg || 9333);
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const udd = fs.mkdtempSync(path.join(os.tmpdir(), 'om-cdp-'));
const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${udd}`, '--no-first-run', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let ver;
for (let i = 0; i < 100 && !ver; i++) { try { ver = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json(); } catch { await sleep(100); } }
const ws = new WebSocket(ver.webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener('open', r));
let id = 0; const pend = new Map(), handlers = [];
ws.addEventListener('message', (ev) => { const m = JSON.parse(ev.data); if (m.id && pend.has(m.id)) { const p = pend.get(m.id); pend.delete(m.id); m.error ? p.rej(new Error(JSON.stringify(m.error))) : p.res(m.result); } else handlers.forEach((h) => h(m)); });
const send = (method, params = {}, sessionId) => new Promise((res, rej) => { const i = ++id; pend.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params, sessionId })); });
const OBS = `window.__lt=[];try{new PerformanceObserver(function(l){l.getEntries().forEach(function(e){window.__lt.push([Math.round(e.startTime),Math.round(e.duration)]);});}).observe({type:'longtask',buffered:true});}catch(e){}`;
async function tab() {
  const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
  const errs = [];
  handlers.push((m) => { if (m.sessionId !== sessionId) return;
    if (m.method === 'Runtime.exceptionThrown') errs.push('exception: ' + String(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text).slice(0, 300));
    if (m.method === 'Runtime.consoleAPICalled' && /error|warn/.test(m.params.type)) errs.push(m.params.type + ': ' + m.params.args.map((a) => a.value ?? a.description).join(' ').slice(0, 300));
    if (m.method === 'Log.entryAdded' && /error|warning/.test(m.params.entry.level)) errs.push('log ' + m.params.entry.level + ': ' + m.params.entry.text.slice(0, 300) + ' ' + (m.params.entry.url || '')); });
  await send('Runtime.enable', {}, sessionId); await send('Log.enable', {}, sessionId); await send('Page.enable', {}, sessionId);
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true }, sessionId);
  await send('Page.addScriptToEvaluateOnNewDocument', { source: OBS }, sessionId);
  const ev = async (expr) => (await send('Runtime.evaluate', { expression: expr, returnByValue: true }, sessionId)).result.value;
  return { sessionId, targetId, ev, errs };
}
// Rungs 13–39 answer with guess buttons under their Say line; rungs 1–12 may have none (step 47): there the rung is
// answered once it is shown with no skeleton up, and the measure runs a fixed 3 s window from navigation regardless.
const answered = (md) => `(function(){var r=document.getElementById('mRung${md}');if(!r||r.hidden||document.readyState!=='complete')return false;var w=r.querySelector('.skwait');var b=r.querySelector('[aria-labelledby$="Say"] button');return (!w||w.hidden)&&(${md}<13||!!b);})()`;
const text = (md) => `(function(){var r=document.getElementById('mRung${md}');return r?r.innerText:null;})()`;
const tableDone = (md) => `(function(){var r=document.getElementById('mRung${md}');if(!r)return false;var tb=r.querySelectorAll('tbody tr');return tb.length>=12&&!r.querySelector('tbody .sk');})()`;
const guess = (md) => `(function(){var b=document.querySelector('#mRung${md} [aria-labelledby$="Say"] button:not([disabled])');if(b)b.click();return !!b;})()`;
// Step 48: the buttons a pick measure clicks, in order, per rung (a selector and how many of them; 'open' = the rung's
// Open-its-Julia-set button, after which rungs 8 and 9 click every pick again, now on the Julia set).
const PICKS = { 8: ['#mJbPick .fly', 'open:#mJbOpen', '#mJbPick .fly'], 9: ['#mRayPick .fly', 'open:#mRayOpen', '#mRayPick .fly'], 10: ['#mWakePick .fly'],
  11: ['#mLandPick .fly', '#mLandStep button', '#mLandStep button'], 12: ['#mPairPick .fly', '#mPairStep button', '#mPairStep button'] };
const results = {};
async function picks(md) {
  const T = await tab(), url = `${base}/?md=${md}`, t0 = Date.now();
  await send('Page.navigate', { url }, T.sessionId);
  while (Date.now() - t0 < 60000 && !(await T.ev(answered(md)))) await sleep(50);
  await sleep(1500);
  const res = { md, url, clicks: [] };
  for (const sel of PICKS[md] || []) {
    const one = sel.startsWith('open:'), q = one ? sel.slice(5) : sel;
    const n = one ? 1 : await T.ev(`document.querySelectorAll(${JSON.stringify(q)}).length`);
    for (let i = 0; i < n; i++) {
      const tc = await T.ev(`(function(){var b=document.querySelectorAll(${JSON.stringify(q)})[${i}];if(!b||b.disabled)return -1;var t=performance.now();b.click();return t;})()`);
      if (tc < 0) { res.clicks.push({ sel: q, i, skipped: 'disabled' }); continue; }
      await sleep(1200);
      const lt = (await T.ev('window.__lt')).filter((x) => x[0] + x[1] >= tc);
      res.clicks.push({ sel: q, i, url: await T.ev('location.search'), maxLongTask: Math.max(0, ...lt.map((x) => x[1])), text: await T.ev(text(md)) });
    }
  }
  res.maxLongTask = Math.max(0, ...res.clicks.map((c) => c.maxLongTask || 0));
  res.errors = T.errs;
  await send('Target.closeTarget', { targetId: T.targetId });
  results[md] = res;
  console.log(md, JSON.stringify({ maxLongTask: res.maxLongTask, worst: res.clicks.filter((c) => c.maxLongTask > 50).map((c) => c.url + ' ' + c.maxLongTask), errors: res.errors }));
  fs.writeFileSync(out, JSON.stringify(results, null, 1));
}
async function one(md) {
  // Rungs 13–39 on 1/9 · 8/63's 1/4 fork; rungs 1–12 as a bare ?md=N link (their own default bulb or angle).
  const T = await tab(), url = md >= 13 ? `${base}/?md=${md}&mc=1.9&mt=1.4` : `${base}/?md=${md}`, t0 = Date.now();
  await send('Page.navigate', { url }, T.sessionId);
  let ok = false;
  while (Date.now() - t0 < 300000) { if (await T.ev(answered(md))) { ok = true; break; } await sleep(50); }
  const res = { md, url, answered: ok, tAnswerMs: Date.now() - t0 };
  if (mode === 'open') {
    await sleep(Math.max(1500, 3000 - (Date.now() - t0)));
    res.longtasks = await T.ev('window.__lt');
    res.maxLongTask = Math.max(0, ...res.longtasks.map((x) => x[1]));
    res.pre = await T.ev(text(md));
    await T.ev(guess(md)); await sleep(800);
    res.post = await T.ev(text(md));
  } else {
    await T.ev(guess(md));
    const t1 = Date.now(); let done = false;
    while (Date.now() - t1 < 1500000) { if (await T.ev(tableDone(md))) { done = true; break; } await sleep(250); }
    res.tableDone = done; res.tableMs = Date.now() - t1;
    await sleep(500);
    res.table = await T.ev(text(md));
    const lt = await T.ev('window.__lt'); res.maxLongTaskWhileTable = Math.max(0, ...lt.map((x) => x[1])); res.longTasksOver200 = lt.filter((x) => x[1] > 200).length;
  }
  res.errors = T.errs;
  await send('Target.closeTarget', { targetId: T.targetId });
  results[md] = res;
  console.log(md, JSON.stringify({ answered: res.answered, tAnswerMs: res.tAnswerMs, maxLongTask: res.maxLongTask, tableMs: res.tableMs, maxLT: res.maxLongTaskWhileTable, over200: res.longTasksOver200, errors: res.errors }));
  fs.writeFileSync(out, JSON.stringify(results, null, 1));
}
try {
  if (mode === 'open') for (const md of mds) await one(md);
  else if (mode === 'pick') for (const md of mds) await picks(md);
  else { const q = mds.slice(); await Promise.all([0, 1, 2, 3].map(async () => { while (q.length) await one(q.shift()); })); }
} finally { ws.close(); chrome.kill(); await sleep(300); fs.rmSync(udd, { recursive: true, force: true }); }
