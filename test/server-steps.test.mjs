// Steps kept on the server (docs/server-pages.md, Steps): the rules (functions/server-steps-core.js), how what they cost
// and give goes into a save (functions/research-rules.js rsSettle), and the game's side of an answer. With a stand-in's
// steps (test/lib-server-pages.mjs).   node --test test/server-steps.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync, readdirSync } from 'node:fs';
import * as C from '../functions/server-steps-core.js';
import { spPackIn } from '../functions/server-pages-core.js';
import { rsSettle, rsClean } from '../functions/research-rules.js';
import { STEPS, standIn, standInPack, wholeNation } from './lib-server-pages.mjs';

const H = 3600000, R = STEPS, copy = v => JSON.parse(JSON.stringify(v)), fresh = () => C.stClean(null, 5);
const part = readFileSync(new URL('../game/parts/js/2026-12-27-server-steps.js', import.meta.url), 'utf8');

test('a pack’s rules are looked at before it is saved', () => {
  assert.equal(C.stRulesErr(R), ''); assert.ok(spPackIn(standIn()).pack);
  const bad = f => { const r = copy(R); f(r); const e = C.stRulesErr(r); assert.ok(e, String(f)); assert.equal(spPackIn(JSON.stringify({ ...standInPack(), rules: r })).err, e); };
  for (const f of [r => { delete r.steps.a1; }, r => { r.steps.z9 = { rc: 1, ms: 1 }; }, r => { r.tracks.b.push('a1'); }, r => { r.steps.a1.rc = 1.5; }, r => { r.steps.a1.ms = 0; }, r => { r.steps.a1.m = [1, 2]; }, r => { r.ahead = 0; },
    r => { r.steps.a4.again = 1; }, r => { r.steps.a1.add = 5; }, r => { r.steps.a1.fx = { 'bad hook': 1 }; }, r => { r.steps.a1.fx = { testOne: '5' }; }, r => { r.steps.b2.use.kind = 'unknown'; }, r => { delete r.steps.b2.use.as; }, r => { r.steps.a3.use.every = -1; }, r => { r.tracks = []; }, r => { r.steps.a4.parts = 1; }]) bad(f);
  assert.ok(C.stRulesErr(null)); assert.ok(C.stRulesErr([]));
});

test('order, price, materials and time; one study at a time in each track', () => {
  const st = fresh(); let now = 1000;
  assert.deepEqual([C.stOpen(R, st, 'a'), C.stOpen(R, st, 'b')], [['a1', 'a2'], ['b1']], 'two open in order; the first of b stands alone');
  assert.equal(C.stStart(R, st, 'a3', 1e6, now), 'open'); assert.equal(C.stStart(R, st, 'b2', 1e6, now), 'open'); assert.equal(C.stStart(R, st, 'zz', 1e6, now), 'open'); assert.equal(C.stStart(R, st, 'constructor', 1e6, now), 'open');
  assert.equal(C.stStart(R, st, 'a1', 1e6, now), 'materials');
  assert.deepEqual(C.stGive(R, st, 'a1', [30, 0, 0]), [30, 0, 0]); assert.deepEqual(C.stGive(R, st, 'a1', [30, 25, 0]), [20, 20, 0], 'no more than it asks');
  assert.equal(C.stGive(R, st, 'a1', [5, 5, 0]), null); assert.equal(C.stGive(R, st, 'a3', [1, 1, 1]), null); for (const m of [null, [1], [1, 2, -3], [0.5, 0, 0], ['1', 0, 0]]) assert.equal(C.stGive(R, st, 'a1', m), null);
  assert.equal(C.stStart(R, st, 'a1', 1e6, now), 'materials'); C.stGive(R, st, 'a1', [0, 0, 10]);
  assert.equal(C.stStart(R, st, 'a1', 99.9, now), 'credits'); assert.equal(st.sp, 0);
  assert.equal(C.stStart(R, st, 'a1', 100, now), ''); assert.equal(st.sp, 100); assert.deepEqual(st.q.a, { id: 'a1', s: now, e: now + H }); assert.ok(!st.m.a1);
  C.stGive(R, st, 'a2', [60, 30, 30]); assert.equal(C.stStart(R, st, 'a2', 1e6, now), 'busy'); assert.equal(C.stStart(R, st, 'b1', 1e6, now, ms => ms / 4), '', 'the other track goes on'); assert.equal(st.q.b.e, now + H / 4, 'in the caller’s own region’s time');
  assert.deepEqual(C.stOpen(R, st, 'a'), ['a2'], 'nothing further opens because one is under way');
  assert.deepEqual(C.stDue(R, st, now + H / 4), ['b1']); assert.deepEqual(C.stDue(R, st, now + H - 1), []); assert.deepEqual(C.stDue(R, st, now + H), ['a1']);
  assert.deepEqual([C.stOpen(R, st, 'a'), C.stOpen(R, st, 'b')], [['a2', 'a3'], ['b2']], 'the last of a track waits for the rest of it');
});

test('a step in parts, one studied again and again, and the last of a track', () => {
  const st = fresh(); let now = 1000; const run = id => { const p = C.stPrice(R, st, id); if (p.m) C.stGive(R, st, id, p.m); assert.equal(C.stStart(R, st, id, 1e6, now), '', id); now += p.ms; assert.deepEqual(C.stDue(R, st, now), [id]); };
  ['a2', 'a1', 'a3'].forEach(run);
  for (let i = 1; i <= 3; i++) { assert.deepEqual(C.stOpen(R, st, 'a'), ['a4']); assert.ok(!st.d.a4); run('a4'); assert.equal(st.k.a4, i); }
  assert.ok(st.d.a4); assert.deepEqual(C.stOpen(R, st, 'a'), []);
  ['b1', 'b2'].forEach(run); for (const rc of [90, 105, 120]) { assert.equal(C.stPrice(R, st, 'b3').rc, rc); run('b3'); }
  assert.equal(st.n.b3, 3); assert.deepEqual(C.stOpen(R, st, 'b'), ['b3'], 'it never ends');
  assert.equal(st.sp, 100 + 200 + 300 + 120 + 70 + 80 + 90 + 105 + 120);
  assert.deepEqual(C.stMark(R, st), { f: { testOne: 6, testTwo: 0.3, testUp: 0.2 } });
});

test('a finished step is used once in its wait, with a choice of its kind', () => {
  const st = fresh(), now = 1e6;
  assert.equal(C.stUse(R, st, 'b2', 't', now), 'open'); st.d.b2 = 5; st.d.a3 = 5; st.d.a1 = 5;
  assert.equal(C.stUse(R, st, 'a1', undefined, now), 'open', 'a step without a use');
  for (const v of [undefined, 'q', 'tt', 7, null, {}]) assert.equal(C.stUse(R, st, 'b2', v, now), 'choice'); assert.ok(!st.u.b2);
  assert.equal(C.stUse(R, st, 'b2', 't', now), ''); assert.equal(st.c.testUp, 't'); assert.equal(C.stUse(R, st, 'b2', 'g', now + 47 * H), 'wait'); assert.equal(C.stNext(R, st, 'b2'), now + 48 * H);
  assert.equal(C.stUse(R, st, 'b2', 't', now + 48 * H), 'same'); assert.equal(C.stUse(R, st, 'b2', 'g', now + 48 * H), '');
  assert.equal(C.stUse(R, st, 'a3', undefined, now), ''); assert.equal(C.stUse(R, st, 'a3', undefined, now + 6 * H, ms => ms / 4), '', 'the wait is in the region’s own time');
  assert.deepEqual(C.stMark(R, st), { f: { testOne: 5, testUp: 0.2 }, c: { testUp: 'g' } });
  assert.deepEqual(C.stView(R, st, now).next, { b2: now + 96 * H, a3: now + 30 * H });
});

test('a state is another nation’s once the player has founded another, and is read with care', () => {
  const st = fresh(); st.d.a1 = 9; st.sp = 100; st.c.testUp = 't'; st.q.b = { id: 'b1', s: 1, e: 2 };
  assert.deepEqual(C.stClean(copy(st), 5), st); assert.deepEqual(C.stClean(copy(st), 6), C.stClean(null, 6)); assert.deepEqual(C.stClean(copy(st), 0).d, {});
  assert.deepEqual(C.stClean({ f: 5, d: { 'x y': 1, a1: -1 }, q: { a: { id: 'a1', s: 5, e: 1 }, long: {} }, m: { a1: [1, 2] }, k: { a1: 1.5 }, n: 7, u: null, c: { 'bad hook': 1 }, sp: -4 }, 5), fresh());
  const odd = fresh(); odd.q.a = { id: 'c9', s: 1, e: 2 }; assert.deepEqual(C.stDue(R, odd, 5), [], 'a step a later pack left out ends without a word'); assert.deepEqual(odd.q, {});
});

/* ── in the record ── */
const NOW = 1.8e12, base = o => { const n = wholeNation({ founded: 5, s: { sci: 50 } }); Object.assign(n.nrp, { i: NOW - 9e9, ra: NOW - 1000, re: 300000, rs: 290000 }, o); return n; };
const settle = (n, b, owed) => rsSettle(n, b, NOW, NOW - 1000, undefined, undefined, null, owed);
test('what the server spent is spent in the next save, once', () => {
  let b = base(), n = base(); assert.ok(settle(n, b, 0).ok); assert.ok(!('zs' in n.nrp), 'a nation without steps keeps nothing more');
  /* the page did it itself */
  n = base({ rs: 290100, zs: 100 }); let k = settle(n, b, 100); assert.ok(k.ok, JSON.stringify(k)); assert.deepEqual([n.nrp.rs, n.nrp.zs, k.zs], [290100, 100, 100]);
  /* the page did not, or says it did not have to */
  for (const o of [{}, { zs: 100 }, { zs: 999 }]) { n = base(o); k = settle(n, b, 100); assert.deepEqual([k.ok, k.rs, k.zs, n.nrp.rs, n.nrp.zs], [false, 290100, 100, 290100, 100]); }
  /* counted already: nothing more; and an older page that does not know zs changes nothing */
  b = base({ rs: 290100, zs: 100 }); n = base({ rs: 290100 }); k = settle(n, b, 100); assert.deepEqual([k.ok, n.nrp.rs, n.nrp.zs], [true, 290100, 100]);
  n = base({ rs: 290100 }); delete n.nrp; k = settle(n, b, 350); assert.deepEqual([k.ok, n.nrp.rs, n.nrp.zs, k.rs], [false, 290350, 350, 290350], 'a save without its research');
  assert.equal(rsClean({ zs: 'x' }).zs, 0);
});
test('a pledge that cannot be paid beside it is taken back, and the server’s spending is not', () => {
  const b = base({ rs: 299950 }), n = base({ rs: 299990, ap: [{ t: NOW - 500, a: 'al', q: 40 }] }), k = settle(n, b, 30);
  assert.equal(k.ok, false); assert.deepEqual([n.nrp.rs, n.nrp.zs, n.nrp.ap.length], [299980, 30, 0]);
  assert.ok(n.nrp.re - n.nrp.rs >= 0);
});

/* ── the game's side ── */
function game(nation) {
  const box = { S: { nation, mode: 'world' }, OBS: false, PV: false, commits: 0, asked: [], answer: null, heard: {}, console };
  vm.createContext(box);
  vm.runInContext(`const NORM_HOOKS=[],COMMIT_HOOKS=[],STATS={tour:{},happy:{}},window={addEventListener:(k,f)=>{heard[k]=f;}};const clone=v=>JSON.parse(JSON.stringify(v)),clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),num0=v=>+v||0;
    const rsOf=n=>n&&n.nrp||null;function rsAccrue(n){const p=n.nrp;if(p.ra>=50)return 0;p.ra=50;p.re+=7;return 7;}const stockNow=n=>clone(n.stock),roundStock=s=>s;function commit(n){S.nation=n;commits++;}
    const order=[];function saveSoon(){order.push('soon');}async function flushNow(){order.push('flush');}async function alReq(d){asked.push(d);order.push('ask');if(answer&&answer.stack)throw answer;return answer;}
    ${part}\nthis.T={SXS,spsDo,spsTake,sxN,sxC,sxOnce,NORM_HOOKS,COMMIT_HOOKS,order};`, box);
  return box;
}
const plain = v => JSON.parse(JSON.stringify(v));
test('the game takes over an answer: credits, materials and what the steps give, each once', async () => {
  const g = game({ nrp: { re: 1000, rs: 100, ra: 0 }, stock: { goods: 90, timber: 80, iron: 70, oil: 5 } });
  g.answer = { v: 3, st: { now: Date.now() - 60000, sp: 0 }, mark: null, took: [50, 20, 0] };
  await g.T.spsDo('give', { id: 'a1', m: [50, 20, 0] }); assert.deepEqual(plain(g.S.nation.stock), { goods: 40, timber: 60, iron: 70, oil: 5 }); assert.deepEqual(plain(g.asked[0]), { op: 'spDo', k: 'give', id: 'a1', m: [50, 20, 0] });
  assert.ok(Math.abs(g.T.SXS.skew - 60000) < 2000, 'the server’s clock is the one that counts');
  g.answer = { v: 3, st: { now: Date.now(), sp: 100 }, mark: null }; g.T.order.length = 0;
  await g.T.spsDo('start', { id: 'a1' }); assert.deepEqual(plain(g.T.order), ['soon', 'flush', 'ask'], 'what was earned since the last save goes in first');
  assert.deepEqual([g.S.nation.nrp.rs, g.S.nation.nrp.zs, g.S.nation.nrp.re], [200, 100, 1007]);
  const c = g.commits; await g.T.spsDo('state'); assert.equal(g.commits, c, 'the same answer again changes nothing');
  g.answer = { v: 3, st: { now: Date.now(), sp: 100 }, mark: { f: { testOne: 5 }, c: { testUp: 't' } } }; await g.T.spsDo('state');
  assert.deepEqual([g.T.sxN(g.S.nation, 'testOne'), g.T.sxN(g.S.nation, 'none'), g.T.sxC(g.S.nation, 'testUp'), g.T.sxC(g.S.nation, 'none'), g.T.sxN(null, 'testOne'), g.T.sxC({}, 'x')], [5, 0, 't', undefined, 0, undefined]);
});
test('a refusal leaves the nation as it was, and the next request can go', async () => {
  const g = game({ nrp: { re: 10, rs: 0, ra: 99 }, stock: {} }), was = plain(g.S.nation);
  g.answer = new Error('no'); await assert.rejects(g.T.spsDo('give', {}), /no/); assert.deepEqual(plain(g.S.nation), was);
  g.answer = { st: { now: Date.now(), sp: 0 }, mark: null }; const two = [g.T.spsDo('state'), g.T.spsDo('state')]; await assert.rejects(two[1], /One moment/); await two[0]; await g.T.spsDo('state');
  g.OBS = true; g.PV = true; g.S.mode = 'local'; await assert.rejects(g.T.spsDo('state'), /online game/);
});
test('a save says when a step gave something new, and the record is read with care', () => {
  const g = game({ nrp: { re: 10, rs: 0 }, stock: {} }), saved = rs => g.heard['edictum:saved']({ detail: { rs } });
  saved(null); saved({ ok: true }); assert.equal(g.commits, 0); saved({ ok: true, sx: { f: { testOne: 5 } } }); assert.equal(g.T.sxN(g.S.nation, 'testOne'), 5); saved({ ok: true, sx: { f: { testOne: 5 } } }); assert.equal(g.commits, 1);
  saved({ ok: true, sx: null }); assert.ok(!('sx' in g.S.nation));
  const read = d => { const n = {}; for (const h of g.T.NORM_HOOKS) h(n, d); return plain(n); };
  assert.deepEqual(read({ sx: { f: { testOne: 5, 'bad hook': 1, x: 'y' }, c: { testUp: 't', no: null }, more: 1 } }), { sx: { f: { testOne: 5 }, c: { testUp: 't' } } }); for (const sx of [undefined, null, [], 'x', { f: {} }]) assert.deepEqual(read({ sx }), {});
  assert.deepEqual(read({ sx: { f: { testOne: 5 }, o: { tour: 3, nope: 2, happy: -1 } } }).sx.o, { tour: 3 });
});
test('what a step raises a figure by is given once, however often it is told', () => {
  const g = game({ nrp: { re: 10, rs: 0 }, stock: {} }), T = g.T, n = { s: { tour: 40.4, happy: 99.5 }, sx: { f: { testOne: 1 }, o: { tour: 2, happy: 3 } } };
  assert.equal(T.sxOnce(n), true); assert.deepEqual(plain([n.s, n.sxo]), [{ tour: 42.4, happy: 100 }, { tour: 2, happy: 3 }]); assert.equal(T.sxOnce(n), false); n.sx.o.tour = 5; T.COMMIT_HOOKS[0](n); assert.equal(n.s.tour, 45.4); n.sx.o.tour = 1; assert.equal(T.sxOnce(n), false, 'never taken back'); assert.equal(n.s.tour, 45.4);
  assert.equal(T.sxOnce({ s: { tour: 1 } }), false); assert.equal(T.sxOnce({ npc: true, s: { tour: 1 }, sx: { o: { tour: 1 } } }), false);
});
test('what the game lends the server’s pages is said once, with the state and the ways to ask', () => {
  const dir = new URL('../game/parts/js/', import.meta.url), all = readdirSync(dir).filter(f => f.endsWith('.js')).map(f => readFileSync(new URL(f, dir), 'utf8'));
  const lent = all.flatMap(t => [...t.matchAll(/LZ_API\['sp-'\+part\]=\(\)=>\(\{(.*)\}\);/g)].map(m => m[1])); assert.equal(lent.length, 1, 'a second list would take the place of the first');
  for (const k of ['S', 'SXS', 'spsDo', 'spsNow', 'ask:rsmGet', 'sxN', 'sxC']) assert.ok(lent[0].split(',').includes(k), k);
});
