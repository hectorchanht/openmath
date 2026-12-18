#!/usr/bin/env node
// The explorer's finished picture as a SHA-1, for "the same picture byte for byte" checks across pages (step 82 vs 83/84,
// local vs live). Headless Chrome (CDP), 390 px @2x, a fresh tab per view: open, wait for the stage, press `+` once (so the
// picture is drawn after boot, by the drawing workers where the page has them), wait until two reads 1.5 s apart agree,
// print one JSON line { url, cpu, sha1, workers, errors }. Exit 1 when any view logged a console error or warning.
//   node scripts/canvas-sha.mjs <base url> [port] [cpu] [md,md,…]   (md 0 = the plain explorer; default 9461 4 0,8,22,34,39)
// Step 87: an item that starts with ? is a whole search (a Julia set: ?x=0&y=0&z=1&j=1&cx=-0.4&cy=0.6), opened as it is.
// Compare two pages: run it on each (e.g. live and `git archive <sha>` served locally) and diff the sha1 fields.
import { spawn } from 'node:child_process';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
const [base, portArg = '9461', cpuArg = '4', mdList = '0,8,22,34,39'] = process.argv.slice(2);
if (!base || !/^https?:\/\//.test(base) || !(+cpuArg >= 1)) { console.error('usage: node scripts/canvas-sha.mjs <base url> [port] [cpu ≥ 1] [md,md,…]'); process.exit(2); }
const B = base.replace(/\/+$/, ''), port = +portArg, CPU = +cpuArg, mds = mdList.split(',').map((m) => (m[0] === '?' ? m : Number(m)));
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
let failed = false;
const udd = fs.mkdtempSync(path.join(os.tmpdir(), 'om-sha-'));
const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${udd}`, '--no-first-run', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let ver; for (let i = 0; i < 100 && !ver; i++) { try { ver = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json(); } catch { await sleep(100); } }
const ws = new WebSocket(ver.webSocketDebuggerUrl); await new Promise((r) => ws.addEventListener('open', r));
let id = 0; const pend = new Map(); let errs = [], workers = [];
ws.addEventListener('message', (ev) => { const m = JSON.parse(ev.data);
  if (m.id && pend.has(m.id)) { const p = pend.get(m.id); pend.delete(m.id); m.error ? p.rej(new Error(JSON.stringify(m.error))) : p.res(m.result); return; }
  if (m.method === 'Target.attachedToTarget' && m.params.targetInfo.type === 'worker') { workers.push(m.params.targetInfo.url); send('Runtime.runIfWaitingForDebugger', {}, m.params.sessionId).catch(() => {}); }
  if (m.method === 'Runtime.exceptionThrown') errs.push('exception: ' + String(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text).slice(0, 200));
  if (m.method === 'Runtime.consoleAPICalled' && /error|warn/.test(m.params.type)) errs.push(m.params.type + ': ' + m.params.args.map((a) => a.value ?? a.description).join(' ').slice(0, 200)); });
const send = (method, params = {}, sessionId) => new Promise((res, rej) => { const i = ++id; pend.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params, sessionId })); });
const SHA = `(async function(){var c=document.getElementById('mandel');var d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;var h=await crypto.subtle.digest('SHA-1',d);return c.width+'x'+c.height+' '+[...new Uint8Array(h)].map(b=>b.toString(16).padStart(2,'0')).join('');})()`;
try {
  for (const md of mds) {
    errs = []; workers = [];
    const { targetId } = await send('Target.createTarget', { url: 'about:blank' }), { sessionId: S } = await send('Target.attachToTarget', { targetId, flatten: true });
    const ev = async (e) => (await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true }, S)).result.value;
    await send('Runtime.enable', {}, S); await send('Page.enable', {}, S);
    await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true }, S);
    if (CPU > 1) await send('Emulation.setCPUThrottlingRate', { rate: CPU }, S);
    await send('Target.setAutoAttach', { autoAttach: true, waitForDebuggerOnStart: true, flatten: true }, S);
    const url = typeof md === 'string' ? `${B}/${md}` : !md ? `${B}/` : md >= 13 ? `${B}/?md=${md}&mc=1.9&mt=1.4` : `${B}/?md=${md}`;
    await send('Page.navigate', { url }, S);
    const idle = `(function(){var s=document.getElementById('stage');return document.readyState==='complete'&&s&&s.getAttribute('aria-busy')==='false';})()`;
    let t0 = Date.now(); while (Date.now() - t0 < 120000 && !(await ev(idle))) await sleep(100);
    await sleep(3000);
    await ev(`(function(){var c=document.getElementById('mandel');c.focus();c.dispatchEvent(new KeyboardEvent('keydown',{key:'+',bubbles:true,cancelable:true}));return 1;})()`);
    await sleep(200); t0 = Date.now(); while (Date.now() - t0 < 120000 && !(await ev(idle))) await sleep(100);
    let prev = '', cur = await ev(SHA); for (let k = 0; k < 60 && cur !== prev; k++) { await sleep(1500); prev = cur; cur = await ev(SHA); }
    if (errs.length) failed = true;
    console.log(JSON.stringify({ base: B, url, cpu: CPU, sha1: cur, workers: workers.map((u) => u.replace(/^.*\//, '')), errors: errs }));
    await send('Target.closeTarget', { targetId });
  }
} finally { ws.close(); chrome.kill(); await sleep(300); fs.rmSync(udd, { recursive: true, force: true }); }
if (failed) process.exitCode = 1;
