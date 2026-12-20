#!/usr/bin/env node
// Step 102: the cubic series approximation (step 101, scripts/sa-bench.cjs) in the page's own WebAssembly SIMD loop, measured
// in Node, no page change. The loop's module is mandel.js's wasmBytes() with three of its load sums changed (seriesBytes below):
// a lane taking a pixel reads its start hop i0 and its next save hop from two more arrays (6 and 7) instead of 0 and
// PERIOD_FIRST, and its saved point is z0 when i0 = 0 but NaN past it (as sa-bench's fromSeries: Brent's first save at the next
// save hop past N). Everything else, the hop, the tests and the lane refill, is the page's module byte for byte. For a view:
//   page     mandel.js drawBand(p, 1, 0, ch): the bytes the page puts on its canvas (wasm loop + wasm palette)
//   control  this module with every i0 = 0 (z0 = 0, c = the pixel): must equal page byte for byte, and its ms is the yardstick
//            (the same JS row driver as series), so the gap control → series is the series alone
//   series   the reference orbit and A, B, C (sa-bench's coeffs, timed in), every pixel started at hop N from the series
// and the picture's moved pixels mapped: how many, where (alone or in 3 × 3 clusters, the largest 8-connected patch, on a steep
// colour edge or not), how (inside ↔ outside, a palette wrap, a smooth shift), the byte-step histogram and SSIM (Wang et al.
// 2004, luma, 8 × 8 windows: the mean and the worst window). With --map=<dir> a PNG per view: the page's picture dimmed to grey,
// moved pixels yellow (step < 16), orange (< 64), red (≥ 64).
// Prints one JSON line per view, with the host's load. Banded (rung 3) and turned (rungs 18–19) views, and a view where an
// escaping pixel ends before N (the test blind, sa-bench's guard): no series.
//   node scripts/sa-wasm.cjs <mandel.js> <search[;search…]> [tol = 1e-6] [reps = 5] [--test=cb|ca|fixed] [--map=<dir>]
const fs = require('fs'), path = require('path'), zlib = require('zlib'), crypto = require('crypto');
const SB = require('./sa-bench.cjs');
const PERIOD_FIRST = 8, WASM_VECTORS = 2;
const sha1 = (b) => crypto.createHash('sha1').update(b).digest('hex');
const med = (a) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[s.length >> 1] : null; };

// The page's wasmBytes source with its load's start hop, next save and saved point read per pixel. Throws when the page's
// source no longer holds the sums replaced (the test then fails rather than measuring another loop).
const SWAPS = [
  ["lane(vg(g, 'SX'), ln, get(ZX)), lane(vg(g, 'SY'), ln, get(ZY))",
    "lane(vg(g, 'SX'), ln, cat(get(ZX), f(NaN), at(6, K), LOAD, f(0), [0x61], [0x1b])), lane(vg(g, 'SY'), ln, cat(get(ZY), f(NaN), at(6, K), LOAD, f(0), [0x61], [0x1b]))"],
  ["lane(vg(g, 'I'), ln, f(0)), lane(vg(g, 'LIM'), ln, f(PERIOD_FIRST))",
    "lane(vg(g, 'I'), ln, cat(at(6, K), LOAD)), lane(vg(g, 'LIM'), ln, cat(at(7, K), LOAD))"],
];
function seriesBytes(R) {
  let src = R.wasmBytes.toString();
  for (const [a, b] of SWAPS) {
    if (src.split(a).length !== 2) throw new Error('mandel.js wasmBytes no longer holds: ' + a);
    src = src.replace(a, () => b);
  }
  return new Function('PERIOD_FIRST', 'WASM_VECTORS', 'return (' + src + ')();')(PERIOD_FIRST, WASM_VECTORS);
}
function modules(R) {
  const e = new WebAssembly.Instance(new WebAssembly.Module(seriesBytes(R)), {}).exports;
  const pt = new WebAssembly.Instance(new WebAssembly.Module(R.paintBytes()), {}).exports;
  return { run: e.run, mem: e.mem, paint: pt.paint, pmem: pt.mem, v: null };
}
function views(M, n) {  // eight f64 arrays of n pixels: zx, zy, cx, cy in, i and x² + y² out, start hop and next save in
  if (M.v && M.v.n >= n) return M.v;
  const grow = (mem, bytes) => { const need = Math.ceil(bytes / 65536) - mem.buffer.byteLength / 65536; if (need > 0) mem.grow(need); };
  grow(M.mem, n * 64); grow(M.pmem, n * 12);
  const b = M.mem.buffer, a = (k) => new Float64Array(b, k * n * 8, n), pb = M.pmem.buffer;
  M.v = { n, s: n * 8, zx: a(0), zy: a(1), cx: a(2), cy: a(3), oi: a(4), or: a(5), i0: a(6), lim: a(7), idx: new Int32Array(n),
    ns: new Float64Array(pb, 0, n), off: n * 8, px: new Uint8Array(pb, n * 8, n * 4) };
  return M.v;
}
// The first save hop past a start at hop n: PERIOD_FIRST at 0, doubled while ≤ n (fromSeries' lim; Brent's saves at 8, 16, 32 …).
function nextSave(n) { let lim = PERIOD_FIRST; if (n) while (lim <= n) lim += lim; return lim; }
function bigBulbs(cx, cy) {
  const q = (cx - 0.25) * (cx - 0.25) + cy * cy;
  return q * (q + (cx - 0.25)) <= 0.25 * cy * cy || (cx + 1) * (cx + 1) + cy * cy <= 0.0625;
}

// draw(R, M, p, s): the sharp pass as RGBA through the series module, as drawBand's block-1 rows (wasmRow, paint, night colour).
// s null: every pixel from hop 0 (control). Else from the series s at hop s.n. ns (optional) keeps every pixel's smooth count.
function draw(R, M, p, s, keepNs) {
  const cw = p.cw, ch = p.ch, v = p.v, J = !!(v && v.j), mi = p.maxIter, w = views(M, cw), out = new Uint8Array(cw * ch * 4);
  const all = keepNs ? new Float64Array(cw * ch) : null, kx = p.re0 + (cw / 2) * p.u, ky = p.im0 - (ch / 2) * p.u;
  const lim0 = nextSave(s ? s.n : 0);
  const re = new Float64Array(cw);
  for (let r = 0; r < ch; r++) {
    const cy = p.im0 - (r + 0.5) * p.u; let m = 0;
    for (let col = 0; col < cw; col++) {
      const x = p.re0 + (col + 0.5) * p.u; re[col] = x;
      if (!J && bigBulbs(x, cy)) { w.ns[col] = -1; continue; }
      const ccx = J ? v.cx : x, ccy = J ? v.cy : cy;
      if (!s) { w.zx[m] = J ? x : 0; w.zy[m] = J ? cy : 0; w.i0[m] = 0; w.lim[m] = PERIOD_FIRST; }
      else {  // z = Z + Aδ + Bδ² + Cδ³ (sa-bench's fromSeries sums, in its order)
        const dx = x - kx, dy = cy - ky, d2x = dx * dx - dy * dy, d2y = 2 * dx * dy, d3x = d2x * dx - d2y * dy, d3y = d2x * dy + d2y * dx;
        w.zx[m] = s.zx + (s.ax * dx - s.ay * dy) + (s.bx * d2x - s.by * d2y) + (s.Cx * d3x - s.Cy * d3y);
        w.zy[m] = s.zy + (s.ax * dy + s.ay * dx) + (s.bx * d2y + s.by * d2x) + (s.Cx * d3y + s.Cy * d3x);
        w.i0[m] = s.n; w.lim[m] = lim0;
      }
      w.cx[m] = ccx; w.cy[m] = ccy; w.idx[m++] = col;
    }
    M.run(m, w.s, mi);
    for (let k = 0; k < m; k++) { const i = w.oi[k]; w.ns[w.idx[k]] = i < 0 || i >= mi ? -1 : i + 1 - Math.log(Math.log(Math.sqrt(w.or[k]))) / Math.LN2; }
    M.paint(cw, w.off);
    out.set(w.px.subarray(0, cw * 4), r * cw * 4);
    if (p.lit) for (let col = 0; col < cw; col++) if (w.ns[col] < 0) { const c = R.nightColour(R.sampleLoop(v, re[col], cy, mi)), o = (r * cw + col) * 4; out[o] = c[0]; out[o + 1] = c[1]; out[o + 2] = c[2]; }
    if (all) all.set(w.ns.subarray(0, cw), r * cw);
  }
  return { rgba: out, ns: all };
}

// The moved pixels: where, how many in clusters, how, the byte steps, SSIM.
function movedMap(a, b, na, nb, cw, ch) {
  const n = cw * ch, mv = new Uint8Array(n), step = new Uint8Array(n);
  let moved = 0;
  for (let k = 0, o = 0; k < n; k++, o += 4) {
    const d = Math.max(Math.abs(a[o] - b[o]), Math.abs(a[o + 1] - b[o + 1]), Math.abs(a[o + 2] - b[o + 2]));
    if (d) { mv[k] = 1; step[k] = d; moved++; }
  }
  const hist = { '1': 0, '2-3': 0, '4-7': 0, '8-15': 0, '16-31': 0, '32-63': 0, '64-127': 0, '128-255': 0 }, keys = Object.keys(hist);
  let alone = 0, inCluster = 0, flip = 0, wrap = 0, smooth = 0, onEdge = 0, edgeAll = 0;
  const EDGE = 32, edge = (k) => {  // the page's steepest colour step to an 8-neighbour ≥ EDGE: a band edge
    const x = k % cw, y = (k - x) / cw, o = k * 4;
    for (let yy = Math.max(0, y - 1); yy <= Math.min(ch - 1, y + 1); yy++) for (let xx = Math.max(0, x - 1); xx <= Math.min(cw - 1, x + 1); xx++) {
      const q = (yy * cw + xx) * 4;
      if (Math.max(Math.abs(a[o] - a[q]), Math.abs(a[o + 1] - a[q + 1]), Math.abs(a[o + 2] - a[q + 2])) >= EDGE) return true;
    }
    return false;
  };
  for (let k = 0; k < n; k++) if (edge(k)) { edgeAll++; if (mv[k]) onEdge++; }
  for (let k = 0; k < n; k++) {
    if (!mv[k]) continue;
    hist[keys[Math.min(7, 31 - Math.clz32(step[k]))]]++;
    const x = k % cw, y = (k - x) / cw; let nb8 = 0;
    for (let yy = Math.max(0, y - 1); yy <= Math.min(ch - 1, y + 1); yy++) for (let xx = Math.max(0, x - 1); xx <= Math.min(cw - 1, x + 1); xx++) if ((yy !== y || xx !== x) && mv[yy * cw + xx]) nb8++;
    if (nb8) inCluster++; else alone++;
    if (na && nb) {
      if ((na[k] < 0) !== (nb[k] < 0)) flip++;
      else if (na[k] >= 0 && Math.floor(Math.sqrt(na[k]) / 6) !== Math.floor(Math.sqrt(nb[k]) / 6)) wrap++;
      else smooth++;
    }
  }
  // 8-connected patches of moved pixels
  const seen = new Uint8Array(n), stack = []; let patches = 0, largest = 0;
  for (let k = 0; k < n; k++) {
    if (!mv[k] || seen[k]) continue;
    patches++; let size = 0; seen[k] = 1; stack.push(k);
    while (stack.length) {
      const q = stack.pop(), x = q % cw, y = (q - x) / cw; size++;
      for (let yy = Math.max(0, y - 1); yy <= Math.min(ch - 1, y + 1); yy++) for (let xx = Math.max(0, x - 1); xx <= Math.min(cw - 1, x + 1); xx++) {
        const t = yy * cw + xx; if (mv[t] && !seen[t]) { seen[t] = 1; stack.push(t); }
      }
    }
    largest = Math.max(largest, size);
  }
  return { moved, share: +(moved / n).toFixed(5), alone, inCluster, patches, largest, hist,
    kind: na && nb ? { flip, wrap, smooth } : undefined,
    edge: { moved: onEdge, movedShare: moved ? +(onEdge / moved).toFixed(3) : 0, allShare: +(edgeAll / n).toFixed(3) },
    ssim: ssim(a, b, cw, ch), mv, step };
}
// SSIM (Wang, Bovik, Sheikh, Simoncelli 2004) on luma (Rec. 601), 8 × 8 windows side by side: the mean and the worst window.
function ssim(a, b, cw, ch) {
  const C1 = (0.01 * 255) ** 2, C2 = (0.03 * 255) ** 2, L = (d, o) => 0.299 * d[o] + 0.587 * d[o + 1] + 0.114 * d[o + 2];
  let sum = 0, cnt = 0, worst = 1;
  for (let y0 = 0; y0 + 8 <= ch; y0 += 8) for (let x0 = 0; x0 + 8 <= cw; x0 += 8) {
    let ma = 0, mb = 0, va = 0, vb = 0, cab = 0;
    for (let y = y0; y < y0 + 8; y++) for (let x = x0; x < x0 + 8; x++) { const o = (y * cw + x) * 4; ma += L(a, o); mb += L(b, o); }
    ma /= 64; mb /= 64;
    for (let y = y0; y < y0 + 8; y++) for (let x = x0; x < x0 + 8; x++) { const o = (y * cw + x) * 4, da = L(a, o) - ma, db = L(b, o) - mb; va += da * da; vb += db * db; cab += da * db; }
    va /= 63; vb /= 63; cab /= 63;
    const s = ((2 * ma * mb + C1) * (2 * cab + C2)) / ((ma * ma + mb * mb + C1) * (va + vb + C2));
    sum += s; cnt++; if (s < worst) worst = s;
  }
  return { mean: +(sum / cnt).toFixed(6), worst: +worst.toFixed(4) };
}
// A PNG (8-bit RGB, filter 0, zlib) with no dependency: the page dimmed to grey, moved pixels by step.
const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
function crc32(buf) { let c = 0xffffffff; for (let i = 0; i < buf.length; i++) c = CRC[(c ^ buf[i]) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }
function png(w, h, rgb) {
  const chunk = (type, data) => { const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type), data]), c = Buffer.alloc(4); c.writeUInt32BE(crc32(td)); return Buffer.concat([len, td, c]); };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2;
  const raw = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y++) { raw[y * (w * 3 + 1)] = 0; raw.set(rgb.subarray(y * w * 3, (y + 1) * w * 3), y * (w * 3 + 1) + 1); }
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}
function mapPng(page, map, cw, ch) {
  const rgb = new Uint8Array(cw * ch * 3);
  for (let k = 0; k < cw * ch; k++) {
    const o = k * 4, q = k * 3;
    if (map.mv[k]) { const s = map.step[k]; rgb[q] = 255; rgb[q + 1] = s < 16 ? 230 : s < 64 ? 140 : 0; rgb[q + 2] = 0; }
    else { const g = Math.round(0.25 * (0.299 * page[o] + 0.587 * page[o + 1] + 0.114 * page[o + 2])); rgb[q] = rgb[q + 1] = rgb[q + 2] = g; }
  }
  return png(cw, ch, rgb);
}

// measure(R, p, tol, reps, test, mapFile): one view's numbers (see the head of this file).
function measure(R, p, tol, reps, test, mapFile) {
  const { performance: perf } = require('perf_hooks'), M = modules(R), J = !!(p.v && p.v.j);
  const page = Uint8Array.from(R.drawBand(p, 1, 0, p.ch)), ctl = draw(R, M, p, null, true);
  const out = { cw: p.cw, ch: p.ch, maxIter: p.maxIter, pageSha: sha1(page), controlSame: sha1(ctl.rgba) === sha1(page) };
  if (p.flat || p.tl) { out.sa = 'none'; out.why = p.flat ? 'banded' : 'turned'; return out; }
  const kx = p.re0 + (p.cw / 2) * p.u, ky = p.im0 - (p.ch / 2) * p.u, rr = Math.hypot(p.cw, p.ch) / 2 * p.u;
  const coeffs = () => SB.coeffs(J, J ? p.v.cx : 0, J ? p.v.cy : 0, kx, ky, rr, p.maxIter, tol, test);
  const s = coeffs(); out.N = s.n;
  if (!s.n) { out.sa = 'none'; out.why = 'validity fails at hop 1'; return out; }
  // sa-bench's guard on the control's hops: an escaping pixel that ends before N (cycle-caught pixels are inside either way)
  let early = 0; for (let k = 0; k < ctl.ns.length; k++) if (ctl.ns[k] >= 0 && Math.floor(ctl.ns[k]) < s.n) early++;
  out.endsBeforeN = early;
  if (early) { out.sa = 'none'; out.why = early + ' pixels end before hop N: the test is blind here'; return out; }
  const sa = draw(R, M, p, s, true), d = SB.diff(page, sa.rgba), map = movedMap(page, sa.rgba, ctl.ns, sa.ns, p.cw, p.ch);
  out.sa = 'used'; out.saSha = sha1(sa.rgba); out.diffBytes = d.bytes; out.diffPixels = d.pixels; out.diffMost = d.most; out.same = d.bytes === 0;
  const { mv, step, ...m } = map; out.map = m;
  if (mapFile) { fs.mkdirSync(path.dirname(mapFile), { recursive: true }); fs.writeFileSync(mapFile, mapPng(page, map, p.cw, p.ch)); out.mapFile = mapFile; }
  const tp = [], tc = [], ts = [];
  for (let q = 0; q < reps; q++) {  // the three in a turning order, so drift falls on each alike
    const runs = [() => R.drawBand(p, 1, 0, p.ch), () => draw(R, M, p, null), () => draw(R, M, p, coeffs())], bins = [tp, tc, ts];
    for (let j = 0; j < 3; j++) { const k = (j + q) % 3, t = perf.now(); runs[k](); bins[k].push(perf.now() - t); }
  }
  out.ms = { page: +med(tp).toFixed(1), control: +med(tc).toFixed(1), series: +med(ts).toFixed(1) };
  out.saving = +(1 - out.ms.series / out.ms.control).toFixed(3);
  return out;
}
module.exports = { seriesBytes, modules, draw, nextSave, views, movedMap, ssim, png, crc32, measure, SWAPS };
if (require.main === module) {
  const flag = (k, d) => { const a = process.argv.find((x) => x.startsWith('--' + k + '=')); return a ? a.slice(k.length + 3) : d; };
  const test = flag('test', 'cb'), mapDir = flag('map', null);
  const [file, searches, tolArg, repArg] = process.argv.slice(2).filter((a) => !a.startsWith('--'));
  if (!file || searches == null) { console.error('usage: node scripts/sa-wasm.cjs <mandel.js> <search[;search…]> [tol = 1e-6] [reps = 5] [--test=cb|ca|fixed] [--map=<dir>]'); process.exit(2); }
  const { picture } = require('./band-bench.cjs'), tol = +(tolArg || 1e-6), reps = +(repArg || 5), os = require('os');
  searches.split(';').forEach((search, i) => {
    const { R, p } = picture(file, search), load = +os.loadavg()[0].toFixed(2);
    const mapFile = mapDir ? path.join(mapDir, `view${i}-${test}.png`) : null;
    console.log(JSON.stringify({ search, test, tol, load, ...measure(R, p, tol, reps, test, mapFile), loadAfter: +os.loadavg()[0].toFixed(2) }));
  });
}
