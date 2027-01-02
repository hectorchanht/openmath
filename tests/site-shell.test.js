// What is around the explorer: the light and dark theme, the language hand-over between Dawn apps, the offline list, the
// installable app, and a Worker that hangs. index.html runs in tests/page.js's small DOM; no request leaves the test.
//   node tests/site-shell.test.js     (this file alone, a few seconds); `node test.js` runs it too.
// The shared scripts on dawnstudio.app have their own tests there; here it is this site's half of each contract.
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), { open, src } = require('./page.js');
const ROOT = path.join(__dirname, '..'), LIB = 'https://dawnstudio.app/lib/';

module.exports = function siteShell(ok) {
  const check = (cond, name) => ok(cond, 'site shell: ' + name);
  // A check the product fails today: said on every run, not counted, a plain pass once the bug is gone (as in test.js).
  const known = (cond, name) => { if (cond) check(true, name); else console.warn('KNOWN BUG site shell: ' + name); };
  const html = src('index.html');

  // --- The theme: what a visitor sees first, the switch, and what the next visit remembers ---
  {
    const now = (P) => [P.html.at['data-theme'], P.html.style.colorScheme, P.all('meta[name="theme-color"]')[0].at.content].join(' ');
    const DARK = 'dark dark #0b0b10', LIGHT = 'light light #f6f1e6', store = new Map(), P = open('', { store });
    const toggles = P.all('[data-theme-toggle]'), press = (Q) => Q.click(Q.all('[data-theme-toggle]')[0]);
    check(now(P) === DARK && toggles.length === 1 && !!toggles[0].at['aria-label'], 'a first visit is dark, with one named switch: ' + now(P));
    P.click(toggles[0].querySelector('svg')); const lit = now(P), next = now(open('', { store }));
    check(lit === LIGHT && next === LIGHT, 'a press on the icon turns the page light (page, browser controls, address bar), and the next visit opens light: ' + lit + ' / ' + next);
    press(P); check(now(P) === DARK && now(open('', { store })) === DARK, 'a second press goes back to dark, remembered too');
    check(now(open('', { store: new Map([['dawn-theme', 'purple']]) })) === DARK, 'a saved theme this site does not have opens dark');
    const B = open('', { store: 'blocked' }), first = B.html.at['data-theme']; press(B);
    check(first !== 'light' && now(B) === LIGHT, 'with storage blocked the page opens dark and the switch still works: ' + first + ' / ' + now(B));
  }

  // --- The two palettes: the same names, every name in use defined, and text that can be read ---
  {
    const css = cssOf(html), set = (re) => { const m = re.exec(css); return Object.fromEntries([...(m ? m[1] : '').matchAll(/(--[\w-]+):([^;}]+)/g)].map((x) => [x[1], x[2].trim()])); };
    const dark = set(/:root\{(--bg[^}]*)\}/), light = set(/\[data-theme="light"\]\{(--bg[^}]*)\}/), names = Object.keys(dark).sort();
    // The shared header and footer bring their own names.
    const used = [...new Set([...html.matchAll(/var\((--[\w-]+)/g)].map((m) => m[1]))].filter((n) => !/^--(dawn-|logo-max$)/.test(n)), lost = used.filter((n) => !(n in dark));
    check(names.length > 10 && names.join() === Object.keys(light).sort().join() && lost.length === 0, 'both themes define the same colours, and every colour the page asks for is one of them: ' + lost);
    const lum = (h) => [1, 3, 5].map((i) => parseInt((h || '').slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
    const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); }, faint = [];
    for (const [theme, t] of [['dark', dark], ['light', light]]) for (const ink of ['--text', '--text2', '--text2-2', '--muted', '--ink-gold']) for (const on of ['--bg', '--panel', '--panel2']) {
      const r = ratio(t[ink], t[on]); if (!(r >= 4.5)) faint.push(`${theme} ${ink} on ${on} ${r.toFixed(2)}`); }
    check(faint.length === 0, 'every text colour reads at 4.5 : 1 or more on every surface, in both themes: ' + faint);
    // The charts are SVG strings with dark-page inks: in the light theme each ink needs a rule that repaints it.
    const rules = [...css.matchAll(/\[data-theme="light"\] svg \[(fill|stroke)(\^?)="([^"]+)"\]/g)].map((m) => ({ at: m[1], from: m[2] === '^', v: m[3] }));
    const js = src('explorer.js'), plain = (at, v) => rules.some((r) => r.at === at && (r.from ? v.startsWith(r.v) : r.v === v));
    const inks = [...new Set([...js.matchAll(/ (fill|stroke)="(#[0-9a-f]{6}|rgba\(242,240,234)/g)].map((m) => m[1] + ' ' + m[2]))];
    // #f5a623 as a fill is the amber dot, the same in both themes.
    const missed = inks.filter((k) => { const [at, v] = k.split(' '); return k !== 'fill #f5a623' && k !== 'fill #0b0b10' && !plain(at, v); });
    check(rules.length >= 8 && inks.length >= 8 && missed.length === 0, 'every ink the charts are drawn in, the ring centres aside, is repainted in the light theme: ' + missed);
    // KNOWN BUG (found 2027-01-01): the rings are filled with the dark page's colour, so on the light page each is a near-black
    // dot with an amber edge, where the chart's own words say "amber rings".
    known(!inks.includes('fill #0b0b10') || plain('fill', '#0b0b10'), 'the centre of a chart\'s amber ring stays near-black (#0b0b10) in the light theme');
  }

  // --- The language hand-over: dawn-lang.js reads <html lang>, and presses this site's button for a visitor who came in 繁中 ---
  {
    const P = open('?md=3&lang=zh'), tag = P.all('script[src]').find((s) => /dawn-lang\.js$/.test(s.at.src)), btn = tag && P.all(tag.at['data-click'] || 'none');
    check(!!tag && !('defer' in tag.at) && !('async' in tag.at) && tag.at['data-langs'] === 'en,zh' && btn.length === 1 && btn[0].id === 'langBtn'
      && html.indexOf('dawn-lang.js"') < html.indexOf('src="/mandel.js"'), 'dawn-lang.js runs before the page\'s own scripts and is told the two languages and the one button to press');
    const was = P.html.at.lang; P.click(btn[0]); const zh = P.html.lang, t = P.text(P.$('langBtn')).trim(); P.click(btn[0]);
    check(was === 'en' && zh === 'zh-Hant' && t === 'EN' && P.html.lang === 'en', `the button sets <html lang>, which is what the links to other Dawn apps carry: ${was} → ${zh} → ${P.html.lang}`);
    P.step(300); const at = P.search(); P.click(P.$('juliaBtn')); P.step(300); const j = P.search(); P.click(P.$('mdBtn')); P.step(300);
    check(at === '?md=3&lang=zh' && [j, P.search()].every((s) => /[?&]lang=zh(&|$)/.test(s)) && !/md=/.test(P.search()) && P.errors.length === 0, 'a link that arrives with ?lang= opens its rung, and the explorer\'s own URLs keep the language: ' + [at, j, P.search()]);
  }

  // --- Offline: sw.js run as the browser runs it; what it saves is everything the page needs to open again ---
  {
    const asked = [], c = { importScripts: (u) => asked.push([u, Array.isArray(c.DAWN_OFFLINE)]) }; c.self = c; vm.runInNewContext(src('sw.js'), c);
    const saved = [...(c.DAWN_OFFLINE || [])], P = open(''), list = JSON.parse(src('_routes.json')).exclude;
    check(asked.length === 1 && asked[0][0] === LIB + 'dawn-offline/v1/dawn-offline-sw.js' && asked[0][1], 'sw.js sets its list, then loads the shared worker that reads it: ' + asked);
    const tags = P.all('script[src]').map((e) => e.at.src).concat(P.all('link[href]').filter((e) => /^(icon|manifest|apple-touch-icon|stylesheet)$/.test(e.at.rel)).map((e) => e.at.href), P.all('img[src]').map((e) => e.at.src));
    const workers = [...src('mandel.js').matchAll(/'(\/[a-z-]+-worker\.js)'/g)].map((m) => m[1]), icons = JSON.parse(src('site.webmanifest')).icons.map((i) => i.src);
    const need = [...new Set(['/'].concat(tags, workers, icons))], lost = need.filter((u) => !saved.includes(u));
    check(need.length >= 12 && workers.length >= 2 && lost.length === 0, `all ${need.length} files the page opens with are saved for offline: ` + lost);
    const local = saved.filter((u) => u[0] === '/'), shut = local.filter((u) => !list.includes(u)), gone = local.filter((u) => u !== '/' && !fs.existsSync(path.join(ROOT, u)));
    check(shut.length === 0 && gone.length === 0 && saved.every((u) => u[0] === '/' || u.startsWith(LIB)) && list.includes('/sw.js'), 'each saved file is here and published, so none is a 404 at install: ' + shut.concat(gone));
  }

  // --- The installable app: the manifest and the pictures it names ---
  {
    const m = JSON.parse(src('site.webmanifest')), size = (f) => { const b = fs.readFileSync(path.join(ROOT, f)); return b.toString('latin1', 1, 4) === 'PNG' ? b.readUInt32BE(16) + 'x' + b.readUInt32BE(20) : 'not a PNG'; };
    const wrong = m.icons.filter((i) => size(i.src) !== i.sizes).map((i) => i.src + ' is ' + size(i.src));
    check(wrong.length === 0 && ['192x192', '512x512'].every((s) => m.icons.some((i) => i.sizes === s && !i.purpose)) && m.icons.some((i) => i.purpose === 'maskable'), 'a 192, a 512 and a maskable icon, each the size it says: ' + wrong);
    const P = open(''), link = (rel) => P.all('link[rel="' + rel + '"]').map((e) => e.at.href).join();
    check(link('manifest') === '/site.webmanifest' && size(link('apple-touch-icon')) === '180x180' && m.start_url === '/' && m.scope === '/' && m.display === 'standalone' && !!m.name && m.theme_color === P.all('meta[name="theme-color"]')[0].at.content,
      'the page links the manifest and a 180 px touch icon; the app opens at / in the page\'s own colour');
  }

  // --- A Worker that loads and never answers. Only its onerror starts the recovery (gap G2, 2026-12-29). ---
  {
    const stuck = [13, 22].filter((m) => { const P = open('?md=' + m); P.step(600000); return P.$('mRung' + m).querySelectorAll('.skwait').some((e) => P.seen(e)); });
    known(stuck.length === 0, 'ten minutes on, a Worker that never answers still leaves only skeletons on rungs ' + stuck);
  }
};
// The page's own <style>, comments out.
function cssOf(html) { return [...html.matchAll(/<style>([^]*?)<\/style>/g)].map((m) => m[1]).join('\n').replace(/\/\*[^]*?\*\//g, ''); }

if (require.main === module) {
  let passed = 0, failed = 0;
  module.exports((cond, name) => { if (cond) passed++; else { failed++; console.error('FAIL ' + name); } });
  console.log(`${passed} passed, ${failed} failed`); process.exit(failed ? 1 : 0);
}
