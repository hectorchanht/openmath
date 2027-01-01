// The two health gates this repo runs in CI, checked for the one thing a gate must do: go red. No request leaves the test.
//   node tests/gates.test.js     (this file alone); `node test.js` runs it too.
// .smoke/check-site.py (daily + on every push to main) and scripts/dawn-chrome.mjs (on every push) were only named before.
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), { spawnSync } = require('child_process');
const ROOT = path.join(__dirname, '..');

module.exports = function gates(ok) {
  const check = (cond, name) => ok(cond, 'gates: ' + name);
  // --- check-site.py on the repo tree, raw HTML (no Chrome, no network), then on the same page broken one way at a time ---
  {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'openmath-smoke-')), html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
    const run = (repo) => { const r = spawnSync('python3', [path.join(ROOT, '.smoke', 'check-site.py'), '--repo', repo, '--no-live', '--json'], { encoding: 'utf8', env: Object.assign({}, process.env, { CHECK_SITE_CHROME: 'none' }) });
      let red = null; try { red = JSON.parse(r.stdout).targets[0].checks.filter((c) => !c.pass).map((c) => c.check).join(); } catch (e) { red = 'no report: ' + (r.stderr || r.error); } return r.status + ' ' + red; };
    try {
      const site = ['mandel.js', 'explorer.js', 'rule.js', 'favicon.svg', 'og.png', 'site.webmanifest', 'apple-touch-icon.png'], put = (h) => fs.writeFileSync(path.join(dir, 'index.html'), h);
      site.forEach((f) => fs.copyFileSync(path.join(ROOT, f), path.join(dir, f)));
      const real = run(ROOT); put(html); const copy = run(dir);
      check(real === '0 ' && copy === '0 ', 'check-site passes this repo\'s own page: ' + real + ' / ' + copy);
      const got = {}, brk = (name, h) => { if (h === html) { got[name] = 'nothing was broken'; return; } put(h); got[name] = run(dir); };
      brk('goal', html.replace(/end\s+goal|最終目標|終極目標/gi, '…'));
      brk('roadmap', html.replace(/road\s*map|路線圖/gi, '…'));
      brk('og', html.replace(/<meta[^>]*og:image"[^>]*>/, ''));
      brk('lang', html.replace(/(<button[^>]*id="langBtn"[^>]*>)[^<]*/, '$1'));
      put(html); fs.renameSync(path.join(dir, 'explorer.js'), path.join(dir, 'gone')); got.assets = run(dir); fs.renameSync(path.join(dir, 'gone'), path.join(dir, 'explorer.js'));
      put('<!doctype html><title>x</title><p>down</p>'); const blank = run(dir);
      const silent = Object.keys(got).filter((k) => got[k] !== '1 ' + k);
      check(silent.length === 0 && /^1 text,/.test(blank), 'check-site fails, naming the part, on a page with no end goal, roadmap, og:image or language button, a missing script, or no text: ' + JSON.stringify(got) + ' ' + blank);
      fs.unlinkSync(path.join(dir, 'index.html')); const none = run(dir); check(/^2 load/.test(none), 'check-site exits 2 with no page to read: ' + none);
    } finally { fs.rmSync(dir, { recursive: true, force: true }); }
  }
  // --- dawn-chrome.mjs with the shared component replaced by a stand-in: only an exit 0 that says OK is a pass ---
  {
    const run = (status, body, cmd) => { const stub = `globalThis.fetch=async(u)=>{if(!/^https:\\/\\/dawnstudio\\.app\\/lib\\/dawn-chrome\\/v1\\//.test(u))throw new Error('asked '+u);return new Response(${JSON.stringify(body)},{status:${status}});};`;
      return spawnSync(process.execPath, ['--import', 'data:text/javascript,' + encodeURIComponent(stub), path.join(ROOT, 'scripts', 'dawn-chrome.mjs')].concat(cmd || []), { encoding: 'utf8' }); };
    const good = run(200, 'console.log("dawn-chrome: OK "+process.argv[2]+" "+process.argv[3])'), sync = run(200, 'console.log(process.argv[2])', ['sync']);
    check(good.status === 0 && good.stdout.trim() === 'dawn-chrome: OK check ' + ROOT.replace(/\/$/, '') && sync.status === 0 && sync.stdout.trim() === 'sync', 'dawn-chrome runs the shared component on this repo, check unless told sync: ' + good.stdout + good.stderr);
    const red = [run(503, 'console.log("dawn-chrome: OK")'), run(200, ''), run(200, 'console.log("drift");process.exit(1)'), run(200, 'throw new Error("x")')].map((r) => r.status);
    check(red.join() === '1,1,1,1', 'dawn-chrome fails when the component cannot be fetched, says nothing, finds drift or crashes: ' + red);
  }
};

if (require.main === module) {
  let passed = 0, failed = 0;
  module.exports((cond, name) => { if (cond) passed++; else { failed++; console.error('FAIL ' + name); } });
  console.log(`${passed} passed, ${failed} failed`); process.exit(failed ? 1 : 0);
}
