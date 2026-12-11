// OpenMath — rung 39's Web Worker. Rung 39 (both rulers' limit) works out the whole chain behind rung 36 (rungs 24–38)
// and traces rung 32's Julia rays 8, 16, 32 and 64 points a level, solved through: up to ~25 s for one copy × fork, too
// long for the page's main thread. The page asks with { c, f } (mandel.js bothAsk); this posts back bothSlim(wiggleBoth),
// numbers and rays only, in the order asked.
importScripts('/mandel.js');
self.onmessage = function (e) {
  var M = self.OpenMathMandel, c = e.data.c, f = e.data.f;
  self.postMessage({ c: c, f: f, B: M.bothSlim(M.wiggleBoth(c, f)) });
};
