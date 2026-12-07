/* OpenMath — "one rule, repeated": the Sierpinski triangle and the Koch snowflake.
 * Both start from the same triangle (side 2, centre at the origin, y up).
 *  - Sierpinski: cut the middle triangle out of every triangle; repeat. Step n has 3^n triangles,
 *    each 1/4^n of the start, so (3/4)^n of the area is left.
 *  - Koch: replace the middle third of every edge with a bump; repeat. Step n has 3*4^n edges,
 *    the perimeter grows by 4/3 each step, the area settles at 8/5 of the start triangle.
 * View maths (no stretch, zoom keeps the finger point still), gestures and the shared-URL pattern
 * come from mandel.js (window.OpenMathMandel): one copy for every exhibit.
 * URL keys owned here: f (s | k), n (step), fx, fy, fz (view). Other exhibits' keys are left alone.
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
    k: { maxN: 7, home: { x: 0, y: 0, z: 1 } }
  };
  var DEFAULT = { f: 's', n: 3 };
  var SPAN = 2.7;  // units across / down at z = 1: the whole shape plus a margin, at any width
  var MIN_ZOOM = 0.5, MAX_ZOOM = 1000;
  var LIMIT = 1.6;
  var KEYS = ['f', 'n', 'fx', 'fy', 'fz'];

  function normalize(v) {
    var f = v.f === 'k' ? 'k' : 's';
    return {
      f: f,
      n: clamp(Math.round(v.n) || 0, 0, SHAPES[f].maxN),
      x: clamp(v.x, -LIMIT, LIMIT),
      y: clamp(v.y, -LIMIT, LIMIT),
      z: clamp(v.z, MIN_ZOOM, MAX_ZOOM)
    };
  }

  var VM = M.viewMaths({
    spanX: SPAN, spanY: SPAN, minZ: MIN_ZOOM, maxZ: MAX_ZOOM,
    moved: function (v, x, y, z) { return normalize({ f: v.f, n: v.n, x: x, y: y, z: z }); }
  });

  function homeOf(v) {
    var f = v && v.f === 'k' ? 'k' : 's', h = SHAPES[f].home;
    return normalize({ f: f, n: v && v.n != null ? v.n : DEFAULT.n, x: h.x, y: h.y, z: h.z });
  }

  function isHome(v) {
    var h = SHAPES[v.f].home;
    return Math.abs(v.x - h.x) < 1e-12 && Math.abs(v.y - h.y) < 1e-12 && Math.abs(v.z - h.z) < 1e-9;
  }

  // --- the two rules -----------------------------------------------------------------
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

  // What the readout counts: triangles (Sierpinski) or edges (Koch) at step n.
  function count(f, n) { return f === 'k' ? 3 * Math.pow(4, n) : Math.pow(3, n); }

  // --- URL = state (keys f, n, fx, fy, fz; the default view writes nothing) -----------
  function parseState(search) {
    var q = M.parseQuery(search);
    var f = q.f === 'k' || q.f === 's' ? q.f : DEFAULT.f;
    var n = /^\d{1,2}$/.test(q.n || '') ? Number(q.n) : DEFAULT.n;
    var x = num(q.fx), y = num(q.fy), z = num(q.fz);
    if (!(isFinite(x) && isFinite(y) && isFinite(z) && z > 0)) return homeOf({ f: f, n: n });
    return normalize({ f: f, n: n, x: x, y: y, z: z });
  }

  function serializeState(v) {
    var digits = clamp(Math.ceil(Math.log10(Math.max(1, v.z))) + 6, 6, 17);
    var q = [];
    if (v.f !== DEFAULT.f || v.n !== DEFAULT.n || !isHome(v)) q.push('f=' + v.f, 'n=' + v.n);
    if (!isHome(v)) {
      q.push('fx=' + Number(v.x.toPrecision(digits)), 'fy=' + Number(v.y.toPrecision(digits)), 'fz=' + Number(v.z.toPrecision(4)));
    }
    return q.length ? '?' + q.join('&') : '';
  }

  var api = {
    START: START, START_AREA: START_AREA, SHAPES: SHAPES, DEFAULT: DEFAULT, KEYS: KEYS,
    MIN_ZOOM: MIN_ZOOM, MAX_ZOOM: MAX_ZOOM,
    unitsPerPx: VM.unitsPerPx, pxToPoint: VM.pxToComplex, pointToPx: VM.complexToPx, zoomAt: VM.zoomAt, pan: VM.pan,
    normalize: normalize, homeOf: homeOf, isHome: isHome,
    sierpinski: sierpinski, koch: koch, triArea: triArea, polyArea: polyArea, perimeter: perimeter, count: count,
    parseState: parseState, serializeState: serializeState
  };

  // --- Browser: vector renderer on a canvas -----------------------------------------
  function mount(opts) {
    var canvas = opts.canvas, stage = opts.stage, onView = opts.onView || function () {};
    var ctx = canvas.getContext('2d', { alpha: false });
    var view = parseState(location.search);
    var W = 0, H = 0, dpr = 1, raf = 0, urlTimer = 0;
    var cache = {};
    var AMBER = '#f5a623', NIGHT = '#0b0b10';

    function shape(f, n) {
      var key = f + n;
      if (!cache[key]) cache[key] = f === 'k' ? koch(n) : sierpinski(n);
      return cache[key];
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

    function draw() {
      cancelAnimationFrame(raf);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = NIGHT;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      var u = VM.unitsPerPx(view, W, H), s = dpr / u;
      // World units (y up) -> device pixels: one transform, no stretch.
      ctx.setTransform(s, 0, 0, -s, dpr * (W / 2) - view.x * s, dpr * (H / 2) + view.y * s);
      ctx.lineJoin = 'round';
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
      if (d > 0 && view.n >= max) n = 0;  // past the last step: start again from the triangle
      set({ f: view.f, n: clamp(n, 0, max), x: view.x, y: view.y, z: view.z }, true);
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
      setStep: function (n) { set({ f: view.f, n: n, x: view.x, y: view.y, z: view.z }, true); },
      setShape: function (f) { if (f !== view.f) set(homeOf({ f: f, n: view.n }), true, true); },
      view: function () { return view; }
    };
  }

  api.mount = mount;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.OpenMathRule = api;
})(typeof window !== 'undefined' ? window : this);
