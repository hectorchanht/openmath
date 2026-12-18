// OpenMath — the explorer's drawing worker (step 83), so a pick's frame on the page holds no escape loop. The page (mandel.js
// render) posts one message a picture and puts the bands this posts back, in order; the canvas, its preview on move, the
// `shot` copy and the overlay stay on the page.
//   { id, p }  → bands { id, pass, y, h, buf } (mandel.js drawSlices: the coarse pass, then full resolution; buf transferred)
//   { id }     → stop: the picture being drawn is dropped (a newer id does the same)
// It posts { ready: 1 } once mandel.js has loaded; until then, or if it fails, the page draws on its own thread.
importScripts('/mandel.js');
var M = self.OpenMathMandel, next = null, ticking = false, SLICE = 12;  // ms of drawing between two looks at the inbox
var tick = new MessageChannel();  // yields to the inbox between slices with no timer clamp; one tick in flight at most
function more() { if (!ticking) { ticking = true; tick.port2.postMessage(0); } }
tick.port1.onmessage = function () { ticking = false; if (next && next()) more(); else next = null; };
self.onmessage = function (e) {
  var d = e.data, id = d.id;
  if (!d.p) { next = null; return; }  // a stop: the picture being drawn is dropped
  var run = M.drawSlices(d.p, function (b) { b.id = id; self.postMessage(b, [b.buf.buffer]); }, function () { return performance.now(); }, SLICE);
  next = run;  // the newer picture takes the loop's place: the older one draws no further slice
  more();
};
self.postMessage({ ready: 1 });
