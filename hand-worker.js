// OpenMath — the explorer's band dispatcher (step 94). The drawing workers (draw-worker.js) share a picture's sharp pass band
// by band: each holds a few bands and, as it starts one, asks this worker for one more over its own MessageChannel port, so
// a hand-over never waits for the page (step 93 handed bands out from the page, and a loaded page made each worker idle
// 2.1–2.6 ms a picture). This worker only counts: it draws nothing and answers at once.
//   from the page: { port }            → a drawing worker's end of a channel (the page keeps none)
//                  { id, nb, next }    → picture id has nb sharp bands, the first next already dealt with the picture
//                  { id }              → stop: the picture in hand hands out no more (the page's job moved on to id)
//   on a port:     { id, m }           → m more bands for picture id: answered { id, b: [band, …] } on the same port (none
//                                         left: no answer); a request for a picture not announced yet waits for it, an older
//                                         one is dropped
// It posts { ready: 1 } at once; until then, or if it fails, the page deals step 84's fixed bands.
var cur = null, seen = -Infinity, wait = [];  // seen: the newest id announced or stopped
function give(port, id, m) {
  var b = [];
  while (m-- > 0 && cur.next < cur.nb) b.push(cur.next++);
  if (b.length) port.postMessage({ id: id, b: b });
}
function ask(port, d) {
  if (cur && d.id === cur.id) give(port, d.id, d.m);
  else if (d.id > seen) wait.push([port, d]);
}
self.onmessage = function (e) {
  var d = e.data;
  if (d.port) { d.port.onmessage = function (ev) { ask(d.port, ev.data); }; return; }
  seen = Math.max(seen, d.id);
  if (d.nb == null) { cur = null; wait = wait.filter(function (x) { return x[1].id > d.id; }); return; }
  cur = { id: d.id, nb: d.nb, next: d.next };
  var w = wait; wait = [];
  for (var i = 0; i < w.length; i++) ask(w[i][0], w[i][1]);
};
self.postMessage({ ready: 1 });
