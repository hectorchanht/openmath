// OpenMath — the ladder's Web Worker (rung 39 opened it; step 44 moved rungs 28–38 in, step 45 rungs 20–27, step 46 rungs 13–19, step 47 rungs 10 and 12's rays, step 48 rungs 8, 9 and 11's), so no rung holds the page's
// main thread. Rung 39 (both rulers' limit) works out the whole chain behind rung 36 and traces rung 32's Julia rays 8,
// 16, 32 and 64 points a level, solved through: up to ~25 s for one copy × fork. Rungs 28–38 are that chain cut short
// (wiggleFine … wiggleLimit): up to ~12 s. The page asks (mandel.js bothAsk / chainAsk) and this posts back, in the order
// asked, numbers and rays only:
//   { c, f }      → { c, f, B: bothSlim(wiggleBoth) } (step 72: its rays flat Float64Arrays, their buffers transferred)
//   { md, c, f }  → { md, c, f, S: chainSlim } after chainWork(md) (md 20–27: the chain entries up to rung md for that copy × fork;
//                   steps 68–69, md 28–38: the view's projection of rung md's own entry alone, VIEW_KEEP; packed into two
//                   transferred buffers; mandel.js chainPut unpacks it)
//   { md: 24, by: 39, c, f } → the same, step 71: the narrower projection rung 39's view reads of rung 24's entry (VIEW_KEEP.reach39)
//   { near, c, t } → { near, c, t, N: nearSlim } after nearWork(near) (step 46, rungs 13–19: the entries that rung's panel
//                   reads for that copy × angle or fork, packed the same way; mandel.js nearPut unpacks it)
//   { wake, m }    → { wake, m, W: wakeSlim } after wakeWork(wake) (step 47, rungs 10 and 12: bulbWake / pairing for that
//                   bulb or angle, its two traced rays and outline, packed the same way; mandel.js wakePut unpacks it;
//                   step 48, rungs 8, 9 and 11: juliaBulb's pieces at each pinch, bulbRays' Julia rays, landing's ray)
importScripts('/mandel.js');
self.onmessage = function (e) {
  var M = self.OpenMathMandel, d = e.data, c = d.c, f = d.f;
  if (d.wake !== undefined) { M.wakeWork(d.wake, d.m); var W = M.wakeSlim(d.wake, d.m); self.postMessage({ wake: d.wake, m: d.m, W: W }, M.chainTransfer(W)); }
  else if (d.near !== undefined) { M.nearWork(d.near, c, d.t); var N = M.nearSlim(d.near, c, d.t); self.postMessage({ near: d.near, c: c, t: d.t, N: N }, M.chainTransfer(N)); }
  else if (d.md !== undefined) { M.chainWork(d.md, c, f); var S = M.chainSlim(c, f, d.md, d.by); self.postMessage({ md: d.md, c: c, f: f, S: S }, M.chainTransfer(S)); }
  else { var B = M.bothSlim(M.wiggleBoth(c, f)); self.postMessage({ c: c, f: f, B: B }, M.bothTransfer(B)); }
};
