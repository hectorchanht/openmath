#!/usr/bin/env node
// Step 59: a local static server that sends each HTML page the way the network does — in chunks with a gap between them —
// so the order "the head's 0 ms timers vs the browser's first rendering task" seen on the live site can be reproduced off it
// (python's http.server writes the whole page at once, and then the timers always ran first).
//   node scripts/chunk-serve.mjs [--port=8059] [--chunk=16384] [--gap=25] [--root=.]
// Other files go out whole. Ctrl-C stops it.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
const argv = process.argv.slice(2), opt = (k, d) => { const a = argv.find((x) => x.startsWith(`--${k}=`)); return a ? a.slice(k.length + 3) : d; };
const port = +opt('port', 8059), chunk = +opt('chunk', 16384), gap = +opt('gap', 25), root = path.resolve(opt('root', '.'));
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json', '.css': 'text/css' };
http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (p.endsWith('/')) p += 'index.html';
  const f = path.join(root, p);
  if (!f.startsWith(root) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { res.writeHead(404); return res.end('404'); }
  const ext = path.extname(f), body = fs.readFileSync(f);
  res.writeHead(200, { 'content-type': types[ext] || 'application/octet-stream', 'cache-control': 'no-store' });
  if (ext !== '.html') return res.end(body);
  let i = 0;
  const next = () => { res.write(body.subarray(i, i + chunk)); i += chunk; if (i >= body.length) res.end(); else setTimeout(next, gap); };
  next();
}).listen(port, '127.0.0.1', () => console.log(`chunk-serve ${root} on http://127.0.0.1:${port}/ (html in ${chunk} B chunks, ${gap} ms apart)`));
