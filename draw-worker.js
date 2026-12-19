// OpenMath — the explorer's drawing worker (step 83), so a pick's frame on the page holds no escape loop. The page (mandel.js
// render) posts one message a picture and puts the bands this posts back, in order; the canvas, its preview on move, the
// `shot` copy and the overlay stay on the page.
//   { id, p }  → bands { id, pass, y, h, buf } (mandel.js drawSlices: the coarse pass, then full resolution; buf transferred)
//   { id }     → stop: the picture being drawn is dropped (a newer id does the same)
// Step 84: { id, p, k, n } → this worker is worker k of n sharing the picture: it draws only the interleaved row bands b with
// b mod n = k (mandel.js drawSlices), and the page puts every worker's bands as they come.
// Step 93: { id, p, k, n, b: [band, …] } → the sharp pass draws only the bands the page hands out (b now, then { id, b } as
// this worker's posts say done), in the order handed; the coarse pass is still b mod n = k. With no band in hand it waits.
// Step 94: { port } → its end of a channel to the band dispatcher (hand-worker.js): bands come from there, not the page. As the
// sharp pass starts a handed band it asks the dispatcher for one more ({ id, m: 1 }), so it holds b's count of bands ahead and
// the page only puts.
// It posts { ready: 1 } once mandel.js has loaded; until then, or if it fails, the page draws on its own thread.
importScripts('/mandel.js');
var M = self.OpenMathMandel, next = null, ticking = false, SLICE = 12, cur = null, hand = [], handed = false, disp = null;  // SLICE: ms of drawing between two looks at the inbox
function take() {  // the next handed band (−1: none in hand); step 94: each band taken asks the dispatcher for the next
  if (!hand.length) return -1;
  if (disp) disp.postMessage({ id: cur, m: 1 });
  return hand.shift();
}
function got(d) { if (d.id === cur && next) { hand.push.apply(hand, d.b); more(); } }
var tick = new MessageChannel();  // yields to the inbox between slices with no timer clamp; one tick in flight at most
function more() { if (!ticking) { ticking = true; tick.port2.postMessage(0); } }
tick.port1.onmessage = function () { ticking = false; if (next && next()) more(); else if (!handed) next = null; };  // handed: it waits for bands
self.onmessage = function (e) {
  var d = e.data, id = d.id;
  if (d.port) { disp = d.port; disp.onmessage = function (ev) { got(ev.data); }; return; }  // step 94: the dispatcher's channel
  if (!d.p && d.b) { got(d); return; }  // step 93: more bands handed out by the page
  if (!d.p) { next = null; cur = null; hand = []; handed = false; return; }  // a stop: the picture being drawn is dropped
  cur = id; hand = d.b ? d.b.slice() : []; handed = !!d.b;
  var run = M.drawSlices(d.p, function (b) { b.id = id; self.postMessage(b, [b.buf.buffer]); }, function () { return performance.now(); }, SLICE, d.k || 0, d.n || 1, d.b ? take : undefined);
  next = run;  // the newer picture takes the loop's place: the older one draws no further slice
  more();
};
self.postMessage({ ready: 1 });
