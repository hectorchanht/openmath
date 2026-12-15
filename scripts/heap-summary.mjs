// Step 63: a V8 heap snapshot's reader (scripts/ladder-longtasks.mjs pick --snapshot=<dir>); no browser here, so test.js checks it.
// What keeps the page's live heap alive, the DevTools way: the dominator tree from the root over every edge but weak ones
// (Cooper, Harvey & Kennedy's iterative algorithm on reverse postorder), each object's retained size = its own + everything
// it alone keeps alive. top: the largest retainers below the synthetic roots, each with the edge path its dominators give
// (window › chainCache › …); byClass: self size and count per constructor / type, the largest first.
export function heapSummary(snap, n = 25) {
  const s = typeof snap === 'string' ? JSON.parse(snap) : snap, m = s.snapshot.meta;
  const NF = m.node_fields.length, EF = m.edge_fields.length, nodes = s.nodes, edges = s.edges, strings = s.strings;
  const nT = m.node_fields.indexOf('type'), nN = m.node_fields.indexOf('name'), nS = m.node_fields.indexOf('self_size'), nE = m.node_fields.indexOf('edge_count');
  const eT = m.edge_fields.indexOf('type'), eN = m.edge_fields.indexOf('name_or_index'), eTo = m.edge_fields.indexOf('to_node');
  const ntypes = m.node_types[0], etypes = m.edge_types[0], N = nodes.length / NF;
  const weak = etypes.indexOf('weak'), shortcut = etypes.indexOf('shortcut'), named = new Set(['context', 'property', 'internal', 'shortcut', 'weak'].map((t) => etypes.indexOf(t)));
  const first = new Uint32Array(N + 1);
  for (let i = 0, e = 0; i < N; i++) { first[i] = e; e += nodes[i * NF + nE] * EF; first[i + 1] = e; }
  const typeOf = (i) => ntypes[nodes[i * NF + nT]], nameOf = (i) => strings[nodes[i * NF + nN]];
  const skip = (t) => t === weak || t === shortcut;
  // Reverse postorder from the root (node 0), iterative DFS.
  const order = new Int32Array(N).fill(-1), post = new Uint32Array(N); let pc = 0;
  const stack = [0], it = new Uint32Array(N); order[0] = -2; it[0] = first[0];
  while (stack.length) {
    const v = stack[stack.length - 1];
    if (it[v] < first[v + 1]) { const e = it[v]; it[v] += EF; if (skip(edges[e + eT])) continue; const w = edges[e + eTo] / NF; if (order[w] === -1) { order[w] = -2; it[w] = first[w]; stack.push(w); } }
    else { stack.pop(); order[v] = pc; post[pc++] = v; }
  }
  // Predecessors (reachable only).
  const pcount = new Uint32Array(N + 1);
  for (let v = 0; v < N; v++) if (order[v] >= 0) for (let e = first[v]; e < first[v + 1]; e += EF) { if (skip(edges[e + eT])) continue; const w = edges[e + eTo] / NF; if (order[w] >= 0) pcount[w + 1]++; }
  for (let i = 0; i < N; i++) pcount[i + 1] += pcount[i];
  const preds = new Uint32Array(pcount[N]), fill = pcount.slice(0, N);
  for (let v = 0; v < N; v++) if (order[v] >= 0) for (let e = first[v]; e < first[v + 1]; e += EF) { if (skip(edges[e + eT])) continue; const w = edges[e + eTo] / NF; if (order[w] >= 0) preds[fill[w]++] = v; }
  const idom = new Int32Array(N).fill(-1); idom[0] = 0;
  const inter = (a, b) => { while (a !== b) { while (order[a] < order[b]) a = idom[a]; while (order[b] < order[a]) b = idom[b]; } return a; };
  for (let changed = true; changed;) {
    changed = false;
    for (let k = pc - 2; k >= 0; k--) {
      const v = post[k]; let d = -1;
      for (let p = pcount[v]; p < pcount[v + 1]; p++) { const u = preds[p]; if (idom[u] === -1) continue; d = d === -1 ? u : inter(u, d); }
      if (d !== idom[v]) { idom[v] = d; changed = true; }
    }
  }
  // Retained size: children before parents (postorder), each adds itself to its dominator.
  const ret = new Float64Array(N);
  for (let k = 0; k < pc; k++) { const v = post[k]; ret[v] += nodes[v * NF + nS]; if (v !== 0) ret[idom[v]] += ret[v]; }
  const edgeName = (from, to) => {
    for (let e = first[from]; e < first[from + 1]; e += EF) if (edges[e + eTo] / NF === to) { const t = edges[e + eT]; return named.has(t) ? String(strings[edges[e + eN]]) : '[' + edges[e + eN] + ']'; }
    for (let p = pcount[to]; p < pcount[to + 1]; p++) { const u = preds[p]; for (let e = first[u]; e < first[u + 1]; e += EF) if (edges[e + eTo] / NF === to) { const t = edges[e + eT]; return '(' + label(u) + ').' + (named.has(t) ? String(strings[edges[e + eN]]) : '[' + edges[e + eN] + ']'); } }
    return '…';
  };
  const synthetic = (i) => typeOf(i) === 'synthetic' || i === 0;
  const label = (i) => { const t = typeOf(i), nm = nameOf(i); return t === 'object' || t === 'native' ? nm : t === 'closure' ? nm + '()' : t === 'string' || t === 'concatenated string' || t === 'sliced string' ? 'string' : '(' + t + ')' + (nm && t !== 'number' ? ' ' + String(nm).slice(0, 40) : ''); };
  const pathOf = (i) => { const p = []; for (let v = i, h = 0; !synthetic(v) && h < 8; v = idom[v], h++) p.unshift(edgeName(idom[v], v)); return p.join(' › '); };
  const mb = (b) => +(b / 1048576).toFixed(2), total = ret[0];
  const cand = []; for (let k = 0; k < pc; k++) { const v = post[k]; if (!synthetic(v) && ret[v] >= total / 1000) cand.push(v); }
  cand.sort((a, b) => ret[b] - ret[a]);
  const top = cand.slice(0, n).map((v) => ({ node: label(v), retainedMB: mb(ret[v]), selfMB: mb(nodes[v * NF + nS]), path: pathOf(v) }));
  // The largest retainer's own parts: what it alone keeps alive, by the edge it holds each by (a scope's variable names).
  const big = cand[0], kids = new Map();
  if (big !== undefined) for (let k = 0; k < pc; k++) { const v = post[k]; if (v !== big && idom[v] === big) { const nm = edgeName(big, v); kids.set(nm, (kids.get(nm) || 0) + ret[v]); } }
  const parts = [...kids.entries()].sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, b]) => [k, mb(b)]);
  const cls = new Map();
  for (let k = 0; k < pc; k++) { const v = post[k], key = label(v), c = cls.get(key) || [0, 0]; c[0] += nodes[v * NF + nS]; c[1]++; cls.set(key, c); }
  const byClass = [...cls.entries()].sort((a, b) => b[1][0] - a[1][0]).slice(0, n).map(([k, [b, c]]) => [k, mb(b), c]);
  return { nodes: N, reachable: pc, totalMB: mb(total), top, parts, byClass };
}
// A rung-38 snapshot is ~750 MB of JSON, past the longest string V8 makes (512 MB): read it as bytes instead. The header
// (meta, counts) is parsed as JSON; nodes and edges are numbers read straight into typed arrays; strings one literal at a time.
export function readSnapshot(buf) {
  const at = (key, from = 0) => { const i = buf.indexOf(key, from); if (i < 0) throw new Error('heap snapshot: no ' + key); return i + Buffer.byteLength(key); };
  const n0 = at('"nodes":['), head = JSON.parse(buf.toString('utf8', 0, buf.lastIndexOf(',', n0 - 9)) + '}');
  const meta = head.snapshot.meta, nums = (from, count) => {
    const a = new Uint32Array(count); let i = from, k = 0, v = 0, inNum = false;
    for (; k < count; i++) { const c = buf[i]; if (c >= 48 && c <= 57) { v = v * 10 + c - 48; inNum = true; } else if (inNum) { a[k++] = v; v = 0; inNum = false; if (c === 93) break; } else if (c === 93) break; }
    if (k !== count) throw new Error(`heap snapshot: read ${k} of ${count} numbers`);
    return [a, i];
  };
  const [nodes, n1] = nums(n0, head.snapshot.node_count * meta.node_fields.length);
  const [edges, e1] = nums(at('"edges":[', n1), head.snapshot.edge_count * meta.edge_fields.length);
  const strings = []; let i = at('"strings":[', e1);
  for (;;) {
    while (buf[i] !== 34 && buf[i] !== 93) i++;
    if (buf[i] === 93) break;
    let j = i + 1, esc = false; for (; ; j++) { const c = buf[j]; if (esc) esc = false; else if (c === 92) esc = true; else if (c === 34) break; }
    strings.push(JSON.parse(buf.toString('utf8', i, j + 1))); i = j + 1;
  }
  return { snapshot: head.snapshot, nodes, edges, strings };
}
