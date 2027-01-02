// Signing up for the roleplay region, The Crownlands [RP] (docs/roleplay-region.md): the server's part,
// functions/roleplay.js, against a small database kept in memory, and what ties it to the game: the same opening day, the
// same region, the promise, every text in French and Spanish. The pages are in test/roleplay-e2e.mjs.
// Run with: node --test test/roleplay.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { roleplay, roleplayAdmin, isRoleplayOp, RP_OPS, RP_REG, RP_OPEN, RP_PROMISE, RP_LIST } from '../functions/roleplay.js';

const read = p => fs.readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const game = read('game/parts/js/2027-01-12-roleplay.js'), NOW = Date.UTC(2027, 0, 3, 12);
function fakeDb(start = {}) {
  const D = new Map(Object.entries(start)), snap = p => ({ exists: D.has(p), id: p.split('/').pop(), get: k => (D.get(p) || {})[k] });
  const ref = p => ({ path: p, get: async () => snap(p), delete: async () => D.delete(p) });
  return { D, doc: ref, runTransaction: f => f({ getAll: async (...r) => r.map(x => snap(x.path)), set: (r, v) => D.set(r.path, { ...v }) }),
    collection: c => { const all = () => [...D.keys()].filter(p => p.startsWith(c + '/'));return { count: () => ({ get: async () => ({ data: () => ({ count: all().length }) }) }),
      orderBy: (k, way) => ({ limit: n => ({ get: async () => { assert.equal(way, 'desc');return { docs: all().map(snap).sort((a, b) => b.get(k) - a.get(k)).slice(0, n) }; } }) }) }; } };
}
const base = () => fakeDb({ 'summaries/p1': { name: 'Play\u0007eria', reg: 'borealis' }, 'summaries/p2': { name: 'Otheria', reg: 'aurelia' } });
const no = (p, code) => assert.rejects(p, e => { assert.equal((e.details && e.details.code) || e.code, code, e.message);return true; });

test('a player signs up with the promise, and only with it', async () => {
  const db = base(), P1 = { uid: 'p1' };
  assert.deepEqual(await roleplay(db, P1, { op: 'rpMine' }, NOW), { ok: true, t: 0 });
  for (const promise of [undefined, false, 'true', 1]) await no(roleplay(db, P1, { op: 'rpJoin', promise }, NOW), 'rp_promise');
  assert.equal(db.D.has('rpSignup/p1'), false);
  assert.deepEqual(await roleplay(db, P1, { op: 'rpJoin', promise: true }, NOW), { ok: true, t: NOW });
  assert.deepEqual(db.D.get('rpSignup/p1'), { t: NOW, v: RP_PROMISE, nm: 'Play eria', reg: 'borealis' });
});

test('signing up twice keeps the first time; taking it back leaves nothing', async () => {
  const db = base(), P1 = { uid: 'p1' };await roleplay(db, P1, { op: 'rpJoin', promise: true }, NOW);
  assert.equal((await roleplay(db, P1, { op: 'rpJoin', promise: true }, NOW + 5000)).t, NOW);
  assert.equal((await roleplay(db, P1, { op: 'rpMine' }, NOW)).t, NOW);assert.equal((await roleplay(db, { uid: 'p2' }, { op: 'rpMine' }, NOW)).t, 0);
  assert.deepEqual(await roleplay(db, P1, { op: 'rpLeave' }, NOW), { ok: true, t: 0 });
  assert.equal(db.D.has('rpSignup/p1'), false);
});

test('not without a nation, not while banned, not once the region is open', async () => {
  const db = base();await no(roleplay(db, { uid: 'nobody' }, { op: 'rpJoin', promise: true }, NOW), 'nation_required');
  db.D.set('bans/p2', { t: 1 });await no(roleplay(db, { uid: 'p2' }, { op: 'rpJoin', promise: true }, NOW), 'banned');
  await no(roleplay(db, { uid: 'p1' }, { op: 'rpJoin', promise: true }, RP_OPEN), 'rp_closed');
  assert.equal((await roleplay(db, { uid: 'p1' }, { op: 'rpJoin', promise: true }, RP_OPEN - 1)).ok, true);
  await no(roleplay(db, { uid: 'p1' }, { op: 'rpOther' }, NOW), 'invalid-argument');
});

test('the portal gets the count of everyone and the newest of them', async () => {
  const db = base();await roleplay(db, { uid: 'p1' }, { op: 'rpJoin', promise: true }, NOW);await roleplay(db, { uid: 'p2' }, { op: 'rpJoin', promise: true }, NOW + 9000);
  const r = await roleplayAdmin(db, NOW + 10000);
  assert.equal(r.n, 2);assert.equal(r.open, RP_OPEN);assert.deepEqual(r.rows.map(x => x.uid), ['p2', 'p1']);assert.deepEqual(r.rows[0], { uid: 'p2', t: NOW + 9000, nm: 'Otheria', reg: 'aurelia' });
  for (let i = 0; i < RP_LIST; i++) db.D.set('rpSignup/x' + i, { t: i, nm: 'X', reg: 'aurelia' });
  const big = await roleplayAdmin(db, NOW);assert.equal(big.n, RP_LIST + 2);assert.equal(big.rows.length, RP_LIST);
});

test('the Orchestrator never opens the region, and never sends newcomers there', async () => {
  const { REGIONS } = await import('../functions/efo.js'), all = JSON.parse(read('functions/civic-data.json')).regions;
  assert.ok(!REGIONS.some(R => R.id === RP_REG));assert.equal(REGIONS.length, all.length - 1);assert.ok(all.some(R => R.id === RP_REG));
  assert.match(read('functions/efo.js'), /if \(needsRegion && reg === RP_REG\) throw/);assert.match(read('functions/admin.js'), /if \(target === RP_REG\) throw/);
});
test('the ops go through civic, paced, and the record goes with the account', () => {
  const civic = read('functions/civic.js'), rules = read('firestore.rules');
  assert.ok(RP_OPS.every(isRoleplayOp) && !isRoleplayOp('vote'));
  assert.match(civic, /if \(isRoleplayOp\(d\.op\)\) return roleplay\(db, who, d\);/);assert.match(civic, /isRoleplayOp\(op\) \? \[\['rp:' \+ uid/);
  assert.match(read('functions/admin.js'), /if \(d\.op === 'rpSignups'\) return roleplayAdmin\(db\);/);
  assert.match(read('functions/accounts.js'), /'rpSignup\/'/);assert.doesNotMatch(rules, /rpSignup/, 'no rule opens the list: nothing but the server reads it');
  for (const f of ['src/privacy.html', 'src/privacidad.html']) assert.match(read(f), /<li id="roleplay">/, f);
});

test('game and server mean the same region and the same moment, and the region is still closed', () => {
  assert.match(game, new RegExp(`RPS_REG='${RP_REG}',RPS_OPEN=Date\\.UTC\\(2027,1,1\\)`));assert.equal(RP_OPEN, Date.UTC(2027, 1, 1));
  const w = read('game/parts/js/0010-known-world.js'), i = w.indexOf(`id:'${RP_REG}',`);assert.ok(i > 0);
  const r = w.slice(i, i + 400);assert.match(r, /name:'The Crownlands \[RP\]'/);assert.match(r, /soon:true/, 'closed until its own move is built');
});

/* the part alone, with what it uses of the game */
function part(over = {}) {
  const c = { S: { mode: 'world', nation: {}, view: 'nation' }, OBS: null, PV: null, REG: { id: 'meridian' }, REG_BY_ID: { [RP_REG]: { name: 'The Crownlands [RP]' } }, regName: id => c.REG_BY_ID[id].name, myId: () => 'me', num0: v => Number.isFinite(v) ? v : 0,
    esc: s => String(s), fmtDate: () => '3 Jan 2027', localStorage: { m: {}, getItem(k) { return this.m[k] ?? null; }, setItem(k, v) { this.m[k] = v; } }, document: { addEventListener() {}, getElementById: () => null }, asked: [],
    mtrCall: d => { c.asked.push(d.op);return Promise.resolve({ ok: true, t: 0 }); }, quietRender() {}, render() {}, toast() {}, myFall: () => null, setTimeout: f => c.later.push(f), later: [], nationView: () => '<p>page</p>', VIEWS_EXT: { world: () => '<p>page</p>', greatmap: () => '<p>page</p>', council: () => '<p>page</p>' }, Date: class extends Date { static now() { return c.now; } }, now: NOW, ...over };
  c.Date.UTC = Date.UTC;vm.createContext(c);vm.runInContext(game + ';this.X={RPS,rpsKeep,rpsForm,rpsBar,rpsAsk,nationView,world:()=>VIEWS_EXT.world(1),greatmap:()=>VIEWS_EXT.greatmap(1),council:()=>VIEWS_EXT.council(1)};', c);return c;
}
test('the bar tops the player’s own page until the region opens, and nobody else’s', () => {
  const top = c => c.X.nationView().startsWith('<section class="rps-bar"');
  assert.ok(top(part()));assert.ok(top(part({ now: RP_OPEN - 1 })));assert.ok(!top(part({ now: RP_OPEN })));
  for (const o of [{ OBS: 'aurelia' }, { PV: {} }, { S: { mode: 'local', nation: {} } }, { S: { mode: 'readonly', nation: {} } }, { myFall: () => ({}) }, { REG: { id: RP_REG } }]) assert.equal(part(o).X.nationView(), '<p>page</p>', JSON.stringify(Object.keys(o)));
});
test('the same bar tops the World page and the Great Map, and no other page', () => {
  const c = part();for (const v of ['world', 'greatmap']) { assert.equal(c.X[v](), c.X.rpsBar() + '<p>page</p>', v);assert.equal(part({ now: RP_OPEN }).X[v](), '<p>page</p>');assert.equal(part({ OBS: 'aurelia' }).X[v](), '<p>page</p>');assert.equal(part({ myFall: () => ({}) }).X[v](), '<p>page</p>'); }
  assert.equal(c.X.council(), '<p>page</p>');
  /* an answer that changes the bar draws each of them again */
  assert.match(game, /const RPS_VIEWS=\['nation','world','greatmap'\];/);assert.equal((game.match(/RPS_VIEWS\.includes\(S\.view\)/g) || []).length, 2);
});
test('this browser asks once in twelve hours, and never takes another player’s answer for its own', async () => {
  const c = part();c.X.rpsAsk();c.X.rpsAsk();assert.equal(c.asked.length, 1);await 0;await 0;
  c.now += 11 * 36e5;c.X.rpsAsk();assert.equal(c.asked.length, 1);c.now += 2 * 36e5;c.X.rpsAsk();assert.equal(c.asked.length, 2);
  c.X.rpsKeep(NOW);assert.match(c.X.rpsBar(), /You have signed up for The Crownlands \[RP\]/);
  c.myId = () => 'other';assert.match(c.X.rpsBar(), /Sign up now/);
});
test('the window holds the owner’s rules and the promise', () => {
  const c = part(), h = c.X.rpsForm();
  for (const w of [/strict roleplay is enforced/, /achievements, your museum, your passport stamps/, /already unlocked/, /50% of their land credits/, /warn a player .* move them out of the region, or ban them/, /original region at any time/, /type="checkbox" id="rps-tick"/, /I promise to join in with fair roleplay/]) assert.match(h, w);
  c.X.rpsKeep(NOW);const s = c.X.rpsForm();assert.doesNotMatch(s, /checkbox/);assert.match(s, /Take my sign-up back/);assert.match(s, /on the list since 3 Jan 2027/);
});
test('every text of the bar and the window has its French and Spanish', () => {
  const fr = read('game/parts/js/0360-round-11-l.js'), es = read('game/parts/js/0365-spanish.js'), c = part(), un = new Set();
  const add = h => { for (const t of h.replace(/<svg.*?<\/svg>/gs, '').split(/<[^>]+>/)) { const x = t.replace(/\s+/g, ' ').trim();if (x) un.add(x); } };
  add(c.X.rpsBar());add(c.X.rpsForm());c.X.RPS.busy = 'x';add(c.X.rpsForm());c.X.RPS.busy = '';c.X.rpsKeep(NOW);add(c.X.rpsBar());add(c.X.rpsForm());
  for (const t of ['Tick the promise first.', 'Your sign-up is taken back.', 'You have signed up for The Crownlands [RP].', 'The sign-up for the roleplay region has ended.']) un.add(t);
  for (const t of un) for (const [l, f] of [['French', fr], ['Spanish', es]]) { const k = t.replace('3 Jan 2027', '{x}');assert.ok(f.includes(`"${k}"`) || f.includes(`'${k}'`), `${l}: ${t}`); }
});
