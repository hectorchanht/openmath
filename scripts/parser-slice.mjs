#!/usr/bin/env node
// Step 53's diagnostic: what is inside the page's first frame on a 4× slower CPU? Headless Chrome (CDP), 390 px, a fresh
// browser per run, a trace from navigation to 3 s after it; prints every main-thread task up to the first paint + 1 frame,
// each with its parser chunk (ParseHTML start/end line), scripts, style, layout, paint, and with --profile the top
// self-time JS / native frames from V8's sampling profiler inside each task over 8 ms.
//   node scripts/parser-slice.mjs <url> [--cpu=4] [--profile] [--layouts] [--fonts] [--runs] [--why] [--order] [--net=latencyMs,downKbps] [--after=ms] [--port=9341] [--json=out.json] [--trace=raw.json] [--replace=A=>B] [--cats=a,b]
// Step 55: --layouts adds every Layout over 1 ms (dirty / total objects, root), the largest after the first screen's and
// after the first paint; --fonts adds the font / shaping work inside every Layout over 5 ms (fallback fonts' first use).
// Step 56: --runs (implies --fonts) adds each shaping call over 0.3 ms inside those layouts and what inside it took the time;
// --why lists what was invalidated in the 200 ms before every Layout over 5 ms after the first paint (node and reason).
// Step 58: --trace=raw.json writes every trace event (the page's and its images' documents) for a look of one's own.
// Step 59: --order counts whether the head's 0 ms timers ran before the first layout, and the font open before / inside it.
// Numbers: use the run WITHOUT --profile (the sampler inflates layout); --profile is diagnostic only. Needs Google Chrome; node ≥ 22.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
const argv = process.argv.slice(2), opt = (k, d) => { const a = argv.find((x) => x.startsWith(`--${k}=`)); return a ? a.slice(k.length + 3) : d; };
const url = argv.find((a) => !a.startsWith('--')), CPU = +opt('cpu', 4), PROFILE = argv.includes('--profile'), FONTS = argv.includes('--fonts') || argv.includes('--runs') || argv.includes('--order'), RUNS = argv.includes('--runs'), WHY = argv.includes('--why'), port = +opt('port', 9341), jsonOut = opt('json', ''), traceOut = opt('trace', '');
if (!url) { console.error('usage: parser-slice.mjs <url> [--cpu=4] [--profile] [--layouts] [--fonts] [--runs] [--why] [--order] [--net=latencyMs,downKbps] [--after=ms] [--port=N] [--json=out.json] [--trace=raw.json] [--replace=A=>B] [--cats=a,b]'); process.exit(2); }
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const udd = fs.mkdtempSync(path.join(os.tmpdir(), 'om-trace-'));
const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${udd}`, '--no-first-run', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let ver;
for (let i = 0; i < 100 && !ver; i++) { try { ver = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json(); } catch { await sleep(100); } }
const ws = new WebSocket(ver.webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener('open', r));
let id = 0; const pend = new Map(), handlers = [];
ws.addEventListener('message', (ev) => { const m = JSON.parse(ev.data); if (m.id && pend.has(m.id)) { const p = pend.get(m.id); pend.delete(m.id); m.error ? p.rej(new Error(JSON.stringify(m.error))) : p.res(m.result); } else handlers.forEach((h) => h(m)); });
const send = (method, params = {}, sessionId) => new Promise((res, rej) => { const i = ++id; pend.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params, sessionId })); });
try {
  const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
  await send('Page.enable', {}, sessionId);
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true }, sessionId);
  if (CPU > 1) await send('Emulation.setCPUThrottlingRate', { rate: CPU }, sessionId);
  // Step 59: --net=latencyMs,downKbps throttles the network (CDP Network.emulateNetworkConditions), so the HTML arrives as it does over a real link.
  const NET = opt('net', ''); if (NET) { const [lat, kbps] = NET.split(',').map(Number); await send('Network.enable', {}, sessionId); await send('Network.emulateNetworkConditions', { offline: false, latency: lat || 0, downloadThroughput: (kbps || 0) * 128, uploadThroughput: (kbps || 0) * 128 }, sessionId); }
  // Step 60: --replace=A=>B (repeatable; A taken literally) rewrites the page's HTML as it is served (CDP Fetch), so one
  // build's variants are traced against each other on the live host, e.g. a font stack with a family left out.
  const REPL = argv.filter((a) => a.startsWith('--replace=')).map((a) => a.slice(10).split('=>'));
  if (REPL.length) {
    await send('Fetch.enable', { patterns: [{ resourceType: 'Document', requestStage: 'Response' }] }, sessionId);
    handlers.push(async (m) => { if (m.method !== 'Fetch.requestPaused' || m.sessionId !== sessionId) return;
      const p = m.params, b = await send('Fetch.getResponseBody', { requestId: p.requestId }, sessionId);
      let html = b.base64Encoded ? Buffer.from(b.body, 'base64').toString('utf8') : b.body, hits = 0;
      for (const [a, c] of REPL) { const n = html.split(a).length - 1; hits += n; html = html.split(a).join(c ?? ''); }
      if (!hits) console.error('--replace: no match in ' + p.request.url);
      await send('Fetch.fulfillRequest', { requestId: p.requestId, responseCode: p.responseStatusCode || 200, responseHeaders: (p.responseHeaders || []).filter((h) => !/^content-(length|encoding)$/i.test(h.name)), body: Buffer.from(html).toString('base64') }, sessionId); });
  }
  const events = []; let done;
  const finished = new Promise((r) => { done = r; });
  handlers.push((m) => { if (m.method === 'Tracing.dataCollected') events.push(...m.params.value); if (m.method === 'Tracing.tracingComplete') done(); });
  const cats = ['devtools.timeline', 'disabled-by-default-devtools.timeline', 'disabled-by-default-devtools.timeline.frame', 'blink.user_timing', 'loading']
    .concat(PROFILE ? ['disabled-by-default-v8.cpu_profiler', 'v8.execute'] : []).concat(FONTS ? ['fonts', 'blink'] : []).concat(WHY ? ['disabled-by-default-devtools.timeline.invalidationTracking'] : []).concat(opt('cats', '').split(',').filter(Boolean));
  await send('Tracing.start', { traceConfig: { includedCategories: cats, recordMode: 'recordAsMuchAsPossible' }, transferMode: 'ReportEvents' });
  await send('Page.navigate', { url }, sessionId);
  await sleep(3000);
  await send('Tracing.end');
  await finished;
  await send('Target.closeTarget', { targetId });
  if (traceOut) fs.writeFileSync(traceOut, JSON.stringify(events));
  // The renderer main thread: the thread that ran ParseHTML.
  const ph = events.find((e) => e.name === 'ParseHTML');
  if (!ph) throw new Error('no ParseHTML in the trace');
  const main = events.filter((e) => e.pid === ph.pid && e.tid === ph.tid);
  const nav = events.find((e) => e.name === 'navigationStart' && e.pid === ph.pid) || main.find((e) => e.name === 'ResourceSendRequest') || ph;
  const t0 = nav.ts, ms = (t) => +((t - t0) / 1000).toFixed(1);
  // Step 55: the page's own first paint (after its parser started), not the empty document's before it.
  const fp = events.filter((e) => (e.name === 'firstPaint' || e.name === 'firstContentfulPaint') && e.ts > ph.ts).sort((a, b) => a.ts - b.ts)[0];
  const tasks = main.filter((e) => e.name === 'RunTask' && e.ph === 'X' && e.dur > 500 && e.ts >= ph.ts - 20000).sort((a, b) => a.ts - b.ts);
  const within = (t, names) => main.filter((e) => e.ph === 'X' && e.ts >= t.ts && e.ts + (e.dur || 0) <= t.ts + t.dur && names.includes(e.name));
  const sum = (L) => +(L.reduce((a, e) => a + (e.dur || 0), 0) / 1000).toFixed(1);
  // Profile samples (ProfileChunk): node id → callFrame, samples with time deltas.
  const nodes = new Map(), parents = new Map(), samples = [];
  // The page's own profile: of the renderer's profiles (workers have theirs), the one whose frames name the page's host.
  const host = new URL(url).host, profs = events.filter((e) => e.name === 'Profile' && e.pid === ph.pid);
  const score = (p) => events.filter((e) => e.name === 'ProfileChunk' && e.id === p.id).reduce((a, e) => a + (e.args?.data?.cpuProfile?.nodes || []).filter((n) => (n.callFrame.url || '').includes(host) && !/worker/.test(n.callFrame.url)).length, 0);
  const prof = profs.map((p) => [score(p), p]).sort((a, b) => b[0] - a[0])[0]?.[1];
  for (const e of events.filter((e) => e.name === 'ProfileChunk' && prof && e.id === prof.id)) {
    const c = e.args?.data?.cpuProfile; if (!c) continue;
    for (const n of c.nodes || []) { nodes.set(n.id, n.callFrame); if (n.parent) parents.set(n.id, n.parent); }
    let t = e.args.data.lastTs ?? null;
    // timeDeltas are relative to the previous sample in the same profile; Profile's startTime anchors the first chunk.
    const deltas = e.args.data.timeDeltas || [];
    samples.push({ ids: c.samples || [], deltas, chunkTs: e.ts });
  }
  const flat = []; if (prof) { let t = prof.args.data.startTime; for (const s of samples) for (let i = 0; i < s.ids.length; i++) { t += s.deltas[i]; flat.push([t, s.ids[i]]); } }
  const end = fp ? fp.ts + +opt("after", 120) * 1000 : t0 + 2000000;
  const rows = [];
  for (const t of tasks.filter((t) => t.ts < end)) {
    const parse = within(t, ['ParseHTML']).map((e) => `${e.args?.beginData?.startLine ?? '?'}–${e.args?.endData?.endLine ?? '?'}`);
    const r = { at: ms(t.ts), dur: +(t.dur / 1000).toFixed(1), parse: parse.join(','), parseMs: sum(within(t, ['ParseHTML'])),
      script: sum(within(t, ['EvaluateScript', 'v8.compile', 'v8.produceCache', 'FunctionCall', 'TimerFire', 'EventDispatch'])),
      style: sum(within(t, ['UpdateLayoutTree', 'RecalculateStyles'])), layout: sum(within(t, ['Layout'])),
      paint: sum(within(t, ['PrePaint', 'Paint', 'Layerize', 'UpdateLayer', 'CompositeLayers', 'Commit'])),
      what: within(t, ['EvaluateScript', 'FunctionCall', 'v8.produceCache', 'v8.compile', 'FireAnimationFrame']).filter((e) => e.dur > 1000).map((e) => `${e.name}${e.args?.data?.url ? ':' + e.args.data.url.split('/').pop().split('?')[0] : ''}${e.args?.data?.functionName ? ' ' + e.args.data.functionName : ''}${e.args?.data?.columnNumber != null ? '@' + e.args.data.lineNumber + ':' + e.args.data.columnNumber : ''} ${(e.dur / 1000).toFixed(1)}`).join(' | ') };
    if (PROFILE && t.dur > 8000) {
      const self = new Map();
      for (const [ts, nid] of flat) if (ts >= t.ts && ts <= t.ts + t.dur) { const f = nodes.get(nid); const k = f ? `${f.functionName || '(anon)'} ${(f.url || '').split('/').pop()}:${f.lineNumber}` : '?'; self.set(k, (self.get(k) || 0) + 1); }
      r.top = [...self.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, n]) => `${n} ${k}`);
      // Inclusive samples per frame (each function counted once per sample however deep it recurs).
      const incl = new Map();
      for (const [ts, nid] of flat) if (ts >= t.ts && ts <= t.ts + t.dur) { const seen = new Set(); for (let n = nid; n; n = parents.get(n)) { const f = nodes.get(n); if (!f || !f.url) continue; const k = `${f.functionName || '(anon)'} ${f.url.split('/').pop().split('?')[0]}:${f.lineNumber}`; if (!seen.has(k)) { seen.add(k); incl.set(k, (incl.get(k) || 0) + 1); } } }
      r.incl = [...incl.entries()].sort((a, b) => b[1] - a[1]).slice(0, 14).map(([k, n]) => `${n} ${k}`);
    }
    rows.push(r);
  }
  // Step 55: --layouts lists every Layout over 1 ms after the parser starts: dirty / total objects and the root's box (x, y, w, h in CSS px).
  if (argv.includes('--layouts')) for (const e of main.filter((e) => e.name === 'Layout' && e.ph === 'X' && e.dur > 1000 && e.ts < end && e.ts > ph.ts)) {
    const b = e.args?.beginData || {}, lr = (e.args?.endData?.layoutRoots || [])[0], q = lr?.quads?.[0] || [];
    console.log(`layout at ${ms(e.ts)} ${(e.dur / 1000).toFixed(1)} ms, dirty ${b.dirtyObjects}/${b.totalObjects}${b.partialLayout ? ' partial' : ''}, root ${q.length ? `${q[0]},${q[1]} ${q[2] - q[0]}×${q[5] - q[1]}` : '?'}${lr ? ' ' + lr.nodeName : ''}`);
  }
  if (argv.includes('--layouts')) {
    // The page's own layouts after its first one (the first screen's; the empty document's 0 × 0 layout not counted): the largest, and the objects in it.
    // Step 57: Chrome 158 sends no layout-root quads; then a layout counts when it is over 1 ms (the empty document's is not).
    const fr = ph.args?.beginData?.frame, pl = main.filter((e) => e.name === 'Layout' && e.ph === 'X' && e.args?.beginData?.frame === fr && e.ts < end && (e.args?.endData?.layoutRoots?.[0]?.quads?.[0] ? e.args.endData.layoutRoots[0].quads[0][2] > 0 : e.dur > 1000)).sort((a, b) => a.ts - b.ts);
    const post = pl.slice(1).sort((a, b) => b.dur - a.dur)[0];
    const pp = fp ? pl.filter((e) => e.ts > fp.ts).sort((a, b) => b.dur - a.dur)[0] : null;
    console.log(`largest layout after the first paint: ${pp ? (pp.dur / 1000).toFixed(1) + ' ms at ' + ms(pp.ts) + ', dirty ' + pp.args?.beginData?.dirtyObjects + '/' + pp.args?.beginData?.totalObjects : 'none'}`);
    console.log(`largest layout after the first: ${post ? (post.dur / 1000).toFixed(1) + ' ms at ' + ms(post.ts) + ', dirty ' + post.args?.beginData?.dirtyObjects + '/' + post.args?.beginData?.totalObjects : 'none'}`);
  }
  // Step 55: --fonts, inside every Layout over 5 ms: the font and shaping work in it (first use of a fallback font, shaping).
  if (FONTS) for (const L of main.filter((e) => e.name === 'Layout' && e.ph === 'X' && e.dur > 5000 && e.ts > ph.ts && e.ts < end)) {
    const agg = new Map();
    for (const e of main) if (e.ts >= L.ts && e.ts <= L.ts + L.dur && /Font|Shape/.test(e.name)) { const a = agg.get(e.name) || [0, 0]; a[0]++; a[1] += e.dur || 0; agg.set(e.name, a); }
    console.log(`fonts in layout at ${ms(L.ts)} (${(L.dur / 1000).toFixed(1)} ms, dirty ${L.args?.beginData?.dirtyObjects}/${L.args?.beginData?.totalObjects}): ` + ([...agg.entries()].sort((a, b) => b[1][1] - a[1][1]).map(([k, a]) => `${k} ×${a[0]} ${(a[1] / 1000).toFixed(1)} ms`).join(', ') || 'none'));
    // Step 56: --runs, every shaping call in it over 0.3 ms: its time and what inside it took the time.
    if (RUNS) for (const e of main) if (e.ts >= L.ts && e.ts <= L.ts + L.dur && /^InlineNode::Shape/.test(e.name) && e.dur > 300) {
      const kids = new Map();
      for (const k of main) if (k !== e && k.ph === 'X' && k.ts >= e.ts && k.ts + (k.dur || 0) <= e.ts + e.dur && (k.dur || 0) > 100) kids.set(k.name, (kids.get(k.name) || 0) + k.dur);
      console.log(`  run ${(e.dur / 1000).toFixed(2)} ms ← ` + [...kids.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k, d]) => `${k} ${(d / 1000).toFixed(2)}`).join(', '));
    }
    if (process.env.FONT_ARGS) for (const e of main) if (e.ts >= L.ts && e.ts <= L.ts + L.dur && /Fallback/.test(e.name)) console.log('  ', e.name, JSON.stringify(e.args));
  }
  // Step 56: --why, what made each Layout over 5 ms after the first paint (step 55 took the one at ~1.2 s for the rung's
  // answer; it is the browser laying out the content-visibility:auto text below the explorer, no script in it).
  if (WHY && fp) for (const L of main.filter((e) => e.name === 'Layout' && e.ph === 'X' && e.dur > 5000 && e.ts > fp.ts && e.ts < end)) {
    const c = new Map();
    for (const e of events) if (/InvalidationTracking/.test(e.name) && e.ts > L.ts - 200000 && e.ts <= L.ts) { const d = e.args?.data || {}; const k = `${e.name.replace('InvalidationTracking', '')} ${d.nodeName || '?'}: ${d.reason || ''}`; c.set(k, (c.get(k) || 0) + 1); }
    console.log(`why layout at ${ms(L.ts)} (${(L.dur / 1000).toFixed(1)} ms): ` + ([...c.entries()].sort((a, b) => b[1] - a[1]).map(([k, n]) => `${n}× ${k}`).join('; ') || 'nothing tracked'));
  }
  // Step 57: --why also names the late layout itself: the first Layout after STATUS (id='status') is added to layout after
  // the first paint (the largest Layout in the 150 ms after that), at any size (the boots' lift or the browser's content read ~1 s after load, whichever comes first).
  if (WHY) {
    // A layout whose every box is dirty is a whole-page first layout (the first screen's), never the late one: skipped.
    const invs = events.filter((e) => e.name === 'LayoutInvalidationTracking' && /id='status'/.test(e.args?.data?.nodeName || '') && /Added to layout/.test(e.args?.data?.reason || '') && fp && e.ts > fp.ts).sort((a, b) => a.ts - b.ts);
    const near = (t) => main.filter((e) => e.name === 'Layout' && e.ph === 'X' && e.ts >= t && e.ts < t + 150000 && e.args?.beginData?.dirtyObjects !== e.args?.beginData?.totalObjects).sort((a, b) => b.dur - a.dur)[0];
    let LL = null; for (const e of invs) if ((LL = near(e.ts))) break;
    console.log(`late layout (STATUS enters): ${LL ? (LL.dur / 1000).toFixed(1) + ' ms at ' + ms(LL.ts) + ', dirty ' + LL.args?.beginData?.dirtyObjects + '/' + LL.args?.beginData?.totalObjects : 'none'}`);
  }
  // Step 59: --order, the question the live site raised: did the head's 0 ms timers (the font opens queued before the body is
  // read) run before the page's first layout (the first Layout with over 10 objects)? Prints how many of them, the font
  // work (FontCache::GetFontPlatformData, outermost only) before that layout and inside it, and the first paint.
  if (argv.includes('--order')) {
    const fr = ph.args?.beginData?.frame;
    const L1 = main.filter((e) => e.name === 'Layout' && e.ph === 'X' && e.ts > ph.ts && (e.args?.beginData?.totalObjects || 0) > 10 && (!fr || e.args?.beginData?.frame === fr)).sort((a, b) => a.ts - b.ts)[0];
    const zero = main.filter((e) => e.name === 'TimerInstall' && e.args?.data?.timeout === 0 && e.args?.data?.frame === fr).sort((a, b) => a.ts - b.ts);
    const es = zero[0] && main.find((e) => e.name === 'EvaluateScript' && e.ph === 'X' && e.ts <= zero[0].ts && e.ts + e.dur >= zero[0].ts);
    const heads = (es ? zero.filter((e) => e.ts >= es.ts && e.ts <= es.ts + es.dur) : []).map((e) => e.args.data.timerId);
    const fired = main.filter((e) => e.name === 'TimerFire' && heads.includes(e.args?.data?.timerId) && L1 && e.ts < L1.ts).length;
    // (heads: the 0 ms timers the first script to set any installed — the head's; FCP: firstContentfulPaint)
    const fcp = events.find((e) => e.name === 'firstContentfulPaint' && e.ts > ph.ts);
    const gf = main.filter((e) => e.name === 'FontCache::GetFontPlatformData' && e.ph === 'X');
    const outer = gf.filter((e) => !gf.some((o) => o !== e && o.ts <= e.ts && o.ts + o.dur >= e.ts + e.dur && o.dur > e.dur));
    const fsum = (a, b) => +(outer.filter((e) => e.ts >= a && e.ts < b).reduce((s, e) => s + e.dur, 0) / 1000).toFixed(1);
    const ht = es && main.find((e) => e.name === 'RunTask' && e.ph === 'X' && e.ts <= es.ts && e.ts + e.dur >= es.ts + es.dur);
    console.log(L1 ? `order: head task ${ht ? (ht.dur / 1000).toFixed(1) : '?'} ms (its script ${es ? (es.dur / 1000).toFixed(1) : '?'}); head timers ${fired}/${heads.length} before the first layout (at ${ms(L1.ts)}, ${(L1.dur / 1000).toFixed(1)} ms, ${L1.args.beginData.totalObjects} objects); font open before it ${fsum(ph.ts, L1.ts)} ms, inside it ${fsum(L1.ts, L1.ts + L1.dur)} ms (${gf.filter((e) => e.ts >= L1.ts && e.ts <= L1.ts + L1.dur).length} look-ups, ${gf.filter((e) => e.ts >= ph.ts && e.ts < L1.ts).length} before); FCP ${fcp ? ms(fcp.ts) : '?'}` : 'order: no first layout found');
  }
  const loafLike = rows.filter((r) => r.dur > 1);
  console.log(`firstPaint at ${fp ? ms(fp.ts) : '?'} ms (cpu ${CPU}×${PROFILE ? ', profiled' : ''})`);
  for (const r of loafLike) console.log(JSON.stringify(r));
  if (jsonOut) fs.writeFileSync(jsonOut, JSON.stringify({ url, cpu: CPU, firstPaint: fp ? ms(fp.ts) : null, rows }, null, 1));
} finally { ws.close(); chrome.kill(); await sleep(300); fs.rmSync(udd, { recursive: true, force: true }); }
