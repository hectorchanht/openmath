// Step 60: the flight recorder's reader (scripts/ladder-longtasks.mjs --capture); no browser here, so test.js checks it.
// What is inside a long task: its wall time (dur) and the thread's own CPU time (tdur; Chrome's CPU throttle keeps the thread
// busy, so a busy task's tdur is close to its dur at any rate; a tdur well under dur means the thread was off the CPU), and self time by event name inside it.
export function summarizeTask(events, mark, winUs) {
  const m = events.find((e) => e.name === mark && e.cat && e.cat.includes('blink.user_timing'));
  if (!m) return { error: 'mark ' + mark + ' not in the trace' };
  const main = events.filter((e) => e.pid === m.pid && e.tid === m.tid && e.ph === 'X' && typeof e.dur === 'number');
  const tasks = main.filter((e) => /^(RunTask|ThreadControllerImpl::RunTask)$/.test(e.name) && e.ts + e.dur >= m.ts && e.ts <= m.ts + winUs).sort((a, b) => b.dur - a.dur);
  const top = tasks.filter((t) => !tasks.some((o) => o !== t && o.ts <= t.ts && o.ts + o.dur >= t.ts + t.dur && o.dur > t.dur));
  const T = top[0];
  if (!T) return { error: 'no task in the window' };
  const inner = main.filter((e) => e !== T && e.ts >= T.ts && e.ts + e.dur <= T.ts + T.dur).sort((a, b) => a.ts - b.ts || b.dur - a.dur);
  const self = new Map(), stack = [];
  const close = (upTo) => { while (stack.length && stack[stack.length - 1].e.ts + stack[stack.length - 1].e.dur <= upTo) { const f = stack.pop(); self.set(f.k, (self.get(f.k) || 0) + f.e.dur - f.kids); } };
  const key = (e) => { const d = e.args?.data || {}; return e.name + (d.url ? ' ' + String(d.url).split('/').pop().split('?')[0] : '') + (d.functionName ? ' ' + d.functionName : '') + (d.type ? ' ' + d.type : ''); };
  for (const e of inner) { close(e.ts); if (stack.length) stack[stack.length - 1].kids += e.dur; stack.push({ e, k: key(e), kids: 0 }); }
  close(Infinity);
  const kidsTop = inner.filter((e) => !inner.some((o) => o !== e && o.ts <= e.ts && o.ts + o.dur >= e.ts + e.dur && o.dur > e.dur)).reduce((a, e) => a + e.dur, 0);
  self.set('(task itself)', T.dur - kidsTop);
  const gc = inner.filter((e) => /GC|Scavenge|MarkCompact|Mark|Sweep/i.test(e.name)).reduce((a, e) => a + e.dur, 0);
  return { atMs: +((T.ts - m.ts) / 1000).toFixed(1), wallMs: +(T.dur / 1000).toFixed(1), threadMs: T.tdur != null ? +(T.tdur / 1000).toFixed(1) : null,
    offCpuMs: T.tdur != null ? +((T.dur - T.tdur) / 1000).toFixed(1) : null,
    gcMs: +(gc / 1000).toFixed(1), self: [...self.entries()].sort((a, b) => b[1] - a[1]).slice(0, 12).map(([k, d]) => [k, +(d / 1000).toFixed(1)]),
    tasksOver50: top.filter((t) => t.dur > 50000).map((t) => [+((t.ts - m.ts) / 1000).toFixed(1), +(t.dur / 1000).toFixed(1), t.tdur != null ? +(t.tdur / 1000).toFixed(1) : null]) };
}
