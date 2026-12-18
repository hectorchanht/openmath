#!/usr/bin/env node
// Step 82: how many frames the explorer's picture takes, the page's own mandel.js run in Node on a stub canvas (390 × 406 px,
// 2x: 780 × 812 pixels), every rAF run in turn, the clock sped up `slow` times (4: a CPU four times slower, so a frame's
// budget holds the rows it holds at --cpu=4). Prints the frame the coarse pass finished in (first picture), the frames to the
// final picture, and each frame's ms of drawing (median, p99, longest). Two pages' loops compared this way see the same
// pixels and the same host, so a loop that draws less a frame shows as more frames, not as noise in a browser's wall clock.
//   node scripts/frames-model.cjs <mandel.js> [<search, e.g. ?md=22&mc=1.9&mt=1.4>] [slow = 4]
const fs = require('fs'), vm = require('vm');
if (!process.argv[2]) { console.error('usage: node scripts/frames-model.cjs <mandel.js> [search] [slow]'); process.exit(2); }
const [file, search, slow] = [process.argv[2], process.argv[3] || '', +(process.argv[4] || 4)];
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
c.window = c; c.self = c; vm.createContext(c); vm.runInContext(src, c);
c.OpenMathMandel.mount({ canvas: el(), over: el(), stage: el(), onLadder() {}, onView() {} });
while (frames.length && n < 200000) { const f = frames.shift(); const t = P.now(); f(); perFrame.push((P.now() - t) * slow); n++; }
const s = [...perFrame].sort((a, b) => a - b);
console.log(JSON.stringify({ first: stageReady, final: n, maxMs: +s[s.length - 1].toFixed(2), p99: +s[Math.floor(s.length * 0.99)].toFixed(2), median: +s[Math.floor(s.length / 2)].toFixed(2) }));
