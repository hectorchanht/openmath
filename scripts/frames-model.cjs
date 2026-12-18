#!/usr/bin/env node
// Step 82: how many frames the explorer's picture takes, the page's own mandel.js run in Node on a stub canvas (390 × 406 px,
// 2x: 780 × 812 pixels), every rAF run in turn, the clock sped up `slow` times (4: a CPU four times slower, so a frame's
// budget holds the rows it holds at --cpu=4). Prints the frame the coarse pass finished in (first picture), the frames to the
// final picture, and each frame's ms of drawing (median, p99, longest). Two pages' loops compared this way see the same
// pixels and the same host, so a loop that draws less a frame shows as more frames, not as noise in a browser's wall clock.
//   node scripts/frames-model.cjs <mandel.js> [<search, e.g. ?md=22&mc=1.9&mt=1.4>] [slow = 4] [--worker]
// Step 83, --worker: the page's drawing worker modelled at the same slowed clock (Chrome's CPU throttle does not reach a
// worker, so a browser run reads a worker's picture faster than a slow phone draws it). The worker is ready at once; each
// picture the page posts is drawn by the page's own drawSlices (draw-worker.js's loop) with the clock `slow` times, every band
// stamped with the model time it is done; the model's frames are 16.7 ms apart and each delivers the bands done by then
// before its rAFs run. Frames counted the same way, so first and final compare with the page drawing on its own thread.
const fs = require('fs'), vm = require('vm');
const WK = process.argv.includes('--worker'), args = process.argv.slice(2).filter((a) => a !== '--worker');
if (!args[0]) { console.error('usage: node scripts/frames-model.cjs <mandel.js> [search] [slow] [--worker]'); process.exit(2); }
const [file, search, slow] = [args[0], args[1] || '', +(args[2] || 4)];
const src = fs.readFileSync(file, 'utf8');
const frames = []; let stageReady = -1, n = 0, perFrame = [];
const ctx2d = () => new Proxy({}, { get: (t, k) => { if (k in t) return t[k];
  if (k === 'createImageData') return (w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) });
  if (k === 'getImageData') return (a, b, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) });
  if (k === 'measureText') return () => ({ width: 10 });
  if (/^create.*Gradient$/.test(k)) return () => ({ addColorStop() {} });
  return () => {}; }, set: (t, k, v) => { t[k] = v; return true; } });
const el = () => ({ width: 300, height: 150, style: {}, dataset: {}, getContext: () => ctx2d(), getBoundingClientRect: () => ({ width: 390, height: 406, left: 0, top: 0 }),
  setAttribute() {}, removeAttribute() {}, addEventListener() {}, removeEventListener() {}, classList: { add(c) { if (c === 'ready' && stageReady < 0) stageReady = n; }, remove() {}, toggle() {}, contains: () => false } });
const { performance: P } = require('perf_hooks');
const c = { setTimeout: () => 0, clearTimeout() {}, requestAnimationFrame: (f) => frames.push(f), cancelAnimationFrame() {},
  location: { search, pathname: '/' }, history: { replaceState() {}, pushState() {} }, document: { createElement: () => el(), hidden: false, addEventListener() {} },
  performance: { now: () => P.now() * slow }, devicePixelRatio: 2, addEventListener() {}, removeEventListener() {}, structuredClone, Worker: function () { this.postMessage = () => {}; this.addEventListener = () => {}; } };
let simT = 0, wFree = 0, wH = null; const bands = [], FRAME = 1000 / 60;
if (WK) c.ImageData = function (d, w, h) { this.data = d; this.width = w; this.height = h; };
if (WK) c.Worker = function (url) {
  const w = this; let h = null;
  Object.defineProperty(w, 'onmessage', { get: () => h, set: (f) => { h = f; if (/draw-worker/.test(url)) wH = f; if (/draw-worker/.test(url)) f({ data: { ready: 1 } }); } });
  w.addEventListener = () => {};
  w.postMessage = (m) => {
    if (!/draw-worker/.test(url)) return;
    for (let i = bands.length - 1; i >= 0; i--) if (bands[i].id !== m.id) bands.splice(i, 1);  // a newer id stops the old picture
    if (!m.p) return;
    let t = Math.max(simT, wFree); const run = c.OpenMathMandel.drawSlices(m.p, (b) => { b.id = m.id; bands.push({ id: m.id, t, b }); }, () => P.now() * slow, 12);
    let more = true;
    while (more) { const t0 = P.now(); more = run(); t += (P.now() - t0) * slow; bands[bands.length - 1].t = t; }
    wFree = t;
  };
};
c.window = c; c.self = c; vm.createContext(c); vm.runInContext(src, c);
c.OpenMathMandel.mount({ canvas: el(), over: el(), stage: el(), onLadder() {}, onView() {} });
if (WK) {
  // each model frame: deliver the bands done by its time, then run its rAFs; until every band is delivered and no rAF waits
  while ((frames.length || bands.length) && n < 200000) {
    simT += FRAME;
    while (bands.length && bands[0].t <= simT) wH({ data: bands.shift().b });
    const fs2 = frames.splice(0), t = P.now(); fs2.forEach((f) => f()); perFrame.push((P.now() - t) * slow); n++;
  }
} else
while (frames.length && n < 200000) { const f = frames.shift(); const t = P.now(); f(); perFrame.push((P.now() - t) * slow); n++; }
const s = [...perFrame].sort((a, b) => a - b);
console.log(JSON.stringify({ first: stageReady, final: n, maxMs: +s[s.length - 1].toFixed(2), p99: +s[Math.floor(s.length * 0.99)].toFixed(2), median: +s[Math.floor(s.length / 2)].toFixed(2) }));
