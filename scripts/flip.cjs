#!/usr/bin/env node
// Step 103: LDR-FLIP (Andersson, Nilsson, Akenine-Möller, Oskarsson, Åström, Fairchild, "FLIP: A Difference Evaluator for
// Alternating Images", HPG 2020), written from the paper and NVIDIA's reference code (github.com/NVlabs/flip, v1.x python),
// no dependency. Per pixel an error in [0, 1]: 0 = the two pictures are the same to a viewer flipping between them, 1 = as far
// apart as pure green and pure blue. Two pipelines:
//   colour   sRGB → linear → YCxCz; each channel blurred by the eye's contrast sensitivity at `ppd` pixels per degree (sums of
//            Gaussians, the paper's a1 b1 a2 b2); back to linear RGB clamped to [0, 1], CIELAB, Hunt-adjusted (a, b × L/100);
//            HyAB distance, ^0.7, then spread so 40% of the green–blue gap maps to 0.95.
//   feature  the linear luminance Y of each picture, edges (first derivative of a Gaussian of 0.082° width) and points (second
//            derivative); the larger of the edge and point magnitude gaps, / √2, ^0.5.
//   FLIP     colour ^ (1 − feature).
// Not the reference binary: borders clamp (the reference pads by edge too) and sums are in f64, so values agree with the
// reference to a few 1e-3, not bit for bit. ppd: the reference default is 0.7 m from a 0.7 m wide 3840-pixel screen, 67.02.
//   flip(a, b, w, h, ppd) → { err: Float32Array(w·h), mean, median, p95, p99, max, over: { '0.05', '0.1', '0.25', '0.5' } }
const PPD = 0.7 * (3840 / 0.7) * (Math.PI / 180);
const QC = 0.7, QF = 0.5, PC = 0.4, PT = 0.95, GW = 0.082;
const M_RGB2XYZ = [0.41238656, 0.35759149, 0.18045049, 0.21263682, 0.71518298, 0.0721802, 0.01933062, 0.11919716, 0.95037259];
const M_XYZ2RGB = [3.24096994, -1.53738318, -0.49861076, -0.96924364, 1.8759675, 0.04155506, 0.05563008, -0.20397696, 1.05697151];
const WX = 0.950428545, WY = 1.0, WZ = 1.088900371;  // linear RGB (1, 1, 1) in XYZ: the reference white
const lin = (c) => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
const LIN = Float64Array.from({ length: 256 }, (_, i) => lin(i / 255));
const fLab = (t) => (t > 216 / 24389 ? Math.cbrt(t) : t / (3 * (6 / 29) ** 2) + 4 / 29);
// linear RGB (clamped) → Hunt-adjusted CIELAB
function lab(r, g, b, out, o) {
  r = r < 0 ? 0 : r > 1 ? 1 : r; g = g < 0 ? 0 : g > 1 ? 1 : g; b = b < 0 ? 0 : b > 1 ? 1 : b;
  const X = M_RGB2XYZ[0] * r + M_RGB2XYZ[1] * g + M_RGB2XYZ[2] * b, Y = M_RGB2XYZ[3] * r + M_RGB2XYZ[4] * g + M_RGB2XYZ[5] * b, Z = M_RGB2XYZ[6] * r + M_RGB2XYZ[7] * g + M_RGB2XYZ[8] * b;
  const fx = fLab(X / WX), fy = fLab(Y / WY), fz = fLab(Z / WZ), L = 116 * fy - 16;
  out[o] = L; out[o + 1] = 0.01 * L * 500 * (fx - fy); out[o + 2] = 0.01 * L * 200 * (fy - fz);
}
const hyab = (a, o, b, q) => Math.abs(a[o] - b[q]) + Math.hypot(a[o + 1] - b[q + 1], a[o + 2] - b[q + 2]);
const CMAX = (() => { const g = new Float64Array(3), u = new Float64Array(3); lab(0, 1, 0, g, 0); lab(0, 0, 1, u, 0); return Math.pow(hyab(g, 0, u, 0), QC); })();

// The contrast sensitivity filters (the paper's table): per channel one or two Gaussians, each separable; the radius from the
// widest of all six scale parameters, as the reference.
const CSF = { A: [[1, 0.0047], [0, 1e-5]], RG: [[1, 0.0053], [0, 1e-5]], BY: [[34.1, 0.04], [13.5, 0.025]] };
function csfKernels(ppd) {
  const r = Math.ceil(3 * Math.sqrt(0.04 / (2 * Math.PI ** 2)) * ppd), dx = 1 / ppd, out = {};
  for (const [ch, terms] of Object.entries(CSF)) {
    const parts = terms.filter(([a]) => a).map(([a, bb]) => {
      const k = Float64Array.from({ length: 2 * r + 1 }, (_, i) => Math.exp(-(Math.PI ** 2) * ((i - r) * dx) ** 2 / bb));
      const s = k.reduce((x, y) => x + y, 0);
      return { k, w: a * Math.sqrt(Math.PI / bb), s2: s * s };
    });
    const norm = parts.reduce((x, p) => x + p.w * p.s2, 0);  // the 2-D kernel's sum: Σ w·(Σk)²
    out[ch] = parts.map((p) => ({ k: p.k, w: p.w / norm }));
  }
  return { r, k: out };
}
// separable convolution of one plane with kernel k (odd length), borders clamped
function sep(src, w, h, k) {
  const r = k.length >> 1, tmp = new Float64Array(w * h), dst = new Float64Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let s = 0; for (let i = -r; i <= r; i++) { const xx = x + i < 0 ? 0 : x + i >= w ? w - 1 : x + i; s += k[i + r] * src[y * w + xx]; }
    tmp[y * w + x] = s;
  }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let s = 0; for (let i = -r; i <= r; i++) { const yy = y + i < 0 ? 0 : y + i >= h ? h - 1 : y + i; s += k[i + r] * tmp[yy * w + x]; }
    dst[y * w + x] = s;
  }
  return dst;
}
function blur(src, w, h, parts) {
  const out = new Float64Array(w * h);
  for (const p of parts) { const d = sep(src, w, h, p.k); for (let i = 0; i < out.length; i++) out[i] += p.w * d[i]; }
  return out;
}
// one picture's colour pipeline output (Hunt-adjusted Lab per pixel) and its linear luminance
function prepare(rgba, w, h, K) {
  const n = w * h, Yc = new Float64Array(n), Cx = new Float64Array(n), Cz = new Float64Array(n), Ylin = new Float64Array(n);
  for (let i = 0, o = 0; i < n; i++, o += 4) {
    const r = LIN[rgba[o]], g = LIN[rgba[o + 1]], b = LIN[rgba[o + 2]];
    const X = (M_RGB2XYZ[0] * r + M_RGB2XYZ[1] * g + M_RGB2XYZ[2] * b) / WX, Y = (M_RGB2XYZ[3] * r + M_RGB2XYZ[4] * g + M_RGB2XYZ[5] * b) / WY, Z = (M_RGB2XYZ[6] * r + M_RGB2XYZ[7] * g + M_RGB2XYZ[8] * b) / WZ;
    Yc[i] = 116 * Y - 16; Cx[i] = 500 * (X - Y); Cz[i] = 200 * (Y - Z); Ylin[i] = Y;
  }
  const fy = blur(Yc, w, h, K.k.A), fx = blur(Cx, w, h, K.k.RG), fz = blur(Cz, w, h, K.k.BY), L = new Float64Array(n * 3);
  for (let i = 0; i < n; i++) {
    const yy = (fy[i] + 16) / 116, X = (fx[i] / 500 + yy) * WX, Y = yy * WY, Z = (yy - fz[i] / 200) * WZ;
    lab(M_XYZ2RGB[0] * X + M_XYZ2RGB[1] * Y + M_XYZ2RGB[2] * Z, M_XYZ2RGB[3] * X + M_XYZ2RGB[4] * Y + M_XYZ2RGB[5] * Z, M_XYZ2RGB[6] * X + M_XYZ2RGB[7] * Y + M_XYZ2RGB[8] * Z, L, i * 3);
  }
  return { L, Ylin };
}
// edge and point detectors on luminance: the reference's 2-D kernels (positive weights sum to 1, negative to −1)
function featureKernels(ppd) {
  const sd = 0.5 * GW * ppd, r = Math.ceil(3 * sd), n = 2 * r + 1, mk = (edge) => {
    const g = new Float64Array(n * n);
    for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) { const e = Math.exp(-(x * x + y * y) / (2 * sd * sd)); g[(y + r) * n + x + r] = edge ? -x * e : (x * x / (sd * sd) - 1) * e; }
    let pos = 0, neg = 0; for (const v of g) if (v > 0) pos += v; else neg -= v;
    for (let i = 0; i < g.length; i++) g[i] = g[i] > 0 ? g[i] / pos : g[i] / neg;
    return g;
  };
  return { r, n, edge: mk(true), point: mk(false) };
}
// |(gx, gy)| of plane under kernel G (x) and its transpose (y)
function featureMag(src, w, h, G, n, r) {
  const out = new Float64Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let sx = 0, sy = 0;
    for (let j = -r; j <= r; j++) { const yy = y + j < 0 ? 0 : y + j >= h ? h - 1 : y + j;
      for (let i = -r; i <= r; i++) { const xx = x + i < 0 ? 0 : x + i >= w ? w - 1 : x + i, v = src[yy * w + xx];
        sx += G[(j + r) * n + i + r] * v; sy += G[(i + r) * n + j + r] * v; } }
    out[y * w + x] = Math.hypot(sx, sy);
  }
  return out;
}
function flip(a, b, w, h, ppd = PPD) {
  const K = csfKernels(ppd), F = featureKernels(ppd), A = prepare(a, w, h, K), B = prepare(b, w, h, K), n = w * h, err = new Float32Array(n);
  const ea = featureMag(A.Ylin, w, h, F.edge, F.n, F.r), eb = featureMag(B.Ylin, w, h, F.edge, F.n, F.r);
  const pa = featureMag(A.Ylin, w, h, F.point, F.n, F.r), pb = featureMag(B.Ylin, w, h, F.point, F.n, F.r), pcc = PC * CMAX;
  for (let i = 0; i < n; i++) {
    const d = Math.pow(hyab(A.L, i * 3, B.L, i * 3), QC), c = d < pcc ? (PT / pcc) * d : PT + ((d - pcc) / (CMAX - pcc)) * (1 - PT);
    const f = Math.pow(Math.max(Math.abs(ea[i] - eb[i]), Math.abs(pa[i] - pb[i])) / Math.SQRT2, QF);
    err[i] = Math.pow(c, 1 - f);
  }
  return { err, ...stats(err) };
}
function stats(err) {
  const s = Float32Array.from(err).sort(), q = (p) => +s[Math.min(s.length - 1, Math.floor(p * s.length))].toFixed(4);
  let sum = 0; const over = { '0.05': 0, '0.1': 0, '0.25': 0, '0.5': 0 };
  for (const v of err) { sum += v; for (const t in over) if (v > +t) over[t]++; }
  return { mean: +(sum / err.length).toFixed(5), median: q(0.5), p95: q(0.95), p99: q(0.99), max: +s[s.length - 1].toFixed(4), over };
}
module.exports = { flip, stats, csfKernels, featureKernels, CMAX, PPD };
