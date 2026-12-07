/* OpenMath — Mandelbrot explorer core.
 * One formula: z -> z^2 + c, starting from z = 0. A point c is in the set when z never escapes.
 * Rules (test.js fails if any breaks):
 *  - The whole set is on screen when the page opens (zoom 1 fits it at any width, no stretch:
 *    one complex unit is the same number of pixels across and down).
 *  - Zooming keeps the point under the finger / cursor still.
 *  - The URL is the state: ?x=&y=&z= round-trips; bad or missing values fall back to the whole set.
 *  - Zoom stops at MAX_ZOOM, where 64-bit numbers run out of digits, instead of showing mush.
 * Julia mode (same formula, flipped): c is fixed, every pixel is the starting z. A view with
 * j=1 carries its c as cx, cy; the URL adds ?j=1&cx=&cy=. Long-press (or "Julia here") on the
 * Mandelbrot view opens the Julia set of that point. One renderer, one view maths, one URL for both.
 * Shared with rule.js: viewMaths (no-stretch view, finger-anchored zoom), bindGestures, mergeSearch (one URL, each
 * exhibit owns its keys).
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
  // Every Julia set of a c in the Mandelbrot set lies inside |z| <= 2; JULIA_HOME frames that square.
  var JULIA_HOME = { x: 0, y: 0, z: 0.62 };
  var JULIA_LIMIT = [-2.5, 2.5];
  var C_LIMIT = 2;  // |cx|, |cy| beyond 2 escape at once: nothing to see

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

  // View maths for any picture on a plane: a view is { x, y, z } (centre + zoom). One unit is the
  // same number of CSS pixels across and down (no stretch); zoom keeps the point under the finger.
  // frame: { spanX, spanY } = units across / down at z = 1, { minZ, maxZ }, and
  // moved(view, x, y, z) -> the view at a new position (keeps the view's own extras, clamps).
  // The Mandelbrot/Julia explorer and the rule-repeated exhibit (rule.js) share this one copy.
  function viewMaths(frame) {
    function unitsPerPx(view, w, h) {
      return Math.max(frame.spanX / w, frame.spanY / h) / view.z;
    }
    function pxToComplex(view, px, py, w, h) {
      var u = unitsPerPx(view, w, h);
      return { re: view.x + (px - w / 2) * u, im: view.y - (py - h / 2) * u };
    }
    function complexToPx(view, re, im, w, h) {
      var u = unitsPerPx(view, w, h);
      return { px: w / 2 + (re - view.x) / u, py: h / 2 - (im - view.y) / u };
    }
    // Zoom by factor while the point under (px, py) stays under (px, py).
    function zoomAt(view, px, py, factor, w, h) {
      var z = clamp(view.z * factor, frame.minZ, frame.maxZ);
      var anchor = pxToComplex(view, px, py, w, h);
      var u = unitsPerPx({ x: 0, y: 0, z: z }, w, h);
      return frame.moved(view, anchor.re - (px - w / 2) * u, anchor.im + (py - h / 2) * u, z);
    }
    // Drag the picture by (dx, dy) CSS pixels.
    function pan(view, dx, dy, w, h) {
      var u = unitsPerPx(view, w, h);
      return frame.moved(view, view.x - dx * u, view.y + dy * u, view.z);
    }
    return { unitsPerPx: unitsPerPx, pxToComplex: pxToComplex, complexToPx: complexToPx, zoomAt: zoomAt, pan: pan };
  }

  var VM = viewMaths({ spanX: SPAN_X, spanY: SPAN_Y, minZ: MIN_ZOOM, maxZ: MAX_ZOOM, moved: moved });
  var unitsPerPx = VM.unitsPerPx, pxToComplex = VM.pxToComplex, complexToPx = VM.complexToPx;
  var zoomAt = VM.zoomAt, pan = VM.pan;

  function normalize(view) {
    if (view.j) {
      return {
        x: clamp(view.x, JULIA_LIMIT[0], JULIA_LIMIT[1]),
        y: clamp(view.y, JULIA_LIMIT[0], JULIA_LIMIT[1]),
        z: clamp(view.z, MIN_ZOOM, MAX_ZOOM),
        j: 1, cx: clamp(view.cx, -C_LIMIT, C_LIMIT), cy: clamp(view.cy, -C_LIMIT, C_LIMIT)
      };
    }
    return {
      x: clamp(view.x, LIMIT_X[0], LIMIT_X[1]),
      y: clamp(view.y, LIMIT_Y[0], LIMIT_Y[1]),
      z: clamp(view.z, MIN_ZOOM, MAX_ZOOM)
    };
  }

  // Same mode (and same c) as view, new position.
  function moved(view, x, y, z) {
    return normalize(view.j ? { x: x, y: y, z: z, j: 1, cx: view.cx, cy: view.cy } : { x: x, y: y, z: z });
  }

  function homeOf(view) {
    return view && view.j ? normalize({ x: JULIA_HOME.x, y: JULIA_HOME.y, z: JULIA_HOME.z, j: 1, cx: view.cx, cy: view.cy })
      : { x: HOME.x, y: HOME.y, z: HOME.z };
  }

  // Enough digits for c that it lands on the same pixel at this zoom, and no more (clean links).
  function cDigits(z) { return clamp(Math.ceil(Math.log10(Math.max(1, z))) + 6, 6, 17); }

  // The Julia set of the Mandelbrot point under (px, py): whole Julia set, c rounded to pixel precision.
  function juliaAt(view, px, py, w, h) {
    var c = pxToComplex(view, px, py, w, h), d = cDigits(view.z);
    return homeOf({ j: 1, cx: Number(c.re.toPrecision(d)), cy: Number(c.im.toPrecision(d)) });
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

  // Julia: c fixed, z starts at the pixel (zx, zy). Same escape radius and smooth count as escape().
  function escapeJulia(zx, zy, cx, cy, maxIter) {
    var x = zx, y = zy, x2 = x * x, y2 = y * y, i = 0;
    while (i < maxIter && x2 + y2 <= 256) {
      y = 2 * x * y + cy;
      x = x2 - y2 + cx;
      x2 = x * x; y2 = y * y;
      i++;
    }
    if (i >= maxIter) return -1;
    return i + 1 - Math.log(Math.log(Math.sqrt(x2 + y2))) / Math.LN2;
  }

  // One sampler for the renderer: the view's mode picks the formula's free variable.
  function sample(view, re, im, maxIter) {
    return view.j ? escapeJulia(re, im, view.cx, view.cy, maxIter) : escape(re, im, maxIter);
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

  function pairs(search) {
    var out = [];
    String(search || '').replace(/^\?/, '').split('&').forEach(function (kv) {
      if (!kv) return;
      var i = kv.indexOf('=');
      try {
        out.push([decodeURIComponent(i < 0 ? kv : kv.slice(0, i)), i < 0 ? '' : decodeURIComponent(kv.slice(i + 1))]);
      } catch (e) { /* malformed escape: ignore that pair */ }
    });
    return out;
  }

  function parseQuery(search) {
    var q = {};
    pairs(search).forEach(function (p) { q[p[0]] = p[1]; });
    return q;
  }

  // Several exhibits share one URL: each owns its keys and rewrites only those.
  // own is the exhibit's own query ('' or '?a=1&b=2'); other exhibits' pairs are kept as they are.
  function mergeSearch(search, ownedKeys, own) {
    var keep = pairs(search).filter(function (p) { return ownedKeys.indexOf(p[0]) < 0; })
      .map(function (p) { return encodeURIComponent(p[0]) + '=' + encodeURIComponent(p[1]); });
    var mine = String(own || '').replace(/^\?/, '');
    var all = (mine ? [mine] : []).concat(keep);
    return all.length ? '?' + all.join('&') : '';
  }

  var KEYS = ['x', 'y', 'z', 'j', 'cx', 'cy'];

  function parseState(search) {
    var q = parseQuery(search);
    var x = num(q.x), y = num(q.y), z = num(q.z);
    var xyzOk = isFinite(x) && isFinite(y) && isFinite(z) && z > 0;
    if (q.j === '1') {
      var cx = num(q.cx), cy = num(q.cy);
      if (!isFinite(cx) || !isFinite(cy)) return { x: HOME.x, y: HOME.y, z: HOME.z };
      var jv = { j: 1, cx: cx, cy: cy };
      return xyzOk ? normalize({ x: x, y: y, z: z, j: 1, cx: cx, cy: cy }) : homeOf(normalize(jv));
    }
    if (!xyzOk) return { x: HOME.x, y: HOME.y, z: HOME.z };
    return normalize({ x: x, y: y, z: z });
  }

  // Enough digits that a shared link lands on the same pixels at this depth.
  function serializeState(view) {
    var digits = cDigits(view.z);
    var xyz = 'x=' + Number(view.x.toPrecision(digits)) +
      '&y=' + Number(view.y.toPrecision(digits)) +
      '&z=' + Number(view.z.toPrecision(4));
    if (!view.j) return '?' + xyz;
    var jq = '?j=1&cx=' + view.cx + '&cy=' + view.cy;  // c kept exact: it is the picture's identity
    return isHome(view) ? jq : jq + '&' + xyz;
  }

  // At its mode's home framing (whole Mandelbrot set, or whole Julia set of its c).
  function isHome(view) {
    var h = view.j ? JULIA_HOME : HOME;
    return Math.abs(view.x - h.x) < 1e-12 && Math.abs(view.y - h.y) < 1e-12 && Math.abs(view.z - h.z) < 1e-9;
  }

  var api = {
    HOME: HOME, JULIA_HOME: JULIA_HOME, MIN_ZOOM: MIN_ZOOM, MAX_ZOOM: MAX_ZOOM,
    unitsPerPx: unitsPerPx, pxToComplex: pxToComplex, complexToPx: complexToPx,
    zoomAt: zoomAt, pan: pan, normalize: normalize, homeOf: homeOf, juliaAt: juliaAt,
    maxIterFor: maxIterFor, escape: escape, escapeJulia: escapeJulia, sample: sample, colour: colour,
    parseState: parseState, serializeState: serializeState, isHome: isHome,
    viewMaths: viewMaths, clamp: clamp, num: num, parseQuery: parseQuery, mergeSearch: mergeSearch, KEYS: KEYS,
    bindGestures: bindGestures
  };

  // --- Touch / mouse / keyboard, shared by every exhibit canvas ----------------------
  // One finger drags, two fingers pinch, a quick tap zooms in 2x where you tapped, wheel zooms
  // at the cursor, arrows / + / - / 0 work from the keyboard. o: { view(), dims() -> [W, H],
  // set(view, settle), zoomAt, pan, home(view), longPress(x, y) -> handled?, key(k) -> handled? }.
  function bindGestures(canvas, o) {
    var pts = {}, gesture = null, settleTimer = 0, pressTimer = 0;
    var LONG_PRESS = 500;
    function local(e) { var r = canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
    function list() { return Object.keys(pts).map(function (k) { return pts[k]; }); }
    function W() { return o.dims()[0]; }
    function H() { return o.dims()[1]; }

    canvas.addEventListener('pointerdown', function (e) {
      canvas.setPointerCapture(e.pointerId);
      pts[e.pointerId] = local(e);
      var p = list();
      gesture = { start: Date.now(), origin: pts[e.pointerId], moved: p.length > 1, pinch: p.length > 1 };
      if (p.length === 2) gesture.dist = Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y);
      clearTimeout(pressTimer);
      if (p.length === 1 && o.longPress && e.button === 0) {
        var g = gesture, at = pts[e.pointerId];
        pressTimer = setTimeout(function () {
          if (gesture !== g || g.moved || g.pinch) return;
          if (!o.longPress(at.x, at.y)) return;
          g.done = true;
          if (navigator.vibrate) try { navigator.vibrate(12); } catch (err) {}
        }, LONG_PRESS);
      }
    });
    // Long press must not open the browser's image menu / callout.
    canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    canvas.addEventListener('pointermove', function (e) {
      if (!pts[e.pointerId] || !gesture) return;
      var before = list(), prev = pts[e.pointerId], now = local(e), view = o.view();
      pts[e.pointerId] = now;
      if (before.length === 1) {
        if (!gesture.moved) {
          // A few pixels of finger wobble is still a tap.
          if (Math.hypot(now.x - gesture.origin.x, now.y - gesture.origin.y) < 6) { pts[e.pointerId] = prev; return; }
          gesture.moved = true; clearTimeout(pressTimer);
        }
        o.set(o.pan(view, now.x - prev.x, now.y - prev.y, W(), H()), false);
      } else if (before.length === 2) {
        var p = list();
        var mid = { x: (p[0].x + p[1].x) / 2, y: (p[0].y + p[1].y) / 2 };
        var oldMid = { x: mid.x - (now.x - prev.x) / 2, y: mid.y - (now.y - prev.y) / 2 };
        var d = Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y);
        var v = o.pan(view, mid.x - oldMid.x, mid.y - oldMid.y, W(), H());
        if (gesture.dist > 0) v = o.zoomAt(v, mid.x, mid.y, d / gesture.dist, W(), H());
        gesture.dist = d;
        o.set(v, false);
      }
    });
    function up(e) {
      if (!pts[e.pointerId]) return;
      var p = pts[e.pointerId];
      delete pts[e.pointerId];
      clearTimeout(pressTimer);
      if (gesture && gesture.done) {
        // the long press already acted
      } else if (gesture && !gesture.moved && !gesture.pinch && Date.now() - gesture.start < 350 && !list().length) {
        o.set(o.zoomAt(o.view(), p.x, p.y, 2, W(), H()), true);
      } else if (!list().length) {
        o.set(o.view(), true);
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
      o.set(o.zoomAt(o.view(), p.x, p.y, f, W(), H()), false);
      clearTimeout(settleTimer);
      settleTimer = setTimeout(function () { o.set(o.view(), true); }, 160);
    }, { passive: false });

    canvas.addEventListener('keydown', function (e) {
      var k = e.key, s = 40, v = null, view = o.view(), w = W(), h = H();
      if (k === 'ArrowLeft') v = o.pan(view, s, 0, w, h);
      else if (k === 'ArrowRight') v = o.pan(view, -s, 0, w, h);
      else if (k === 'ArrowUp') v = o.pan(view, 0, s, w, h);
      else if (k === 'ArrowDown') v = o.pan(view, 0, -s, w, h);
      else if (k === '+' || k === '=') v = o.zoomAt(view, w / 2, h / 2, 2, w, h);
      else if (k === '-' || k === '_') v = o.zoomAt(view, w / 2, h / 2, 0.5, w, h);
      else if (k === '0' || k === 'Home') v = o.home(view);
      else if (o.key && o.key(k)) { e.preventDefault(); return; }
      if (v) { e.preventDefault(); o.set(v, true); }
    });
  }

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
      var id = ++job, v = view;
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
            var c = colour(sample(v, re0 + (col + block / 2) * u, cy, maxIter));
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

    function urlFor(v) { return location.pathname + mergeSearch(location.search, KEYS, !v.j && isHome(v) ? '' : serializeState(v)) + location.hash; }

    // push: a mode switch (Mandelbrot <-> Julia) is a new history entry, so Back returns.
    function set(next, settle, push) {
      var switched = !!next.j !== !!view.j || next.cx !== view.cx || next.cy !== view.cy;
      if (switched) { shotView = null; stage.classList.remove('ready'); }  // old picture is a different set
      if (!view.j && next.j) lastMandel = view;
      view = next;
      onView(view);
      if (settle) {
        render();
        clearTimeout(urlTimer);
        if (push) history.pushState(null, '', urlFor(view));
        else urlTimer = setTimeout(function () { history.replaceState(null, '', urlFor(view)); }, 250);
      } else {
        cancelAnimationFrame(raf); job++;
        preview();
      }
    }

    // Mandelbrot -> the Julia set of the point under (px, py); Julia -> back to the Mandelbrot view.
    var lastMandel = null;
    function toggleJulia(px, py) {
      if (view.j) {
        var back = lastMandel || { x: HOME.x, y: HOME.y, z: HOME.z };
        set(back, true, true);
      } else {
        set(juliaAt(view, px == null ? W / 2 : px, py == null ? H / 2 : py, W, H), true, true);
      }
    }

    bindGestures(canvas, {
      view: function () { return view; },
      dims: function () { return [W, H]; },
      set: set, zoomAt: zoomAt, pan: pan, home: homeOf,
      longPress: function (x, y) { if (view.j) return false; toggleJulia(x, y); return true; },
      key: function (k) { if (k === 'j' || k === 'J') { toggleJulia(); return true; } return false; }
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
      home: function () { set(homeOf(view), true); },
      julia: function () { toggleJulia(); },
      view: function () { return view; }
    };
  }

  api.mount = mount;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.OpenMathMandel = api;
})(typeof window !== 'undefined' ? window : this);
