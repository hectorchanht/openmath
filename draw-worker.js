// OpenMath — the explorer's drawing worker (step 83), so a pick's frame on the page holds no escape loop. The page (mandel.js
// render) posts one message a picture and puts the bands this posts back, in order; the canvas, its preview on move, the
// `shot` copy and the overlay stay on the page.
//   { id, p }  → bands { id, pass, y, h, buf } (mandel.js drawSlices: the coarse pass, then full resolution; buf transferred)
//   { id }     → stop: the picture being drawn is dropped (a newer id does the same)
// Step 84: { id, p, k, n } → this worker is worker k of n sharing the picture: it draws only the interleaved row bands b with
// b mod n = k (mandel.js drawSlices), and the page puts every worker's bands as they come.
// Step 85: each band goes to the page ready to draw, as an ImageBitmap made here ({ id, pass, y, h, bm }, bm transferred), so
// the page's frame drawImage()s it instead of copying the bytes in with putImageData. Where a worker has no createImageBitmap
// (or it fails) the band goes as step 84's buffer.
// It posts { ready: 1 } once mandel.js has loaded; until then, or if it fails, the page draws on its own thread.
importScripts('/mandel.js');
var M = self.OpenMathMandel, next = null, ticking = false, SLICE = 12;  // ms of drawing between two looks at the inbox
var tick = new MessageChannel();  // yields to the inbox between slices with no timer clamp; one tick in flight at most
function more() { if (!ticking) { ticking = true; tick.port2.postMessage(0); } }
var BM = typeof createImageBitmap === 'function' && typeof ImageData === 'function', BM_OPT = { premultiplyAlpha: 'none', colorSpaceConversion: 'none' };
function send(b, id, cw) {
  b.id = id;
  if (!BM) { self.postMessage(b, [b.buf.buffer]); return; }
  var buf = b.buf;  // createImageBitmap copies it, so it is still ours if the bitmap fails
  if (self.__oc !== false && typeof OffscreenCanvas === 'function') {
    try {
      var oc = self.__ocs = self.__ocs && self.__ocs.width === cw && self.__ocs.height === b.h ? self.__ocs : new OffscreenCanvas(cw, b.h);
      var ox = oc.__x || (oc.__x = oc.getContext('2d', { alpha: false }));
      ox.putImageData(new ImageData(buf, cw, b.h), 0, 0);
      var obm = oc.transferToImageBitmap();
      self.postMessage({ id: id, pass: b.pass, y: b.y, h: b.h, bm: obm }, [obm]);
      return;
    } catch (e) { self.__oc = false; }
  }
  createImageBitmap(new ImageData(buf, cw, b.h), BM_OPT).then(function (bm) {
    self.postMessage({ id: id, pass: b.pass, y: b.y, h: b.h, bm: bm }, [bm]);
  }, function () { BM = false; self.postMessage(b, [buf.buffer]); });
}
tick.port1.onmessage = function () { ticking = false; if (next && next()) more(); else next = null; };
self.onmessage = function (e) {
  var d = e.data, id = d.id;
  if (!d.p) { next = null; return; }  // a stop: the picture being drawn is dropped
  var run = M.drawSlices(d.p, function (b) { send(b, id, d.p.cw); }, function () { return performance.now(); }, SLICE, d.k || 0, d.n || 1);
  next = run;  // the newer picture takes the loop's place: the older one draws no further slice
  more();
};
self.postMessage({ ready: 1 });
