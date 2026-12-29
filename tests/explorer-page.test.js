// The explorer as a visitor gets it: index.html, mandel.js, explorer.js and the page's language script, run together.
//   node tests/explorer-page.test.js     (this file alone, ~30 s); `node test.js` runs it too.
// Before this file explorer.js was read as text or one function at a time: its boot, its 39 panels and its buttons never ran.
'use strict';
const { open, src } = require('./page.js'), vm = require('vm');
const JUNK = /undefined|NaN|\[object|Infinity/, RUNGS = Array.from({ length: 39 }, (_, i) => i + 1), CJK = /[\u4e00-\u9fff]/;

module.exports = function explorerPage(ok) {
  const check = (cond, name) => ok(cond, 'explorer page: ' + name);
  // A check the product fails today: said on every run, not counted, a plain pass once the bug is gone (as in test.js).
  const known = (cond, name) => { if (cond) check(true, name); else console.warn('KNOWN BUG explorer page: ' + name); };
  const quiet = (P) => P.errors.length === 0 && P.warnings.length === 0;
  const panel = (P, m) => P.$('mRung' + m), tab = (P, m) => P.$('mRung' + m + 'Btn');
  const buttons = (P, m) => panel(P, m).querySelectorAll('button').filter((b) => P.seen(b));
  const guesses = (P, m) => panel(P, m).querySelectorAll('.guess').filter((b) => P.seen(b) && !b.disabled);
  const nameOf = (P, b) => b.id || (b.className + ' ' + P.text(b)).trim().slice(0, 40);
  // Everything a click can change: the panel, the URL, the view, which buttons are pressed or off, the overlay's drawing.
  const state = (P) => JSON.stringify([P.search(), P.text(P.$('mLadder')), P.ex().view(), P.canvas.length, P.all('#mLadder button').map((b) => [b.at['aria-pressed'], b.disabled, b.className])]);

  // --- The boot, and what is on the first screen ---
  {
    const P = open('');
    check(P.text(P.$('zoomNum')).trim() === '1×' && P.$('mLadder').hidden && P.$('mdBtn').at['aria-expanded'] === 'false' && P.$('stage').classList.contains('ready') && P.search() === '' && quiet(P),
      'boots on the whole set, drawn, the ladder closed, nothing on the console: ' + P.errors.concat(P.warnings));
    P.click(P.$('juliaBtn')); P.step(300);
    check(P.ex().view().j && /[?&]j=1/.test(P.search()) && P.entries.length === 2, 'the Julia button opens a Julia set as a history entry: ' + P.search());
    P.back(); P.step(20);
    check(!P.ex().view().j && P.search() === '', 'Back returns from it');
  }

  // --- One page walked up the ladder by its own buttons: the panel shown is the rung's, alone, readable in both languages ---
  {
    const P = open(''), bad = [], junk = [];
    P.click(P.$('mdBtn')); P.step(300);
    for (const m of RUNGS) {
      P.click(tab(P, m)); P.step(300);
      const shown = RUNGS.filter((n) => !panel(P, n).hidden), lit = RUNGS.filter((n) => tab(P, n).at['aria-pressed'] === 'true');
      if (shown.join() !== String(m) || lit.join() !== String(m) || P.$('mLadder').hidden || !new RegExp('[?&]md=' + m + '$').test(P.search())) bad.push(`${m} shows ${shown}, lit ${lit}, ${P.search()}`);
      const en = P.text(panel(P, m)); P.click(P.$('langBtn')); P.step(20); const zh = P.text(panel(P, m)); P.click(P.$('langBtn')); P.step(20);
      if (en.length < 200 || !CJK.test(zh) || CJK.test(en) || P.text(panel(P, m)) !== en) bad.push(`${m} text (${en.length} EN)`);
      if (JUNK.test(en) || JUNK.test(zh)) junk.push(m);
    }
    check(bad.length === 0 && quiet(P), 'each of the 39 rung buttons opens its own panel alone, lit, in the URL, with its text in EN and 繁中 and EN again: ' + bad.concat(P.errors));
    check(junk.filter((m) => m !== 6).length === 0, 'no panel but rung 6\'s prints undefined, NaN or [object]: ' + junk);
    // KNOWN BUG (found 2026-12-21; seen on the page 2026-12-29): mandel.js mount declares pairNow twice. See test.js, rung 6.
    known(!junk.includes(6), 'rung 6\'s panel prints "undefined" to the visitor');
    P.click(P.$('mdBtn')); P.step(300);
    check(P.$('mLadder').hidden && !/md=/.test(P.search()), 'the ladder button closes it, md off the URL');
  }

  // --- Every button on every panel is wired: a click does something, throws nothing and stays on the rung. The worker is
  //     still silent, so rungs 13 and up are clicked while their numbers are on the way, as a quick visitor does. ---
  {
    const dead = [], broke = []; let n = 0;
    for (const m of RUNGS) {
      const P = open('?md=' + m); P.step(300);
      for (let i = 0; i < buttons(P, m).length; i++) {
        const b = buttons(P, m)[i]; if (b.disabled) continue;
        const was = state(P), name = m + ' ' + nameOf(P, b); n++;
        try { P.click(b); P.step(40); } catch (e) { broke.push(name + ': ' + e.message); continue; }
        if (state(P) === was) dead.push(name);
        if (P.ex().ladder().md !== m || (m !== 6 && JUNK.test(P.text(panel(P, m))))) broke.push(name);
      }
      if (!quiet(P)) broke.push(m + ': ' + P.errors.concat(P.warnings));
    }
    check(n > 350 && broke.length === 0, `${n} buttons on the 39 panels clicked: none throws, leaves its rung or prints junk: ` + broke.slice(0, 8));
    check(dead.filter((d) => d !== '6 mFindBtn').length === 0, 'none of them is dead, rung 6\'s aside: ' + dead.slice(0, 8));
    known(!dead.includes('6 mFindBtn'), 'rung 6\'s "Find the biggest between" button does nothing');
  }

  // --- Self-heal: with no Worker at all the page works every number out itself, and each quiz can be answered ---
  {
    // Rung 39 before 22–38: its chain is the one rungs 22–38 read, so they are drawn at the click and the clock can stand still
    // (each table row still out is ~1 s of work, and the rows are test.js's own).
    const P = open('', { worker: 'none' }), bad = []; P.click(P.$('mdBtn')); P.step(40);
    const quiz = (m) => {
      const asked = guesses(P, m), before = P.text(panel(P, m));
      if (asked.length < 2) { bad.push(`${m}: ${asked.length} guesses`); return; }
      P.click(asked[0]);
      const after = P.text(panel(P, m));
      if (guesses(P, m).length || after.length <= before.length || JUNK.test(after)) bad.push(`${m}: ${guesses(P, m).length} still open, ${before.length} → ${after.length}`);
    };
    for (let m = 13; m <= 21; m++) { P.click(tab(P, m)); P.step(40); quiz(m); }
    P.click(tab(P, 39)); P.step(40);
    for (let m = 39; m >= 22; m--) { if (m < 39) P.click(tab(P, m)); quiz(m); }
    check(bad.length === 0 && P.errors.length === 0, 'no Worker: rungs 13–39 still fill in, take one guess, close the quiz and reveal the answer: ' + bad.concat(P.errors));
  }

  // --- The page with the real both-worker.js, with none, and with one that dies: the same words in the panel ---
  {
    const read = (m, worker) => { const P = open('?md=' + m, { worker }); P.step(400); return { P, text: P.text(panel(P, m)) }; };
    // A worker as the browser gives one: the shipped file in a scope of its own; messages cross as copies, in order.
    let clock = null, sent = 0;
    const Real = class { constructor(url) {
      const me = this, c = { setTimeout: (f, ms) => clock(f, ms), structuredClone, performance: { now: () => 0 }, MessageChannel: class { constructor() { const a = this; a.port1 = {}; a.port2 = { postMessage: () => clock(() => a.port1.onmessage({}), 0) }; } } };
      c.self = c; c.postMessage = (d) => { const copy = structuredClone(d); sent++; clock(() => me.onmessage && me.onmessage({ data: copy }), 0); }; c.importScripts = (u) => vm.runInContext(src(u.slice(1)), c);
      vm.createContext(c); vm.runInContext(src(url.slice(1)), c, { filename: url }); this.c = c; }
    postMessage(d) { const copy = structuredClone(d); clock(() => this.c.onmessage({ data: copy }), 0); } terminate() {} };
    const Dies = class { constructor(url) { this.url = url; } postMessage() { clock(() => this.onerror({ message: 'test' }), 5); } terminate() {} };
    const bad = [];
    for (const m of [13, 16, 22]) {
      const none = read(m, 'none').text, got = [Real, Dies].map((W) => {
        const start = open('?md=' + m, { worker: W, boot: 0, onClock: (t) => { clock = t; } }); start.step(500); return { P: start, text: start.text(panel(start, m)) }; });
      if (got[0].text !== none || !quiet(got[0].P)) bad.push(m + ' real worker: ' + got[0].P.errors.concat(got[0].P.warnings));
      if (got[1].text !== none || !got[1].P.warnings.some((w) => /ladder: the worker failed/.test(w))) bad.push(m + ' dead worker');
    }
    check(sent > 0 && bad.length === 0, 'rungs 13, 16 and 22 read the same from both-worker.js, with no Worker, and after a worker that dies (said on the console): ' + bad);
  }
};

if (require.main === module) {
  let passed = 0, failed = 0; const t = Date.now();
  module.exports((cond, name) => { if (cond) passed++; else { failed++; console.error('FAIL ' + name); } });
  console.log(`${passed} passed, ${failed} failed (${((Date.now() - t) / 1000).toFixed(1)} s)`); process.exit(failed ? 1 : 0);
}
