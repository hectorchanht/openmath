/* OpenMath — "one rule, repeated": the Sierpinski triangle, the Koch snowflake, and nature's fractals
 * (a branching tree and Barnsley's fern).
 * Sierpinski and Koch start from the same triangle (side 2, centre at the origin, y up).
 *  - Sierpinski: cut the middle triangle out of every triangle; repeat. Step n has 3^n triangles,
 *    each 1/4^n of the start, so (3/4)^n of the area is left.
 *  - Koch: replace the middle third of every edge with a bump; repeat. Step n has 3*4^n edges,
 *    the perimeter grows by 4/3 each step, the area settles at 8/5 of the start triangle.
 *  - Tree: every branch grows two children, turned by +a and -a, each r times as long; repeat.
 *    Step n has 2^(n+1) - 1 branches; level k is r^k long, so the total length is the geometric
 *    series 1 + 2r + (2r)^2 + ... + (2r)^n. a and r are the child's knobs (broccoli, lightning, delta).
 *  - Fern: Barnsley's four affine rules. One dot: pick a rule at random, move the dot, repeat.
 *    Step n shows 10*4^n dots (one seeded sequence: step n is the start of step n+1). Every dot
 *    stays inside the fern's known box, -2.1820 < x < 2.6558, 0 <= y < 9.9983.
 * Tree and fern are built in their own units, then fitted (shift + one scale, no stretch) so the
 * limit shape spans FIT units at home: a view (fx, fy, fz) means the same thing for every shape.
 * View maths (no stretch, zoom keeps the finger point still), gestures and the shared-URL pattern
 * come from mandel.js (window.OpenMathMandel): one copy for every exhibit.
 * URL keys owned here: f (s | k | t | b), n (step), ta, tr (tree angle in degrees, shrink ratio;
 * written only for the tree, only when not the default), fx, fy, fz (view). Other exhibits' keys
 * are left alone.
 * Plain script, no build, no dependencies. Exposes window.OpenMathRule and module.exports for tests.
 */
(function (root) {
  'use strict';
  var M = root.OpenMathMandel || (typeof require === 'function' ? require('./mandel.js') : null);
  var clamp = M.clamp, num = M.num;

  var SIDE = 2, TRI_H = Math.sqrt(3);
  // Counter-clockwise: bottom-left, bottom-right, top. Centroid at (0, 0).
  var START = [-1, -TRI_H / 3, 1, -TRI_H / 3, 0, 2 * TRI_H / 3];
  var START_AREA = SIDE * TRI_H / 2;
  var R = 2 * TRI_H / 3;  // circumradius: both shapes fit inside it (Koch tips reach exactly R)
  var SHAPES = {
    s: { maxN: 8, home: { x: 0, y: (R - TRI_H / 3) / 2, z: 1 } },
    k: { maxN: 7, home: { x: 0, y: 0, z: 1 } },
    t: { maxN: 12, home: { x: 0, y: 0, z: 1 } },
    b: { maxN: 7, home: { x: 0, y: 0, z: 1 } }
  };
  var DEFAULT = { f: 's', n: 3 };
  // Tree knobs: a = degrees each child turns away from its parent, r = child length / parent length.
  var TREE = { a: 25, r: 0.7, minA: 0, maxA: 90, minR: 0.45, maxR: 0.8 };
  var FIT = 2.3;  // tree and fern: the limit shape's longer side, in view units, at home
  var SPAN = 2.7;  // units across / down at z = 1: the whole shape plus a margin, at any width
  var MIN_ZOOM = 0.5, MAX_ZOOM = 1000;
  var LIMIT = 1.6;
  var KEYS = ['f', 'n', 'ta', 'tr', 'fx', 'fy', 'fz'];

  function treeA(a) { a = Math.round(a); return isFinite(a) ? clamp(a, TREE.minA, TREE.maxA) : TREE.a; }
  function treeR(r) { r = Math.round(r * 100) / 100; return isFinite(r) ? clamp(r, TREE.minR, TREE.maxR) : TREE.r; }

  function normalize(v) {
    var f = SHAPES.hasOwnProperty(v.f) ? v.f : 's';
    return {
      f: f,
      n: clamp(Math.round(v.n) || 0, 0, SHAPES[f].maxN),
      a: v.a == null ? TREE.a : treeA(v.a),
      r: v.r == null ? TREE.r : treeR(v.r),
      x: clamp(v.x, -LIMIT, LIMIT),
      y: clamp(v.y, -LIMIT, LIMIT),
      z: clamp(v.z, MIN_ZOOM, MAX_ZOOM)
    };
  }

  // The same view with some fields changed: shape, step and tree knobs ride along unless changed.
  function withView(v, change) {
    var out = { f: v.f, n: v.n, a: v.a, r: v.r, x: v.x, y: v.y, z: v.z };
    for (var k in change) if (Object.prototype.hasOwnProperty.call(change, k)) out[k] = change[k];
    return normalize(out);
  }

  var VM = M.viewMaths({
    spanX: SPAN, spanY: SPAN, minZ: MIN_ZOOM, maxZ: MAX_ZOOM,
    moved: function (v, x, y, z) { return withView(v, { x: x, y: y, z: z }); }
  });

  function homeOf(v) {
    var f = v && SHAPES.hasOwnProperty(v.f) ? v.f : 's', h = SHAPES[f].home;
    return normalize({ f: f, n: v && v.n != null ? v.n : DEFAULT.n, a: v && v.a, r: v && v.r, x: h.x, y: h.y, z: h.z });
  }

  function isHome(v) {
    var h = SHAPES[v.f].home;
    return Math.abs(v.x - h.x) < 1e-12 && Math.abs(v.y - h.y) < 1e-12 && Math.abs(v.z - h.z) < 1e-9;
  }

  // --- the rules ---------------------------------------------------------------------
  // Sierpinski step n: the filled triangles, each [ax, ay, bx, by, cx, cy].
  function sierpinski(n) {
    var tris = [START.slice()];
    for (var k = 0; k < n; k++) {
      var next = [];
      for (var i = 0; i < tris.length; i++) {
        var t = tris[i];
        var abx = (t[0] + t[2]) / 2, aby = (t[1] + t[3]) / 2;
        var bcx = (t[2] + t[4]) / 2, bcy = (t[3] + t[5]) / 2;
        var cax = (t[4] + t[0]) / 2, cay = (t[5] + t[1]) / 2;
        // Keep the three corner triangles; the middle one (abx, bcx, cax) is cut out.
        next.push([t[0], t[1], abx, aby, cax, cay], [abx, aby, t[2], t[3], bcx, bcy], [cax, cay, bcx, bcy, t[4], t[5]]);
      }
      tris = next;
    }
    return tris;
  }

  // Koch step n: the snowflake's corners in order, as [x0, y0, x1, y1, ...] (closed: last joins first).
  var C60 = 0.5, S60 = Math.sqrt(3) / 2;
  function koch(n) {
    var pts = START.slice();
    for (var k = 0; k < n; k++) {
      var next = [], m = pts.length / 2;
      for (var i = 0; i < m; i++) {
        var px = pts[2 * i], py = pts[2 * i + 1];
        var qx = pts[(2 * i + 2) % pts.length], qy = pts[(2 * i + 3) % pts.length];
        var dx = (qx - px) / 3, dy = (qy - py) / 3;
        var ax = px + dx, ay = py + dy, bx = px + 2 * dx, by = py + 2 * dy;
        // The bump points outward: the corners run counter-clockwise, so turn the third by -60°.
        var tx = ax + dx * C60 + dy * S60, ty = ay - dx * S60 + dy * C60;
        next.push(px, py, ax, ay, tx, ty, bx, by);
      }
      pts = next;
    }
    return pts;
  }

  // Tree step n: levels[k] = the 2^k branches grown at step k, each x0, y0, x1, y1 (flat).
  // The trunk runs from (0, 0) straight up, length 1. Every branch end grows two children,
  // turned by +a and -a degrees, r times as long.
  function tree(n, a, r) {
    var rad = a * Math.PI / 180, levels = [], len = 1;
    var tips = [0, 0, Math.PI / 2];  // x, y, heading
    for (var k = 0; k <= n; k++) {
      var seg = [], next = [];
      for (var i = 0; i < tips.length; i += 3) {
        var x = tips[i], y = tips[i + 1], p = tips[i + 2];
        var x1 = x + len * Math.cos(p), y1 = y + len * Math.sin(p);
        seg.push(x, y, x1, y1);
        if (k < n) next.push(x1, y1, p + rad, x1, y1, p - rad);
      }
      levels.push(seg);
      tips = next;
      len *= r;
    }
    return levels;
  }

  // Total branch length of step n: 1 + 2r + (2r)^2 + ... + (2r)^n.
  function treeLength(n, r) {
    var q = 2 * r;
    return Math.abs(q - 1) < 1e-12 ? n + 1 : (Math.pow(q, n + 1) - 1) / (q - 1);
  }

  function bbox(flat) {
    var b = [Infinity, Infinity, -Infinity, -Infinity];
    for (var i = 0; i < flat.length; i += 2) {
      if (flat[i] < b[0]) b[0] = flat[i];
      if (flat[i] > b[2]) b[2] = flat[i];
      if (flat[i + 1] < b[1]) b[1] = flat[i + 1];
      if (flat[i + 1] > b[3]) b[3] = flat[i + 1];
    }
    return b;
  }

  // Fit = { cx, cy, s }: view point = ((x - cx) * s, (y - cy) * s). One scale: no stretch.
  function fitBox(b) {
    var s = FIT / Math.max(b[2] - b[0], b[3] - b[1], 1e-9);
    return { cx: (b[0] + b[2]) / 2, cy: (b[1] + b[3]) / 2, s: s, box: b };
  }
  var fitCache = {};
  // The tree is fitted on its last step, so stepping never moves or rescales the picture.
  function treeFit(a, r) {
    var key = a + ',' + r;
    if (!fitCache[key]) fitCache[key] = fitBox(bbox([].concat.apply([], tree(SHAPES.t.maxN, a, r))));
    return fitCache[key];
  }

  // Barnsley's fern: four affine rules (x, y) -> (a x + b y + e, c x + d y + f), picked with weight p.
  var FERN = [
    { a: 0, b: 0, c: 0, d: 0.16, e: 0, f: 0, p: 0.01, name: 'stem' },
    { a: 0.85, b: 0.04, c: -0.04, d: 0.85, e: 0, f: 1.6, p: 0.85, name: 'smaller fern, leaning' },
    { a: 0.2, b: -0.26, c: 0.23, d: 0.22, e: 0, f: 1.6, p: 0.07, name: 'left leaf' },
    { a: -0.15, b: 0.28, c: 0.26, d: 0.24, e: 0, f: 0.44, p: 0.07, name: 'right leaf' }
  ];
  var FERN_BOX = [-2.1820, 0, 2.6558, 9.9983];
  var FERN_FIT = fitBox(FERN_BOX);
  var FERN_SEED = 20261207;
  function fernCount(n) { return 10 * Math.pow(4, n); }
  var fernAll = null;
  // Step n: the first 10*4^n dots of one seeded run, as [x0, y0, x1, y1, ...]. The dot starts at
  // (0, 0), which the stem rule keeps still, so every dot is on the fern from the first one.
  function fern(n) {
    n = clamp(n, 0, SHAPES.b.maxN);
    if (!fernAll) {
      var total = fernCount(SHAPES.b.maxN), pts = new Float64Array(2 * total), s = FERN_SEED >>> 0, x = 0, y = 0;
      for (var i = 0; i < total; i++) {
        // mulberry32: small, fast, same numbers on every device.
        s = (s + 0x6D2B79F5) >>> 0;
        var t = Math.imul(s ^ (s >>> 15), 1 | s);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        var u = ((t ^ (t >>> 14)) >>> 0) / 4294967296, m = FERN[3];
        for (var j = 0, acc = 0; j < 4; j++) { acc += FERN[j].p; if (u < acc) { m = FERN[j]; break; } }
        var nx = m.a * x + m.b * y + m.e, ny = m.c * x + m.d * y + m.f;
        x = nx; y = ny;
        pts[2 * i] = x; pts[2 * i + 1] = y;
      }
      fernAll = pts;
    }
    return fernAll.subarray(0, 2 * fernCount(n));
  }

  function triArea(t) {
    return Math.abs((t[2] - t[0]) * (t[5] - t[1]) - (t[4] - t[0]) * (t[3] - t[1])) / 2;
  }

  function polyArea(p) {
    var a = 0, m = p.length / 2;
    for (var i = 0; i < m; i++) {
      var j = (i + 1) % m;
      a += p[2 * i] * p[2 * j + 1] - p[2 * j] * p[2 * i + 1];
    }
    return Math.abs(a) / 2;
  }

  function perimeter(p) {
    var s = 0, m = p.length / 2;
    for (var i = 0; i < m; i++) {
      var j = (i + 1) % m;
      s += Math.hypot(p[2 * j] - p[2 * i], p[2 * j + 1] - p[2 * i + 1]);
    }
    return s;
  }

  // What the readout counts at step n: triangles (s), edges (k), branches (t), dots (b).
  function count(f, n) {
    if (f === 'k') return 3 * Math.pow(4, n);
    if (f === 't') return Math.pow(2, n + 1) - 1;
    if (f === 'b') return fernCount(n);
    return Math.pow(3, n);
  }

  // --- URL = state (keys f, n, ta, tr, fx, fy, fz; the default view writes nothing) ----
  function parseState(search) {
    var q = M.parseQuery(search);
    var f = SHAPES.hasOwnProperty(q.f) ? q.f : DEFAULT.f;
    var n = /^\d{1,2}$/.test(q.n || '') ? Number(q.n) : DEFAULT.n;
    var a = /^\d{1,2}$/.test(q.ta || '') ? Number(q.ta) : TREE.a;
    var r = num(q.tr);
    if (!isFinite(r)) r = TREE.r;
    var x = num(q.fx), y = num(q.fy), z = num(q.fz);
    if (!(isFinite(x) && isFinite(y) && isFinite(z) && z > 0)) return homeOf({ f: f, n: n, a: a, r: r });
    return normalize({ f: f, n: n, a: a, r: r, x: x, y: y, z: z });
  }

  function serializeState(v) {
    var digits = clamp(Math.ceil(Math.log10(Math.max(1, v.z))) + 6, 6, 17);
    var knobs = v.f === 't' && (v.a !== TREE.a || v.r !== TREE.r);
    var q = [];
    if (v.f !== DEFAULT.f || v.n !== DEFAULT.n || knobs || !isHome(v)) q.push('f=' + v.f, 'n=' + v.n);
    if (knobs) q.push('ta=' + v.a, 'tr=' + v.r);
    if (!isHome(v)) {
      q.push('fx=' + Number(v.x.toPrecision(digits)), 'fy=' + Number(v.y.toPrecision(digits)), 'fz=' + Number(v.z.toPrecision(4)));
    }
    return q.length ? '?' + q.join('&') : '';
  }

  var api = {
    START: START, START_AREA: START_AREA, SHAPES: SHAPES, DEFAULT: DEFAULT, KEYS: KEYS, TREE: TREE,
    FIT: FIT, FERN: FERN, FERN_BOX: FERN_BOX, FERN_FIT: FERN_FIT, MIN_ZOOM: MIN_ZOOM, MAX_ZOOM: MAX_ZOOM,
    unitsPerPx: VM.unitsPerPx, pxToPoint: VM.pxToComplex, pointToPx: VM.complexToPx, zoomAt: VM.zoomAt, pan: VM.pan,
    normalize: normalize, withView: withView, homeOf: homeOf, isHome: isHome,
    sierpinski: sierpinski, koch: koch, tree: tree, treeLength: treeLength, treeFit: treeFit, fern: fern, bbox: bbox,
    triArea: triArea, polyArea: polyArea, perimeter: perimeter, count: count,
    parseState: parseState, serializeState: serializeState
  };

  // --- Browser: vector renderer on a canvas -----------------------------------------
  function mount(opts) {
    var canvas = opts.canvas, stage = opts.stage, onView = opts.onView || function () {};
    var ctx = canvas.getContext('2d', { alpha: false });
    var view = parseState(location.search);
    var W = 0, H = 0, dpr = 1, raf = 0, urlTimer = 0;
    var cache = {};
    var AMBER = '#f5a623', NIGHT = '#0b0b10', NEW = '#ffd27a';

    function shape(f, n) {
      var key = f + n;
      if (!cache[key]) cache[key] = f === 'k' ? koch(n) : sierpinski(n);
      return cache[key];
    }
    var treeCache = { key: '', levels: null };
    function treeLevels(v) {
      var key = v.a + ',' + v.r;
      if (treeCache.key !== key) treeCache = { key: key, levels: tree(SHAPES.t.maxN, v.a, v.r) };
      return treeCache.levels;  // step n draws levels 0..n of the full tree: same branches, no regrow
    }

    function size() {
      var r = canvas.getBoundingClientRect();
      W = Math.max(1, r.width); H = Math.max(1, r.height);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      draw();
    }

    function poly(p) {
      ctx.moveTo(p[0], p[1]);
      for (var i = 2; i < p.length; i += 2) ctx.lineTo(p[i], p[i + 1]);
      ctx.closePath();
    }

    function drawTree(px) {
      var fit = treeFit(view.a, view.r), levels = treeLevels(view), one = px / fit.s;
      ctx.transform(fit.s, 0, 0, fit.s, -fit.cx * fit.s, -fit.cy * fit.s);
      ctx.lineCap = 'round';
      for (var k = 0; k <= view.n; k++) {
        var seg = levels[k];
        ctx.beginPath();
        for (var i = 0; i < seg.length; i += 4) { ctx.moveTo(seg[i], seg[i + 1]); ctx.lineTo(seg[i + 2], seg[i + 3]); }
        // Thickness shrinks with the branch, so a zoomed twig looks like the whole tree.
        ctx.lineWidth = Math.max(one, 0.07 * Math.pow(view.r, k));
        ctx.strokeStyle = k === view.n && k > 0 ? NEW : AMBER;
        ctx.stroke();
      }
    }

    function drawFern(px) {
      var fit = FERN_FIT, pts = fern(view.n), old = view.n > 0 ? 2 * fernCount(view.n - 1) : 0;
      var d = 1.4 * px / fit.s, h = d / 2;
      ctx.transform(fit.s, 0, 0, fit.s, -fit.cx * fit.s, -fit.cy * fit.s);
      // Dots from earlier steps a little dimmer: the newest step's dots land on the same fern.
      ctx.beginPath();
      for (var i = 0; i < old; i += 2) ctx.rect(pts[i] - h, pts[i + 1] - h, d, d);
      ctx.fillStyle = 'rgba(245,166,35,.6)'; ctx.fill();
      ctx.beginPath();
      for (var j = old; j < pts.length; j += 2) ctx.rect(pts[j] - h, pts[j + 1] - h, d, d);
      ctx.fillStyle = view.n > 0 ? NEW : AMBER; ctx.fill();
    }

    function draw() {
      cancelAnimationFrame(raf);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = NIGHT;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      var u = VM.unitsPerPx(view, W, H), s = dpr / u;
      // World units (y up) -> device pixels: one transform, no stretch.
      ctx.setTransform(s, 0, 0, -s, dpr * (W / 2) - view.x * s, dpr * (H / 2) + view.y * s);
      ctx.lineJoin = 'round';
      if (view.f === 't') drawTree(u);
      else if (view.f === 'b') drawFern(u);
      else {
        // The start triangle, faint: where the rule began.
        ctx.beginPath(); poly(START);
        ctx.strokeStyle = 'rgba(245,166,35,.28)'; ctx.lineWidth = 1 * u; ctx.stroke();
        if (view.f === 'k') {
          if (view.n > 0) {  // the step before, faint: where the newest bumps grew
            ctx.beginPath(); poly(shape('k', view.n - 1));
            ctx.setLineDash([4 * u, 4 * u]); ctx.strokeStyle = 'rgba(242,240,234,.3)'; ctx.stroke(); ctx.setLineDash([]);
          }
          ctx.beginPath(); poly(shape('k', view.n));
          ctx.fillStyle = 'rgba(245,166,35,.16)'; ctx.fill();
          ctx.strokeStyle = AMBER; ctx.lineWidth = 1.6 * u; ctx.stroke();
        } else {
          var tris = shape('s', view.n);
          ctx.beginPath();
          for (var i = 0; i < tris.length; i++) poly(tris[i]);
          ctx.fillStyle = AMBER; ctx.fill();
        }
      }
      stage.classList.add('ready');
      stage.setAttribute('aria-busy', 'false');
    }

    function urlFor(v) { return location.pathname + M.mergeSearch(location.search, KEYS, serializeState(v)) + location.hash; }

    function set(next, settle, push) {
      view = normalize(next);
      onView(view);
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(draw);
      if (settle) {
        clearTimeout(urlTimer);
        if (push) history.pushState(null, '', urlFor(view));
        else urlTimer = setTimeout(function () { history.replaceState(null, '', urlFor(view)); }, 250);
      }
    }

    function step(d) {
      var max = SHAPES[view.f].maxN, n = view.n + d;
      if (d > 0 && view.n >= max) n = 0;  // past the last step: start again from the seed
      set(withView(view, { n: clamp(n, 0, max) }), true);
    }

    M.bindGestures(canvas, {
      view: function () { return view; },
      dims: function () { return [W, H]; },
      set: set, zoomAt: VM.zoomAt, pan: VM.pan, home: homeOf,
      key: function (k) {
        if (k === '.' || k === '>' || k === 'n' || k === 'N') { step(1); return true; }
        if (k === ',' || k === '<' || k === 'b' || k === 'B') { step(-1); return true; }
        return false;
      }
    });

    if (window.ResizeObserver) new ResizeObserver(function () {
      var r = canvas.getBoundingClientRect();
      if (Math.abs(r.width - W) > 0.5 || Math.abs(r.height - H) > 0.5) size();
    }).observe(canvas);
    else window.addEventListener('resize', size);

    window.addEventListener('popstate', function () { set(parseState(location.search), false); });

    size();
    onView(view);
    return {
      zoomIn: function () { set(VM.zoomAt(view, W / 2, H / 2, 2, W, H), true); },
      zoomOut: function () { set(VM.zoomAt(view, W / 2, H / 2, 0.5, W, H), true); },
      home: function () { set(homeOf(view), true); },
      more: function () { step(1); },
      less: function () { step(-1); },
      setStep: function (n) { set(withView(view, { n: n }), true); },
      setShape: function (f) { if (f !== view.f) set(homeOf(withView(view, { f: f })), true, true); },
      setTree: function (a, r) { set(withView(view, { a: a, r: r }), true); },
      view: function () { return view; }
    };
  }

  api.mount = mount;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.OpenMathRule = api;
})(typeof window !== 'undefined' ? window : this);
