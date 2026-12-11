// OpenMath — the ladder's Web Worker (rung 39 opened it; step 44 moved rungs 28–38 in, step 45 rungs 20–27), so no rung holds the page's
// main thread. Rung 39 (both rulers' limit) works out the whole chain behind rung 36 and traces rung 32's Julia rays 8,
// 16, 32 and 64 points a level, solved through: up to ~25 s for one copy × fork. Rungs 28–38 are that chain cut short
// (wiggleFine … wiggleLimit): up to ~12 s. The page asks (mandel.js bothAsk / chainAsk) and this posts back, in the order
// asked, numbers and rays only:
//   { c, f }      → { c, f, B: bothSlim(wiggleBoth) }
//   { md, c, f }  → { md, c, f, S: chainSlim } after chainWork(md) (md 20–38: every chain entry for that copy × fork,
//                   packed into two transferred buffers; mandel.js chainPut unpacks it)
importScripts('/mandel.js');
self.onmessage = function (e) {
  var M = self.OpenMathMandel, d = e.data, c = d.c, f = d.f;
  if (d.md !== undefined) { M.chainWork(d.md, c, f); var S = M.chainSlim(c, f); self.postMessage({ md: d.md, c: c, f: f, S: S }, M.chainTransfer(S)); }
  else self.postMessage({ c: c, f: f, B: M.bothSlim(M.wiggleBoth(c, f)) });
};
