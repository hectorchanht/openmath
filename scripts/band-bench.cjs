#!/usr/bin/env node
// Step 87: the ms of one sharp pass (780 × 812 pixels, block 1) of the explorer's picture drawn by the page's own drawBand in
// Node, for a view (a search): the page is mounted on a stub canvas (390 × 406 px, 2x), the picture it posts to its drawing
// worker is caught, then drawBand(p, 1, 0, ch) runs `reps` times (median and min printed). Two mandel.js files compared this
// way draw the same pixels on the same host, so the gap is the escape loop's own speed. With --js the page's wasm loop is
// switched off (M.wasmEscape(false)) so the same file reads both loops; with --js-colour (step 88) the palette module is
// (M.wasmPaint(false)), so colour() runs per pixel as in step 87.
//   node scripts/band-bench.cjs <mandel.js> [search] [reps = 7] [--js] [--js-colour]
const fs = require('fs'), vm = require('vm');
const JS = process.argv.includes('--js'), JSC = process.argv.includes('--js-colour'), args = process.argv.slice(2).filter((a) => a !== '--js' && a !== '--js-colour');
if (!args[0] && require.main === module) { console.error('usage: node scripts/band-bench.cjs <mandel.js> [search] [reps] [--js] [--js-colour]'); process.exit(2); }
const [file, search, reps] = [args[0], args[1] || '', +(args[2] || 7)];
const ctx2d = () => new Proxy({}, { get: (t, k) => { if (k in t) return t[k];
  if (k === 'createImageData') return (w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) });
  if (k === 'getImageData') return (a, b, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) });
  if (k === 'measureText') return () => ({ width: 10 });
  if (/^create.*Gradient$/.test(k)) return () => ({ addColorStop() {} });
  return () => {}; }, set: (t, k, v) => { t[k] = v; return true; } });
const el = () => ({ width: 300, height: 150, style: {}, dataset: {}, getContext: () => ctx2d(), getBoundingClientRect: () => ({ width: 390, height: 406, left: 0, top: 0 }),
  setAttribute() {}, removeAttribute() {}, addEventListener() {}, removeEventListener() {}, classList: { add() {}, remove() {}, toggle() {}, contains: () => false } });
// Step 91: picture(file, search) — the page mounted on the stub, the picture it posts to its drawing worker, and mandel.js
// required in Node's own context (R) to draw it; scripts/row-split.cjs reads rows with it.
function picture(file, search) {
let P = null;
const c = { setTimeout: () => 0, clearTimeout() {}, requestAnimationFrame: () => 0, cancelAnimationFrame() {},
  location: { search, pathname: '/' }, history: { replaceState() {}, pushState() {} }, document: { createElement: () => el(), hidden: false, addEventListener() {} },
  performance: { now: () => Date.now() }, devicePixelRatio: 2, addEventListener() {}, removeEventListener() {}, structuredClone,
  ImageData: function (d, w, h) { this.data = d; this.width = w; this.height = h; } };
c.Worker = function (url) {
  let h = null;
  Object.defineProperty(this, 'onmessage', { get: () => h, set: (f) => { h = f; if (/draw-worker/.test(url)) f({ data: { ready: 1 } }); } });
  this.addEventListener = () => {};
  this.postMessage = (m) => { if (/draw-worker/.test(url) && m.p && !P) P = m.p; };
};
c.window = c; c.self = c; vm.createContext(c); vm.runInContext(fs.readFileSync(file, 'utf8'), c);
const M = c.OpenMathMandel;
M.mount({ canvas: el(), over: el(), stage: el(), onLadder() {}, onView() {}, drawWorkers: 1 });
if (!P) throw new Error('no picture posted to the draw worker');
// Timed on mandel.js required in Node's own context: a vm context reads globals (Math) through its sandbox, ~10x slower.
return { R: require(require('path').resolve(file)), p: JSON.parse(JSON.stringify(P)) };
}
module.exports = { picture };
if (require.main === module) {
const { R, p } = picture(file, search);
if (JS && R.wasmEscape) R.wasmEscape(false);
if (JSC && R.wasmPaint) R.wasmPaint(false);
const { performance: perf } = require('perf_hooks'), ms = [];
for (let r = 0; r < reps; r++) { const t = perf.now(); R.drawBand(p, 1, 0, p.ch); ms.push(perf.now() - t); }
ms.sort((a, b) => a - b);
console.log(JSON.stringify({ search, cw: p.cw, ch: p.ch, maxIter: p.maxIter, wasm: !!(R.wasmEscape && R.wasmEscape()), paint: !!(R.wasmEscape && R.wasmEscape() && R.wasmPaint && R.wasmPaint()), median: +ms[ms.length >> 1].toFixed(1), min: +ms[0].toFixed(1) }));
}
