// A page for tests: index.html parsed into a small DOM (no dependency), its own scripts run on it in a vm, with a clock,
// frames and history the test drives. Only what mandel.js, explorer.js and index.html's inline scripts use is here;
// anything else throws, so a new DOM call shows up as a failing test and not as a silent pass.
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const src = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const VOID = /^(area|base|br|col|embed|hr|img|input|link|meta|source|track|wbr)$/, RAW = /^(script|style|title|textarea)$/;
const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00a0' };
const decode = (s) => s.replace(/&(#x?[0-9a-f]+|\w+);/gi, (m, e) => (e[0] === '#' ? String.fromCodePoint(/^#x/i.test(e) ? parseInt(e.slice(2), 16) : +e.slice(1)) : e in ENT ? ENT[e] : m));
const camel = (k) => k.slice(5).replace(/-([a-z])/g, (m, c) => c.toUpperCase()), kebab = (k) => 'data-' + k.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase());

// W: the panels' width (a 320 px phone). The picture's own box is small, so a redraw costs the test little.
function makeDom(W, H, log) {
  const BOX = { left: 0, top: 0, width: 48, height: 60, right: 48, bottom: 60 };
  const ctx2d = new Proxy({}, { get: (t, k) => { if (k in t) return t[k];
    if (k === 'createImageData' || k === 'getImageData') return (a, b, w, h) => ({ data: new Uint8ClampedArray((w || a) * (h || b) * 4) });
    if (k === 'measureText') return (s) => ({ width: 6 * String(s).length });
    if (/^create.*Gradient$/.test(k)) return () => ({ addColorStop() {} });
    return (...a) => { log.push([k, ...a]); }; }, set: (t, k, v) => { t[k] = v; return true; } });
  class Text { constructor(s) { this.data = s; this.parentNode = null; } get textContent() { return this.data; } }
  class El {
    constructor(tag) { this.tagName = tag.toUpperCase(); this.at = {}; this.childNodes = []; this.parentNode = null; this.on = {}; this.style = { setProperty(k, v) { this[k] = v; } };
      this.dataset = new Proxy(this.at, { get: (t, k) => (typeof k === 'string' ? t[kebab(k)] : undefined), set: (t, k, v) => { t[kebab(k)] = String(v); return true; }, has: (t, k) => kebab(k) in t, deleteProperty: (t, k) => delete t[kebab(k)] }); }
    get id() { return this.at.id || ''; }
    get className() { return this.at.class || ''; } set className(v) { this.at.class = String(v); }
    get classList() { const e = this, all = () => new Set(e.className.split(/\s+/).filter(Boolean)), put = (s) => { e.className = [...s].join(' '); };
      return { add: (...c) => { const s = all(); c.forEach((x) => s.add(x)); put(s); }, remove: (...c) => { const s = all(); c.forEach((x) => s.delete(x)); put(s); }, contains: (c) => all().has(c),
        toggle: (c, f) => { const s = all(), y = f === undefined ? !s.has(c) : !!f; if (y) s.add(c); else s.delete(c); put(s); return y; } }; }
    get children() { return this.childNodes.filter((n) => n instanceof El); } get rows() { return this.querySelectorAll('tr'); }
    get firstChild() { return this.childNodes[0] || null; } get firstElementChild() { return this.children[0] || null; }
    get textContent() { return this.childNodes.map((n) => n.textContent).join(''); }
    set textContent(s) { this.childNodes = []; if (String(s)) this.appendChild(new Text(String(s))); }
    get innerHTML() { throw new Error('innerHTML is only written here'); }
    set innerHTML(s) { this.childNodes = []; parse(String(s), this); }
    insertAdjacentHTML(where, s) { if (where !== 'beforeend') throw new Error('insertAdjacentHTML ' + where); parse(String(s), this); }
    appendChild(n) { n.parentNode = this; this.childNodes.push(n); return n; }
    replaceChild(n, old) { const i = this.childNodes.indexOf(old); if (i < 0) throw new Error('replaceChild: not a child'); this.childNodes[i] = n; n.parentNode = this; old.parentNode = null; return old; }
    setAttribute(k, v) { this.at[k] = String(v); } getAttribute(k) { return k in this.at ? this.at[k] : null; } removeAttribute(k) { delete this.at[k]; } hasAttribute(k) { return k in this.at; }
    walk(f) { for (const n of this.childNodes) if (n instanceof El) { f(n); n.walk(f); } }
    matches(sel) { return sel.split(',').some((one) => { const parts = one.trim().split(/\s+/); let e = this; if (!simple(e, parts.pop())) return false;
      while (parts.length) { const p = parts.pop(); do e = e.parentNode; while (e && !simple(e, p)); if (!e) return false; } return true; }); }
    querySelectorAll(sel) { const out = []; this.walk((e) => { if (e.matches(sel)) out.push(e); }); return out; }
    querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
    closest(sel) { for (let e = this; e; e = e.parentNode) if (e.matches(sel)) return e; return null; }
    addEventListener(t, f) { (this.on[t] = this.on[t] || []).push(f); } removeEventListener(t, f) { this.on[t] = (this.on[t] || []).filter((g) => g !== f); }
    // fire bubbles to the root, as a click does; an error in a listener reaches the test.
    fire(t, init) { const e = Object.assign({ type: t, target: this, preventDefault() {}, stopPropagation() {} }, init); for (let n = this; n; n = n.parentNode) (n.on[t] || []).slice().forEach((f) => f.call(n, e)); }
    getContext() { return ctx2d; } setPointerCapture() {} focus() {} getBoundingClientRect() { return BOX; }
    get clientWidth() { return W; } get offsetWidth() { return W; } get offsetHeight() { return H; }
  }
  for (const k of ['hidden', 'disabled', 'open']) Object.defineProperty(El.prototype, k, { get() { return k in this.at; }, set(v) { if (v) this.at[k] = ''; else delete this.at[k]; } });
  for (const k of ['value', 'width', 'height']) Object.defineProperty(El.prototype, k, { get() { return k === 'value' ? this.at[k] || '' : +this.at[k] || 0; }, set(v) { this.at[k] = String(v); } });
  const simple = (e, s) => { const m = /^([a-z][\w-]*)?((?:[.#][\w-]+|\[[\w-]+(?:="[^"]*")?\])*)$/i.exec(s); if (!m) throw new Error('selector ' + s);
    return (!m[1] || e.tagName === m[1].toUpperCase()) && (m[2].match(/[.#][\w-]+|\[[^\]]+\]/g) || []).every((p) => { if (p[0] === '.') return e.classList.contains(p.slice(1)); if (p[0] === '#') return e.id === p.slice(1);
      const q = /^\[([\w-]+)(?:="([^"]*)")?\]$/.exec(p); return q[1] in e.at && (q[2] === undefined || e.at[q[1]] === q[2]); }); };
  // parse(s, into): markup to nodes. A close tag closes the nearest open element of its name.
  function parse(s, into) {
    const tok = /<!--[^]*?-->|<!doctype[^>]*>|<\/([a-z][\w-]*)\s*>|<([a-z][\w-]*)((?:\s+[^\s=>\/"']+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+))?)*)\s*(\/?)>/gi;
    let cur = into, at = 0, m;
    const text = (t) => { if (t) cur.appendChild(new Text(decode(t))); };
    while ((m = tok.exec(s))) {
      text(s.slice(at, m.index)); at = tok.lastIndex;
      if (m[1]) { let e = cur; while (e !== into && e.tagName !== m[1].toUpperCase()) e = e.parentNode; if (e !== into) cur = e.parentNode; }
      else if (m[2]) {
        const tag = m[2].toLowerCase();
        if (cur !== into && ((/^(li|p|tr|td|th)$/.test(tag) && cur.tagName === tag.toUpperCase()))) cur = cur.parentNode;
        const e = cur.appendChild(new El(tag));
        for (const a of m[3].matchAll(/([^\s=>\/"']+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g)) e.at[a[1].toLowerCase()] = decode(a[2] !== undefined ? a[2] : a[3] !== undefined ? a[3] : a[4] || '');
        if (RAW.test(tag)) { const end = s.toLowerCase().indexOf('</' + tag, at), to = end < 0 ? s.length : end; if (to > at) e.appendChild(new Text(s.slice(at, to))); at = tok.lastIndex = to; cur = e; }
        else if (!VOID.test(tag) && !m[4]) cur = e;
      }
    }
    text(s.slice(at));
  }
  const root = new El('#document'); return { root, El, parse };
}

// open(search, o): index.html at that address, booted as a visitor's browser does it: mandel.js, explorer.js, and the page's
// theme and language scripts. o.worker: 'silent' (default) loads and never answers, so a panel shows what it shows while waiting;
// 'none': the browser has no Worker, so the page works the ladder out itself; or a class of your own.
function open(search, o = {}) {
  const W = o.width || 320, H = o.height || 300, canvas = [], errors = [], warnings = [], win = {}, entries = [search || ''], dom = makeDom(W, H, canvas);
  let now = 0, id = 0, timers = [], frames = [];
  dom.parse(src('index.html'), dom.root);
  const byId = {}; dom.root.walk((e) => { if (e.id && !byId[e.id]) byId[e.id] = e; });
  const go = (u) => { const m = /^\/(\?[^#]*)?(#.*)?$/.exec(u); if (!m) throw new Error('URL ' + u); return m[1] || ''; };
  const c = { setTimeout: (fn, ms) => { timers.push({ id: ++id, at: now + (ms || 0), fn }); return id; }, clearTimeout: (i) => { timers = timers.filter((t) => t.id !== i); },
    requestAnimationFrame: (fn) => { frames.push({ id: ++id, fn }); return id; }, cancelAnimationFrame: (i) => { frames = frames.filter((f) => f.id !== i); },
    requestIdleCallback: (fn) => c.setTimeout(fn, 1), performance: { now: () => now, mark() {} }, Date: class extends Date { static now() { return now; } }, devicePixelRatio: 1, innerWidth: W, innerHeight: H,
    location: { search: entries[0], pathname: '/', hash: '' }, navigator: { hardwareConcurrency: 4 }, structuredClone, ImageData: class { constructor(d, w, h) { this.data = d; this.width = w; this.height = h; } },
    ResizeObserver: class { observe() {} disconnect() {} }, addEventListener: (t, f) => { (win[t] = win[t] || []).push(f); }, removeEventListener() {},
    console: { log() {}, warn: (...a) => warnings.push(a.join(' ')), error: (...a) => errors.push(a.join(' ')) } };
  c.history = { pushState: (a, b, u) => { c.location.search = go(u); entries.push(c.location.search); }, replaceState: (a, b, u) => { entries[entries.length - 1] = c.location.search = go(u); } };
  const html = dom.root.querySelector('html');
  c.document = { getElementById: (i) => byId[i] || null, querySelectorAll: (s) => dom.root.querySelectorAll(s), querySelector: (s) => dom.root.querySelector(s), createElement: (t) => new dom.El(t),
    documentElement: html, body: dom.root.querySelector('body'), hidden: false, visibilityState: 'visible', addEventListener: (t, f) => dom.root.addEventListener(t, f) };
  if (o.worker !== 'none') c.Worker = typeof o.worker === 'function' ? o.worker : class { postMessage() {} terminate() {} };
  // o.store: what this device has saved (a Map two visits can share); 'blocked': a browser that refuses storage.
  const store = o.store || new Map(), refuse = () => { throw new Error('SecurityError'); };
  c.localStorage = store === 'blocked' ? { getItem: refuse, setItem: refuse } : { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => { store.set(k, String(v)); } };
  if (o.onClock) o.onClock(c.setTimeout);  // for a Worker of the test's own: its messages run on this page's clock
  c.window = c; c.self = c; vm.createContext(c);
  // step(ms): the clock moves on, and every timer and frame that comes due runs, in order.
  const step = (ms) => { const end = now + ms;
    for (let n = 0; ; n++) { if (n > 20000) throw new Error('the page never comes to rest');
      if (frames.length) { now = Math.min(end, now + 1); frames.splice(0).forEach((f) => f.fn(now)); continue; }
      const due = timers.filter((t) => t.at <= end).sort((a, b) => a.at - b.at || a.id - b.id)[0]; if (!due) break;
      timers = timers.filter((t) => t !== due); now = Math.max(now, due.at); due.fn(now); }
    now = end; };
  vm.runInContext(dom.root.querySelector('script[data-dawn-theme]').textContent, c, { filename: 'index.html (theme)' });  // in <head>, so first
  vm.runInContext(src('mandel.js'), c, { filename: 'mandel.js' });
  // The page's mount, kept so a test can ask the explorer what it holds.
  const M = c.OpenMathMandel, mount = M.mount; let ex = null; M.mount = (opts) => (ex = mount(opts));
  vm.runInContext(src('explorer.js'), c, { filename: 'explorer.js' });
  const lang = [...src('index.html').matchAll(/<script>\n([^]*?)<\/script>/g)].map((m) => m[1]).find((s) => /window\.__zh=zh/.test(s));
  if (!lang) throw new Error('the language script is not on index.html'); vm.runInContext(lang, c, { filename: 'index.html (language)' });
  step(o.boot === undefined ? 100 : o.boot);
  const seen = (e) => { for (; e; e = e.parentNode) if (e.hidden || e.at['data-pre'] === '1') return false; return true; };
  // text(el): what a visitor reads there: hidden parts left out.
  const text = (e) => (e instanceof dom.El ? (e.hidden || e.at['data-pre'] === '1' || /^(SCRIPT|STYLE)$/.test(e.tagName) ? '' : e.childNodes.map(text).join(' ')) : e.textContent).replace(/\s+/g, ' ');
  return { c, M, ex: () => ex, $: (i) => { if (!byId[i]) throw new Error('no #' + i); return byId[i]; }, all: (s) => dom.root.querySelectorAll(s), step, seen, text, canvas, errors, warnings, entries, html,
    search: () => c.location.search, click: (e) => { if (e.disabled) throw new Error('disabled: ' + (e.id || e.className)); e.fire('click'); },
    back: () => { entries.pop(); c.location.search = entries[entries.length - 1]; (win.popstate || []).forEach((f) => f()); } };
}
module.exports = { open, src };
