// A clock for tests of waits: what is due runs in order, and freeze(ms) lets time pass with nothing run, as a page that is
// busy drawing does (test/slow-start.test.mjs, test/lazy-draw.test.mjs).
export const turn = () => new Promise(r => setImmediate(r));
export function clock() {
  let now = 0, id = 0; const jobs = new Map();
  const c = { hidden: false, performance: { now: () => now }, setTimeout: (f, ms) => { jobs.set(++id, { at: now + (ms || 0), f }); return id; }, setInterval: (f, ms) => { jobs.set(++id, { at: now + ms, f, ms }); return id; },
    clearTimeout: i => jobs.delete(i), clearInterval: i => jobs.delete(i), freeze: ms => { now += ms; }, now: () => now,
    async run(ms) { const end = now + ms; for (;;) { const n = [...jobs].filter(([, j]) => j.at <= Math.max(end, now)).sort((a, b) => a[1].at - b[1].at)[0]; if (!n) break; const [i, j] = n; now = Math.max(now, j.at); if (j.ms) j.at = now + j.ms; else jobs.delete(i); j.f(); await turn(); } now = Math.max(now, end); } };
  return c;
}
