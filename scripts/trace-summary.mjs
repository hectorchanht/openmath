// Step 60: the flight recorder's reader (scripts/ladder-longtasks.mjs --capture); no browser here, so test.js checks it.
// What is inside a long task: its wall time (dur) and the thread's own CPU time (tdur; Chrome's CPU throttle keeps the thread
// busy, so a busy task's tdur is close to its dur at any rate; a tdur well under dur means the thread was off the CPU), and self time by event name inside it.
// Step 62: by = 'thread' summarizes the task with the most thread time (tdur) instead of the longest by wall time: the one a
// thread-time trigger kept (they differ when the host held a short task off the CPU).
// Step 75: fromUs starts the window that far after the mark (the table recorder summarizes each kept task in its own window).
export function summarizeTask(events, mark, winUs, by = 'wall', fromUs = 0) {
  const m = events.find((e) => e.name === mark && e.cat && e.cat.includes('blink.user_timing'));
  if (!m) return { error: 'mark ' + mark + ' not in the trace' };
  const main = events.filter((e) => e.pid === m.pid && e.tid === m.tid && e.ph === 'X' && typeof e.dur === 'number');
  const tasks = main.filter((e) => /^(RunTask|ThreadControllerImpl::RunTask)$/.test(e.name) && e.ts + e.dur >= m.ts + fromUs && e.ts <= m.ts + winUs).sort((a, b) => b.dur - a.dur);
  const top = tasks.filter((t) => !tasks.some((o) => o !== t && o.ts <= t.ts && o.ts + o.dur >= t.ts + t.dur && o.dur > t.dur));
  const T = by === 'thread' ? top.reduce((a, t) => (a && (a.tdur || 0) >= (t.tdur || 0) ? a : t), null) : top[0];
  if (!T) return { error: 'no task in the window' };
  const inner = main.filter((e) => e !== T && e.ts >= T.ts && e.ts + e.dur <= T.ts + T.dur).sort((a, b) => a.ts - b.ts || b.dur - a.dur);
  const self = new Map(), stack = [];
  const close = (upTo) => { while (stack.length && stack[stack.length - 1].e.ts + stack[stack.length - 1].e.dur <= upTo) { const f = stack.pop(); self.set(f.k, (self.get(f.k) || 0) + f.e.dur - f.kids); } };
  const key = (e) => { const d = e.args?.data || {}; return e.name + (d.url ? ' ' + String(d.url).split('/').pop().split('?')[0] : '') + (d.functionName ? ' ' + d.functionName : '') + (d.type ? ' ' + d.type : ''); };
  for (const e of inner) { close(e.ts); if (stack.length) stack[stack.length - 1].kids += e.dur; stack.push({ e, k: key(e), kids: 0 }); }
  close(Infinity);
  const kidsTop = inner.filter((e) => !inner.some((o) => o !== e && o.ts <= e.ts && o.ts + o.dur >= e.ts + e.dur && o.dur > e.dur)).reduce((a, e) => a + e.dur, 0);
  self.set('(task itself)', T.dur - kidsTop);
  // Step 62: GC counted once — only the outermost GC events (a MajorGC holds V8.GCFinalizeMC, V8.GC_MC_MARK, … inside it),
  // each named with its kind and the heap before → after (MB) when V8 gives them.
  const gcAll = inner.filter((e) => /GC|Scavenge|MarkCompact|Mark|Sweep/i.test(e.name));
  const gcTop = gcAll.filter((e) => !gcAll.some((o) => o !== e && o.ts <= e.ts && o.ts + o.dur >= e.ts + e.dur && (o.dur > e.dur || o.ts < e.ts)));
  const gc = gcTop.reduce((a, e) => a + e.dur, 0), mb = (b) => +(b / 1048576).toFixed(1);
  const gcEvents = gcTop.map((e) => { const d = e.args || {}; return [e.name + (d.type ? ' (' + d.type + ')' : ''), +(e.dur / 1000).toFixed(1)].concat(d.usedHeapSizeBefore != null ? [mb(d.usedHeapSizeBefore), mb(d.usedHeapSizeAfter)] : []); });
  return { by, atMs: +((T.ts - m.ts) / 1000).toFixed(1), wallMs: +(T.dur / 1000).toFixed(1), threadMs: T.tdur != null ? +(T.tdur / 1000).toFixed(1) : null,
    offCpuMs: T.tdur != null ? +((T.dur - T.tdur) / 1000).toFixed(1) : null,
    gcMs: +(gc / 1000).toFixed(1), gcEvents, self: [...self.entries()].sort((a, b) => b[1] - a[1]).slice(0, 12).map(([k, d]) => [k, +(d / 1000).toFixed(1)]),
    tasksOver50: top.filter((t) => t.dur > 50000).map((t) => [+((t.ts - m.ts) / 1000).toFixed(1), +(t.dur / 1000).toFixed(1), t.tdur != null ? +(t.tdur / 1000).toFixed(1) : null]) };
}
// Step 61: the pick measure's own thread clock (ladder-longtasks.mjs pick, a light trace through every rung). Per mark (a
// click, or the control task), the top-level tasks on the mark's thread inside its window: the longest by wall time (dur)
// and the longest by thread time (tdur). Chrome's CPU throttle spins on the thread (measured at 4×: a fixed loop 52 → 166 ms
// wall, 164 ms thread), so tdur is the page's time on the slow phone and dur − tdur the thread off the CPU (the host).
// pageMs is the longest task's thread time: a click counts against the page when it is over 50 ms.
export function threadTimes(events, marks) {
  const byName = new Map();
  for (const e of events) if (e.cat && e.cat.includes('blink.user_timing') && !byName.has(e.name)) byName.set(e.name, e);
  const runs = events.filter((e) => e.ph === 'X' && typeof e.dur === 'number' && /^(RunTask|ThreadControllerImpl::RunTask)$/.test(e.name));
  return marks.map(({ name, winUs }) => {
    const m = byName.get(name);
    if (!m) return { name, error: 'mark ' + name + ' not in the trace' };
    const tasks = runs.filter((e) => e.pid === m.pid && e.tid === m.tid && e.ts + e.dur >= m.ts && e.ts <= m.ts + winUs);
    const top = tasks.filter((t) => !tasks.some((o) => o !== t && o.ts <= t.ts && o.ts + o.dur >= t.ts + t.dur && o.dur > t.dur));
    if (!top.length) return { name, error: 'no task in the window' };
    // Chrome leaves tdur out of a task that took no thread time (seen on 1 µs tasks); a longer task without it is an error.
    if (top.some((t) => t.tdur == null && t.dur > 1000)) return { name, error: 'a task over 1 ms without thread time (tdur)' };
    for (const t of top) if (t.tdur == null) t.tdur = 0;
    const w = top.reduce((a, t) => (t.dur > a.dur ? t : a)), p = top.reduce((a, t) => (t.tdur > a.tdur ? t : a)), ms = (us) => +(us / 1000).toFixed(1);
    return { name, tasks: top.length, wallMs: ms(w.dur), wallThreadMs: ms(w.tdur), pageMs: ms(p.tdur), offCpuMs: ms(w.dur - w.tdur),
      over50: top.filter((t) => t.dur > 50000).map((t) => [ms(t.ts - m.ts), ms(t.dur), ms(t.tdur)]) };
  });
}
// Step 63: the collector's own pauses in a click's window. Per mark, the longest MajorGC on the mark's thread (the outermost
// event: its phases inside are not counted again) by thread time: its kind (V8's type, e.g. 'finalize incremental marking via
// task'), wall and thread ms, the heap before → after (MB); null when no major GC ran there. The step-62 finishing pass read
// ~42 ms over a 155–255 MB live heap; this is how a smaller heap is shown to shorten it.
export function majorGc(events, marks) {
  const byName = new Map();
  for (const e of events) if (e.cat && e.cat.includes('blink.user_timing') && !byName.has(e.name)) byName.set(e.name, e);
  const gcs = events.filter((e) => e.ph === 'X' && typeof e.dur === 'number' && e.name === 'MajorGC');
  const ms = (us) => +(us / 1000).toFixed(1), mb = (b) => (b == null ? null : +(b / 1048576).toFixed(1));
  return marks.map(({ name, winUs }) => {
    const m = byName.get(name);
    if (!m) return { name, error: 'mark ' + name + ' not in the trace' };
    const mine = gcs.filter((e) => e.pid === m.pid && e.tid === m.tid && e.ts + e.dur >= m.ts && e.ts <= m.ts + winUs);
    const top = mine.filter((e) => !mine.some((o) => o !== e && o.ts <= e.ts && o.ts + o.dur >= e.ts + e.dur && (o.dur > e.dur || o.ts < e.ts)));
    if (!top.length) return { name, gc: null, count: 0 };
    const g = top.reduce((a, e) => ((e.tdur ?? e.dur) > (a.tdur ?? a.dur) ? e : a)), d = g.args || {};
    return { name, count: top.length, gc: { type: d.type || null, wallMs: ms(g.dur), threadMs: ms(g.tdur ?? g.dur), beforeMB: mb(d.usedHeapSizeBefore), afterMB: mb(d.usedHeapSizeAfter) } };
  });
}
// Step 75: the table recorder's trigger. Per fill (a mark and its window), every top-level task on the mark's thread whose thread
// time (RunTask tdur) is over barMs, in time order: when it began after the mark, its window in µs from the mark (fromUs, toUs:
// the task alone, 1 µs in from each edge, so summarizeTask(events, mark, toUs, 'thread', fromUs) names this task and no
// neighbour), wall and thread ms. A missing mark, or a task over 1 ms with no thread time, is an error (a blind clock), never [].
export function tasksOver(events, mark, winUs, barMs) {
  const m = events.find((e) => e.name === mark && e.cat && e.cat.includes('blink.user_timing'));
  if (!m) return { error: 'mark ' + mark + ' not in the trace' };
  const runs = events.filter((e) => e.pid === m.pid && e.tid === m.tid && e.ph === 'X' && typeof e.dur === 'number' && /^(RunTask|ThreadControllerImpl::RunTask)$/.test(e.name) && e.ts + e.dur >= m.ts && e.ts <= m.ts + winUs);
  const top = runs.filter((t) => !runs.some((o) => o !== t && o.ts <= t.ts && o.ts + o.dur >= t.ts + t.dur && o.dur > t.dur));
  if (top.some((t) => t.tdur == null && t.dur > 1000)) return { error: 'a task over 1 ms without thread time (tdur)' };
  const ms = (us) => +(us / 1000).toFixed(1);
  return top.filter((t) => (t.tdur || 0) > barMs * 1000).sort((a, b) => a.ts - b.ts)
    .map((t) => ({ atMs: ms(t.ts - m.ts), fromUs: t.ts - m.ts + 1, toUs: t.ts + t.dur - m.ts - 1, wallMs: ms(t.dur), threadMs: ms(t.tdur) }));
}
// Step 76: the guess's own task. The top-level task on the mark's thread that holds the mark (ladder-longtasks marks om-guess
// inside the guess's click, so this is the click task: the panel's redraw and everything it forces): its start after the mark
// (≤ 0), wall and thread ms. A missing mark, no task holding it, or a task over 1 ms with no thread time is an error.
export function taskAt(events, mark) {
  const m = events.find((e) => e.name === mark && e.cat && e.cat.includes('blink.user_timing'));
  if (!m) return { error: 'mark ' + mark + ' not in the trace' };
  const runs = events.filter((e) => e.pid === m.pid && e.tid === m.tid && e.ph === 'X' && typeof e.dur === 'number' && /^(RunTask|ThreadControllerImpl::RunTask)$/.test(e.name) && e.ts <= m.ts && e.ts + e.dur >= m.ts);
  if (!runs.length) return { error: 'no task holds ' + mark };
  const t = runs.reduce((a, e) => (e.dur > a.dur ? e : a)), ms = (us) => +(us / 1000).toFixed(1);
  if (t.tdur == null && t.dur > 1000) return { error: 'a task over 1 ms without thread time (tdur)' };
  return { atMs: ms(t.ts - m.ts), wallMs: ms(t.dur), threadMs: ms(t.tdur || 0) };
}
// Step 77: the frame after the guess. The first top-level task on the mark's thread that starts after the guess's own task
// (taskAt) ends, within winUs of the mark, and renders: it holds a Layout, UpdateLayoutTree, PrePaint or Paint. Its start after
// the mark, wall and thread ms, the self ms of each rendering stage in it, and each Layout in it as [ms, dirty objects, total
// objects, partial, the layout roots' node names] (a root of #document: the whole page was walked from the top). A missing
// mark, no guess task, no frame in the window, or a blind clock is an error, never a silent nothing.
export function frameAfter(events, mark, winUs) {
  const g = taskAt(events, mark);
  if (g.error) return g;
  const m = events.find((e) => e.name === mark && e.cat && e.cat.includes('blink.user_timing'));
  const main = events.filter((e) => e.pid === m.pid && e.tid === m.tid && e.ph === 'X' && typeof e.dur === 'number');
  const runs = main.filter((e) => /^(RunTask|ThreadControllerImpl::RunTask)$/.test(e.name));
  const gEnd = m.ts + (g.atMs + g.wallMs) * 1000 - 100;
  const top = runs.filter((t) => t.ts >= gEnd && t.ts <= m.ts + winUs && !runs.some((o) => o !== t && o.ts <= t.ts && o.ts + o.dur >= t.ts + t.dur && o.dur > t.dur)).sort((a, b) => a.ts - b.ts);
  const STAGES = /^(Layout|UpdateLayoutTree|PrePaint|Paint|Layerize|Commit)$/;
  const inside = (T) => main.filter((e) => e !== T && e.ts >= T.ts && e.ts + e.dur <= T.ts + T.dur);
  const F = top.find((T) => inside(T).some((e) => STAGES.test(e.name)));
  if (!F) return { error: 'no frame after ' + mark + ' in the window' };
  if (F.tdur == null && F.dur > 1000) return { error: 'a task over 1 ms without thread time (tdur)' };
  const ms = (us) => +(us / 1000).toFixed(1), evs = inside(F), stages = {};
  for (const e of evs) if (STAGES.test(e.name)) stages[e.name] = ms((stages[e.name] || 0) * 1000 + e.dur);
  const layouts = evs.filter((e) => e.name === 'Layout').map((e) => { const b = e.args?.beginData || {}, r = e.args?.endData?.layoutRoots || [];
    return [ms(e.dur), b.dirtyObjects ?? null, b.totalObjects ?? null, !!b.partialLayout, r.map((x) => x.nodeName || String(x.nodeId))]; });
  const styles = evs.filter((e) => e.name === 'UpdateLayoutTree').map((e) => [ms(e.dur), e.args?.elementCount ?? null]);
  return { guess: g, atMs: ms(F.ts - m.ts), wallMs: ms(F.dur), threadMs: ms(F.tdur || 0), stages, layouts, styles };
}
// Step 77: every Layout on the mark's thread in its window (the table's fill): how many, their ms, the dirty objects they
// laid out in all and at most, and how many began from #document. A missing mark is an error.
export function layoutsIn(events, mark, winUs) {
  const m = events.find((e) => e.name === mark && e.cat && e.cat.includes('blink.user_timing'));
  if (!m) return { error: 'mark ' + mark + ' not in the trace' };
  const L = events.filter((e) => e.pid === m.pid && e.tid === m.tid && e.ph === 'X' && e.name === 'Layout' && typeof e.dur === 'number' && e.ts >= m.ts && e.ts <= m.ts + winUs);
  const d = (e) => e.args?.beginData?.dirtyObjects || 0, ms = (us) => +(us / 1000).toFixed(1);
  return { count: L.length, ms: ms(L.reduce((a, e) => a + e.dur, 0)), dirty: L.reduce((a, e) => a + d(e), 0), maxDirty: L.reduce((a, e) => Math.max(a, d(e)), 0),
    fromDocument: L.filter((e) => (e.args?.endData?.layoutRoots || []).some((r) => r.nodeName === '#document')).length };
}
