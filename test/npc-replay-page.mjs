// The computer nations' laws kept between visits (12 December 2026), in the browser, with the game's own edicts and
// code: a page that takes up the days an earlier page worked out (game/parts/js/2026-12-12-npc-laws-kept.js) must hold
// every computer nation exactly as a replay from day 0 does: its figures, laws and their wording, policies, the
// policies' end days, the record of edicts, the history, the budget and the last day, and the same npcRev and npcNext.
//   1. In one page, for many dates: the replay on fresh copies of the nations, once from day 0 and once kept at an
//      earlier date, taken up and stepped on, compared field by field (npcSer: every field in order, -0 apart from 0).
//   2. Page after page in one browser, its clock moved on: each page takes up what the last kept, through IndexedDB and
//      the stub's early read, and matches a replay from day 0 made in the same page, at the same moment. One page with
//      nothing kept matches one that took kept days. Kept days are refused under another world (the Great Statue's
//      phase, the hemisphere, the Games host), another build or region key, another nation, or a clock set back.
//   3. The edicts the nations choose from ask nothing of the world beyond what npcWorldSig covers.
//   python3 build.py
//   node test/npc-replay-page.mjs
// It serves public/ itself, so the game runs in its local mode (no emulators).
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url))), PUB = path.join(ROOT, 'public');
if (!fs.existsSync(path.join(PUB, 'index.html'))) throw new Error('build the site first: python3 build.py');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.ico': 'image/x-icon' };
const server = http.createServer((q, r) => {
  let f = path.join(PUB, decodeURIComponent(new URL(q.url, 'http://x').pathname));
  if (!f.startsWith(PUB)) { r.writeHead(403).end(); return; }
  if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
  if (!fs.existsSync(f)) { r.writeHead(404).end(); return; }
  r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});
await new Promise(res => server.listen(0, '127.0.0.1', res));
const BASE = `http://127.0.0.1:${server.address().port}/`;
const pw = await import(process.env.PLAYWRIGHT_MODULE ? pathToFileURL(process.env.PLAYWRIGHT_MODULE).href : 'playwright');
const browser = await pw.chromium.launch();

let failed = 0;
const check = (name, ok, info) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${ok || info === undefined ? '' : ' :: ' + JSON.stringify(info)}`); if (!ok) failed++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const DAY = 864e5;
/* where two written-out states first differ */
const firstDiff = (a, b) => { let i = 0; while (i < a.length && a[i] === b[i]) i++; return i >= a.length && i >= b.length ? null : { at: i, a: a.slice(Math.max(0, i - 100), i + 100), b: b.slice(Math.max(0, i - 100), i + 100) }; };

// Helpers that the edicts computer nations may choose from call, by what they read of a computer nation. PURE: only the
// nation's own record, the law's own time (B1_AT) or the build's own data (each returns early for n.npc, or reads n
// only). WORLD: read the world, and npcWorldSig answers for them (wndPhase: the Great Statue; gamesHosting: the Games
// host of a week; season: the region's hemisphere, seaHemi). A new helper here must be read and put in one of the two,
// and a WORLD one added to npcWorldSig, or its edicts left to players (NPC_SKIP_RX).
const PURE = new Set(['nbWorks', 'inSpace', 'leader', 'provinces', 'cityCount', 'pgAvailable', 'spOpen', 'rsKnows', 'onRiver', 'popAtLeast', 'asmMember',
  'whHasOwn', 'ppCount', 'delegate', 'gamesMedals', 'grProg', 'grStep', 'collCount', 'r0']);
const WORLD = new Set(['wndPhase', 'gamesHosting', 'season']);
/* conditions given in code, whose text a minified build renames, read here instead: the Moon's edicts (mnReq: spOpen,
   true for a computer nation), the laboratory's dilemmas (rsKnows: false for one, which has no laboratory) and the
   cloud (its own condition, if any, then grProg and grStep: the nation's own answers) */
const REVIEWED = [/^mn-/, /^rse-/, /^odd-personal-raincloud$/];
const BUILTIN = new Set(['isArray', 'some', 'every', 'includes', 'test', 'filter', 'find', 'map', 'keys', 'values', 'max', 'min', 'floor', 'round', 'abs', 'Number', 'String', 'Boolean']);

/* one browser profile throughout, so IndexedDB carries kept days from page to page; its clock is moved on by
   localStorage npc.test.off (ms), read before the game starts */
const ctx = await browser.newContext({ viewport: { width: 1200, height: 900 } });
await ctx.addInitScript(() => {
  window.EDICTUM_PROBE = g => { window.__game = g; }; window.EDICTUM_NO_SNAIL = true;
  let off = 0; try { off = +localStorage.getItem('npc.test.off') || 0; } catch (e) {}
  if (off) { const real = Date.now.bind(Date); Date.now = () => real() + off; }
});
const page = await ctx.newPage(), errors = [];
page.on('pageerror', e => errors.push(e.message));
const K = (f, a) => page.evaluate(([f, a]) => { const P = window.EDICTUM_PROBE.npcKept; return new Function('P', 'a', 'return (' + f + ')(P,a)')(P, a); }, [String(f), a]);
const setOff = off => page.evaluate(o => { localStorage.setItem('npc.test.off', String(o)); }, off);
/* what the browser keeps for region r (IndexedDB edictum-cache, kv npc:<r>) */
const kept = r => page.evaluate(r => new Promise(ok => { const q = indexedDB.open('edictum-cache', 1); q.onupgradeneeded = () => q.result.createObjectStore('kv');
  q.onsuccess = () => { const g = q.result.transaction('kv').objectStore('kv').get('npc:' + r); g.onsuccess = () => { q.result.close(); ok(g.result || null); }; g.onerror = () => { q.result.close(); ok(null); }; }; q.onerror = () => ok(null); }), r);
/* change what is kept for region r (f: one of the changes below, made to the kept record), or drop it (f null);
   by name, since the page's Content Security Policy refuses code made from a string */
const keep = (r, f) => page.evaluate(([r, f]) => new Promise(ok => { const q = indexedDB.open('edictum-cache', 1);
  const F = {
    statue: v => { v.w = v.w.replace(/^w(\d+)/, (m, p) => 'w' + (+p + 1)); },
    hemi: v => { v.w = v.w.replace(/\|h(-?\d+)/, (m, h) => '|h' + (h === '1' ? '-1' : '1')); },
    games: v => { v.w = v.w + (v.w.endsWith('|g') ? '' : ',') + '99'; },
    build: v => { v.k = v.k.replace(/^npc1\|[0-9a-f]+/, 'npc1|0000000000000000'); },
    seed: v => { v.n[0].seed = 'x' + v.n[0].seed; },
    ahead: v => { v.up = Date.now() + 30 * 864e5; },
    ld: v => { v.n[1].ld += 40; },
  };
  q.onsuccess = () => { const t = q.result.transaction('kv', 'readwrite'), s = t.objectStore('kv');
    if (!f) s.delete('npc:' + r); else { const g = s.get('npc:' + r); g.onsuccess = () => { const v = g.result; if (!v) { t.abort(); return; } F[f](v); s.put(v, 'npc:' + r); }; }
    t.oncomplete = () => { q.result.close(); ok(true); }; t.onabort = () => { q.result.close(); ok(false); }; };
  q.onerror = () => ok(false); setTimeout(() => ok(false), 10000); }), [r, f]);
async function load() {
  await page.goto(BASE);
  await page.waitForFunction(() => window.__game && window.EDICTUM_PROBE.npcKept && window.EDICTUM_PROBE.npcKept.ran(), null, { timeout: 120000 });
}
/* a page loaded and its own first replay kept (written after the page is quiet) */
async function loadKept(r, after) {
  await load();
  for (let i = 0; i < 100; i++) { const v = await kept(r); if (v && v.up >= after) return v; await sleep(150); }
  return null;
}
/* a clock offset about `days` from now at which no computer nation passes a law for ten minutes, so pages loaded one
   after another at it replay the same days */
async function quiet(days) {
  return page.evaluate(([days, now]) => {
    const P = window.EDICTUM_PROBE.npcKept, ids = P.ids(), D = 864e5;
    for (let k = 0; k < 500; k++) {
      const T = now + days * D + k * 7 * 60e3, d0 = Math.floor((T - P.epoch) / D);
      if (ids.every(id => [d0 - 1, d0, d0 + 1].every(d => { const t = P.lawAt(id, d); return t < T - 60e3 || t > T + 10 * 60e3; }))) return T - now;
    }
    return days * D;
  }, [days, Date.now()]);
}

// ───────── 1. one page: many dates, replayed from day 0 and from kept days ─────────
await load();
check('the build fills in the fingerprint the key is made from (NPC_SIG)', /^[0-9a-f]{16}$/.test(await K(P => P.sig())), await K(P => P.sig()));
check('a first page in an empty browser has nothing to take up', await K(P => P.took()) === 0);
const live0 = await K(P => P.live());
check(`the live nations (${live0.n}) are the replay of fresh copies of them, from day 0`, live0.same && live0.n >= 8, live0.diff);
const pool = await K(P => P.pool());
check(`the pool kept and taken up is the pool as made, edict for edict (${pool.n} edicts)`, pool.same && pool.live && pool.n > 500, pool);
{
  const now = Date.now(), E = await K(P => P.epoch);
  const dates = [E + 0.3 * DAY, E + 1.2 * DAY, E + 7.5 * DAY, now, now + 45 * DAY, now + 400 * DAY];
  for (const t of dates) {
    const mids = [E - DAY, E + 0.5 * DAY, E + 3 * DAY, t - 30 * DAY, t - 2 * DAY, t - 3 * 3600e3, t].filter((m, i, a) => m <= t && a.indexOf(m) === i);
    for (const mid of mids) {
      const r = await K((P, a) => P.replay(a[0], a[1]), [t, mid]);
      const label = `day ${((t - E) / DAY).toFixed(1)}, kept at day ${((mid - E) / DAY).toFixed(1)}`;
      check(`${label}: the same nations (${r.steps[0]} steps from day 0, ${r.took} took kept days, ${r.steps[2]} more)`, r.same && r.n >= 8, r.diff);
      check(`${label}: the same next law (npcNext) and the same moved (npcRev)`, r.next[0] === r.next[1] && r.moved[0] === r.moved[1], { next: r.next, moved: r.moved });
    }
  }
}

// ───────── 3. what the nations' edicts ask ─────────
{
  const reqs = await K(P => P.reqs()), seen = new Map(), unread = [];
  for (const [id, src, plain] of reqs) {
    if (!plain) { if (!REVIEWED.some(rx => rx.test(id))) unread.push(id); continue; }
    for (const m of src.matchAll(/([A-Za-z_$][\w$]*)\s*\(/g)) if (!BUILTIN.has(m[1])) seen.set(m[1], (seen.get(m[1]) || []).concat(id));
  }
  const unknown = [...seen].filter(([h]) => !PURE.has(h) && !WORLD.has(h)).map(([h, ids]) => h + ' (' + ids.slice(0, 3).join(', ') + ')');
  check(`the ${reqs.length} edicts with a condition ask only what a nation's record, the law's time or npcWorldSig answers`, reqs.length > 50 && !unknown.length, unknown);
  check('a condition given in code is one read here (REVIEWED)', !unread.length, unread);
}

// ───────── 2. page after page, the clock moved on ─────────
const firstKept = await loadKept('meridian', 1);
check('the first page keeps what it worked out, under its key, for every nation', !!firstKept && firstKept.k === await K(P => P.key()) && firstKept.n.length === (await K(P => P.ids())).length && !!firstKept.pool,
  firstKept && { k: firstKept.k, n: firstKept.n.length });
check('and the stub is told which region to read', await page.evaluate(() => localStorage.getItem('edictum.npc')) === 'meridian');
for (const days of [0.2, 1, 3, 10, 45, 200]) {
  const off = await quiet(days); await setOff(off);
  const before = await kept('meridian');
  await load();
  const took = await K(P => P.took()), rev = await K(P => P.rev()), up = await K(P => P.upTo()), live = await K(P => P.live());
  check(`${days} days on: every nation took up the kept days (${took})`, took === live.n, took);
  check(`${days} days on: the nations are the replay from day 0, at the same moment`, live.same, live.diff);
  check(`${days} days on: npcRev 1 after the first call, and the next law after now`, rev[0] === 1 && rev[1] > Date.now() + off, rev);
  /* a page that stepped on keeps its later days; one that had none to step keeps nothing new */
  let v = null; for (let i = 0; i < 100 && up > before.up; i++) { v = await kept('meridian'); if (v && v.up > before.up) break; await sleep(150); }
  check(`${days} days on: the page keeps its later days`, up > before.up ? !!v && v.up === up : (await kept('meridian')).at === before.at, { up, kept: v && v.up, before: before.up });
}
{
  /* a page that took kept days against one with nothing kept, at the same moment */
  const off = await quiet(60); await setOff(off);
  await loadKept('meridian', 1);
  await load(); const withKept = { took: await K(P => P.took()), state: await K(P => P.state()), rev: await K(P => P.rev()) };
  await keep('meridian', null); await page.evaluate(() => localStorage.removeItem('edictum.npc'));
  await load(); const fromZero = { took: await K(P => P.took()), state: await K(P => P.state()), rev: await K(P => P.rev()) };
  check('a page with kept days and a page without them hold the same nations, npcRev and npcNext', withKept.took > 0 && fromZero.took === 0 && withKept.state === fromZero.state && withKept.rev.join() === fromZero.rev.join(),
    { took: [withKept.took, fromZero.took], rev: [withKept.rev, fromZero.rev], diff: firstDiff(withKept.state, fromZero.state) });
  check('the page with nothing kept keeps its own days', !!await loadKept('meridian', 1));
  /* kept days changed (f), then a page: it takes up only what is still good, and keeps afresh once it has stepped */
  const refused = async (label, f, expect = 0) => {
    const changed = await keep('meridian', f), was = await kept('meridian');
    if (!changed || !was) { check(`${label}: kept days to change`, false, { changed, was: !!was }); return; }
    await load();
    const took = await K(P => P.took()), live = await K(P => P.live());
    check(`${label}: ${expect ? expect + ' nations take' : 'nothing is taken'} up, and the nations are the replay from day 0`, took === expect && live.same, { took, diff: live.diff });
    for (let i = 0; i < 100; i++) { const v = await kept('meridian'); if (v && v.at !== was.at) return; await sleep(150); }
    check(`${label}: the page keeps its own days again`, false);
  };
  const n = (await K(P => P.ids())).length;
  await refused('another statue phase', 'statue');
  await refused('another hemisphere', 'hemi');
  await refused('another Games host', 'games');
  await refused('another build', 'build');
  await refused('one nation that started differently', 'seed', n - 1);
  await refused('days from a clock ahead of this one', 'ahead');
  await refused('one nation\'s last day still to come', 'ld', n - 1);
}
{
  /* another region keeps and takes up its own */
  const reg = (await K(P => P.regions())).find(r => r !== 'meridian' && r !== 'forbidden') || 'frostmarch';
  await setOff(0); await page.evaluate(r => localStorage.setItem('statehood.region', r), reg);
  const v = await loadKept(reg, 1);
  check(`${reg}: the page is in its region and keeps under it`, await K(P => P.region()) === reg && !!v && v.k === await K(P => P.key()));
  const off = await quiet(5); await setOff(off); await loadKept(reg, v.up + 1);
  const took = await K(P => P.took()), live = await K(P => P.live());
  check(`${reg}: 5 days on, every nation took up the kept days and matches the replay from day 0`, took === live.n && live.same, { took, diff: live.diff });
}
check('no page errors', !errors.length, errors.slice(0, 5));
await browser.close(); server.close();
console.log(failed ? `${failed} check(s) failed` : 'all checks passed');
process.exit(failed ? 1 : 0);
