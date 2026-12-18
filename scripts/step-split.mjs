#!/usr/bin/env node
// Step 82: what the explorer's own frame (mandel.js render's `step`, one requestAnimationFrame each) spends its time on
// after a pick. A probe on the page wraps each `step` frame and, inside it, the canvas calls it makes: per frame the block
// (8 = the coarse pass, 1 = full resolution), the rows it drew, its ms, the ms in putImageData / fillRect / drawImage and the
// rest (the pixels' escape loop: pixelColour per pixel). Per click: the frames after it, the first picture (coarse pass done)
// and the final one (ms after the click), and the frame's budget overshoot (ms past the 12 ms the loop allows itself).
//   node scripts/step-split.mjs <base> <out.json> <md,md,…> [port] [--cpu=4] [--headful]
//     step 89: --headful runs a real Chrome window; headless Chrome on a Mac gives rAF every 66–100 ms, so its final picture waits on that
//     md 0 = the plain explorer (no rung open): the arrow keys pan it, each a new picture
//   node scripts/step-split.mjs --summarize <out.json> …
// The clicks are pick mode's (scripts/ladder-longtasks.mjs PICKS, read from its source so there is one list).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

export const median = (a) => { const s = [...a].sort((x, y) => x - y), n = s.length; return n ? (n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2) : null; };
const r2 = (x) => (x == null ? null : +x.toFixed(2));

// The page's probe: every rAF whose callback is named `step` is timed, with the canvas calls inside it.
// Step 83: with the picture drawn in draw-worker.js the frame only puts the worker's bands; the probe hears each band first
// (its listener is added before the page's onmessage) and files its pass by its buffer, so a band put is block 8 or 1.
export const PROBE = `window.__sf=[];(function(){var R=window.requestAnimationFrame.bind(window),P=CanvasRenderingContext2D.prototype,cur=null;`
  + `var BP=typeof WeakMap==='function'?new WeakMap():null,Wk=window.Worker;if(Wk&&BP){window.Worker=function(u,o){var w=new Wk(u,o);`
  + `w.addEventListener('message',function(e){var d=e.data;if(d&&d.buf&&d.buf.buffer)BP.set(d.buf.buffer,d.pass);if(d&&d.bm)BP.set(d.bm,d.pass);});return w;};window.Worker.prototype=Wk.prototype;}`
  + `['putImageData','fillRect','drawImage'].forEach(function(m){var f=P[m];P[m]=function(){if(!cur)return f.apply(this,arguments);var a=arguments,t=performance.now(),r=f.apply(this,a);cur[m]+=performance.now()-t;cur[m+'N']++;`
  + `if(m==='putImageData'){var bp=BP&&a[0]&&a[0].data&&a[0].data.buffer?BP.get(a[0].data.buffer):undefined;cur.block=bp===0?8:1;cur.end=Math.max(cur.end,a[2]+(a.length>=7?a[6]:a[0].height));}`
  + `if(m==='drawImage'&&BP&&a[0]&&BP.has(a[0])){cur.bandDraw+=performance.now()-t;cur.block=BP.get(a[0])===0?8:1;cur.end=Math.max(cur.end,a.length>=9?a[6]+a[8]:a[2]+a[0].height);}`
  + `if(m==='fillRect'&&a[2]===a[3]&&a[2]>1){cur.block=a[2];cur.end=Math.max(cur.end,a[1]+a[3]);}return r;};});`
  + `window.requestAnimationFrame=function(cb){if(cb.name!=='step')return R(cb);return R(function(ts){var t0=performance.now();`
  + `cur={t:t0,block:0,end:0,putImageData:0,putImageDataN:0,fillRect:0,fillRectN:0,drawImage:0,drawImageN:0,bandDraw:0,cw:0};`
  + `try{cb(ts);}finally{var c=document.getElementById('mandel');cur.cw=c?c.width:0;cur.ch=c?c.height:0;cur.ms=performance.now()-t0;window.__sf.push(cur);cur=null;}});};})();`;

// A run of step frames (in order) → each with its rows: a frame's end row against the last frame's in the same pass
// (a new pass or a new picture starts again from row 0).
export function withRows(fr) {
  let prev = null;
  return fr.map((f) => {
    const fresh = !prev || f.block !== prev.block || f.end <= prev.end || f.t - (prev.t + prev.ms) > 200;
    const rows = Math.round((fresh ? f.end : f.end - prev.end) / (f.block || 1));
    prev = f;
    return { ...f, rows, loop: f.ms - f.putImageData - f.fillRect - f.drawImage };  // drawImage holds bandDraw (step 85)
  });
}

// One click's frames (t relative to the click) → its summary.
export function clickSplit(fr, tc) {
  const F = withRows(fr.filter((f) => f.t >= tc));
  const coarse = F.filter((f) => f.block > 1), fine = F.filter((f) => f.block === 1);
  const lastCoarse = coarse[coarse.length - 1], last = F[F.length - 1];
  const put = (f) => f.putImageData + (f.bandDraw || 0);  // step 85: a worker band drawn as an ImageBitmap is a put too
  const perRow = (a) => median(a.filter((f) => f.rows > 0).map((f) => f.loop / f.rows));
  return {
    frames: F.length, first: F[0] ? { block: F[0].block, rows: F[0].rows, ms: r2(F[0].ms), loop: r2(F[0].loop), put: r2(F[0].putImageData), fill: r2(F[0].fillRect) } : null,
    firstPictureMs: lastCoarse ? r2(lastCoarse.t + lastCoarse.ms - tc) : null, finalMs: last ? r2(last.t + last.ms - tc) : null,
    maxMs: r2(Math.max(0, ...F.map((f) => f.ms))), over16: F.filter((f) => f.ms > 16.7).length,
    coarseRows: median(coarse.map((f) => f.rows)), fineRows: median(fine.map((f) => f.rows)),
    coarseRowMs: r2(perRow(coarse)), fineRowMs: r2(perRow(fine)),
    putMs: r2(median(fine.map(put))), putMaxMs: r2(Math.max(0, ...F.map(put))), fillMs: r2(median(coarse.map((f) => f.fillRect))),
    overshootMs: r2(median(F.slice(0, -1).map((f) => f.ms - 12))),  // the frames that ran out of budget (not the pass's last)
    cw: F[0] ? F[0].cw : null, ch: F[0] ? F[0].ch : null,
    // the frames past the budget (over 12.5 ms): where their time went
    over: F.filter((f) => f.ms > 12.5).slice(0, 8).map((f) => ({ block: f.block, rows: f.rows, ms: r2(f.ms), loop: r2(f.loop), put: r2(f.putImageData), fill: r2(f.fillRect), draw: r2(f.drawImage), n: [f.putImageDataN, f.fillRectN, f.drawImageN] })),
  };
}

// The clicks of a run → per md and over all: medians of each click's summary.
export function summarize(res) {
  const pick = (cs) => {
    const S = cs.map((c) => c.split).filter((s) => s && s.frames);
    const m = (k) => r2(median(S.map((s) => s[k]).filter((x) => x != null)));
    return { clicks: S.length, firstMs: r2(median(S.map((s) => s.first.ms))), firstRows: m('fineRows') == null ? null : median(S.map((s) => s.first.rows)), firstLoop: r2(median(S.map((s) => s.first.loop))),
      maxMs: r2(Math.max(0, ...S.map((s) => s.maxMs))), over16: S.reduce((a, s) => a + s.over16, 0), frames: m('frames'),
      firstPictureMs: m('firstPictureMs'), finalMs: m('finalMs'), coarseRows: m('coarseRows'), fineRows: m('fineRows'),
      coarseRowMs: m('coarseRowMs'), fineRowMs: m('fineRowMs'), putMs: m('putMs'), putMaxMs: r2(Math.max(0, ...S.map((s) => s.putMaxMs || 0))), fillMs: m('fillMs'), overshootMs: m('overshootMs') };
  };
  const by = {};
  for (const r of res) by[r.md] = pick(r.clicks);
  return { by, all: pick(res.flatMap((r) => r.clicks)) };
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1]);
if (isMain && process.argv[2] === '--summarize') {
  for (const f of process.argv.slice(3)) { console.log(f); console.log(JSON.stringify(summarize(JSON.parse(fs.readFileSync(f, 'utf8')).rungs), null, 1)); }
} else if (isMain) {
  const argv = process.argv.slice(2), cpuArg = argv.find((a) => /^--cpu=/.test(a)), CPU = cpuArg ? +cpuArg.slice(6) : 1;
  const [base, out, mdList, portArg] = argv.filter((a) => !a.startsWith('--'));
  if (!base || !out || !mdList || !(CPU >= 1)) { console.error('usage: node scripts/step-split.mjs <base> <out.json> <md,md,…> [port] [--cpu=4]  |  --summarize <out.json> …'); process.exit(2); }
  const lsrc = fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), 'ladder-longtasks.mjs'), 'utf8');
  const PICKS = vm.runInNewContext(lsrc.slice(lsrc.indexOf('const PICKS = {'), lsrc.indexOf('const results = {};')) + '; PICKS', {});
  const mds = mdList.split(',').map(Number), port = +(portArg || 9433), B = base.replace(/\/+$/, '');
  const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
  const udd = fs.mkdtempSync(path.join(os.tmpdir(), 'om-split-'));
  const chrome = spawn(CHROME, [...(argv.includes('--headful') ? ['--window-size=420,900'] : ['--headless=new']), `--remote-debugging-port=${port}`, `--user-data-dir=${udd}`, '--no-first-run', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', 'about:blank'], { stdio: 'ignore' });
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  let ver; for (let i = 0; i < 100 && !ver; i++) { try { ver = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json(); } catch { await sleep(100); } }
  const ws = new WebSocket(ver.webSocketDebuggerUrl); await new Promise((r) => ws.addEventListener('open', r));
  let id = 0; const pend = new Map(), errs = [];
  ws.addEventListener('message', (ev) => { const m = JSON.parse(ev.data); if (m.id && pend.has(m.id)) { const p = pend.get(m.id); pend.delete(m.id); m.error ? p.rej(new Error(JSON.stringify(m.error))) : p.res(m.result); } else if (m.method === 'Target.attachedToTarget' && m.params.targetInfo.type === 'worker') workerUp(m.params.sessionId); else if (m.method === 'Runtime.exceptionThrown') errs.push(String(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text).slice(0, 300)); });
  const send = (method, params = {}, sessionId) => new Promise((res, rej) => { const i = ++id; pend.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params, sessionId })); });
  // Step 83: the page's workers (draw-worker.js, both-worker.js) run at the same CPU rate as the page, or a picture drawn in
  // a worker would read faster than a slow phone draws it. Each is attached (flatten) and throttled as it starts.
  const workers = [];
  function workerUp(ws2) { workers.push(ws2); const go = () => send('Runtime.runIfWaitingForDebugger', {}, ws2).catch(() => {});
    if (CPU > 1) send('Emulation.setCPUThrottlingRate', { rate: CPU }, ws2).then(go, (e) => { console.error('worker not throttled: ' + e.message); go(); }); else go(); }
  const rungs = [];
  try {
    for (const md of mds) {
      const { targetId } = await send('Target.createTarget', { url: 'about:blank' }), { sessionId: S } = await send('Target.attachToTarget', { targetId, flatten: true });
      const ev = async (e) => (await send('Runtime.evaluate', { expression: e, returnByValue: true }, S)).result.value;
      await send('Runtime.enable', {}, S); await send('Page.enable', {}, S);
      await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true }, S);
      if (CPU > 1) await send('Emulation.setCPUThrottlingRate', { rate: CPU }, S);
      await send('Target.setAutoAttach', { autoAttach: true, waitForDebuggerOnStart: true, flatten: true }, S);
      await send('Page.addScriptToEvaluateOnNewDocument', { source: PROBE }, S);
      const url = !md ? `${B}/` : md >= 13 ? `${B}/?md=${md}&mc=1.9&mt=1.4` : `${B}/?md=${md}`;
      await send('Page.navigate', { url }, S);
      const idle = `(function(){var s=document.getElementById('stage');return document.readyState==='complete'&&s&&s.getAttribute('aria-busy')==='false';})()`;
      const t0 = Date.now(); while (Date.now() - t0 < 120000 && !(await ev(idle))) await sleep(100);
      await sleep(2500);
      const clicks = [];
      const sels = md ? PICKS[md] || [] : ['key:ArrowLeft', 'key:ArrowRight', 'key:ArrowLeft', 'key:ArrowRight', 'key:ArrowLeft', 'key:ArrowRight'];
      for (const sel of sels) {
        const one = /^(open|key):/.test(sel), q = one ? sel.replace(/^\w+:/, '') : sel;
        const n = one ? 1 : await ev(`document.querySelectorAll(${JSON.stringify(q)}).length`);
        for (let i = 0; i < n; i++) {
          const tc = sel.startsWith('key:')
            ? await ev(`(function(){var c=document.getElementById('mandel');c.focus();var t=performance.now();c.dispatchEvent(new KeyboardEvent('keydown',{key:${JSON.stringify(q)},bubbles:true,cancelable:true}));return t;})()`)
            : await ev(`(function(){var b=document.querySelectorAll(${JSON.stringify(q)})[${i}];if(!b||b.disabled||b.offsetParent===null)return -1;var t=performance.now();b.click();return t;})()`);
          if (tc < 0) continue;
          const t1 = Date.now(); await sleep(150);
          while (Date.now() - t1 < 60000 && !(await ev(idle))) await sleep(50);
          await sleep(400);
          const fr = await ev('window.__sf.splice(0)');
          clicks.push({ sel: q, i, split: clickSplit(fr, tc) });
        }
      }
      rungs.push({ md, url, cpu: CPU, workers: workers.splice(0).length, clicks });
      const s = summarize([rungs[rungs.length - 1]]).all;
      console.log(`md ${md}: ${s.clicks} clicks, first frame ${s.firstMs} ms (${s.firstRows} rows, loop ${s.firstLoop}), max ${s.maxMs}, over 16.7 ${s.over16}, rows/frame coarse ${s.coarseRows} fine ${s.fineRows}, ms/row coarse ${s.coarseRowMs} fine ${s.fineRowMs}, put ${s.putMs} (longest ${s.putMaxMs}) fill ${s.fillMs}, first picture ${s.firstPictureMs} final ${s.finalMs} ms`);
      await send('Target.closeTarget', { targetId });
    }
    fs.writeFileSync(out, JSON.stringify({ base, cpu: CPU, errors: errs, rungs, summary: summarize(rungs) }, null, 1));
    if (errs.length) console.log('errors:', errs);
  } finally { ws.close(); chrome.kill(); await sleep(300); fs.rmSync(udd, { recursive: true, force: true }); }
}
