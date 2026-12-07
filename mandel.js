/* OpenMath — Mandelbrot explorer core.
 * One formula: z -> z^2 + c, starting from z = 0. A point c is in the set when z never escapes.
 * Rules (test.js fails if any breaks):
 *  - The whole set is on screen when the page opens (zoom 1 fits it at any width, no stretch:
 *    one complex unit is the same number of pixels across and down).
 *  - Zooming keeps the point under the finger / cursor still.
 *  - The URL is the state: ?x=&y=&z= round-trips; bad or missing values fall back to the whole set.
 *  - Zoom stops at MAX_ZOOM, where 64-bit numbers run out of digits, instead of showing mush.
 * Plain script, no build, no dependencies. Exposes window.OpenMathMandel and module.exports for tests.
 */
(function (root) {
  'use strict';

  // The set lives in real [-2, 0.47], imaginary [-1.12, 1.12]; HOME frames it with a margin.
  var HOME = { x: -0.75, y: 0, z: 1 };
  var SPAN_X = 3.0;  // complex units across at zoom 1 (if width-limited)
  var SPAN_Y = 2.6;  // complex units down at zoom 1 (if height-limited)
  var MIN_ZOOM = 0.5;
  var MAX_ZOOM = 1e12;
  var LIMIT_X = [-3, 2];
  var LIMIT_Y = [-2, 2];

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

  // Complex units per CSS pixel for a view on a w x h viewport. Same in x and y: no stretch.
  function unitsPerPx(view, w, h) {
    return Math.max(SPAN_X / w, SPAN_Y / h) / view.z;
  }

  function pxToComplex(view, px, py, w, h) {
    var u = unitsPerPx(view, w, h);
    return { re: view.x + (px - w / 2) * u, im: view.y - (py - h / 2) * u };
  }

  function complexToPx(view, re, im, w, h) {
    var u = unitsPerPx(view, w, h);
    return { px: w / 2 + (re - view.x) / u, py: h / 2 - (im - view.y) / u };
  }

  function normalize(view) {
    return {
      x: clamp(view.x, LIMIT_X[0], LIMIT_X[1]),
      y: clamp(view.y, LIMIT_Y[0], LIMIT_Y[1]),
      z: clamp(view.z, MIN_ZOOM, MAX_ZOOM)
    };
  }

  // Zoom by factor while the complex point under (px, py) stays under (px, py).
  function zoomAt(view, px, py, factor, w, h) {
    var z = clamp(view.z * factor, MIN_ZOOM, MAX_ZOOM);
    var anchor = pxToComplex(view, px, py, w, h);
    var u = unitsPerPx({ x: 0, y: 0, z: z }, w, h);
    return normalize({ x: anchor.re - (px - w / 2) * u, y: anchor.im + (py - h / 2) * u, z: z });
  }

  // Drag the picture by (dx, dy) CSS pixels.
  function pan(view, dx, dy, w, h) {
    var u = unitsPerPx(view, w, h);
    return normalize({ x: view.x - dx * u, y: view.y + dy * u, z: view.z });
  }

  // Deeper zooms need more steps before we can tell "inside" from "slow to escape".
  function maxIterFor(z) {
    return Math.round(clamp(120 + 60 * Math.log2(Math.max(1, z)), 120, 3000));
  }

  // Smooth escape count for c = (cx, cy); -1 when c stays bounded for maxIter steps (inside the set).
  function escape(cx, cy, maxIter) {
    // Skip the two biggest regions outright: the main cardioid and the period-2 bulb.
    var q = (cx - 0.25) * (cx - 0.25) + cy * cy;
    if (q * (q + (cx - 0.25)) <= 0.25 * cy * cy) return -1;
    if ((cx + 1) * (cx + 1) + cy * cy <= 0.0625) return -1;
    var x = 0, y = 0, x2 = 0, y2 = 0, i = 0;
    while (i < maxIter && x2 + y2 <= 256) {
      y = 2 * x * y + cy;
      x = x2 - y2 + cx;
      x2 = x * x; y2 = y * y;
      i++;
    }
    if (i >= maxIter) return -1;
    // Continuous colouring: fractional part from how far past the escape radius z landed.
    return i + 1 - Math.log(Math.log(Math.sqrt(x2 + y2))) / Math.LN2;
  }

  // Palette on the page's own night + amber: inside is the page background.
  var INSIDE = [11, 11, 16];
  var STOPS = [
    [0.00, [16, 14, 34]],
    [0.18, [58, 32, 92]],
    [0.42, [196, 88, 40]],
    [0.62, [245, 166, 35]],
    [0.80, [255, 236, 190]],
    [1.00, [16, 14, 34]]
  ];

  function colour(n) {
    if (n < 0) return INSIDE;
    var t = (Math.sqrt(Math.max(0, n)) / 6) % 1;
    for (var k = 1; k < STOPS.length; k++) {
      if (t <= STOPS[k][0]) {
        var a = STOPS[k - 1], b = STOPS[k], f = (t - a[0]) / (b[0] - a[0]);
        return [
          Math.round(a[1][0] + (b[1][0] - a[1][0]) * f),
          Math.round(a[1][1] + (b[1][1] - a[1][1]) * f),
          Math.round(a[1][2] + (b[1][2] - a[1][2]) * f)
        ];
      }
    }
    return STOPS[STOPS.length - 1][1];
  }

  // --- URL = state -------------------------------------------------------------
  function num(s) {
    if (typeof s !== 'string' || !/^-?\d+(\.\d+)?(e[-+]?\d+)?$/i.test(s)) return NaN;
    return Number(s);
  }

  function parseState(search) {
    var q = {};
    String(search || '').replace(/^\?/, '').split('&').forEach(function (kv) {
      if (!kv) return;
      var i = kv.indexOf('=');
      var k = decodeURIComponent(i < 0 ? kv : kv.slice(0, i));
      q[k] = i < 0 ? '' : decodeURIComponent(kv.slice(i + 1));
    });
    var x = num(q.x), y = num(q.y), z = num(q.z);
    if (!isFinite(x) || !isFinite(y) || !isFinite(z) || z <= 0) return { x: HOME.x, y: HOME.y, z: HOME.z };
    return normalize({ x: x, y: y, z: z });
  }

  // Enough digits that a shared link lands on the same pixels at this depth.
  function serializeState(view) {
    var digits = clamp(Math.ceil(Math.log10(Math.max(1, view.z))) + 6, 6, 17);
    return '?x=' + Number(view.x.toPrecision(digits)) +
      '&y=' + Number(view.y.toPrecision(digits)) +
      '&z=' + Number(view.z.toPrecision(4));
  }

  function isHome(view) {
    return Math.abs(view.x - HOME.x) < 1e-12 && Math.abs(view.y - HOME.y) < 1e-12 && Math.abs(view.z - HOME.z) < 1e-9;
  }

  var api = {
    HOME: HOME, MIN_ZOOM: MIN_ZOOM, MAX_ZOOM: MAX_ZOOM,
    unitsPerPx: unitsPerPx, pxToComplex: pxToComplex, complexToPx: complexToPx,
    zoomAt: zoomAt, pan: pan, normalize: normalize,
    maxIterFor: maxIterFor, escape: escape, colour: colour,
    parseState: parseState, serializeState: serializeState, isHome: isHome
  };

  // --- Browser: canvas explorer ---------------------------------------------------
  function mount(opts) {
    var canvas = opts.canvas, stage = opts.stage, onView = opts.onView || function () {};
    var ctx = canvas.getContext('2d', { alpha: false });
    var shot = document.createElement('canvas');      // last finished picture
    var shotCtx = shot.getContext('2d', { alpha: false });
    var shotView = null;
    var view = parseState(location.search);
    var W = 0, H = 0, dpr = 1;
    var job = 0, raf = 0, urlTimer = 0;

    function size() {
      var r = canvas.getBoundingClientRect();
      W = Math.max(1, r.width); H = Math.max(1, r.height);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      shotView = null;
      render();
    }

    // Instant feedback: redraw the last picture moved/scaled to the current view.
    function preview() {
      ctx.fillStyle = 'rgb(' + INSIDE.join(',') + ')';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      if (!shotView) return;
      var tl = complexToPx(view, shotView.re0, shotView.im0, W, H);
      var br = complexToPx(view, shotView.re1, shotView.im1, W, H);
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(shot, tl.px * dpr, tl.py * dpr, (br.px - tl.px) * dpr, (br.py - tl.py) * dpr);
    }

    // Progressive render: a coarse pass (8 px blocks) then full resolution, a few rows per frame.
    function render() {
      var id = ++job;
      cancelAnimationFrame(raf);
      preview();
      var cw = canvas.width, ch = canvas.height;
      var u = unitsPerPx(view, W, H) / dpr;
      var re0 = view.x - (cw / 2) * u, im0 = view.y + (ch / 2) * u;
      var maxIter = maxIterFor(view.z);
      var passes = [8, 1], pass = 0, row = 0;
      var img = ctx.createImageData(cw, ch), data = img.data;
      stage.setAttribute('aria-busy', 'true');

      function step() {
        if (id !== job) return;
        var block = passes[pass], t0 = performance.now();
        while (row < ch && performance.now() - t0 < 12) {
          var cy = im0 - (row + block / 2) * u;
          for (var col = 0; col < cw; col += block) {
            var c = colour(escape(re0 + (col + block / 2) * u, cy, maxIter));
            if (block === 1) {
              var o = (row * cw + col) * 4;
              data[o] = c[0]; data[o + 1] = c[1]; data[o + 2] = c[2]; data[o + 3] = 255;
            } else {
              ctx.fillStyle = 'rgb(' + c[0] + ',' + c[1] + ',' + c[2] + ')';
              ctx.fillRect(col, row, block, block);
            }
          }
          row += block;
        }
        if (block === 1) ctx.putImageData(img, 0, 0, 0, 0, cw, row);
        if (row >= ch) {
          if (pass === 0) stage.classList.add('ready');
          pass++; row = 0;
          if (pass >= passes.length) {
            shot.width = cw; shot.height = ch;
            shotCtx.drawImage(canvas, 0, 0);
            shotView = { re0: re0, im0: im0, re1: re0 + cw * u, im1: im0 - ch * u };
            stage.setAttribute('aria-busy', 'false');
            return;
          }
        }
        raf = requestAnimationFrame(step);
      }
      raf = requestAnimationFrame(step);
    }

    function set(next, settle) {
      view = next;
      onView(view);
      if (settle) {
        render();
        clearTimeout(urlTimer);
        urlTimer = setTimeout(function () {
          var q = isHome(view) ? location.pathname : serializeState(view);
          history.replaceState(null, '', q + location.hash);
        }, 250);
      } else {
        cancelAnimationFrame(raf); job++;
        preview();
      }
    }

    // Pointers: one finger drags, two fingers pinch, a quick tap zooms in 2x where you tapped.
    var pts = {}, gesture = null, settleTimer = 0;
    function local(e) { var r = canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
    function list() { return Object.keys(pts).map(function (k) { return pts[k]; }); }

    canvas.addEventListener('pointerdown', function (e) {
      canvas.setPointerCapture(e.pointerId);
      pts[e.pointerId] = local(e);
      var p = list();
      gesture = { start: Date.now(), origin: pts[e.pointerId], moved: p.length > 1, pinch: p.length > 1 };
      if (p.length === 2) gesture.dist = Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y);
    });
    canvas.addEventListener('pointermove', function (e) {
      if (!pts[e.pointerId] || !gesture) return;
      var before = list(), prev = pts[e.pointerId], now = local(e);
      pts[e.pointerId] = now;
      if (before.length === 1) {
        if (!gesture.moved) {
          // A few pixels of finger wobble is still a tap.
          if (Math.hypot(now.x - gesture.origin.x, now.y - gesture.origin.y) < 6) { pts[e.pointerId] = prev; return; }
          gesture.moved = true;
        }
        set(pan(view, now.x - prev.x, now.y - prev.y, W, H), false);
      } else if (before.length === 2) {
        var p = list();
        var mid = { x: (p[0].x + p[1].x) / 2, y: (p[0].y + p[1].y) / 2 };
        var oldMid = { x: mid.x - (now.x - prev.x) / 2, y: mid.y - (now.y - prev.y) / 2 };
        var d = Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y);
        var v = pan(view, mid.x - oldMid.x, mid.y - oldMid.y, W, H);
        if (gesture.dist > 0) v = zoomAt(v, mid.x, mid.y, d / gesture.dist, W, H);
        gesture.dist = d;
        set(v, false);
      }
    });
    function up(e) {
      if (!pts[e.pointerId]) return;
      var p = pts[e.pointerId];
      delete pts[e.pointerId];
      if (gesture && !gesture.moved && !gesture.pinch && Date.now() - gesture.start < 350 && !list().length) {
        set(zoomAt(view, p.x, p.y, 2, W, H), true);
      } else if (!list().length) {
        set(view, true);
      } else if (list().length === 1 && gesture) {
        gesture.dist = 0;
      }
      if (!list().length) gesture = null;
    }
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', up);

    canvas.addEventListener('wheel', function (e) {
      e.preventDefault();
      var p = local(e);
      var f = Math.exp(-e.deltaY * (e.deltaMode === 1 ? 0.05 : 0.0018));
      set(zoomAt(view, p.x, p.y, f, W, H), false);
      clearTimeout(settleTimer);
      settleTimer = setTimeout(function () { set(view, true); }, 160);
    }, { passive: false });

    canvas.addEventListener('keydown', function (e) {
      var k = e.key, s = 40, v = null;
      if (k === 'ArrowLeft') v = pan(view, s, 0, W, H);
      else if (k === 'ArrowRight') v = pan(view, -s, 0, W, H);
      else if (k === 'ArrowUp') v = pan(view, 0, s, W, H);
      else if (k === 'ArrowDown') v = pan(view, 0, -s, W, H);
      else if (k === '+' || k === '=') v = zoomAt(view, W / 2, H / 2, 2, W, H);
      else if (k === '-' || k === '_') v = zoomAt(view, W / 2, H / 2, 0.5, W, H);
      else if (k === '0' || k === 'Home') v = { x: HOME.x, y: HOME.y, z: HOME.z };
      if (v) { e.preventDefault(); set(v, true); }
    });

    if (window.ResizeObserver) new ResizeObserver(function () {
      var r = canvas.getBoundingClientRect();
      if (Math.abs(r.width - W) > 0.5 || Math.abs(r.height - H) > 0.5) size();
    }).observe(canvas);
    else window.addEventListener('resize', size);

    window.addEventListener('popstate', function () { set(parseState(location.search), true); });

    size();
    onView(view);
    return {
      zoomIn: function () { set(zoomAt(view, W / 2, H / 2, 2, W, H), true); },
      zoomOut: function () { set(zoomAt(view, W / 2, H / 2, 0.5, W, H), true); },
      home: function () { set({ x: HOME.x, y: HOME.y, z: HOME.z }, true); },
      view: function () { return view; }
    };
  }

  api.mount = mount;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.OpenMathMandel = api;
})(typeof window !== 'undefined' ? window : this);
