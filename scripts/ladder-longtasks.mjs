#!/usr/bin/env node
// Step 44's measure (step 45: rungs 20–27 and 39 too; step 47: rungs 1–12, bare ?md=N, a 3 s window at least): does any ladder rung hold the page's main thread? Headless Chrome (CDP), 390 px, a fresh tab per rung.
//   node scripts/ladder-longtasks.mjs <base url> <out.json> open  28,29,…  [port]
//     long tasks from navigation until the rung answers (+1.5 s), time to answer, panel text before and after a guess
//     (answered: the rung's skeleton hidden, or none, as on a page from before step 45, and its guess buttons drawn)
//   node scripts/ladder-longtasks.mjs <base url> <out.json> pick  8,9,10,11,12  [port]
//     step 48: on a bare ?md=N, click every pick (and step / open) button in turn, the longest task from each click
//     until 1.2 s after it (the panel answered), and the panel text after it (rungs 8 and 9: each pick again on the Julia set)
//     step 49: rungs 13–39 too, on 1/9 · 8/63's 1/4 fork: every copy, angle / fork, side, depth, zoom and decade pick, then
//     every copy again; the window runs until the worker answers (skeleton hidden) + 0.6 s, 1.2 s at least
//   node scripts/ladder-longtasks.mjs <base url> <out.json> table 28,29,…  [port]
//     guess, wait for the 12-row table, panel text with the table, the longest task while it filled (4 tabs at once)
//     step 64: --heap adds the live heap open / table full / view moved on (another copy picked); --snapshot=<dir> its retainers;
//     --thread runs one tab at a time and reads the fill on the thread clock (a light trace, the 120 ms control read from it)
//     step 75: --capture=<dir> [--capture-ms=N] keeps each fill task over N ms of thread time as <dir>/table-md<N>-<k>.json
//     step 76: with --thread (or --capture) the guess's own click task is read too: guess N ms (its thread time, taskAt)
//     step 77: --capture also reads the frame after the guess (frameAfter: its stages, each Layout's dirty / total objects and
//     roots) and every Layout of the fill (layoutsIn), names the boxes the guess revealed; --in-view scrolls its button to mid-screen
// Each rung opens on 1/9 · 8/63's 1/4 fork (mc=1.9&mt=1.4), the slowest copy × fork. Needs Google Chrome; node ≥ 22.
// Step 50: --cpu=N (anywhere in the arguments) runs each tab at a slow phone's CPU, Emulation.setCPUThrottlingRate rate N
// (4 = ~4× slower main thread), set before navigation; the control task stays 120 ms of wall time (a busy loop on
// performance.now()), so the measure stays able to see a 120 ms task at any rate.
// Step 60: --capture=<dir> (pick mode) keeps a flight-recorder trace: Chrome tracing runs in a ring buffer through a rung's
// clicks; when a click's window holds a task over 50 ms (longtask or long animation frame), the buffer is kept as
// <dir>/md<N>-<k>.json (the trace events around that window, its LoAF scripts and a summary of the task: its wall and
// thread time, and the self time inside it by event: script, GC, style, layout, paint, worker message, decode), and the
// line `capture md N click k: …` names it. A click under 50 ms keeps nothing. --capture-ms=N moves the bar (diagnostic).
// Step 61: the thread clock. Without --capture, pick mode runs a light trace (toplevel + the page's marks) through each
// rung and reads every click's main-thread tasks from it: wallMs (the longest task's wall time), pageMs (the longest
// thread time, tdur: the page's own time, the CPU throttle's spin included) and offCpuMs. A click counts against the page
// when pageMs is over 50 ms; one over 50 ms of wall time only is the host's. The 120 ms control task must read as ≥ 100 ms
// of wall with ≥ 50 ms of thread time in it (the host may hold part of it), or the clock is blind (fails loudly). With --capture, a kept click's summary gives its pageMs.
// Step 62: the recorder keyed on the thread clock. With --capture the full trace runs from before the control (the control
// read from it as above, or the run fails) and is cut after every click: the ring buffer then holds that click's window only,
// is read, and the click's thread time (threadTimes: the RunTask tdur on the mark's thread) is the trigger beside the two
// detectors — kept when pageMs or the detectors' worst is over --capture-ms (a 51.6 ms task neither longtask nor LoAF named
// is caught by its tdur). The kept file's summary is of the task with the most thread time when the thread clock fired.
// Step 75: the table fill's flight recorder. table … --capture=<dir> (implies --thread: a trace is browser-wide) runs the full
// trace (CATS, a ring buffer) from before the control to the table full instead of the light one; the control is read from it
// (blind = throws, as before), and so is the fill: every main-thread task whose thread time (RunTask tdur) is over --capture-ms
// (tasksOver) keeps a window of its own, <dir>/table-md<N>-<k>.json (k = 0, 1, … in time order): the trace events 100 ms either
// side of it, the longtask / LoAF entries that overlap it (LoAF scripts named), and summarizeTask of that task (by thread time).
// A fill with no such task keeps nothing; a fill the buffer could not hold (its mark gone) throws, never a silent nothing.
import { spawn } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { frameAfter, layoutsIn, majorGc, summarizeTask, taskAt, tasksOver, threadTimes } from './trace-summary.mjs';
import { heapSummary, readSnapshot } from './heap-summary.mjs';
const argv = process.argv.slice(2), cpuArg = argv.find((a) => /^--cpu=/.test(a)), CPU = cpuArg ? +cpuArg.slice(6) : 1;
const capArg = argv.find((a) => /^--capture=/.test(a)), CAP = capArg ? capArg.slice(10) : '', capMsArg = argv.find((a) => /^--capture-ms=/.test(a)), CAP_MS = capMsArg ? +capMsArg.slice(13) : 50;
// Step 63: --heap (pick mode) reads the page's live heap per rung: after the rung answered and again after every click, a full
// GC first (HeapProfiler.collectGarbage), then Runtime.getHeapUsage (usedMB: the JS heap V8 marks; backingMB: typed arrays'
// off-heap stores; embedderMB: Blink's). --snapshot=<dir> (implies --heap) also writes each rung's heap snapshot after its
// clicks as <dir>/md<N>.heapsnapshot and names its top retainers (scripts/heap-summary.mjs: dominators, retained size).
// Step 77: --in-view (table mode) scrolls the rung's guess button to the middle of the screen before the guess, as a reader's
// thumb has it (the measure otherwise guesses with the page at its top and the whole rung ~3,500 px below the screen).
const INVIEW = argv.includes('--in-view');
// Step 79: --shots=<dir> (table mode; open mode too, 1.5 s after the rung answered and 0.8 s after its guess) keeps, with the rung in view 1.5 s after it answered (an idle task's draw done) and
// again with the table full: a screenshot of the screen (<dir>/md<N>-pre.png, -post.png), the page's scroll height and the
// accessibility tree (every node that is not ignored: role and name) with its MD5, in <dir>/md<N>.json. Two pages' runs are
// compared with scripts/shots-diff.mjs: the screen and tree before the guess must be byte for byte the same.
const shotsArg = argv.find((a) => /^--shots=/.test(a)), SHOTS = shotsArg ? shotsArg.slice(8) : '';
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const THREAD = argv.includes('--thread') || (!!CAP && argv.includes('table'));
const HEAP = argv.includes('--heap') || argv.some((a) => /^--snapshot=/.test(a)), snapArg = argv.find((a) => /^--snapshot=/.test(a)), SNAP = snapArg ? snapArg.slice(11) : '';
const [base, out, mode, mdList, portArg] = argv.filter((a) => !/^--(cpu|capture|capture-ms|snapshot|shots)=/.test(a) && a !== '--heap' && a !== '--thread' && a !== '--in-view');
// Step 69: record mode (record 28,…,37) names what each rung's view reads of the chain the worker sends. Nothing is shipped
// for it: the tab's mandel.js is patched in flight (CDP Fetch) so chainPut hands each reply to window.__rec first, which files
// every entry behind a recording Proxy (one root per entry name: fine … limit). Then the rung is opened, guessed, its 12-row
// table filled and every pick clicked (copy, fork, side, depth, zoom, circle, every copy again); out.json gets, per entry name,
// every path read (array indices as *), the paths written (none expected) and how many of the entry's objects were touched.
const REC_ANCHOR = '    CHAIN.forEach(function (n) { if (n in S.caches && (!(key in chainCaches[n]) || chainNarrower(chainCaches[n][key], S.caches[n]))) chainCaches[n][key] = S.caches[n]; });';
// Step 72: a flat ray (Float64Array) is a leaf: its path is recorded, it is handed back unwrapped (a typed array's own
// getters refuse a Proxy as this).
// Step 71: rung 39's own answer too. bothLand hands the worker's bothSlim reply to window.__rec first (one root: both), so
// record 39 names what rung 39's panel, guess, picture and table read of it beside rung 24's reach entry.
const BOTH_ANCHOR = '  function bothLand(c, f, S) { bothPut(c, f, S); chainKeep(c, f); }';
const REC = `(function(){var R=window.__recRead={},W=window.__recWrote={},N=window.__recObjs={},T=window.__recSeen={},px=new WeakMap();
function seen(n,o){var s=T[n]||(T[n]=new WeakSet());if(!s.has(o)){s.add(o);N[n]=(N[n]||0)+1;}}
function add(D,n,p){(D[n]||(D[n]={}))[p]=1;}
function wrap(n,p,o){var m=px.get(o);if(!m){m=new Map();px.set(o,m);}var k=n+'|'+p,q=m.get(k);if(q)return q;var arr=Array.isArray(o);
q=new Proxy(o,{get:function(t,key,r){var v=Reflect.get(t,key,r);if(typeof key==='symbol')return v;seen(n,t);var pp=p+'.'+(arr&&/^\\d+$/.test(key)?'*':key);add(R,n,pp.slice(1));
if(v===null||typeof v!=='object'||ArrayBuffer.isView(v))return v;var d=Object.getOwnPropertyDescriptor(t,key);if(d&&!d.configurable&&!d.writable)return v;return wrap(n,pp,v);},
has:function(t,key){if(typeof key!=='symbol'){seen(n,t);add(R,n,(p+'.'+(arr&&/^\\d+$/.test(key)?'*':key)).slice(1));}return Reflect.has(t,key);},
set:function(t,key,v,r){add(W,n,(p+'.'+String(key)).slice(1));return Reflect.set(t,key,v,r);},
ownKeys:function(t){seen(n,t);add(R,n,(p+'.#keys').slice(1));return Reflect.ownKeys(t);}});m.set(k,q);return q;}
var A=window.__recAll={};function all(n,v){var s=new Set(),st=[v];while(st.length){var x=st.pop();if(!x||typeof x!=='object'||s.has(x))continue;s.add(x);for(var k in x)st.push(x[k]);}A[n]=(A[n]||0)+s.size;}
window.__rec=function(C){var o={};Object.keys(C).forEach(function(n){var v=C[n];if(v&&typeof v==='object')all(n,v);o[n]=v&&typeof v==='object'?wrap(n,'',v):v;});return o;};})();`;
const RECORD = mode === 'record';
if (SNAP) fs.mkdirSync(SNAP, { recursive: true });
if (CAP) fs.mkdirSync(CAP, { recursive: true });
if (!(CPU >= 1)) { console.error('--cpu=N: N ≥ 1'); process.exit(2); }
if (!base || !out || !/^(open|table|pick|record)$/.test(mode || '') || !mdList) { console.error('usage: ladder-longtasks.mjs <base> <out.json> open|table|pick|record <md,md,…> [port] [--cpu=4]'); process.exit(2); }
const mds = mdList.split(',').filter(Boolean).map(Number), port = +(portArg || 9333);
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
const OBS = `window.__lt=[];try{new PerformanceObserver(function(l){l.getEntries().forEach(function(e){window.__lt.push([Math.round(e.startTime),Math.round(e.duration)]);});}).observe({type:'longtask',buffered:true});}catch(e){}`
  // Step 49: a second, independent detector, long animation frames (the longtask observer was seen to drop an entry
  // now and then): [start, duration, blockingDuration, render start offset, scripts]; a frame whose blockingDuration is
  // over 0 held a task, its rendering included, past 50 ms. And a diagnostic only: a 5 ms timer's gaps over 50 ms (in
  // headless Chrome, with no vsync, two short tasks back to back read 51–67 ms there while no frame blocks).
  + `window.__loaf=[];try{new PerformanceObserver(function(l){l.getEntries().forEach(function(e){window.__loaf.push([Math.round(e.startTime),Math.round(e.duration),Math.round(e.blockingDuration),Math.round(e.renderStart?e.renderStart-e.startTime:-1),(e.scripts||[]).map(function(s){return [Math.round(s.duration),s.invoker,s.sourceFunctionName,s.sourceCharPosition]})]);});}).observe({type:'long-animation-frame',buffered:true});}catch(e){}`
  + `window.__gap=[];(function(){var last=performance.now();setInterval(function(){var n=performance.now();if(n-last>50)window.__gap.push([Math.round(last),Math.round(n-last)]);last=n;},5);})();`
  // Step 64: the page's posts to its workers, counted (window.__posts): an ask loop (step 63's first version asked 10,465
  // times in 40 s) shows as a count that keeps climbing; pick mode reports each click's posts and the rung's after a 3 s rest.
  + `window.__posts=0;try{var __pm=Worker.prototype.postMessage;Worker.prototype.postMessage=function(){window.__posts++;return __pm.apply(this,arguments);};}catch(e){}`;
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
  if (CPU > 1) await send('Emulation.setCPUThrottlingRate', { rate: CPU }, sessionId);
  await send('Page.addScriptToEvaluateOnNewDocument', { source: OBS }, sessionId);
  if (RECORD) {
    await send('Page.addScriptToEvaluateOnNewDocument', { source: REC }, sessionId);
    handlers.push(async (m) => { if (m.sessionId !== sessionId || m.method !== 'Fetch.requestPaused') return;
      const b = await send('Fetch.getResponseBody', { requestId: m.params.requestId }, sessionId), src = b.base64Encoded ? Buffer.from(b.body, 'base64').toString('utf8') : b.body;
      if (!src.includes(REC_ANCHOR)) { errs.push('record: chainPut anchor not found in ' + m.params.request.url); await send('Fetch.continueRequest', { requestId: m.params.requestId }, sessionId); return; }
      if (!src.includes(BOTH_ANCHOR)) { errs.push('record: bothLand anchor not found in ' + m.params.request.url); await send('Fetch.continueRequest', { requestId: m.params.requestId }, sessionId); return; }
      const body = src.replace(REC_ANCHOR, "    if (typeof window !== 'undefined' && window.__rec) S.caches = window.__rec(S.caches);\n" + REC_ANCHOR)
        .replace(BOTH_ANCHOR, "  function bothLand(c, f, S) { if (typeof window !== 'undefined' && window.__rec && S) S = window.__rec({ both: S }).both; bothPut(c, f, S); chainKeep(c, f); }");
      await send('Fetch.fulfillRequest', { requestId: m.params.requestId, responseCode: 200, responseHeaders: [{ name: 'content-type', value: 'text/javascript' }, { name: 'cache-control', value: 'no-store' }], body: Buffer.from(body).toString('base64') }, sessionId); });
    await send('Fetch.enable', { patterns: [{ urlPattern: '*mandel.js*', requestStage: 'Response' }] }, sessionId);
  }
  const ev = async (expr) => (await send('Runtime.evaluate', { expression: expr, returnByValue: true }, sessionId)).result.value;
  return { sessionId, targetId, ev, errs };
}
// Rungs 13–39 answer with guess buttons under their Say line; rungs 1–12 may have none (step 47): there the rung is
// answered once it is shown with no skeleton up, and the measure runs a fixed 3 s window from navigation regardless.
const answered = (md) => `(function(){var r=document.getElementById('mRung${md}');if(!r||r.hidden||document.readyState!=='complete')return false;var w=r.querySelector('.skwait');var b=r.querySelector('[aria-labelledby$="Say"] button');return (!w||w.hidden)&&(${md}<13||!!b);})()`;
const text = (md) => `(function(){var r=document.getElementById('mRung${md}');return r?r.innerText:null;})()`;
const tableDone = (md) => `(function(){var r=document.getElementById('mRung${md}');if(!r)return false;var tb=r.querySelectorAll('tbody tr');return tb.length>=12&&!r.querySelector('tbody .sk');})()`;
// Step 76: the click is marked (om-guess) in its own task, so the thread clock reads the guess's task itself (taskAt).
// Step 77: and it returns which of the rung's elements the click revealed (hidden before, shown after: the plot, the reveal
// line, the table), or false when there was no button to click.
const guess = (md) => `(function(){var b=document.querySelector('#mRung${md} [aria-labelledby$="Say"] button:not([disabled])');if(!b)return false;var h=[].slice.call(document.querySelectorAll('#mRung${md} [id]')).filter(function(e){return e.hidden||e.getAttribute('data-pre')==='1';});var y=Math.round(b.getBoundingClientRect().top),vh=innerHeight;performance.mark('om-guess');b.click();return {revealed:h.filter(function(e){return !e.hidden&&e.getAttribute('data-pre')!=='1';}).map(function(e){return e.id;}),buttonTop:y,viewport:vh};})()`;
// Step 48: the buttons a pick measure clicks, in order, per rung (a selector and how many of them; 'open' = the rung's
// Open-its-Julia-set button, after which rungs 8 and 9 click every pick again, now on the Julia set).
const PICKS = { 8: ['#mJbPick .fly', 'open:#mJbOpen', '#mJbPick .fly'], 9: ['#mRayPick .fly', 'open:#mRayOpen', '#mRayPick .fly'], 10: ['#mWakePick .fly'],
  11: ['#mLandPick .fly', '#mLandStep button', '#mLandStep button'], 12: ['#mPairPick .fly', '#mPairStep button', '#mPairStep button'] };
// Step 49: rungs 13–39, every .fly pick group each has, in this order: copy, angle / fork, side, depth, zoom, decade
// (a group the rung lacks has no buttons and is passed by; a hidden button is logged as skipped).
const STEM = { 13: 'Copy', 14: 'Tip', 15: 'Fork', 16: 'Arm', 17: 'Twin', 18: 'Turn', 19: 'Wig', 20: 'Die', 21: 'Log', 22: 'Start', 23: 'Second',
  24: 'Reach', 25: 'Third', 26: 'Past', 27: 'Whole', 28: 'Fine', 29: 'Leave', 30: 'Sign', 31: 'Curve', 32: 'Finer', 33: 'Solved', 34: 'Fourth',
  35: 'Eta', 36: 'Eps', 37: 'Ruler', 38: 'Limit', 39: 'Both' };
for (const [md, P] of Object.entries(STEM)) PICKS[md] = (md === '13' ? ['#mCopyPick .fly', '#mTunePick .fly'] : [`#m${P}CopyPick .fly`, `#m${P}Pick .fly`])
  .concat(['Side', 'Depth'].map((g) => `#m${P}${g} .fly`), md === '19' ? ['open:#mWigG button'] : [], ['Zoom', 'Dec'].map((g) => `#m${P}${g} .fly`),
    md === '13' ? [] : [`#m${P}CopyPick .fly`]);  // rung 19's zoom shows once a guess is in: guess first
const results = {};
// Step 60: the flight recorder. Tracing writes to a ring buffer (recordContinuously) read only when a click is kept;
// otherwise the stream is closed unread. Categories: the timeline (tasks, script, style, layout, paint, worker messages,
// decodes), V8's GC (MinorGC / MajorGC / incremental marking), the page's marks (each click is a mark: its time in the trace).
const CATS = ['toplevel', 'devtools.timeline', 'disabled-by-default-devtools.timeline', 'disabled-by-default-devtools.timeline.frame', 'blink.user_timing', 'v8', 'v8.execute', 'disabled-by-default-v8.gc', 'loading'];
const LIGHT = ['toplevel', 'blink.user_timing'];
const startTrace = (cats = CATS) => send('Tracing.start', { traceConfig: { includedCategories: cats, recordMode: 'recordContinuously', traceBufferSizeInKb: 200000 }, transferMode: 'ReturnAsStream' });
async function endTrace(keep) {
  const done = new Promise((r) => { const h = (m) => { if (m.method === 'Tracing.tracingComplete') { handlers.splice(handlers.indexOf(h), 1); r(m.params.stream); } }; handlers.push(h); });
  await send('Tracing.end'); const stream = await done;
  if (!keep) { if (stream) await send('IO.close', { handle: stream }); return null; }
  let txt = ''; for (;;) { const r = await send('IO.read', { handle: stream, size: 1 << 22 }); txt += r.base64Encoded ? Buffer.from(r.data, 'base64').toString('utf8') : r.data; if (r.eof) break; }
  await send('IO.close', { handle: stream });
  const j = JSON.parse(txt); return Array.isArray(j) ? j : j.traceEvents;
}
// Step 63: the live heap, after a full GC (what V8's marking has to walk), in MB.
async function heapNow(T) {
  await send('HeapProfiler.collectGarbage', {}, T.sessionId); await send('HeapProfiler.collectGarbage', {}, T.sessionId);
  const u = await send('Runtime.getHeapUsage', {}, T.sessionId), mb = (b) => (b == null ? null : +(b / 1048576).toFixed(1));
  return { usedMB: mb(u.usedSize), totalMB: mb(u.totalSize), embedderMB: mb(u.embedderHeapUsedSize), backingMB: mb(u.backingStorageSize) };
}
async function snapshot(T, file) {
  const fd = fs.openSync(file, 'w'), h = (m) => { if (m.sessionId === T.sessionId && m.method === 'HeapProfiler.addHeapSnapshotChunk') fs.writeSync(fd, m.params.chunk); };
  handlers.push(h);
  try { await send('HeapProfiler.takeHeapSnapshot', { reportProgress: false, captureNumericValue: false }, T.sessionId); } finally { handlers.splice(handlers.indexOf(h), 1); fs.closeSync(fd); }
}
async function picks(md) {
  const T = await tab(), url = md >= 13 ? `${base}/?md=${md}&mc=1.9&mt=1.4` : `${base}/?md=${md}`, t0 = Date.now();
  await send('Page.navigate', { url }, T.sessionId);
  while (Date.now() - t0 < 300000 && !(await T.ev(answered(md)))) await sleep(50);
  await sleep(1500);
  const res = { md, url, cpu: CPU, clicks: [] };
  if (HEAP) { await send('HeapProfiler.enable', {}, T.sessionId); res.heapOpen = await heapNow(T); }
  // Control: a 120 ms busy task on the page must show up (longtask entry or timer gap), or the measure is blind (fails loudly).
  const seen = async (t0) => Math.max(0, ...(await T.ev('window.__lt.concat(window.__loaf.map(function(x){return [x[0],x[2]>0?x[2]+50:0];}))')).filter((x) => x[0] >= t0 - 5).map((x) => x[1]));
  res.control = 0;
  await startTrace(CAP ? CATS : LIGHT); await sleep(300);
  for (let a = 0; a < 3 && !(res.control >= 100); a++) {
    const tk = await T.ev(`(function(){var t=performance.now();performance.mark('om-control-${a}');setTimeout(function(){var e=performance.now()+120;while(performance.now()<e);},0);return t;})()`);
    for (let w = 0; w < 20 && !(res.control >= 100); w++) { await sleep(100); res.control = await seen(tk); }
  }
  if (res.control < 100) throw new Error(`md ${md}: neither detector saw a 120 ms control task (saw ${res.control} ms)`);
  const tAfter = await T.ev('performance.now()');
  // The control, read from the trace: ≥ 100 ms of wall with ≥ 50 ms of thread time, or the clock is blind (fails loudly).
  const control = (evs) => {
    const ctl = threadTimes(evs, [0, 1, 2].map((a) => ({ name: 'om-control-' + a, winUs: 2500000 }))).filter((r) => !r.error);
    const cw = ctl.reduce((a, r) => (r.wallMs > (a ? a.wallMs : 0) ? r : a), null);
    res.controlWallMs = cw ? cw.wallMs : 0; res.controlPageMs = cw ? cw.wallThreadMs : 0;
    if (!(res.controlWallMs >= 100 && res.controlPageMs >= 50)) throw new Error(`md ${md}: the thread clock read the 120 ms control task as ${res.controlWallMs} ms wall, ${res.controlPageMs} ms of thread time (blind)`);
  };
  if (CAP) { control(await endTrace(true)); await startTrace(); await sleep(300); }
  let k = 0;
  for (const sel of PICKS[md] || []) {
    const one = sel.startsWith('open:'), q = one ? sel.slice(5) : sel;
    const n = one ? 1 : await T.ev(`document.querySelectorAll(${JSON.stringify(q)}).length`);
    for (let i = 0; i < n; i++) {
      const tc = await T.ev(`(function(){var b=document.querySelectorAll(${JSON.stringify(q)})[${i}];if(!b||b.disabled||b.offsetParent===null)return -1;var t=performance.now();performance.mark('om-pick-${k}');b.click();return t;})()`);
      if (tc < 0) { res.clicks.push({ sel: q, i, skipped: 'disabled or hidden' }); continue; }
      // Rungs 13–39: the window runs until the worker has answered (skeleton hidden, guesses drawn) and 0.6 s more, 1.2 s at least.
      const t1 = Date.now(); let ansMs = 0;
      if (md >= 13) { await sleep(50); while (Date.now() - t1 < 300000 && !(await T.ev(answered(md)))) await sleep(50); ansMs = Date.now() - t1; await sleep(600); }
      await sleep(Math.max(0, 1200 - (Date.now() - t1)));
      const c = { sel: q, i, k, url: await T.ev('location.search'), answerMs: ansMs, tc, tEnd: await T.ev('performance.now()'), text: await T.ev(text(md)), posts: await T.ev('window.__posts') };
      res.clicks.push(c);
      // The flight recorder: this window's longest task from both detectors now (entries come in by its end), and its thread
      // time from the buffer itself (cut here, so it holds this click's window); kept if either is over the bar.
      if (CAP) {
        const lt = (await T.ev('window.__lt')).filter((x) => x[0] + x[1] >= c.tc && x[0] <= c.tEnd);
        const lf = (await T.ev('window.__loaf')).filter((x) => x[0] + x[1] >= c.tc && x[0] <= c.tEnd);
        const worst = Math.max(0, ...lt.map((x) => x[1]), ...lf.filter((x) => x[2] > 0).map((x) => x[2] + 50));
        const evs = await endTrace(true), winUs = (c.tEnd - c.tc) * 1000, tt = threadTimes(evs, [{ name: 'om-pick-' + k, winUs }])[0];
        if (tt.error) c.threadError = tt.error; else Object.assign(c, { wallMs: tt.wallMs, pageMs: tt.pageMs, offCpuMs: tt.offCpuMs, over50: tt.over50 });
        // Step 63: the longest major GC in this click's window (its kind, wall and thread ms, heap before → after).
        const mg = majorGc(evs, [{ name: 'om-pick-' + k, winUs }])[0]; if (mg.gc) c.majorGc = mg.gc;
        const byThread = c.pageMs > CAP_MS;
        if (byThread || worst > CAP_MS) {
          const mk = evs.find((e) => e.name === 'om-pick-' + k), from = mk ? mk.ts - 100000 : -Infinity, to = mk ? mk.ts + winUs + 100000 : Infinity;
          const kept = evs.filter((e) => e.ph === 'M' || (e.ts >= from && e.ts <= to));
          const sum = summarizeTask(evs, 'om-pick-' + k, winUs, byThread ? 'thread' : 'wall'), file = path.join(CAP, `md${md}-${k}.json`);
          const trigger = (byThread ? ['thread ' + c.pageMs] : []).concat(worst > CAP_MS ? ['detector ' + worst] : []).join(' + ');
          fs.writeFileSync(file, JSON.stringify({ md, k, sel: q, i, url: c.url, cpu: CPU, worst, trigger, thread: tt, longtasks: lt, loaf: lf, summary: sum, traceEvents: kept }));
          c.capture = { file, worst, trigger, summary: sum };
          console.log(`capture md ${md} click ${k} (${q} ${i}): ${trigger} ms → ${file} ` + JSON.stringify(sum));
        }
        await startTrace(); await sleep(300);
      }
      k++;
    }
  }
  // Step 61: the thread clock, read once per rung: the control first (it must read as the page's), then every click.
  if (!CAP) {
    // The control is 120 ms of wall time (a loop on performance.now()), so the host's share of it is off the CPU: the clock
    // must see it as a task of ≥ 100 ms wall and read ≥ 50 ms of thread time in it, or it is blind.
    const evs = await endTrace(true); control(evs);
    const live = res.clicks.filter((c) => !c.skipped), tt = threadTimes(evs, live.map((c) => ({ name: 'om-pick-' + c.k, winUs: (c.tEnd - c.tc) * 1000 })));
    live.forEach((c, j) => { const r = tt[j]; if (r.error) c.threadError = r.error; else Object.assign(c, { wallMs: r.wallMs, pageMs: r.pageMs, offCpuMs: r.offCpuMs, over50: r.over50 }); });
  }
  res.threadErrors = res.clicks.filter((c) => c.threadError).map((c) => c.k + ': ' + c.threadError);
  // Each click's longest task, read once every click is done and 2 s more (late entries in): any task that overlaps
  // its window, from the click until its window closed.
  if (CAP) await endTrace(false);
  await sleep(2000);
  const all = (await T.ev('window.__lt')).filter((x) => x[0] >= tAfter), gaps = (await T.ev('window.__gap')).filter((x) => x[0] >= tAfter);
  const loaf = (await T.ev('window.__loaf')).filter((x) => x[0] >= tAfter), held = loaf.filter((x) => x[2] > 0).map((x) => [x[0], x[1], x[2] + 50, x[3], x[4]]);
  const inWin = (L, c, k = 1) => Math.max(0, ...L.filter((x) => x[0] + x[1] >= c.tc && x[0] <= c.tEnd).map((x) => x[k]));
  // longTask: the longtask entry; loafTask: blockingDuration + 50 of a long animation frame (its tasks over 50 ms,
  // summed: an upper bound on the longest); maxLongTask, the target, the larger. gap: diagnostic only.
  for (const c of res.clicks) if (!c.skipped) { c.longTask = inWin(all, c); c.loafTask = inWin(held, c, 2); c.gap = inWin(gaps, c); c.maxLongTask = Math.max(c.longTask, c.loafTask); }
  res.longTasksAfterControl = all; res.heldFrames = held; res.maxGap = Math.max(0, ...res.clicks.map((c) => c.gap || 0));
  res.maxLongTask = Math.max(0, ...res.clicks.map((c) => c.maxLongTask || 0));
  res.maxPageMs = Math.max(0, ...res.clicks.map((c) => c.pageMs || 0));
  res.overWall = res.clicks.filter((c) => c.maxLongTask > 50 || c.wallMs > 50).length; res.overPage = res.clicks.filter((c) => c.pageMs > 50).length;
  res.majorGcs = res.clicks.filter((c) => c.majorGc).map((c) => [c.k, c.majorGc.type, c.majorGc.wallMs, c.majorGc.threadMs, c.majorGc.beforeMB, c.majorGc.afterMB]);
  res.maxMajorGcMs = Math.max(0, ...res.clicks.map((c) => (c.majorGc ? c.majorGc.threadMs : 0)));
  res.over40 = res.clicks.filter((c) => c.pageMs > 40).map((c) => [c.k, c.sel + ' ' + c.i, c.wallMs, c.pageMs]); res.kept = res.clicks.filter((c) => c.capture).length;
  res.errors = T.errs;
  // Step 64: the worker posts settle: none in a 3 s rest after the last click (an ask loop keeps posting).
  { const p0 = await T.ev('window.__posts'); await sleep(3000); res.posts = await T.ev('window.__posts'); res.postsAtRest = res.posts - p0;
    res.maxPostsPerClick = Math.max(0, ...res.clicks.filter((c) => !c.skipped).map((c, j, a) => c.posts - (j ? a[j - 1].posts : 0))); }
  if (HEAP) {
    res.heapAfter = await heapNow(T);
    if (SNAP) { const file = path.join(SNAP, `md${md}.heapsnapshot`); await snapshot(T, file); res.snapshot = file; res.retainers = heapSummary(readSnapshot(fs.readFileSync(file))); }
    console.log(`heap md ${md}: open ${JSON.stringify(res.heapOpen)} → after ${res.clicks.length} clicks ${JSON.stringify(res.heapAfter)}` + (res.retainers ? ' top retainers ' + JSON.stringify(res.retainers.top.slice(0, 8)) : ''));
  }
  await send('Target.closeTarget', { targetId: T.targetId });
  results[md] = res;
  console.log(md, JSON.stringify({ control: res.control, clicks: res.clicks.length, skipped: res.clicks.filter((c) => c.skipped).length, maxLongTask: res.maxLongTask, maxGap: res.maxGap, controlWallMs: res.controlWallMs, controlPageMs: res.controlPageMs, overWall: res.overWall, overPage: res.overPage, maxPageMs: res.maxPageMs, over40: res.over40, kept: res.kept, maxMajorGcMs: res.maxMajorGcMs, posts: res.posts, postsAtRest: res.postsAtRest, maxPostsPerClick: res.maxPostsPerClick, threadErrors: res.threadErrors, worst: res.clicks.filter((c) => c.maxLongTask > 50 || c.wallMs > 50).map((c) => c.url + ' ' + c.maxLongTask + ' (trace ' + c.wallMs + ' wall / ' + c.pageMs + ' thread)'), errors: res.errors }));
  fs.writeFileSync(out, JSON.stringify(results, null, 1));
}
async function one(md) {
  // Rungs 13–39 on 1/9 · 8/63's 1/4 fork; rungs 1–12 as a bare ?md=N link (their own default bulb or angle).
  const T = await tab(), url = md >= 13 ? `${base}/?md=${md}&mc=1.9&mt=1.4` : `${base}/?md=${md}`, t0 = Date.now();
  await send('Page.navigate', { url }, T.sessionId);
  let ok = false;
  while (Date.now() - t0 < 300000) { if (await T.ev(answered(md))) { ok = true; break; } await sleep(50); }
  const res = { md, url, cpu: CPU, answered: ok, tAnswerMs: Date.now() - t0 };
  const shot = async (tag) => {
    const y0 = await T.ev('scrollY');
    const png = (await send('Page.captureScreenshot', { format: 'png' }, T.sessionId)).data, file = path.join(SHOTS, `md${md}-${tag}.png`);
    fs.writeFileSync(file, Buffer.from(png, 'base64'));
    await send('Accessibility.enable', {}, T.sessionId);
    const ax = (await send('Accessibility.getFullAXTree', {}, T.sessionId)).nodes.filter((n) => !n.ignored).map((n) => [n.role && n.role.value, n.name && n.name.value]);
    await send('Accessibility.disable', {}, T.sessionId);
    const axs = JSON.stringify(ax), md5 = (b) => crypto.createHash('md5').update(b).digest('hex');
    return { png: md5(Buffer.from(png, 'base64')), scrollYAtShot: y0, scrollHeight: await T.ev('document.documentElement.scrollHeight'), scrollY: await T.ev('scrollY'), axNodes: ax.length, ax: md5(axs), axTree: ax };
  };
  // Step 75: a table rung that never answered (seen live: the page's HTML stopped arriving 47,862 characters in, readyState
  // still 'loading' 14 min on) is not guessed, traced or waited on for 25 min: it is named, the run goes on to the next rung
  // and exits 1 at the end, never a silent pass.
  if (!ok && mode === 'table') {
    res.notAnswered = await T.ev(`({ readyState: document.readyState, chars: document.documentElement.outerHTML.length })`); res.errors = T.errs;
    console.error(`md ${md}: not answered in 300 s, skipped (${JSON.stringify(res.notAnswered)})`); process.exitCode = 1;
    await send('Target.closeTarget', { targetId: T.targetId }); results[md] = res; fs.writeFileSync(out, JSON.stringify(results, null, 1)); return;
  }
  if (HEAP && mode === 'table') { await send('HeapProfiler.enable', {}, T.sessionId); res.heapOpen = await heapNow(T); }
  if (mode === 'open') {
    await sleep(Math.max(1500, 3000 - (Date.now() - t0)));
    res.longtasks = await T.ev('window.__lt');
    // step 49: and long animation frames that held a task past 50 ms (blockingDuration + 50), the longtask observer's check
    res.heldFrames = (await T.ev('window.__loaf')).filter((x) => x[2] > 0).map((x) => [x[0], x[1], x[2] + 50, x[3], x[4]]);
    res.maxLongTask = Math.max(0, ...res.longtasks.map((x) => x[1]), ...res.heldFrames.map((x) => x[2]));
    res.pre = await T.ev(text(md));
    // Step 68: --heap (open mode) reads the live heap with the rung open (answered, before the guess); --snapshot=<dir> writes
    // it as <dir>/open-md<N>.heapsnapshot and names its retainers, with which chain the page holds and the view reads.
    if (HEAP) {
      await send('HeapProfiler.enable', {}, T.sessionId); res.heapOpen = await heapNow(T);
      res.heldOpen = await T.ev('window.OpenMathMandel.chainHeld()'); res.readsOpen = await T.ev('window.OpenMathMandel.chainReads?window.OpenMathMandel.chainReads():null');
      if (SNAP) { const file = path.join(SNAP, `open-md${md}.heapsnapshot`); await snapshot(T, file); res.snapshot = file; res.retainers = heapSummary(readSnapshot(fs.readFileSync(file))); }
      console.log(`heap md ${md} open: ${JSON.stringify(res.heapOpen)} (${res.heldOpen.length} held, view reads ${JSON.stringify(res.readsOpen)})` + (res.retainers ? ' top retainers ' + JSON.stringify(res.retainers.top.slice(0, 12)) + ' parts ' + JSON.stringify(res.retainers.parts.slice(0, 15)) : ''));
    }
    if (SHOTS) { await sleep(1500); res.shotPre = await shot('pre'); }
    await T.ev(guess(md)); await sleep(800);
    res.post = await T.ev(text(md));
    if (SHOTS) { res.shotPost = await shot('post'); fs.writeFileSync(path.join(SHOTS, `md${md}.json`), JSON.stringify({ md, url, pre: res.shotPre, post: res.shotPost })); for (const k of ['shotPre', 'shotPost']) delete res[k].axTree;
      console.log(`shots md ${md}: before the guess png ${res.shotPre.png} scrollHeight ${res.shotPre.scrollHeight} ax ${res.shotPre.ax} (${res.shotPre.axNodes} nodes); after it png ${res.shotPost.png}`); }
  } else {
    // Step 64: --thread (table mode, one tab at a time: a trace is browser-wide) reads the table's fill on the thread clock:
    // a light trace from before a 120 ms control task (read from the trace as ≥ 100 ms of wall with ≥ 50 ms of thread time,
    // or the run fails) to the table full; pageMs = the longest main-thread task's thread time from the guess on, over50 the
    // tasks over 50 ms of wall with their thread time; majorGc the collector's longest finishing pass in that window.
    if (THREAD) {
      await startTrace(CAP ? CATS : LIGHT.concat(['disabled-by-default-v8.gc'])); await sleep(300);
      await T.ev(`(function(){performance.mark('om-control-0');setTimeout(function(){var e=performance.now()+120;while(performance.now()<e);},0);})()`); await sleep(600);
      res.tMark = await T.ev(`performance.mark('om-table').startTime`);
    }
    if (INVIEW) { await T.ev(`(function(){var b=document.querySelector('#mRung${md} [aria-labelledby$="Say"] button:not([disabled])');if(b)b.scrollIntoView({block:'center'});})()`); await sleep(600); }
    if (SHOTS) { await sleep(1500); res.shotPre = await shot('pre'); }
    res.revealed = await T.ev(guess(md));
    const t1 = Date.now(); let done = false;
    while (Date.now() - t1 < 1500000) { if (await T.ev(tableDone(md))) { done = true; break; } await sleep(250); }
    res.tableDone = done; res.tableMs = Date.now() - t1;
    if (THREAD) {
      const evs = await endTrace(true), [cw] = threadTimes(evs, [{ name: 'om-control-0', winUs: 2500000 }]);
      res.controlWallMs = cw.wallMs || 0; res.controlPageMs = cw.wallThreadMs || 0;
      if (!(res.controlWallMs >= 100 && res.controlPageMs >= 50)) throw new Error(`md ${md}: the thread clock read the 120 ms control task as ${res.controlWallMs} ms wall, ${res.controlPageMs} ms of thread time (blind)`);
      const [tt] = threadTimes(evs, [{ name: 'om-table', winUs: res.tableMs * 1000 }]), [mg] = majorGc(evs, [{ name: 'om-table', winUs: res.tableMs * 1000 }]);
      if (tt.error) res.threadError = tt.error; else Object.assign(res, { tasks: tt.tasks, wallMs: tt.wallMs, pageMs: tt.pageMs, over50: tt.over50 });
      if (mg.gc) res.majorGc = mg.gc;
      const gt = taskAt(evs, 'om-guess');  // step 76: the guess's own click task on the thread clock
      if (gt.error) throw new Error(`md ${md}: the thread clock could not read the guess (${gt.error})`);
      res.guessMs = gt.threadMs; res.guessWallMs = gt.wallMs;
      if (CAP) {
        // Step 77: the frame after the guess (the full trace has the rendering stages): its thread time, each stage, each
        // Layout's dirty / total objects and roots; the guess and its frame kept as <dir>/table-md<N>-guess.json either way.
        const fr = frameAfter(evs, 'om-guess', 500000);
        if (fr.error) throw new Error(`md ${md}: the recorder could not read the frame after the guess (${fr.error})`);
        res.frame = fr;
        const mg0 = evs.find((e) => e.name === 'om-guess'), gfile = path.join(CAP, `table-md${md}-guess.json`);
        fs.writeFileSync(gfile, JSON.stringify({ md, url, cpu: CPU, revealed: res.revealed, frame: fr, traceEvents: evs.filter((e) => e.ph === 'M' || (mg0 && e.ts >= mg0.ts - 100000 && e.ts <= mg0.ts + (fr.atMs + fr.wallMs) * 1000 + 100000)) }));
        console.log(`frame md ${md}: guess ${fr.guess.threadMs} ms, revealed ${JSON.stringify(res.revealed)}, frame ${fr.threadMs} ms (wall ${fr.wallMs}) ${fr.atMs} ms after: stages ${JSON.stringify(fr.stages)}, layouts ${JSON.stringify(fr.layouts)}, styles ${JSON.stringify(fr.styles)} → ${gfile}`);
        const lay = layoutsIn(evs, 'om-table', res.tableMs * 1000);
        if (lay.error) throw new Error(`md ${md}: the recorder could not read the fill's layouts (${lay.error})`);
        res.fillLayouts = lay;
        console.log(`layouts md ${md}: the fill laid out ${lay.count} times, ${lay.ms} ms, ${lay.dirty} dirty objects (at most ${lay.maxDirty} at once), ${lay.fromDocument} from #document`);
        const over = tasksOver(evs, 'om-table', res.tableMs * 1000, CAP_MS);
        if (over.error) throw new Error(`md ${md}: the table recorder could not read the fill (${over.error})`);
        const lt = await T.ev('window.__lt'), lf = await T.ev('window.__loaf'), m = evs.find((e) => e.name === 'om-table');
        res.captures = over.map((o, k) => {
          const from = res.tMark + o.fromUs / 1000, to = res.tMark + o.toUs / 1000, near = (x) => x[0] + x[1] >= from - 5 && x[0] <= to + 5;
          const sum = summarizeTask(evs, 'om-table', o.toUs, 'thread', o.fromUs), file = path.join(CAP, `table-md${md}-${k}.json`);
          const kept = evs.filter((e) => e.ph === 'M' || (e.ts >= m.ts + o.fromUs - 100000 && e.ts <= m.ts + o.toUs + 100000));
          fs.writeFileSync(file, JSON.stringify({ md, k, url, cpu: CPU, bar: CAP_MS, task: o, longtasks: lt.filter(near), loaf: lf.filter(near), summary: sum, traceEvents: kept }));
          console.log(`capture md ${md} table task ${k}: thread ${o.threadMs} ms (wall ${o.wallMs}) ${o.atMs} ms into the fill → ${file} ` + JSON.stringify(sum));
          return { file, task: o, summary: sum };
        });
        res.kept = res.captures.length;
      }
      console.log(`thread md ${md}: control ${res.controlWallMs}/${res.controlPageMs} ms, table ${res.tableMs} ms, ${res.tasks} tasks, longest thread ${res.pageMs} ms (wall ${res.wallMs}), guess ${res.guessMs} ms (wall ${res.guessWallMs}), over 50 wall ${JSON.stringify(res.over50)}, major GC ${JSON.stringify(res.majorGc || null)}`);
    }
    await sleep(500);
    if (SHOTS) { res.shotPost = await shot('post'); fs.writeFileSync(path.join(SHOTS, `md${md}.json`), JSON.stringify({ md, url, pre: res.shotPre, post: res.shotPost })); for (const k of ['shotPre', 'shotPost']) delete res[k].axTree;
      console.log(`shots md ${md}: before the guess png ${res.shotPre.png} scrollHeight ${res.shotPre.scrollHeight} ax ${res.shotPre.ax} (${res.shotPre.axNodes} nodes); table full png ${res.shotPost.png} scrollHeight ${res.shotPost.scrollHeight} ax ${res.shotPost.ax}`); }
    res.table = await T.ev(text(md));
    // Step 65: the worker posts settle with the table full (a kept row's chain is dropped; nothing may ask for it again):
    // none in a 3 s rest (an ask loop keeps posting).
    { const p0 = await T.ev('window.__posts'); await sleep(3000); res.postsTable = p0; res.postsAtRest = (await T.ev('window.__posts')) - p0; }
    const lt = await T.ev('window.__lt'); res.maxLongTaskWhileTable = Math.max(0, ...lt.map((x) => x[1])); res.longTasksOver200 = lt.filter((x) => x[1] > 200).length;
    // Step 64: --heap (table mode): the live heap after a full GC with the rung open (before the guess), with its 12-row
    // table full, and once the view has moved past it (another copy picked, its chain landed: the page's chainShow has
    // dropped every chain but the two on show, so what is left of the 12 is what the table's rows keep). --snapshot=<dir>
    // writes that last heap as <dir>/table-md<N>.heapsnapshot and names its top retainers.
    if (HEAP) {
      res.heapTable = await heapNow(T);
      // Step 65: which copy × fork chains the page still holds with the table full (chainHeld: landed from the worker and
      // not dropped) and which the view reads (chainReads: the one on show, the one before it, rung 21's forks of its copy).
      res.heldTable = await T.ev('window.OpenMathMandel.chainHeld()');
      res.readsTable = await T.ev('window.OpenMathMandel.chainReads?window.OpenMathMandel.chainReads():null');
      const moved = await T.ev(`(function(){var b=[].slice.call(document.querySelectorAll('#m${STEM[md]}CopyPick .fly')).filter(function(x){return x.getAttribute('aria-pressed')!=='true'&&!x.disabled&&x.offsetParent!==null;})[0];if(b)b.click();return !!b;})()`);
      if (moved) { const t2 = Date.now(); await sleep(50); while (Date.now() - t2 < 300000 && !(await T.ev(answered(md)))) await sleep(50); await sleep(1000); }
      res.heapMoved = moved ? await heapNow(T) : null;
      res.heldMoved = moved ? await T.ev('window.OpenMathMandel.chainHeld()') : null;
      // Step 66: once the new chain has landed and been drawn, what the view still reads (readsMoved: the one before it is
      // gone from the list once dropped) and the posts in a 3 s rest after it (postsMovedAtRest: a render still reading the
      // dropped chain would ask for it again and keep posting).
      if (moved) { res.readsMoved = await T.ev('window.OpenMathMandel.chainReads?window.OpenMathMandel.chainReads():null'); const p1 = await T.ev('window.__posts'); await sleep(3000); res.postsMovedAtRest = (await T.ev('window.__posts')) - p1; res.heldMovedAtRest = await T.ev('window.OpenMathMandel.chainHeld()'); }
      if (SNAP && moved) { const file = path.join(SNAP, `table-md${md}.heapsnapshot`); await snapshot(T, file); res.snapshot = file; res.retainers = heapSummary(readSnapshot(fs.readFileSync(file))); }
      console.log(`heap md ${md}: open ${JSON.stringify(res.heapOpen)} → table ${JSON.stringify(res.heapTable)} (${res.heldTable.length} chains held, view reads ${JSON.stringify(res.readsTable)}) → moved ${JSON.stringify(res.heapMoved)} (${res.heldMoved ? res.heldMoved.length : '-'} held, view reads ${JSON.stringify(res.readsMoved || null)}, ${res.postsMovedAtRest === undefined ? '-' : res.postsMovedAtRest} posts in a 3 s rest)` + (res.retainers ? ' top retainers ' + JSON.stringify(res.retainers.top.slice(0, 8)) : ''));
    }
  }
  res.errors = T.errs;
  await send('Target.closeTarget', { targetId: T.targetId });
  results[md] = res;
  console.log(md, JSON.stringify({ answered: res.answered, tAnswerMs: res.tAnswerMs, maxLongTask: res.maxLongTask, tableMs: res.tableMs, kept: res.kept, posts: res.postsTable, postsAtRest: res.postsAtRest, maxLT: res.maxLongTaskWhileTable, over200: res.longTasksOver200, errors: res.errors }));
  fs.writeFileSync(out, JSON.stringify(results, null, 1));
}
async function record(md) {
  const T = await tab(), url = `${base}/?md=${md}&mc=1.9&mt=1.4`, t0 = Date.now();
  await send('Page.navigate', { url }, T.sessionId);
  while (Date.now() - t0 < 300000 && !(await T.ev(answered(md)))) await sleep(50);
  await sleep(1000);
  const res = { md, url, patched: await T.ev('typeof window.__rec === "function"'), steps: [] };
  const mark = async (what) => res.steps.push([what, Object.keys((await T.ev('window.__recObjs')) || {}).length]);
  await mark('open');
  await T.ev(guess(md)); const t1 = Date.now();
  // Step 70: a rung with no 12-row table (rung 20; rung 21 draws its forks, not 12 rows) is not waited on: 5 s with no tbody row ends the wait.
  while (Date.now() - t1 < 1500000 && !(await T.ev(tableDone(md)))) { if (Date.now() - t1 > 5000 && !(await T.ev(`!!document.querySelector('#mRung${md} tbody tr')`))) break; await sleep(250); }
  res.tableMs = Date.now() - t1; await sleep(800); await mark('table');
  for (const sel of PICKS[md] || []) {
    const n = await T.ev(`document.querySelectorAll(${JSON.stringify(sel)}).length`);
    for (let i = 0; i < n; i++) {
      const ok = await T.ev(`(function(){var b=document.querySelectorAll(${JSON.stringify(sel)})[${i}];if(!b||b.disabled||b.offsetParent===null)return false;b.click();return true;})()`);
      if (!ok) continue;
      const t2 = Date.now(); await sleep(50); while (Date.now() - t2 < 300000 && !(await T.ev(answered(md)))) await sleep(50); await sleep(600);
      // a guess on each new copy × fork too, so its reveal, plot and the circle on show are read
      if (await T.ev(guess(md))) await sleep(600);
    }
    await mark(sel);
  }
  res.read = await T.ev('(function(){var o={};Object.keys(window.__recRead).forEach(function(n){o[n]=Object.keys(window.__recRead[n]).sort();});return o;})()');
  res.wrote = await T.ev('(function(){var o={};Object.keys(window.__recWrote).forEach(function(n){o[n]=Object.keys(window.__recWrote[n]).sort();});return o;})()');
  res.objs = await T.ev('window.__recObjs');
  res.all = await T.ev('window.__recAll');  // step 70: every object of each landed entry (summed over the replies), beside the ones read
  res.errors = T.errs;
  await send('Target.closeTarget', { targetId: T.targetId });
  results[md] = res;
  console.log(`record md ${md}: patched ${res.patched}, table ${res.tableMs} ms, objects touched ${JSON.stringify(res.objs)} of ${JSON.stringify(res.all)}, paths ${JSON.stringify(Object.fromEntries(Object.entries(res.read).map(([k, v]) => [k, v.length])))}, wrote ${JSON.stringify(res.wrote)}, errors ${res.errors.length}`);
  fs.writeFileSync(out, JSON.stringify(results, null, 1));
}
try {
  if (mode === 'record') for (const md of mds) await record(md);
  else if (mode === 'open') for (const md of mds) await one(md);
  else if (mode === 'pick') for (const md of mds) await picks(md);
  else { const q = mds.slice(); await Promise.all((THREAD ? [0] : [0, 1, 2, 3]).map(async () => { while (q.length) await one(q.shift()); })); }
} finally { ws.close(); chrome.kill(); await sleep(300); fs.rmSync(udd, { recursive: true, force: true }); }
