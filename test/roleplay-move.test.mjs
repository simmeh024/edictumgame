// Moving into and out of the roleplay region, The Crownlands [RP] (docs/roleplay-region.md): the server's part,
// functions/roleplay-move.js, against a small database kept in memory, and the game's: half the land credits there, the
// unlocks kept by name, every text in French and Spanish. The whole way, with the real database, is in
// test/roleplay-move-e2e.mjs. Run with: node --test test/roleplay-move.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { nwMoved } from '../functions/newcomers.js';
import { rpMover, rpGate, rpWhole, rpCarry, rpWhy, rpList, rpAct, rpRestored, rpLanded, isRpMoveOp, RP_MOVE_OPS, RP_WAIT, RP_KEEP, RP_LOOK, RP_WARNS, RP_AGAIN, RP_NEW } from '../functions/roleplay-move.js';
import { GONE_HOW, goneRecord } from '../functions/gone.js';
import { RP_REG } from '../functions/roleplay.js';
import { AMB_CONSOLE_OPS, MOD_CONSOLE_OPS, CONSOLE_READS } from '../functions/admin.js';

const read = p => fs.readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const NOW = Date.UTC(2027, 1, 3, 12), DAY = 864e5, BORN = NOW - 40 * DAY;
console.error = () => {};
/* a database in memory: documents, transactions, and the few queries these parts make */
function fakeDb(start = {}) {
  const D = new Map(Object.entries(start)), at = v => ({ toMillis: () => v });
  const snap = p => ({ exists: D.has(p), id: p.split('/').pop(), ref: ref(p), data: () => structuredClone(D.get(p)), get: k => (D.get(p) || {})[k], createTime: at(db.born[p] || BORN), updateTime: at(NOW) });
  const put = (p, v, o) => D.set(p, o && o.merge ? Object.fromEntries(Object.entries({ ...(D.get(p) || {}), ...v }).filter(([, x]) => !(x && x.constructor && /Delete/.test(x.constructor.name)))) : { ...v });
  const ref = p => ({ path: p, get: async () => snap(p), set: async (v, o) => put(p, v, o), update: async v => put(p, v, { merge: true }), delete: async () => D.delete(p), collection: c => col(p + '/' + c) });
  const col = (c, f = []) => ({ doc: id => ref(c + '/' + id), where: (k, op, v) => col(c, [...f, [k, op, v]]), limit: () => col(c, f), orderBy: () => col(c, f), select: () => col(c, f), add: async v => put(c + '/' + (D.size + 1), v),
    get: async () => { const docs = [...D.keys()].filter(p => p.startsWith(c + '/') && p.split('/').length === c.split('/').length + 1).map(snap).filter(s => f.every(([k, op, v]) => op === '==' ? s.get(k) === v : op === 'array-contains' ? (s.get(k) || []).includes(v) : true)); return { docs, empty: !docs.length, size: docs.length }; } });
  const db = { D, born: {}, doc: ref, collection: c => col(c), getAll: async (...r) => r.map(x => snap(x.path)), recursiveDelete: async r => { for (const p of [...D.keys()]) if (p === r.path || p.startsWith(r.path + '/')) D.delete(p); },
    runTransaction: async f => { const W = [], tx = { get: async r => r.path ? snap(r.path) : r.get(), getAll: async (...r) => r.map(x => snap(x.path)), set: (r, v, o) => W.push(() => put(r.path, v, o)), update: (r, v) => W.push(() => put(r.path, v, { merge: true })), delete: r => W.push(() => D.delete(r.path)) }; const out = await f(tx); for (const w of W) w(); return out; } };
  return db;
}
const PUB = { name: 'Playeria', pretitle: 'Republic', motto: 'On', flag: { l: 'bands' }, reg: 'borealis', pop: 812, founded: BORN, ach: { a: 1, b: 2 }, rkv: 3, coll: { x1: 5 }, cz: { b: 'z', u: ['p-beam', 'm-postmark'] }, pp: { s: { u2: 7 } }, cities: [{ c: 4 }, { c: 9 }], claims: [1, 2, 3], stock: { iron: 900 }, policies: { tax: 1 }, res: { lab: 2 }, mw: { w: 1, lo: [{ a: 'u9' }] }, ppx: ['p-key', { inv: 2 }] };
const nation = (o = {}) => ({ 'nations/p1': { name: PUB.name, reg: PUB.reg, pop: PUB.pop, rev: 12, j: JSON.stringify(PUB), ...o }, 'nationx/p1': { j: JSON.stringify({ tly: { z: 9 }, tut: { a: 1 }, colNm: 'The Long Gallery', pp: { v: 1, l: [3] }, m100: 1, stk: { d: 8 } }) }, 'nationp/p1': { j: JSON.stringify({ dm: { u2: [1] }, seenDm: { u2: 4 }, dmx: { ppn: 1 } }) }, 'summaries/p1': { name: PUB.name, reg: PUB.reg, pop: PUB.pop }, 'space/p1': { t: 1 }, 'accountIdentity/p1': { nationGeneration: BORN, nationAt: BORN - 5 } });
const P1 = { uid: 'p1' }, open = { ['regionStatus/' + RP_REG]: { enabled: true } };
const no = (p, code) => assert.rejects(p, e => { assert.equal((e.details && e.details.code) || e.code, code, e.message); return true; });
const go = (db, o = {}, now = NOW) => rpMover(db, P1, { op: 'rpMove', to: RP_REG, rev: 12, promise: true, ...o }, now);
const found = async (db, n, now = NOW + 6e4) => { let g; await db.runTransaction(async tx => { g = await rpGate(tx, db, { uid: 'p1', saved: false, to: n.reg, n, pop: n.pop ?? 5, now }); if (g) g.note(tx); }); db.D.set('nations/p1', { name: n.name || 'Playeria', reg: n.reg, pop: 5, rev: 1, j: JSON.stringify(n) }); return g; };

test('what stays, and nothing else', () => {
  const { d, c } = rpCarry(rpWhole(PUB, { tly: 1, tut: 1, colNm: 'G', pp: { v: 1, l: [3] } }, { dm: { a: 1 } }));
  assert.deepEqual(d, { name: 'Playeria', pretitle: 'Republic', motto: 'On', flag: { l: 'bands' } });
  assert.deepEqual(Object.keys(c).sort(), ['ach', 'coll', 'colNm', 'cz', 'dm', 'mw', 'pp', 'ppx', 'rkv'].sort());
  assert.deepEqual(c.pp, { v: 1, l: [3], s: { u2: 7 } }, 'the passport whole: its stamps and its private part');
  assert.deepEqual(c.mw, { w: 1 }, 'no loans'); assert.deepEqual(c.ppx, ['p-key'], 'the edicts’ pieces, not the invasions');
  for (const k of ['pop', 'popAt', 'stock', 'cities', 'loc', 'claims', 'conq', 'policies', 'budget', 's', 'res', 'moon', 'wars', 'alli', 'allyOf', 'deals', 'tut', 'tly', 'tlf', 'tlx', 'chp', 'games', 'log', 'founded', 'reg', 'lcb', 'mvl', 'prov', 'cab', 'atl'].filter(k => k !== 'atl')) assert.ok(!RP_KEEP.includes(k) && !RP_LOOK.includes(k), k);
  assert.equal(new Set(RP_KEEP).size, RP_KEEP.length, 'each once');
});

test('the way in: the old nation filed, its records gone, a ticket with what stays', async () => {
  const db = fakeDb({ ...nation(), ...open }), r = await go(db);
  assert.deepEqual(r, { ok: true, to: RP_REG, nm: 'Playeria' });
  for (const c of ['nations', 'nationx', 'nationp', 'summaries', 'space']) assert.ok(!db.D.has(c + '/p1'), c);
  const T = db.D.get('rpTicket/p1'), M = db.D.get('rpMember/p1'), mod = db.D.get('mod/p1'), g = db.D.get('gone/p1_' + BORN);
  assert.equal(T.to, RP_REG); assert.equal(T.from, 'borealis'); assert.equal(T.na, BORN - 5); assert.ok(!T.by);
  assert.deepEqual([M.in, M.home], [false, 'borealis']); assert.equal(mod.rp, T.k); assert.equal(mod.removed, NOW);
  assert.equal(g.how, 'rp'); assert.ok(GONE_HOW.includes('rp')); assert.equal(g.copy, true); assert.equal(g.docs.nationx.j, nation()['nationx/p1'].j);
  const t = (await rpMover(db, P1, { op: 'rpTicket' }, NOW)).tk;
  assert.deepEqual([t.k, t.to, t.nm, t.d.name, t.c.m100, t.c.colNm, t.c.dm], [T.k, RP_REG, 'Playeria', 'Playeria', 1, 'The Long Gallery', { u2: [1] }]);
  assert.ok(!('tly' in t.c) && !('stock' in t.c) && !('cities' in t.c));
  /* an answer lost on the way: asked again, it is done, and nothing is filed twice */
  assert.deepEqual(await go(db), { ok: true, again: true }); assert.equal(db.D.get('rpTicket/p1').k, T.k);
});

test('refused: no promise, an older save, a ban, a closed region, too soon', async () => {
  const at = o => fakeDb({ ...nation(), ...open, ...o });
  for (const promise of [undefined, false, 1, 'true']) await no(go(at(), { promise }), 'rp_promise');
  await no(go(at(), { rev: 11 }), 'save_conflict'); await no(go(at(), { rev: 'x' }), 'invalid-argument');
  await no(go(at({ 'bans/p1': { t: 1 } })), 'banned'); await no(go(at({ 'rpMember/p1': { ban: { t: 1, why: 'x' } } })), 'rp_banned');
  await no(go(fakeDb(nation())), 'region_disabled'); await no(go(fakeDb(open)), 'nation_required');
  await no(go(at({ 'rpMember/p1': { left: NOW - 13 * DAY } })), 'rp_wait'); assert.equal((await go(at({ 'rpMember/p1': { left: NOW - 14 * DAY } }))).ok, true);
  await no(go(at(), { to: 'aurelia' }), 'rp_plain'); await no(go(at(), { to: 'borealis' }), 'rp_here');
  const db = at({ 'rpMember/p1': { ban: { t: 1 } } }); await go(db).catch(() => {}); assert.ok(db.D.has('nations/p1') && !db.D.has('rpTicket/p1'), 'a refusal touches nothing');
});

const inside = (o = {}) => fakeDb({ ...nation({ reg: RP_REG }), ...open, 'rpMember/p1': { in: true, home: 'borealis', at: NOW - DAY }, ...o });
test('the way back: to the original region, at any time, without a promise', async () => {
  const db = inside(); await no(go(db, { to: 'aurelia', promise: undefined }), 'rp_home');
  const r = await go(db, { to: 'borealis', promise: undefined }); assert.equal(r.to, 'borealis');
  const M = db.D.get('rpMember/p1'); assert.deepEqual([M.in, M.home, M.left], [false, 'borealis', NOW]);
  assert.equal(rpWhy({ from: RP_REG, to: 'borealis', M: { left: NOW }, now: NOW }), null, 'no wait'); assert.equal(RP_WAIT, 14 * DAY);
  /* its own region closed meanwhile: another one */
  const shut = inside({ 'regionStatus/borealis': { enabled: false, mode: 'disabled' } }); await no(go(shut, { to: 'borealis' }), 'region_disabled'); assert.equal((await go(shut, { to: 'aurelia' })).to, 'aurelia');
});

test('the save that founds the nation uses the ticket up', async () => {
  const db = fakeDb({ ...nation(), ...open }); await go(db); const k = db.D.get('rpTicket/p1').k;
  await no(found(db, { reg: RP_REG }), 'rp_ticket'); await no(found(db, { reg: 'borealis' }), 'rp_ticket');
  await no(found(db, { reg: RP_REG, rp: { k }, pop: 812 }), 'rp_fresh'); await no(found(db, { reg: RP_REG, rp: { k }, cities: [1, 2, 3] }), 'rp_fresh');
  const g = await found(db, { reg: RP_REG, rp: { k }, cities: [{}] }); assert.equal(g.free, true); assert.equal(g.na, BORN - 5);
  assert.ok(!db.D.has('mod/p1'), 'the sign for the player’s browsers is taken down'); assert.equal(db.D.get('rpMember/p1').in, true);
  assert.equal((await rpMover(db, P1, { op: 'rpState' }, NOW + 7e4)).tk, false);
  /* founded again with the same one: within ten minutes (a save tried again), never later */
  assert.ok((await found(db, { reg: RP_REG, rp: { k } }, NOW + 9e4)).free); await no(found(db, { reg: 'borealis', rp: { k } , pop: 5 }, NOW + 9e4 + RP_AGAIN).then(() => { throw Object.assign(new Error(), { code: 'left' }); }), 'left');
  assert.equal(db.D.get('rpMember/p1').in, false, 'a nation founded elsewhere has left the region');
  db.born['nations/p1'] = NOW + 5; await rpLanded(db, 'p1', BORN - 5); assert.deepEqual(db.D.get('accountIdentity/p1'), { nationGeneration: NOW + 5, nationAt: BORN - 5 });
});

test('no other way in or out', async () => {
  const gate = (o, db = fakeDb(open)) => rpGate({ getAll: db.getAll }, db, { uid: 'p1', saved: true, from: 'borealis', to: RP_REG, n: {}, pop: 5, now: NOW, ...o });
  await no(gate({}), 'rp_move'); await no(gate({ from: RP_REG, to: 'borealis' }), 'rp_move'); assert.equal(await gate({ to: 'aurelia' }), null);
  await no(gate({ saved: false, from: undefined }), 'rp_promise'); await no(gate({ saved: false, n: { rp: { k: 'made-up' } } }), 'rp_promise'); assert.equal(await gate({ saved: false, to: 'aurelia' }), null);
  /* starting over inside the region: for who lives there, unless it is closed to them */
  assert.equal((await gate({ saved: false }, inside())).free, false); await no(gate({ saved: false }, inside({ 'rpMember/p1': { in: true, ban: { t: 1 } } })), 'rp_banned');
  /* a player moved out cannot use that ticket to come back in */
  const db = inside(); await rpAct(db, 'staff1', { a: 'out', uid: 'p1abcd', why: 'never plays along' }, 'admin', NOW).catch(() => {});
  const T = { k: 'k1', t: 1, to: 'borealis', from: RP_REG }; await no(gate({ saved: false, n: { rp: { k: 'k1' } } }, fakeDb({ ...open, 'rpTicket/p1': T })), 'rp_found');
});

/* the owner, 2 January 2027: once the region is open, new players can join it as they sign up */
test('a new player founds there with the promise, and is a newcomer like any other', async () => {
  const db = fakeDb(open), gate = (o, d = db) => rpGate({ getAll: d.getAll }, d, { uid: 'n1', saved: false, from: undefined, to: RP_REG, n: { rp: { k: RP_NEW } }, pop: 5, now: NOW, ...o });
  const g = await gate(); assert.equal(g.free, false, 'a full region stays full for a founding'); assert.equal(g.na, 0);
  g.note({ set: (r, v, o) => db.D.set(r.path, { ...(o && o.merge ? db.D.get(r.path) : {}), ...v }), delete: () => {} });
  assert.deepEqual(db.D.get('rpMember/n1'), { in: true, f: NOW }, 'it lives there, and no move is on record, so the mentors welcome it'); assert.equal(nwMoved(undefined, NOW), false); assert.ok(nwMoved(NOW, NOW - 5));
  /* brought along into another account of the same player, its ticket's name on it */
  assert.ok(await gate({ uid: 'n2', n: { rp: { k: 'rpabc-p1' } }, pop: 812 }));
  const left = { 'rpMember/n1': { in: false, home: 'borealis', left: NOW - 3 * DAY } };
  await no(gate({}, fakeDb({ ...open, ...left })), 'rp_wait'); assert.ok(await gate({ admin: true }, fakeDb({ ...open, ...left }))); assert.ok(await gate({ now: NOW + 12 * DAY }, fakeDb({ ...open, ...left })));
  await no(gate({}, fakeDb({ ...open, 'rpMember/n1': { ban: { t: 1, why: 'no' } } })), 'rp_banned');
});
test('a nation founded there has no region to go back to: it moves to the one its player picks', async () => {
  const m = nation({ reg: RP_REG }), db = fakeDb({ ...m, ...open, 'rpMember/p1': { in: true, f: NOW - 20 * DAY } });
  const r = await rpMover(db, { uid: 'p1' }, { op: 'rpMove', to: 'aurelia', rev: 12 }, NOW); assert.equal(r.to, 'aurelia');
  const k = (await rpMover(db, { uid: 'p1' }, { op: 'rpTicket' }, NOW)).tk; assert.equal(k.first, true); assert.equal(k.to, 'aurelia'); assert.equal(db.D.get('rpMember/p1').home, 'aurelia', 'which is its original region from then on');
});

const U = 'player1', staffed = (o = {}) => { const m = nation({ reg: RP_REG }), D = {}; for (const [k, v] of Object.entries(m)) D[k.replace('p1', U)] = v; D['summaries/' + U].reg = RP_REG; return fakeDb({ ...D, ...open, ['rpMember/' + U]: { in: true, home: 'borealis', at: NOW - DAY }, ...o }); };
const act = (db, d, role = 'admin', who = 'staff-1') => rpAct(db, who, { uid: U, why: 'Keeps talking about football', ...d }, role, NOW);
test('the staff warn, and the player reads it once', async () => {
  const db = staffed(); await act(db, { a: 'warn' }); const P = { uid: U };
  assert.deepEqual((await rpMover(db, P, { op: 'rpState' }, NOW)).w, [{ t: NOW, x: 'Keeps talking about football' }]);
  await rpMover(db, P, { op: 'rpSeen', t: NOW }, NOW); assert.deepEqual((await rpMover(db, P, { op: 'rpState' }, NOW)).w, []);
  const L = (await rpList(db, NOW)).rows; assert.equal(L.length, 1); assert.deepEqual([L[0].in, L[0].home, L[0].w.length, L[0].w[0].r], [true, 'borealis', 1, true]);
  for (let i = 0; i < RP_WARNS + 5; i++) await act(db, { a: 'warn' }); assert.equal(db.D.get('rpMember/' + U).w.length, RP_WARNS);
  const a = [...db.D].filter(([k]) => k.startsWith('adminAudit/')).map(([, v]) => v); assert.ok(a.length > 5 && a.every(x => x.action === 'rp_warn' && x.target === U && x.actor === 'staff-1' && x.reason));
});
test('the staff move a player out, or ban them from this region, and lift it again', async () => {
  const db = staffed(); await act(db, { a: 'out' }); const T = db.D.get('rpTicket/' + U);
  assert.deepEqual([T.to, T.by, T.why], ['borealis', 'staff', 'Keeps talking about football']); assert.ok(!db.D.has('nations/' + U) && !db.D.get('rpMember/' + U).ban);
  const b = staffed(); await act(b, { a: 'ban' }); assert.equal(b.D.get('rpMember/' + U).ban.why, 'Keeps talking about football'); assert.equal(b.D.get('rpTicket/' + U).to, 'borealis'); assert.ok(!b.D.has('bans/' + U), 'the game itself stays open to them');
  const st = await rpMover(b, { uid: U }, { op: 'rpState' }, NOW); assert.equal(st.ban.why, 'Keeps talking about football'); assert.ok(!('by' in st.ban), 'not who did it');
  await act(b, { a: 'unban', why: '' }); assert.ok(!b.D.get('rpMember/' + U).ban);
});
test('nobody acts on themself, without a reason, or on somebody elsewhere', async () => {
  await no(act(staffed(), { a: 'warn' }, 'mod', U), 'failed-precondition'); await no(act(staffed(), { a: 'warn', why: 'x' }), 'invalid-argument'); await no(act(staffed(), { a: 'melt' }), 'invalid-argument');
  await no(act(staffed({ ['summaries/' + U]: { name: 'P', reg: 'borealis' } }), { a: 'out' }), 'failed-precondition'); await no(act(staffed(), { a: 'unban' }), 'failed-precondition');
  assert.ok(!AMB_CONSOLE_OPS.includes('rpList') && MOD_CONSOLE_OPS.includes('rpList') && MOD_CONSOLE_OPS.includes('rpAct') && CONSOLE_READS.includes('rpList') && !CONSOLE_READS.includes('rpAct'));
});
test('a restored nation leaves no ticket behind', async () => {
  const db = fakeDb({ ...nation(), ...open }); await go(db); await rpRestored(db, 'p1', 'borealis', NOW);
  assert.equal((await rpMover(db, P1, { op: 'rpTicket' }, NOW)).tk, null); assert.ok(!db.D.has('mod/p1')); assert.equal(db.D.get('rpMember/p1').in, false);
  assert.deepEqual(goneRecord('p1', ['nations', 'nationx', 'nationp', 'summaries', 'space'].map(() => ({ exists: true, data: () => ({ j: '{}' }), get: () => undefined, createTime: { toMillis: () => 5 } })), 'rp', NOW)[0], 'p1_5');
});

test('the server asks at every border, paces the move, and deletes its records with the account', () => {
  const civic = read('functions/civic.js');
  assert.ok(RP_MOVE_OPS.every(isRpMoveOp) && !isRpMoveOp('rpJoin')); assert.match(civic, /if \(isRpMoveOp\(d\.op\)\) return rpMover\(db, who, d\);/); assert.match(civic, /!isRoleplayOp\(op\) && !isRpMoveOp\(op\)/); assert.match(civic, /op === 'rpMove' \? \[\['rpgo:'/);
  assert.match(civic, /const rpx = !inFr\(\) && \(!e\.saved\.exists \|\| \(e\.n && e\.n\.reg !== p\.reg\)\) \? await rpGate/); assert.match(civic, /if \(rpx\) rpx\.note\(tx\);/);
  for (const d of ['rpMember/', 'rpTicket/']) assert.ok(read('functions/accounts.js').includes(`'${d}'`), d);
  assert.ok(!/rpMember|rpTicket/.test(read('firestore.rules')), 'server only: no rule opens them');
});

test('the Orchestrator never opens the region, and never sends newcomers there', async () => {
  const { REGIONS } = await import('../functions/efo.js'), all = JSON.parse(read('functions/civic-data.json')).regions;
  assert.ok(!REGIONS.some(R => R.id === RP_REG)); assert.equal(REGIONS.length, all.length - 1); assert.ok(all.some(R => R.id === RP_REG));
  assert.match(read('functions/efo.js'), /if \(needsRegion && reg === RP_REG\) throw/); assert.match(read('functions/admin.js'), /if \(target === RP_REG\) throw/);
});

/* ── the game ── */
const land = read('game/parts/js/2027-01-13-roleplay-land.js'), move = read('game/parts/js/2027-01-13-roleplay-move.js'), staff = read('game/parts/js/2027-01-13-roleplay-staff.js');
test('achievements, museum and passport pay half in the region, and in full elsewhere', () => {
  const H = [], U = [], c = { S: { nation: null }, OBS: null, REG_BY_ID: { borealis: {} }, UNLOCKS: { a: { src: 'bld' }, c: { src: 'club' }, f: { src: 'free' }, s: { src: 'packx' } }, UNLOCK_SOURCES: U, NORM_HOOKS: H, num0: v => Number.isFinite(v) ? v : 0, fmt0: String, shopIs: id => id === 's',
    achRankCredits: n => n.r, achTierCredits: n => n.t, dsCredits: () => 9, digCredits: () => 11, ppCredits: () => 10, hrLand: k => k + ' land credits', found: () => {} };
  c.czU = id => c.UNLOCKS[id] || null; vm.createContext(c); vm.runInContext(land + ';this.sum=n=>[achRankCredits(n),achTierCredits(n),dsCredits(n),digCredits(n),ppCredits(n)];', c);
  assert.deepEqual([...c.sum({ reg: 'borealis', r: 1320, t: 3750 })], [1320, 3750, 9, 11, 10]); assert.deepEqual([...c.sum({ reg: RP_REG, r: 1320, t: 3750 })], [660, 1875, 4, 5, 5]);
  assert.equal(c.hrLand(15), '15 land credits'); c.S.nation = { reg: RP_REG }; assert.equal(c.hrLand(15), '7.5 land credits'); assert.equal(c.hrLand(2), '1 land credit');
  /* the pieces kept: the game's own, never one that is paid for */
  assert.deepEqual([...U[0].earned({ rpu: ['a', 'c', 'f', 's', 'gone'] })], ['a']); assert.deepEqual([...U[0].earned({})], []);
  const n = {}; for (const h of H) h(n, { rp: { k: 'k1', t: 5, h: 'nowhere' }, rpu: ['a', 'a', 's', 7] }); assert.deepEqual(JSON.parse(JSON.stringify(n)), { rp: { k: 'k1', t: 5 }, rpu: ['a'] });
  assert.match(read('src/shim.js'), /NX_KEYS\.rpu = 1;/); assert.match(land, new RegExp(`RP_RID='${RP_REG}'`)); assert.match(land, /^\/\*@eager:/);
});
test('the move on the World page is this one, both ways, and a page with a ticket does not lose its new nation', () => {
  const w = read('game/parts/js/0190-regions-after-load.js'), e = read('game/parts/js/0490-events.js');
  assert.match(w, /if\(rid===RP_RID\|\|REG\.id===RP_RID\)\{if\(typeof rpmOpen==='function'\)rpmOpen\(rid\);return;\}/); assert.match(w, /act=rpmAct\(R,vis,visHint\);/);
  const modMoved = vm.runInNewContext(e.match(/const modMoved=(.+);/)[1]); assert.equal(modMoved({ rp: 'k1' }, { rp: { k: 'k1' } }), true); assert.equal(modMoved({ rp: 'k2' }, { rp: { k: 'k1' } }), false); assert.equal(modMoved({}, { rp: { k: 'k1' } }), false);
  for (const f of ['0410-state-storage', '0440-quiet-tabs', '0490-events']) assert.match(read(`game/parts/js/${f}.js`), /<(m|v)\.removed&&!modMoved\(/, f);
});
/* the part alone, with what it uses of the game */
function part(over = {}) {
  const noop = () => {}, V = { world: () => '<p>w</p>', greatmap: () => '<p>m</p>', achievements: () => '<header></header>a', museum: () => '<header></header>m', passport: () => '<header></header>p' };
  const el = () => ({ addEventListener: noop, setAttribute: noop, querySelector: () => null, focus: noop, close: noop, remove: noop, showModal() { c.shown = this; }, innerHTML: '' });
  const c = { S: { mode: 'world', nation: { name: 'Playeria', reg: 'borealis', ach: {} }, view: 'nation', uid: 'p1' }, OBS: null, PV: null, REG: { id: 'borealis', name: 'Borealis', the: 'Borealis' }, REG_BY_ID: { borealis: { id: 'borealis', name: 'Borealis' }, aurelia: { id: 'aurelia', name: 'Aurelia' }, [RP_REG]: { id: RP_REG, name: 'The Crownlands [RP]', the: 'The Crownlands [RP]' } },
    RP_RID: RP_REG, RPS_OPEN: Date.UTC(2027, 1, 1), RPS_CROWN: '', rpsAsk: noop, rpsT: () => 5, regDisabled: () => false, regName: id => c.REG_BY_ID[id].name, mtrCall: async d => { c.asked.push(d); return { ok: true }; }, asked: [], myId: () => 'p1', num0: v => Number.isFinite(v) ? v : 0, esc: String, fmt0: String, fmtWait: () => '3 days', fmtDate: () => '5 Feb 2027', clone: structuredClone, nameFold: s => String(s).toLowerCase().trim(),
    cquHeld: () => [], achRankCredits: n => n.reg === RP_REG ? 50 : 100, achTierCredits: () => 0, dsCredits: () => 0, digCredits: () => 0, ppCredits: () => 0, landEarned: n => 17 + (n.m100 ? 5 : 0) + c.achRankCredits(n) * (n.ach && n.ach.a ? 1 : 0) - (n.mvl || 0), unlocksOf: n => new Set(n.fresh || []), rpuOk: id => id !== 'paid',
    newDraft: () => ({ name: 'Idea', answers: [1] }), REGIONS: [], HELP_EXT: [], VIEWS_EXT: V, nationView: () => '<p>page</p>', foundView: () => '<div class="found"><p class="found-back">x</p><div class="found-intro"></div></div>', window: {}, foundRegionBox: () => 'box', hmQuickCard: () => '<form><button class="btn big hm-go-q">Quick Found</button></form>', hmSel: () => c.REG.id, hmReady: () => true, hmLabChip: () => '', hmEngage: noop, HM: { wait: '' }, hmAutoFlag() { c.S.draft.flag = { l: 'random' }; }, hmAutoFacts() { c.S.draft.motto = 'random'; }, regFull: () => true, regionsForFounding: () => Object.values(c.REG_BY_ID), wrFoundCarry: noop, found() { c.founded = (c.founded || 0) + 1; }, myFall: () => null, toast: noop, render: noop,
    sessionStorage: { m: {}, getItem(k) { return this.m[k] ?? null; }, setItem(k, v) { this.m[k] = v; }, removeItem(k) { delete this.m[k]; } }, localStorage: { m: {}, getItem(k) { return this.m[k] ?? null; }, setItem(k, v) { this.m[k] = v; }, removeItem(k) { delete this.m[k]; } }, location: { reload() { c.reloads = (c.reloads || 0) + 1; } }, document: { addEventListener: noop, getElementById: () => null, querySelector: () => null, createElement: el, body: { appendChild: noop } }, setTimeout: noop, setInterval: noop, structuredClone, Date: class extends Date { static now() { return NOW; } }, ...over };
  c.Date.UTC = Date.UTC; vm.createContext(c);
  vm.runInContext(move + ';this.X={RPM,rpmAct,rpmForm,rpmDraft,rpmTarget,rpmCarry,rpmNote,rpmResume,rpmWarn,rpmBarHTML,rpmBarOn,rpmHelp,foundView,foundRegionBox,regFull,regionsForFounding,nationView,found,hmQuickCard,hmReady,hmLabChip,wrFoundCarry,rpmJoin,rpmJoinHTML,hmAutoFlag,hmAutoFacts};', c); return c;
}
const tk = o => ({ k: 'k1', to: RP_REG, from: 'borealis', nm: 'Playeria', by: '', why: '', d: { name: 'Playeria', flag: { l: 'x' }, capital: 'Old Town' }, c: { ach: { a: 1 }, m100: 1, cz: { u: ['bld1', 'paid', 'have'] } }, ...o });
test('the founding page takes the nation’s look, and the new nation all that stays', async () => {
  const c = part({ S: { mode: 'world', nation: null, rpw: 'k1' }, mtrCall: async () => ({ ok: true, tk: tk() }) }); assert.match(c.X.foundView(), /on its way/);
  /* first to the other region, then the page itself */
  await c.X.rpmResume(); assert.equal(c.reloads, 1); assert.equal(c.localStorage.m['statehood.region'], RP_REG); c.REG = c.REG_BY_ID[RP_REG]; await c.X.rpmResume();
  assert.equal(c.S.foundFull, true); assert.equal(c.S.draft.name, 'Playeria'); assert.equal(c.S.draft.capital, 'Old Town'); assert.match(c.X.foundView(), /Playeria is moving to The Crownlands \[RP\]/); assert.ok(!/found-back/.test(c.X.foundView()));
  c.X.hmAutoFlag(); c.X.hmAutoFacts(); assert.deepEqual({ ...c.S.draft.flag }, { l: 'x' }, 'its own flag, not one drawn at random'); assert.equal(c.S.draft.motto, undefined);
  assert.equal(c.X.foundRegionBox(), ''); assert.equal(c.X.regFull(RP_REG), false, 'a full region lets a move in');
  const n = { reg: RP_REG, name: 'New name', fresh: ['have'], log: [], regs: [] }; c.X.rpmCarry(n, NOW);
  assert.deepEqual(JSON.parse(JSON.stringify(n.rp)), { k: 'k1', t: NOW, h: 'borealis' }); assert.deepEqual([...n.rpu], ['bld1']); assert.equal(n.m100, 1); assert.deepEqual([...n.regs], ['borealis', RP_REG]);
  assert.equal(c.landEarned(n), 17 + 50, 'the honours’ half, and nothing again for a gift already received'); assert.equal(n.mvl, 5); assert.equal(c.X.RPM.tk, null);
  /* the region closed meanwhile: back to the one it came from */
  const d = part({ regDisabled: id => id === RP_REG }); assert.equal(d.X.rpmTarget(tk()), 'borealis'); assert.equal(d.X.rpmTarget(tk({ to: RP_REG, from: RP_REG })) === RP_REG, true);
});
test('a new player founds there once it is open, with the promise', async () => {
  const at = { S: { mode: 'world', nation: null }, REG: { id: RP_REG, name: 'The Crownlands [RP]' } };
  const tick = () => new Promise(r => setImmediate(r)), box = c => c.X.foundRegionBox();
  const c = part({ ...at, mtrCall: async () => ({ ok: true, in: false }) }); assert.ok(c.X.regionsForFounding().some(R => R.id === RP_REG), 'on the list'); assert.match(box(c), /^box<div class="rpm-join">.*region for roleplay only.*I promise/s); assert.match(c.X.hmQuickCard(), /rpm-join[\s\S]*hm-go-q/); assert.match(c.X.hmLabChip(RP_REG), /Roleplay/);
  c.X.found(); await tick(); assert.ok(!c.founded); assert.equal(c.S.foundErr, 'Tick the promise first.'); assert.equal(c.X.hmReady('quick'), false); assert.equal(c.X.hmReady('custom'), true, 'the charter asks by itself');
  c.X.rpmJoin(true); assert.equal(c.X.hmReady('quick'), true); c.X.found(); await tick(); assert.equal(c.founded, 1); const n = {}; c.X.wrFoundCarry(n, NOW); assert.deepEqual(JSON.parse(JSON.stringify(n.rp)), { k: 'new', t: NOW }); assert.equal(c.X.rpmJoin(), false, 'asked again another time');
  /* closed to them, or left it lately: told so before the nation is made; no answer is no obstacle, for the server has the last word */
  for (const [st, re, n2] of [[{ ok: true, ban: { why: 'x' } }, /closed The Crownlands \[RP\] to you/, 0], [{ ok: true, in: false, wait: 5 }, /less than 14 days ago/, 0], [{ ok: true, in: true, wait: 5 }, /^$/, 1], [null, /^$/, 1]]) {
    const d = part({ ...at, S: { mode: 'world', nation: null }, mtrCall: async () => { if (!st) throw new Error('offline'); return st; } }); d.X.rpmJoin(true); d.X.found(); await tick(); assert.equal(d.founded || 0, n2, JSON.stringify(st)); assert.match(d.S.foundErr || '', re); }
  const shut = part({ ...at, regDisabled: id => id === RP_REG }); assert.equal(box(shut), 'box', 'nothing of it before the region opens'); assert.match(read('game/parts/js/0470-front-page.js'), /R\.id!=='storiedrealms'&&!regDisabled/, 'nobody is put there without choosing it');
  const e = part({ S: { mode: 'world', nation: null } }); e.X.found(); assert.equal(e.founded, 1, 'everywhere else as ever');
});
test('every text a player reads has its French and Spanish', () => {
  const un = new Set(), add = h => { for (const t of String(h).split(/<[^>]+>/)) { const x = t.replace(/\s+/g, ' ').trim(); if (x && !/^(Edictum|Playeria|Borealis|Aurelia|5 Feb 2027|The Crownlands \[RP\]|Stop that|“Stop that”|w|m|a|p|x|page|box)$/.test(x)) un.add(x); } };
  const into = part(), back = part({ REG: { id: RP_REG, name: 'The Crownlands [RP]', the: 'The Crownlands [RP]' } }), rp = into.REG_BY_ID[RP_REG];
  add(into.X.rpmAct(rp, '', '')); into.X.RPM.to = RP_REG; add(into.X.rpmForm()); into.X.RPM.busy = true; add(into.X.rpmForm()); into.X.RPM.busy = false;
  for (const st of [{ ban: { why: 'Stop that' } }, { ban: { why: '' } }, { wait: 5 }]) { into.X.RPM.st = st; add(into.X.rpmForm()); } into.X.RPM.st = null; into.cquHeld = () => ['Playeria']; add(into.X.rpmForm()); add(into.X.rpmBarHTML()); assert.equal(into.X.rpmBarOn(), true); add(into.X.rpmHelp()); assert.equal(part({ regDisabled: () => true }).X.rpmHelp(), '', 'not in the guide before it is open');
  add(back.X.rpmAct(back.REG_BY_ID.borealis, '', '')); back.X.RPM.st = { home: 'borealis', w: [{ t: 1, x: 'Stop that' }] }; add(back.X.rpmAct(back.REG_BY_ID.aurelia, '', '')); back.X.RPM.to = 'borealis'; add(back.X.rpmForm()); back.X.rpmWarn(); add(back.shown.innerHTML); add(back.VIEWS_EXT.museum());
  for (const t of [tk(), tk({ by: 'staff', why: 'Stop that' })]) { back.X.RPM.tk = t; add(back.X.rpmNote()); into.X.RPM.tk = t; add(into.X.rpmNote()); }
  const own = part({ REG: { id: RP_REG, name: 'The Crownlands [RP]', the: 'The Crownlands [RP]' } }); add(own.X.rpmAct(own.REG_BY_ID.aurelia, '', '')); own.X.RPM.to = 'aurelia'; add(own.X.rpmForm()); assert.match(own.X.rpmForm(), /Move to Aurelia\?/); add(own.X.rpmJoinHTML()); add(own.X.hmLabChip(RP_REG)); own.X.RPM.tk = tk({ first: true }); own.REG = { id: 'aurelia', name: 'Aurelia' }; assert.match(own.X.rpmNote(), /is moving to/);
  for (const t of ['A moderator has closed The Crownlands [RP] to you. Choose another region.', 'You left The Crownlands [RP] less than 14 days ago. Choose another region, or come back in 3 days.']) un.add(t);
  for (const m of read('functions/roleplay-move.js').matchAll(/refuse\('rp_(?:banned|wait|found|promise)', '([^']+)'\)/g)) un.add(m[1]);
  const wait = part({ S: { mode: 'world', nation: null, rpw: 'k' } }); add(wait.X.foundView()); wait.X.RPM.rerr = 'Your nation’s papers could not be fetched just now.'; add(wait.X.foundView());
  for (const m of move.matchAll(/RPM\.err='([^']+)'/g)) un.add(m[1]); for (const m of move.matchAll(/new Error\('([^']+)'\)/g)) un.add(m[1]);
  assert.ok(un.size > 45, String(un.size));
  for (const [l, f] of [['French', '0360-round-11-l'], ['Spanish', '0365-spanish']]) {
    const src = read(`game/parts/js/${f}.js`), P = [...src.matchAll(/^\["((?:[^"\\]|\\.)*\{x\}(?:[^"\\]|\\.)*)","/gm)].map(m => new RegExp('^' + m[1].replace(/[.*+?^$()|[\]\\]/g, '\\$&').replace(/\{x\}/g, '(.+)') + '$'));
    const miss = [...un].filter(t => !src.includes(`"${t}":`) && !src.includes(`'${t}':`) && !P.some(r => r.test(t))); assert.deepEqual(miss, [], l);
  }
});
test('the staff page is an admin’s and a moderator’s, and the sign-ups an admin’s alone', () => {
  assert.match(staff, /^\/\*@lazy staff\*\//); assert.match(staff, /MOD_VIEWS\.push\('admin-roleplay'\)/); assert.match(staff, /const rppTab=\(\)=>!S\.isOwner\?'in'/); assert.match(read('game/parts/js/2026-12-12-admin-menu.js'), /\['admin-roleplay','Roleplay region',null,'','m'\]/);
});
