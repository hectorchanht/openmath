#!/usr/bin/env node
// Step 89: where the final picture after a pick waits, in Chrome, with the drawing workers' side in view. step-split.mjs times
// the page's frames only; this one also marks, on one clock (performance.timeOrigin + now(), the same for page and workers):
//   send   the page posts the picture to the workers (render → Worker.postMessage with p)
//   recv   each worker's onmessage starts on it
//   slices each worker's drawing slices (draw-worker.js `tick` handler runs: drawSlices for SLICE ms) and their gaps
//   post   each band the worker posts; arrive: the page's message event for it; put: the page's putImageData of it ends
// Per click (t relative to the click) the final picture's wait splits into
//   page   click → send (the page's own render: preview, its prep)
//   start  send → the later worker's recv (the message queue into the worker)
//   draw   recv → that worker's last band posted: busy (sum of its slices) + idle (gaps between slices)
//   hand   last band posted → it arrives on the page
//   put    arrival → its put ends (waiting for the frame + the frames' puts of the bands queued before it)
// The worker drawing the last band is "the later worker"; the other one's finishing time shows the two workers' imbalance.
// Worker throttling: CDP's Emulation.setCPUThrottlingRate is page-only ("Operation is only supported for pages, not
// workers"), so at --cpu=4 the page runs 4x slower and the workers at full speed; this tool says so in its output and
// prints the workers' busy ms as measured (not scaled).
//   node scripts/final-split.mjs <base> <out.json> <md,md,…> [port] [--cpu=4] [--headful] [--workers=N] [--hand=N] [--raw]
//     --hand=N: open the page with ?dh=N (step 93/94: 0 = step 84's fixed bands, 1…4 bands each drawing worker holds)
//     --workers=N: open the page with ?dw=N (1…8 drawing workers; the page's default otherwise)
//     --headful: a real Chrome window (420 × 900) instead of headless, whose frame clock is the display's
//     --raw: keep each click's bands (worker, pass, y, h, post) and each worker's slices in the out file, on the click's clock
//       (step 93: scripts/slow-worker.mjs reads them, per row and per worker)
//   Step 108: an item that starts with ? is a whole search (a deep view: ?x=…&y=…&z=1e8&md=22&mc=1.9&mt=1.4), opened as it is and
//     panned with the arrow keys as md 0 (each pan a new picture at the same zoom); no item may hold a comma.
//   node scripts/final-split.mjs --summarize <out.json> …
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { median } from './step-split.mjs';

const r1 = (x) => (x == null || !isFinite(x) ? null : +x.toFixed(1));

// The page's probe: the send to each worker, each band's arrival and the end of its put (by its buffer).
export const PAGE_PROBE = `window.__fs={send:[],bands:[],loaf:[]};(function(){var T=performance.timeOrigin,now=function(){return T+performance.now();},Wk=window.Worker;if(!Wk)return;`
  + `try{new PerformanceObserver(function(l){l.getEntries().forEach(function(e){window.__fs.loaf.push({t:T+e.startTime,ms:e.duration,render:e.renderStart?T+e.renderStart:null,style:e.styleAndLayoutStart?T+e.styleAndLayoutStart:null,`
  + `scripts:(e.scripts||[]).map(function(s){return {inv:s.invoker,ms:s.duration,src:(s.sourceURL||'').replace(/^.*\\//,'')+':'+(s.sourceFunctionName||'')};})});});}).observe({type:'long-animation-frame'});}catch(e){}`
  + `var BY=new WeakMap(),wi=0,P=CanvasRenderingContext2D.prototype,put=P.putImageData;`
  + `P.putImageData=function(img){var r=put.apply(this,arguments),b=img&&img.data&&BY.get(img.data.buffer);if(b)b.put=now();return r;};`
  // step 94: only drawing workers are numbered (k: the order CDP attaches them; the band dispatcher is not one)
  + `window.Worker=function(u,o){var w=new Wk(u,o),k=/draw-worker/.test(String(u))?wi++:-1,pm=w.postMessage;`
  + `w.postMessage=function(m){if(m&&m.p)window.__fs.send.push({w:k,id:m.id,t:now()});return pm.apply(w,arguments);};`
  + `w.addEventListener('message',function(e){var d=e.data;if(d&&d.buf){var b={w:k,id:d.id,pass:d.pass,y:d.y,h:d.h,post:d.tw,arrive:now(),put:null};window.__fs.bands.push(b);BY.set(d.buf.buffer,b);}});return w;};`
  + `window.Worker.prototype=Wk.prototype;})();`;

// The worker's probe, evaluated in each worker before its script runs: its onmessage starts, its tick slices (the handler
// draw-worker.js sets on a MessageChannel port), and a stamp on each band it posts (tw: the time of the post).
export const WORKER_PROBE = `(function(){var T=performance.timeOrigin,now=function(){return T+performance.now();};self.__fw={recv:[],slices:[]};`
  + `var pm=self.postMessage;self.postMessage=function(m,t){if(m&&m.buf)m.tw=now();return pm.call(self,m,t);};`
  + `self.addEventListener('message',function(e){if(e.data&&e.data.p)self.__fw.recv.push({id:e.data.id,t:now()});});`
  + `var d=Object.getOwnPropertyDescriptor(MessagePort.prototype,'onmessage');Object.defineProperty(MessagePort.prototype,'onmessage',{configurable:true,enumerable:d.enumerable,get:d.get,`
  + `set:function(f){d.set.call(this,typeof f!=='function'?f:function(){var t=now();try{return f.apply(this,arguments);}finally{self.__fw.slices.push([t,now()]);}});}});})();`;

// One click: the page's marks (sends, bands) and each worker's (recv, slices), all on one clock → the split.
// The median gap between 40 rAF callbacks on an idle page.
export const RAF = `new Promise(function(res){var t=[];function f(x){t.push(x);if(t.length<40)requestAnimationFrame(f);else{var d=t.slice(1).map(function(x,i){return x-t[i];}).sort(function(a,b){return a-b;});res(+d[d.length>>1].toFixed(1));}}requestAnimationFrame(f);})`;

export function finalSplit(tc, page, wk) {
  const send = page.send.filter((s) => s.t >= tc), id = send.length ? send[send.length - 1].id : null;  // the picture that finished
  if (id == null) return null;
  const sends = send.filter((s) => s.id === id), bands = page.bands.filter((b) => b.id === id);
  if (!bands.length || bands.some((b) => b.put == null && b.pass === 1)) return null;
  const sharp = bands.filter((b) => b.pass === 1), last = sharp.reduce((a, b) => (b.put > a.put ? b : a));
  const t0 = sends[0].t, final = last.put;
  const per = wk.map((w, k) => {
    const recv = (w.recv.find((r) => r.id === id) || {}).t, mine = bands.filter((b) => b.w === k);
    if (recv == null || !mine.length) return null;
    const lastPost = Math.max(...mine.map((b) => b.post)), coarseEnd = Math.max(...mine.filter((b) => b.pass === 0).map((b) => b.post), recv);
    const sl = w.slices.filter((s) => s[0] >= recv - 0.01 && s[1] <= lastPost + 0.5);
    const busy = sl.reduce((a, s) => a + s[1] - s[0], 0);
    return { k, recv: recv - tc, lastPost: lastPost - tc, coarseEnd: coarseEnd - tc, busy, idle: lastPost - recv - busy, slices: sl.length, bands: mine.length,
      maxGap: sl.slice(1).reduce((a, s, i) => Math.max(a, s[0] - sl[i][1]), 0) };
  }).filter(Boolean);
  const lw = per.find((p) => p.k === last.w) || per[0];
  const arrived = sharp.map((b) => b.arrive - b.post);
  return {
    id, workers: per.length, finalMs: final - tc,
    page: t0 - tc, start: lw.recv - (t0 - tc), draw: lw.lastPost - lw.recv, busy: lw.busy, idle: lw.idle, hand: last.arrive - last.post, put: last.put - last.arrive,
    coarseDone: Math.max(...per.map((p) => p.coarseEnd)), otherDone: Math.min(...per.map((p) => p.lastPost)), lastDone: Math.max(...per.map((p) => p.lastPost)),
    busyAll: per.map((p) => p.busy), slices: per.map((p) => p.slices), maxGap: Math.max(...per.map((p) => p.maxGap)),
    handMed: median(arrived), handMax: Math.max(...arrived), putWaitMed: median(sharp.map((b) => b.put - b.arrive)), bands: bands.length,
  };
}

export function summarize(res) {
  const pick = (cs) => {
    const S = cs.map((c) => c.fs).filter(Boolean), m = (k) => r1(median(S.map((s) => s[k])));
    return { clicks: S.length, finalMs: m('finalMs'), page: m('page'), start: m('start'), draw: m('draw'), busy: m('busy'), idle: m('idle'), hand: m('hand'), put: m('put'),
      coarseDone: m('coarseDone'), otherDone: m('otherDone'), lastDone: m('lastDone'), handMed: m('handMed'), handMax: r1(Math.max(0, ...S.map((s) => s.handMax))),
      putWaitMed: m('putWaitMed'), maxGap: r1(Math.max(0, ...S.map((s) => s.maxGap))), bands: m('bands'),
      busyA: r1(median(S.map((s) => Math.max(...s.busyAll)))), busyB: r1(median(S.map((s) => Math.min(...s.busyAll)))) };
  };
  const by = {};
  for (const r of res) by[r.md] = pick(r.clicks);
  return { by, all: pick(res.flatMap((r) => r.clicks)) };
}

const line = (md, s) => `md ${md}: ${s.clicks} clicks, final ${s.finalMs} ms = page ${s.page} + start ${s.start} + draw ${s.draw} (busy ${s.busy}, idle ${s.idle}) + hand ${s.hand} + put ${s.put}; `
  + `coarse done ${s.coarseDone}, other worker done ${s.otherDone}, last ${s.lastDone}; busy per worker ${s.busyA} / ${s.busyB}; band hand-over median ${s.handMed} (max ${s.handMax}), arrival→put median ${s.putWaitMed}; longest gap ${s.maxGap}; ${s.bands} bands`;

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1]);
if (isMain && process.argv[2] === '--summarize') {
  for (const f of process.argv.slice(3)) { const j = JSON.parse(fs.readFileSync(f, 'utf8')), s = summarize(j.rungs); console.log(f + ` (cpu ${j.cpu}, ${j.headful ? 'headful' : 'headless'}, workers throttled: ${j.workersThrottled}, idle rAF ${j.rungs.map((r) => r.rafMs).join(' / ')} ms)`); for (const md in s.by) console.log(line(md, s.by[md])); console.log(line('all', s.all)); }
} else if (isMain) {
  const argv = process.argv.slice(2), opt = (k) => { const a = argv.find((x) => x.startsWith(`--${k}=`)); return a ? +a.slice(k.length + 3) : null; };
  const CPU = opt('cpu') || 1, WN = opt('workers'), RAW = argv.includes('--raw'), HN = opt('hand');  // --hand=N: the page's ?dh=N (step 94)  // --workers=N: the page's ?dw=N (step 90), N drawing workers
  const [base, out, mdList, portArg] = argv.filter((a) => !a.startsWith('--'));
  if (!base || !out || !mdList || !(CPU >= 1)) { console.error('usage: node scripts/final-split.mjs <base> <out.json> <md,md,…> [port] [--cpu=4] [--headful] [--workers=N] [--hand=N] [--raw]  |  --summarize <out.json> …'); process.exit(2); }
  const lsrc = fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), 'ladder-longtasks.mjs'), 'utf8');
  const PICKS = vm.runInNewContext(lsrc.slice(lsrc.indexOf('const PICKS = {'), lsrc.indexOf('const results = {};')) + '; PICKS', {});
  const mds = mdList.split(',').map((m) => (m[0] === '?' ? m : Number(m))), port = +(portArg || 9437), B = base.replace(/\/+$/, '');
  const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
  const udd = fs.mkdtempSync(path.join(os.tmpdir(), 'om-final-'));
  const HEAD = argv.includes('--headful') ? ['--window-size=420,900'] : ['--headless=new'];
  const chrome = spawn(CHROME, [...HEAD, `--remote-debugging-port=${port}`, `--user-data-dir=${udd}`, '--no-first-run', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', 'about:blank'], { stdio: 'ignore' });
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  let ver; for (let i = 0; i < 100 && !ver; i++) { try { ver = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json(); } catch { await sleep(100); } }
  const ws = new WebSocket(ver.webSocketDebuggerUrl); await new Promise((r) => ws.addEventListener('open', r));
  let id = 0, throttled = CPU > 1 ? null : true; const pend = new Map(), errs = [], workers = [];
  const send = (method, params = {}, sessionId) => new Promise((res, rej) => { const i = ++id; pend.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params, sessionId })); });
  async function workerUp(s, url) {
    if (!/draw-worker/.test(url)) { send('Runtime.runIfWaitingForDebugger', {}, s).catch(() => {}); return; }
    workers.push(s);
    if (CPU > 1) throttled = await send('Emulation.setCPUThrottlingRate', { rate: CPU }, s).then(() => throttled !== false, () => false);
    await send('Runtime.evaluate', { expression: WORKER_PROBE }, s).catch((e) => errs.push('worker probe: ' + e.message));
    send('Runtime.runIfWaitingForDebugger', {}, s).catch(() => {});
  }
  ws.addEventListener('message', (ev) => { const m = JSON.parse(ev.data); if (m.id && pend.has(m.id)) { const p = pend.get(m.id); pend.delete(m.id); m.error ? p.rej(new Error(JSON.stringify(m.error))) : p.res(m.result); }
    else if (m.method === 'Target.attachedToTarget' && m.params.targetInfo.type === 'worker') workerUp(m.params.sessionId, m.params.targetInfo.url);
    else if (m.method === 'Runtime.exceptionThrown') errs.push(String(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text).slice(0, 300)); });
  const rungs = [];
  try {
    for (const md of mds) {
      const { targetId } = await send('Target.createTarget', { url: 'about:blank' }), { sessionId: S } = await send('Target.attachToTarget', { targetId, flatten: true });
      const ev = async (e, s = S) => (await send('Runtime.evaluate', { expression: e, returnByValue: true }, s)).result.value;
      await send('Runtime.enable', {}, S); await send('Page.enable', {}, S); await send('Performance.enable', {}, S);
      const met = async () => Object.fromEntries((await send('Performance.getMetrics', {}, S)).metrics.map((x) => [x.name, x.value]));
      await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true }, S);
      if (CPU > 1) await send('Emulation.setCPUThrottlingRate', { rate: CPU }, S);
      await send('Target.setAutoAttach', { autoAttach: true, waitForDebuggerOnStart: true, flatten: true }, S);
      await send('Page.addScriptToEvaluateOnNewDocument', { source: PAGE_PROBE }, S);
      const q0 = (typeof md === 'string' ? md : !md ? '' : md >= 13 ? `?md=${md}&mc=1.9&mt=1.4` : `?md=${md}`), q = WN ? `${q0 ? q0 + '&' : '?'}dw=${WN}` : q0, url = `${B}/${q}`;
      const go = HN == null ? url : url + (url.includes('?') ? '&' : '?') + 'dh=' + HN;
      await send('Page.navigate', { url: go }, S);
      const idle = `(function(){var s=document.getElementById('stage');return document.readyState==='complete'&&s&&s.getAttribute('aria-busy')==='false';})()`;
      const t0 = Date.now(); while (Date.now() - t0 < 120000 && !(await ev(idle))) await sleep(100);
      await sleep(2500);
      // the browser's own frame clock on this page, idle: headless Chrome on a Mac gives rAF every 66–100 ms even on a blank
      // canvas (headful: 8–17), and the final picture then waits for that frame, not for the page
      const rafMs = await send('Runtime.evaluate', { expression: RAF, awaitPromise: true, returnByValue: true }, S).then((r) => r.result.value);
      const clicks = [], mine = workers.splice(0);
      const sels = md && typeof md !== 'string' ? PICKS[md] || [] : ['key:ArrowLeft', 'key:ArrowRight', 'key:ArrowLeft', 'key:ArrowRight', 'key:ArrowLeft', 'key:ArrowRight'];
      for (const sel of sels) {
        const one = /^(open|key):/.test(sel), qs = one ? sel.replace(/^\w+:/, '') : sel;
        const n = one ? 1 : await ev(`document.querySelectorAll(${JSON.stringify(qs)}).length`);
        for (let i = 0; i < n; i++) {
          await ev('window.__fs.send.splice(0);window.__fs.bands.splice(0);window.__fs.loaf.splice(0)');
          for (const w of mine) await ev('self.__fw.recv.splice(0);self.__fw.slices.splice(0)', w).catch(() => {});
          const tc = sel.startsWith('key:')
            ? await ev(`(function(){var c=document.getElementById('mandel');c.focus();var t=performance.timeOrigin+performance.now();c.dispatchEvent(new KeyboardEvent('keydown',{key:${JSON.stringify(qs)},bubbles:true,cancelable:true}));return t;})()`)
            : await ev(`(function(){var b=document.querySelectorAll(${JSON.stringify(qs)})[${i}];if(!b||b.disabled||b.offsetParent===null)return -1;var t=performance.timeOrigin+performance.now();b.click();return t;})()`);
          if (tc < 0) continue;
          const m0 = await met(), t1 = Date.now(); await sleep(150);
          while (Date.now() - t1 < 60000 && !(await ev(idle))) await sleep(50);
          await sleep(400);
          const m1 = await met(), page = await ev('window.__fs'), wk = [];
          // the page's main thread over the click (and the 400 ms after it went idle): its tasks, its script, style + layout
          const main = { taskMs: 1000 * (m1.TaskDuration - m0.TaskDuration), scriptMs: 1000 * (m1.ScriptDuration - m0.ScriptDuration), layoutMs: 1000 * (m1.LayoutDuration + m1.RecalcStyleDuration - m0.LayoutDuration - m0.RecalcStyleDuration) };
          for (const w of mine) wk.push((await ev('self.__fw', w).catch(() => null)) || { recv: [], slices: [] });
          // the page numbers its workers in the order it made them, and CDP attaches them in the same order
          const raw = RAW ? { bands: page.bands.map((b) => ({ w: b.w, id: b.id, pass: b.pass, y: b.y, h: b.h, post: r1(b.post - tc) })), slices: wk.map((w) => w.slices.map((x) => [r1(x[0] - tc), r1(x[1] - tc)])) } : undefined;
          clicks.push({ sel: qs, i, main, raw, fs: finalSplit(tc, page, wk), loaf: page.loaf.filter((l) => l.t + l.ms >= tc).map((l) => ({ ...l, t: l.t - tc, render: l.render && l.render - tc, style: l.style && l.style - tc })) });
        }
      }
      rungs.push({ md, url: go, cpu: CPU, workers: mine.length, rafMs, clicks });
      console.log(line(md, summarize([rungs[rungs.length - 1]]).all) + `; idle rAF every ${rafMs} ms${rafMs > 20 ? ' (the browser\'s frame clock is slow: put waits on it; try --headful)' : ''}`);
      await send('Target.closeTarget', { targetId });
    }
    if (CPU > 1 && !throttled) console.log(`workers not throttled (CDP throttles pages only): the page ran at ${CPU}x, the workers at 1x`);
    fs.writeFileSync(out, JSON.stringify({ base, cpu: CPU, headful: HEAD[0] !== '--headless=new', workersThrottled: !!throttled, errors: errs, rungs, summary: summarize(rungs) }, null, 1));
    if (errs.length) console.log('errors:', errs);
  } finally { ws.close(); chrome.kill(); await sleep(300); fs.rmSync(udd, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); }
}
