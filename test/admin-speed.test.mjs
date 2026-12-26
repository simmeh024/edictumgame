// The admin portal's Overview, Statistics, Shop statistics and Bug reports open sooner (26 Dec 2026): the last count kept
// and shown first, everything counted at the same time, the Shop's page without a count of the whole world, the Overview's
// figures shown as they come in, and the bug desk's list kept with its staff notes read thirty at a time.
//   node --test test/admin-speed.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import vm from 'node:vm';
import { gameSource } from '../game/source.mjs';
import { gather } from '../functions/stats.js';
import { gatherMore } from '../functions/stats-more.js';
import { statsPage, keepPage, loadPage, keepFounded, loadFounded, keptDoc, pack, unpack, KEPT_MAX, FOUNDED_DOC } from '../functions/stats-kept.js';

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const game = gameSource(), shim = read('src/shim.js'), admin = read('functions/admin.js');
const cut = (src, a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i + a.length); assert.ok(i >= 0 && j > i, a); return src.slice(i, j); };
const tick = (ms = 0) => new Promise(r => setTimeout(r, ms)), NOW = Date.now(), DAY = 864e5;
const plain = x => JSON.parse(JSON.stringify(x));

/* a stand-in for Firestore that pages by id as the real one does, and notes how many reads are under way at once */
function world(ids) {
  const docs = new Map(), log = { open: 0, most: 0, pages: [] };
  for (const id of ids) docs.set('nations/' + id, { name: 'N' + id, reg: 'meridian', pop: 5, updatedAt: NOW, j: JSON.stringify({ name: 'N' + id, reg: 'meridian', founded: NOW - DAY, dec: 3 }) });
  const busy = async f => { log.most = Math.max(log.most, ++log.open); await tick(5); log.open--; return f(); };
  const snap = (path, d) => ({ id: path.split('/')[1], exists: !!d, data: () => d, get: k => d && d[k] });
  const query = (col, o = {}) => ({
    where: () => query(col, o), select: () => query(col, o), orderBy: f => query(col, { ...o, by: f }), limit: n => query(col, { ...o, n }), count: () => query(col, { ...o, c: 1 }),
    startAt: s => query(col, { ...o, at: s, after: null }), startAfter: s => query(col, { ...o, after: s.id, at: null }), endBefore: s => query(col, { ...o, to: s }),
    get: () => busy(() => {
      if (o.c) return { data: () => ({ count: 0 }) };
      if (col !== 'nations') return { size: 0, docs: [] };
      assert.equal(o.by, '__name__');
      const L = [...docs].filter(([p]) => p.startsWith('nations/')).map(([p, d]) => snap(p, d)).sort((a, b) => a.id < b.id ? -1 : 1)
        .filter(s => (o.at == null || s.id >= o.at) && (o.after == null || s.id > o.after) && (o.to == null || s.id < o.to)).slice(0, o.n);
      log.pages.push(L.map(s => s.id)); return { size: L.length, docs: L };
    }) });
  return { log, docs, collection: c => query(c), collectionGroup: c => query(c), getAll: (...r) => busy(() => r.map(x => snap(x.path, docs.get(x.path)))),
    doc: path => ({ path, get: async () => snap(path, docs.get(path)), set: async d => { docs.set(path, d); } }) };
}

test('every nation is read once, whatever its id, in four runs side by side with the accounts', async () => {
  /* ids at and around the cuts, and characters Firebase never uses (the tests' and the computer's nations) */
  const ids = ['-x', '0', '9z', 'Ez', 'F', 'F0', 'U', 'V', 'Vz', '_a', 'jz', 'k', 'k0', 'zz', 'é'], db = world(ids);
  const users = Array.from({ length: 3 }, (_, i) => ({ uid: 'u' + i, providerData: [], metadata: { creationTime: new Date(NOW).toUTCString() } }));
  const g = await gather(db, async (n, t) => { await tick(5); return { users: [users[+(t || 0)]], pageToken: +(t || 0) < 2 ? String(+(t || 0) + 1) : undefined }; }, { now: NOW, page: 2 });
  assert.deepEqual(g.rows.map(r => r.id), [...ids].sort((a, b) => a < b ? -1 : 1), 'all of them, each once, in order');
  assert.equal(g.accts.length, 3, 'every page of accounts'); assert.equal(g.limited, false);
  assert.ok(db.log.pages.every(p => p.length <= 2), 'a page at a time');
  assert.ok(db.log.most >= 8, `the runs and the rest are read together (${db.log.most} at once)`);
});

test('a count is kept as the page shows it, and comes back the same', async () => {
  const db = world(['A', 'k1']), g = await gather(db, async () => ({ users: [] }), { now: NOW }); g.more = await gatherMore(db, NOW);
  const page = statsPage(g, '');
  assert.equal(await loadPage(db, ''), null, 'none yet');
  assert.equal(await keepPage(db, '', page), true); assert.equal(await keepPage(db, 'meridian', statsPage(g, 'meridian')), true);
  assert.equal(keptDoc(''), 'statsKept/world'); assert.equal(keptDoc('meridian'), 'statsKept/meridian');
  assert.deepEqual(await loadPage(db, ''), plain(page)); assert.equal((await loadPage(db, 'meridian')).reg, 'meridian');
  assert.equal(db.docs.get('statsKept/world').at, NOW);
  await keepFounded(db, g); assert.deepEqual(await loadFounded(db), { A: [NOW - DAY, 3], k1: [NOW - DAY, 3] });
  assert.ok(db.docs.has(FOUNDED_DOC));
  /* one over what a document holds is left out, and a damaged one is as none */
  const warn = console.warn; console.warn = () => {};
  try {
    const noise = Array.from({ length: 260000 }, () => Math.random().toString(36).slice(2, 10)).join('');
    assert.ok(pack(noise).length > KEPT_MAX); assert.equal(await keepPage(db, 'terra', { at: NOW, noise }), false); assert.ok(!db.docs.has('statsKept/terra'));
    db.docs.set('statsKept/world', { at: NOW, z: Buffer.from('not deflated') }); assert.equal(await loadPage(db, ''), null);
  } finally { console.warn = warn; }
  assert.deepEqual(unpack(pack({ a: ['é', 1] })), { a: ['é', 1] });
});

test('the Shop statistics count no world: the buyers alone are looked up', () => {
  const shop = cut(admin, 'async function shopStats(db) {', '\n}\n'), buyers = cut(admin, 'async function buyerRows(db, txs) {', '\n}\n');
  assert.ok(!/\bstats\(db|gather\(|counted/.test(shop)); assert.match(shop, /buyerTiming\(all\(tx\), buyers\)/);
  assert.match(buyers, /K\.counted \? foundedOf\(K\.counted\.rows\) : await loadFounded\(db\)/);
  assert.match(buyers, /need = ids\.filter\(u => !Object\.hasOwn\(have, u\)\)/, 'a buyer the last count did not have is read');
});

test('a moderator gets the last count of this instance or of the last day, and starts none; an admin’s count is kept once a region', async () => {
  const day = { at: NOW - DAY / 2, reg: '' }, log = [], K = {}, box = { log, K, Date, Promise, Set, console, DAY, REGIONS: new Set(['terra']), day, text: v => v || '', kept: () => K };
  box.HttpsError = class extends Error { constructor(code, msg) { super(msg); this.code = code; } }; box.loadPage = async (db, reg) => { log.push('load ' + reg); return box.day; }; box.keepPage = async (db, reg) => { log.push('keep ' + reg); };
  box.statsPage = (g, reg) => ({ at: g.at, reg }); box.count = async (db, k) => { log.push('count'); await tick(5); k.counted = { at: Date.now(), keptFor: new Set() }; };
  vm.createContext(box); vm.runInContext(cut(admin, 'async function stats(db, data) {', '/* One nation in full for') + ';this.f=stats;', box);
  assert.equal(await box.f({}, { stale: true }), day); assert.deepEqual(log.splice(0), ['load ']);
  box.day = { at: NOW - 2 * DAY }; await box.f({}, { stale: true }); assert.deepEqual(log.splice(0), ['load ', 'count', 'keep '], 'older than a day, with no count here: one count, as before');
  await box.f({}, { stale: true, reg: 'terra' }); await box.f({}, { reg: 'terra' }); assert.deepEqual(log.splice(0), ['keep terra'], 'the count here serves, and is kept once');
  await Promise.all([box.f({}, { refresh: true }), box.f({}, { refresh: true, reg: 'terra', keep: false })]); assert.deepEqual(log.splice(0), ['count', 'keep '], 'two at once share one count; the export keeps none');
  await assert.rejects(box.f({}, { reg: 'atlantis' }), /Choose a region/);
});

test('the kept counts are for admins and moderators, one at a time, and only the server writes them', () => {
  assert.match(read('firestore.rules'), /match \/statsKept\/\{reg\} \{ allow get: if isAdmin\(\) \|\| isMod\(\); allow list, write: if false; \}/);
  assert.ok(/MOD_CONSOLE_OPS = \[\.\.\.AMB_CONSOLE_OPS,[^\]]*'stats'/.test(admin) && !/AMB_CONSOLE_OPS = \[[^\]]*'stats'/.test(admin), 'the same two the console answers');
});

test('the scheduled jobs need no package but their own, and one that stops is seen to', () => {
  /* a job runs with jobs/<name>/node_modules alone: a file of functions/ it reads may import files and node: modules only */
  const root = new URL('../', import.meta.url), jobs = readdirSync(new URL('jobs/', root)).flatMap(d => readdirSync(new URL('jobs/' + d + '/', root)).filter(f => f.endsWith('.mjs')).map(f => 'jobs/' + d + '/' + f));
  assert.ok(jobs.includes('jobs/stats/run.mjs') && jobs.includes('jobs/fx/run.mjs'));
  for (const job of jobs) {
    const home = new URL('./', new URL(job, root)).href, seen = new Set(), bad = [];
    (function walk(url) {
      if (seen.has(url.href) || !/\.m?js$/.test(url.pathname)) return; seen.add(url.href);
      for (const m of readFileSync(url, 'utf8').matchAll(/^\s*(?:import|export)\s[^'"]*?from\s+['"]([^'"]+)['"]|^\s*import\s+['"]([^'"]+)['"]/gm)) {
        const s = m[1] || m[2]; if (s.startsWith('.')) walk(new URL(s, url)); else if (!s.startsWith('node:') && !url.href.startsWith(home)) bad.push(url.href.slice(root.href.length) + ' needs ' + s);
      }
    })(new URL(job, root));
    assert.deepEqual(bad, [], job);
  }
  assert.match(read('.github/workflows/stats.yml'), /shell: bash[^\n]*\n\s+run: \|[^]*jobs\/stats\/run\.mjs[^\n]*\| tee/, 'pipefail');
});

/* ── the Statistics page ── */
function statsBox({ kept, role = 'admin' }) {
  const asked = [], shown = [], waits = [];
  const box = { asked, shown, waits, TextDecoder, JSON, Date, Object, Array, setTimeout, DAY, self: { edictumInflate: u => u }, role,
    S: { view: 'admin-stats', db: { doc: p => ({ get: async () => { asked.push(p); const d = kept[p]; return { exists: !!d, data: () => ({ z: { toUint8Array: () => new TextEncoder().encode(typeof d === 'string' ? d : JSON.stringify(d)) } }) }; } }) } },
    adminRequest: d => { asked.push(d.op + ':' + d.reg + (d.refresh ? ':refresh' : '')); return new Promise((ok, no) => waits.push({ ok, no })); } };
  vm.createContext(box);
  vm.runInContext(`const stAdmin=()=>role==='admin';${cut(game, 'const ADMST={', 'const ST_FEAT=')}${cut(game, 'async function stKept(reg){', 'const stN=')}
    const render=()=>shown.push([ADMST.reg,ADMST.busy,(ADMST.d[ADMST.reg]||{}).at||0,ADMST.err]);this.T={ADMST,stLoad,stKept};`, box);
  return box;
}
test('Statistics opens on the last count and counts again behind it', async () => {
  const old = NOW - 3 * 36e5, b = statsBox({ kept: { 'statsKept/world': { at: old, days: [] } } });
  b.T.stLoad(false); await tick(5);
  assert.deepEqual(b.asked, ['statsKept/world', 'stats:'], 'the kept copy first, then a new count');
  assert.deepEqual(plain(b.shown.at(-1)), ['', true, old, ''], 'the old figures show while it counts');
  /* another region opens meanwhile, without waiting for the world's count */
  b.T.ADMST.reg = 'terra'; b.T.stLoad(false); await tick(5);
  assert.deepEqual(b.asked.slice(2), ['statsKept/terra', 'stats:terra']);
  b.waits[1].ok({ at: NOW, days: [] }); await tick(5); assert.equal(b.T.ADMST.d.terra.at, NOW); assert.equal(b.T.ADMST.busy, false);
  b.waits[0].ok({ at: NOW, days: [] }); await tick(5); assert.equal(b.T.ADMST.d[''].at, NOW); assert.ok(!b.T.ADMST.d[''].last);
});
test('a fresh copy starts no count, a failed count leaves the old figures up, and Refresh always counts', async () => {
  let b = statsBox({ kept: { 'statsKept/world': { at: NOW - 6e4, days: [] } } });
  await b.T.stLoad(false); assert.deepEqual(b.asked, ['statsKept/world']); assert.equal(b.T.ADMST.busy, false);
  b.T.stLoad(true); await tick(5); assert.deepEqual(b.asked.slice(1), ['stats::refresh']);
  b = statsBox({ kept: { 'statsKept/world': { at: NOW - DAY / 2, days: [] } } });
  b.T.stLoad(false); await tick(5); b.waits[0].no(new Error('no answer')); await tick(5);
  assert.equal(b.T.ADMST.d[''].at, NOW - DAY / 2); assert.equal(b.T.ADMST.err, 'no answer');
  /* a moderator never starts a count, so a copy serves for a day */
  b = statsBox({ role: 'mod', kept: { 'statsKept/world': { at: NOW - DAY / 2, days: [] } } });
  await b.T.stLoad(false); assert.deepEqual(b.asked, ['statsKept/world']);
  /* no copy, a damaged one, or one from the future: a count, as before */
  for (const kept of [{}, { 'statsKept/world': 'damaged' }, { 'statsKept/world': { at: NOW + DAY, days: [] } }]) { b = statsBox({ kept }); b.T.stLoad(false); await tick(5); assert.deepEqual(b.asked, ['statsKept/world', 'stats:']); assert.ok(!b.T.ADMST.d['']); }
  const view = cut(game, 'function adminStatsView(){', '\nfunction stPick(');
  assert.match(view, /try\{panel=T\[tab\]\(\);\}catch\(e\)\{if\(!d\.last\)throw e;delete ADMST\.d\[reg\];/, 'a copy this build cannot draw gives way to a count');
});

/* ── the Overview ── */
function overviewBox(store = {}) {
  const waits = [], draws = [], box = { waits, draws, Date, JSON, Object, Number, Promise, Math, DAY, DORM_MS: 50 * DAY, REGIONS: [{ id: 'a' }, { id: 'b' }], ADM_PAGES: ['admin', 'admin-reports'], store, menus: 0,
    localStorage: { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = v; } }, portalRole: () => 'admin' };
  /* the long wait is a tenth of a second when a test asks for it, and never keeps the tests from ending */
  box.setTimeout = (f, ms) => { const t = setTimeout(f, ms > 1000 && box.hurry ? 100 : ms); if (ms > 1000 && !box.hurry) t.unref(); return t; };
  const later = name => new Promise((ok, no) => waits.push({ name, ok, no })), q = c => { const o = { orderBy: () => o, limit: () => o, get: () => later(c === 'summaries' ? 'top' : c) }; return o; };
  box.S = { view: 'admin', db: { count: (p, w) => later(p + (w.length ? '?' + w.map(x => x[0]).join() : '')), collection: q } }; box.sumActive = r => later('active ' + r);
  box.admNavCounts = () => box.menus++;
  vm.createContext(box);
  vm.runInContext(`const ADM={at:0,busy:false,err:'',d:null};const render=()=>draws.push(JSON.parse(JSON.stringify({...ADM.d,busy:ADM.busy})));${cut(game, "const ADM_KEPT='edictum.adm.figures'", '/*@lazy-view*/\nfunction adminView(')}this.T={ADM,admLoad,admKept,admMenuLoad};`, box);
  box.land = (name, v) => { const i = waits.findIndex(w => w.name === name); assert.ok(i >= 0, name); waits.splice(i, 1)[0].ok(v); };
  return box;
}
const docsOf = list => ({ docs: list.map(d => ({ id: d.id, data: () => d })) });
async function allLand(b) { for (const w of b.waits.splice(0)) w.ok(/^(reports|bans|top)$/.test(w.name) ? docsOf([{ id: 'r1', name: 'Secretland', note: 'private' }]) : w.name.startsWith('active') ? 4 : 7); await tick(80); }
test('the Overview shows each figure as it comes in, not when the slowest has answered', async () => {
  const b = overviewBox(); b.T.admLoad(true);
  assert.equal(b.T.ADM.busy, true); assert.equal(b.T.ADM.d, null, 'nothing to show yet, on a device that never opened it');
  b.land('summaries', 590); await tick(80);
  assert.equal(b.draws.length, 1); assert.equal(b.draws[0].all, 590); assert.equal(b.draws[0].busy, true);
  assert.ok(!('reports' in b.draws[0]) && !('today' in b.draws[0]), 'the rest is still to come, which is not the same as failed');
  assert.deepEqual(b.draws[0].regs.map(r => r.active), [null, null]);
  await allLand(b);
  const d = b.draws.at(-1); assert.equal(d.busy, false); assert.equal(d.active, 8, 'the two regions’ 4 each'); assert.equal(d.reports.length, 1); assert.equal(d.help, 0);
  assert.ok(b.draws.length <= 4, 'figures that land together are drawn together');
  /* what stays on the device: counts, and nothing that names anyone */
  const kept = b.store['edictum.adm.figures']; assert.ok(!/Secretland|private|reports|bans|top/.test(kept)); assert.equal(JSON.parse(kept).all, 590);
});
test('the next visit opens on the last figures, and one that could not be counted says so', async () => {
  const at = NOW - 36e5, store = { 'edictum.adm.figures': JSON.stringify({ at, all: 580, active: 200, week: 150, today: 60, live: 9, space: 30, help: 2, regs: { a: [120, 30, 400], b: [80, 30, 'x'] } }) };
  const b = overviewBox(store); b.T.admLoad(true);
  assert.equal(b.T.ADM.d.all, 580); assert.equal(b.T.ADM.at, at, 'with the time they are from'); assert.deepEqual(plain(b.T.ADM.d.regs[1]), { R: { id: 'b' }, active: 80, today: 30, posts: null });
  assert.equal(b.T.ADM.d.reports, undefined);
  for (const w of b.waits.splice(0)) w.no(new Error('offline')); await tick(80);
  assert.equal(b.T.ADM.d.all, null); assert.match(b.T.ADM.err, /could not be loaded/); assert.equal(b.T.ADM.d.reports, null); assert.equal(JSON.parse(store['edictum.adm.figures']).all, 580, 'and the kept ones are left');
  for (const bad of ['{', '{"at":0}', JSON.stringify({ at: NOW + DAY, all: 1 })]) { const x = overviewBox({ 'edictum.adm.figures': bad }); assert.equal(x.T.admKept(), null); }
});

test('a count that never answers fails after a while, and the page can be refreshed again', async () => {
  const b = overviewBox(); b.hurry = true; b.T.admLoad(true);
  const i = b.waits.findIndex(w => w.name === 'space'), j = b.waits.findIndex(w => w.name === 'active a'); b.waits = b.waits.filter((w, k) => k !== i && k !== j);
  for (const w of b.waits) w.ok(/^(reports|bans|top)$/.test(w.name) ? docsOf([]) : 7);
  await tick(20); assert.equal(b.T.ADM.busy, true); await tick(200);
  assert.equal(b.T.ADM.busy, false); assert.equal(b.T.ADM.d.space, null); assert.equal(b.T.ADM.d.regs[0].active, null); assert.equal(b.T.ADM.d.regs[1].active, 7);
  assert.equal(b.T.ADM.d.active, 7, 'the plain count when a region gave none'); assert.equal(b.T.ADM.d.all, 7);
});
test('on another page only the menu’s two figures are asked for, and the Overview still loads in full after it', async () => {
  const store = { 'edictum.adm.figures': JSON.stringify({ at: NOW - 1000, all: 580, help: 9, regs: {} }) }, b = overviewBox(store);
  b.S.view = 'admin-shop'; b.T.admMenuLoad();
  assert.deepEqual(b.waits.map(w => w.name).sort(), ['reports', 'support?st', 'support?w'], 'three reads, not some hundred and twenty');
  await allLand(b); assert.equal(b.T.ADM.d.reports.length, 1); assert.equal(b.T.ADM.d.help, 0); assert.equal(b.draws.length, 0);
  /* the kept figures are seconds old, yet they are no load: the bans would stay grey */
  b.S.view = 'admin'; b.T.admLoad(false); assert.equal(b.T.ADM.busy, true); assert.ok(b.waits.length > 10); await allLand(b);
  assert.equal(b.T.ADM.d.bans.length, 1); b.T.admLoad(false); assert.equal(b.waits.length, 0, 'within the minute a full load serves');
  assert.match(game, /if\(S\.view===v&&!ADM\.seen\)\{admMenuLoad\(\);ADM\.seen=Date\.now\(\);\}/);
});

/* found on GitHub the day the menu's own two were added (26 December 2026): a report that came in while the staff member was
   away stayed off the page, because the page drew the old list and the answer behind it drew nothing */
const reps = (...ids) => docsOf(ids.map(id => ({ id, name: id })));
const loaded = async b => { b.T.admLoad(true); await allLand(b); b.draws.length = 0; };
test('straight to Reports from another page, within the minute of a full load: the new report is drawn when it is in', async () => {
  const b = overviewBox(); await loaded(b);
  b.S.view = 'admin-news'; b.T.admMenuLoad();
  b.S.view = 'admin-reports'; b.T.admLoad(false); assert.equal(b.T.ADM.busy, false, 'the full load is seconds old');
  b.land('reports', reps('new', 'r1')); await tick(80);
  assert.ok(b.draws.length, 'the page is drawn again'); assert.deepEqual(b.draws.at(-1).reports.map(r => r.id), ['new', 'r1']);
  assert.ok(b.waits.length, 'without waiting for the help queries');
});
test('a page where something may be half written is left alone: its menu’s figures change, and nothing else', async () => {
  const b = overviewBox(); b.S.view = 'admin-news'; b.T.admMenuLoad(); await allLand(b);
  assert.equal(b.draws.length, 0); assert.equal(b.menus, 2);
  for (const v of ['admin-triage', 'admin-bugs']) { const c = overviewBox(); c.S.view = v; c.T.admMenuLoad(); await allLand(c); assert.equal(c.draws.length, 2, v + ' lists the reports too'); }
});
test('an answer overtaken by a later one is let go, and a late failure too', async () => {
  const b = overviewBox(); await loaded(b);
  b.S.view = 'admin-news'; b.T.admMenuLoad(); const first = b.waits.splice(0).find(w => w.name === 'reports');
  b.S.view = 'admin-reports'; b.T.admMenuLoad(); b.land('reports', reps('newer')); await tick(5);
  first.ok(reps('older')); await tick(5); assert.deepEqual(b.T.ADM.d.reports.map(r => r.id), ['newer']);
  b.waits.length = 0; b.T.admMenuLoad(); const slow = b.waits.splice(0).find(w => w.name === 'reports'); b.T.admMenuLoad(); b.land('reports', reps('newest')); await tick(5);
  slow.no(new Error('offline')); await tick(5); assert.deepEqual(b.T.ADM.d.reports.map(r => r.id), ['newest']);
  /* in the order they were asked, both are shown */
  b.waits.length = 0; b.T.admMenuLoad(); b.T.admMenuLoad(); const [one, two] = b.waits.splice(0).filter(w => w.name === 'reports');
  one.ok(reps('a')); await tick(5); assert.equal(b.T.ADM.d.reports[0].id, 'a'); two.ok(reps('b')); await tick(5); assert.equal(b.T.ADM.d.reports[0].id, 'b');
});
test('a ticket closed while the figures still come in leaves the page at once', async () => {
  const b = overviewBox(); b.S.view = 'admin-reports'; b.T.admLoad(true);
  b.land('reports', reps('r1', 'r2')); await tick(80); assert.equal(b.T.ADM.d.reports.length, 2); assert.equal(b.T.ADM.busy, true);
  const n = b.waits.length; b.T.admLoad(true);   /* what every staff action ends with */
  assert.deepEqual(b.waits.slice(n).map(w => w.name).sort(), ['bans', 'reports', 'support?st', 'support?w'], 'the queues again, not every count');
  b.land('reports', reps('r2')); await tick(80); assert.deepEqual(b.draws.at(-1).reports.map(r => r.id), ['r2']);
  const bans = b.waits.filter(w => w.name === 'bans'); bans[1].ok(reps('x', 'y')); await tick(5);
  await allLand(b); assert.equal(b.T.ADM.busy, false); assert.equal(b.T.ADM.d.bans.length, 2, 'the load’s own bans were asked for first, and came last');
  /* drawing a page while it loads asks for nothing more */
  const c = overviewBox(); c.T.admLoad(true); const m = c.waits.length; c.T.admLoad(false); assert.equal(c.waits.length, m);
});
/* ── the bug desk ── */
test('the staff notes are read thirty reports at a time, each world’s from its own database', async () => {
  const reads = [], fs = name => ({ name, collection: c => ({ where: (f, op, ids) => ({ get: async () => { reads.push([name, c, op, ids.length]); return { docs: ids.filter(i => !/9$/.test(i)).map(i => ({ id: i, data: () => ({ owner: name + i }) })) }; } }) }) });
  const home = fs('home'), reach = fs('reach'), box = { Promise, Map, Object, A: { fs: home, fb: { firestore: { FieldPath: { documentId: () => '__name__' } } } }, str: (s, n) => String(s).slice(0, n), mapError: e => e,
    bugFs: id => id.startsWith('FR-') || id === 'VIT-OLD9' ? reach : home, frOldStaff: async id => id === 'VIT-OLD9' ? { owner: 'carried' } : null };
  vm.createContext(box); vm.runInContext(`this.f=({${cut(shim, '    staffAll: function (ids) {', '    /* the staff\'s own fields, merged')}}).staffAll;`, box);
  const ids = Array.from({ length: 65 }, (_, i) => 'VIT-' + i), out = await box.f(ids.concat('FR-VIT-1', 'VIT-OLD9'));
  assert.deepEqual(reads, [['home', 'bugStaff', 'in', 30], ['home', 'bugStaff', 'in', 30], ['home', 'bugStaff', 'in', 5], ['reach', 'bugStaff', 'in', 2]]);
  assert.equal(out['VIT-7'].owner, 'homeVIT-7'); assert.equal(out['FR-VIT-1'].owner, 'reachFR-VIT-1'); assert.ok(!('VIT-9' in out), 'one with no notes'); assert.equal(out['VIT-OLD9'].owner, 'carried');
  assert.deepEqual(plain(await box.f([])), {});
});
test('the real reports show before the Reach’s are in, and the list stays up while it is read again', async () => {
  const draws = []; let reachIn; const box = { Promise, Date, setTimeout, S: { view: 'admin-bugs' }, ADM_VIEWS: ['admin-bugs'], notes: 0 };
  vm.createContext(box);
  vm.runInContext(`${cut(game, 'const BGA={', 'function bgaCount(){').replace(/\/\*[^]*?\*\//g, '')};const render=()=>draws.push((BGA.list||[]).map(b=>b.id+':'+(b.staff||{}).p));this.T={BGA,bgaLoad};`, Object.assign(box, { draws }));
  const api = n => ({ list: (more, where) => where === 'fr' ? new Promise(r => { reachIn = () => r({ items: [{ id: 'FR-VIT-1', st: 'new' }], more: false }); }) : Promise.resolve({ items: [{ id: 'VIT-1', st: 'new' }], more: false }), staffAll: async ids => Object.fromEntries(ids.map(i => [i, { p: n }])) });
  box.bgApi = async () => api(1); box.T.bgaLoad(); await tick(5);
  assert.deepEqual(plain(draws), [['VIT-1:1']]); assert.equal(box.T.BGA.busy, true);
  reachIn(); await tick(5); assert.deepEqual(plain(draws.at(-1)), ['VIT-1:1', 'FR-VIT-1:1']); assert.equal(box.T.BGA.n, 2);
  /* back on the page: the old list, whole, until the new one is */
  box.bgApi = async () => api(2); box.T.BGA.old = true; box.T.bgaLoad(); assert.equal(box.T.BGA.old, false); await tick(5);
  assert.deepEqual(box.T.BGA.list.map(b => b.id + b.staff.p), ['VIT-11', 'FR-VIT-11']); reachIn(); await tick(5); assert.deepEqual(box.T.BGA.list.map(b => b.id + b.staff.p), ['VIT-12', 'FR-VIT-12']);
  assert.match(game, /if\(v==='admin-bugs'&&S\.view!=='admin-bugs'\)\{BGA\.act='';BGA\.ask='';BGA\.old=!!BGA\.list;\}/);
  assert.match(game, /if\(\(!BGA\.list\|\|BGA\.old\)&&!BGA\.busy&&!BGA\.err\)bgaLoad\(\);/);
});
