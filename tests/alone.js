// Runs one test file on its own, `node tests/<name>.test.js`: counts its checks, names the failures, exits 1 on any.
'use strict';
module.exports = function alone(test) {
  let passed = 0, failed = 0; const t = Date.now();
  test((cond, name) => { if (cond) passed++; else { failed++; console.error('FAIL ' + name); } });
  console.log(`${passed} passed, ${failed} failed (${((Date.now() - t) / 1000).toFixed(1)} s)`); process.exit(failed ? 1 : 0);
};
