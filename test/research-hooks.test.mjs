// What steps kept on the server do to research (docs/server-pages.md, Hooks): that the game, the server and the currency job count alike. With the game's own
// catalogue (game/parts/js/1010-player-survey.js, 2026-12-27-research-hooks.js).   node --test test/research-hooks.test.mjs
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../functions/research-rules.js';
import * as C from '../functions/server-steps-core.js';
import { emLeast, emSettle } from '../functions/embassy-rules.js';
import { soonOf } from '../functions/server-steps.js';
import * as E from '../jobs/fx/engine.mjs';
import { gameSource } from '../game/source.mjs';
import { STEPS, wholeNation } from './lib-server-pages.mjs';

const src = gameSource(), cut = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); assert.ok(i >= 0 && j > i, `source has ${a} … ${b}`); return src.slice(i, j); };
const PURE = cut('/* ───────── the National Research Programme (22 November 2026) ─────────', '/* ── the record ──');
const GOLD = readFileSync(new URL('../game/parts/js/1160-gold-rush.js', import.meta.url), 'utf8');
const part = readFileSync(new URL('../game/parts/js/2026-12-27-research-hooks.js', import.meta.url), 'utf8'), DAY = 864e5, HOUR = 36e5, copy = v => JSON.parse(JSON.stringify(v));

/* the catalogue, with the hooks on top, and just enough of the game round them */
function game() {
  const ctx = { Math, Object, Array, Number, JSON, String, Set, Map, Uint8Array, isFinite, console, Date, roman: String, list: a => a.join(', '), S: { nation: null, world: {} }, OBS: false, base: { v: 0.1, parts: [['an alliance', 0.1]] } };
  vm.createContext(ctx);
  vm.runInContext(PURE.replace(/^const /gm, 'var ').replace(/^let /gm, 'var ') + `
    var rsOf=n=>n&&!n.npc&&n.nrp||null,rsBitsOf=p=>rsBits(p.k,p.k2),islMine=()=>false,myId=()=>'me',esc=s=>String(s).replace(/</g,'&lt;'),flagSVG=()=>'<svg/>',clone=v=>JSON.parse(JSON.stringify(v));
    var sxN=(n,h)=>n&&n.sx&&n.sx.f&&n.sx.f[h]||0,sxC=(n,h)=>n&&n.sx&&n.sx.c?n.sx.c[h]:undefined,sxW=(n,h)=>n&&n.sx&&n.sx.w&&n.sx.w[h]||{},fill=(t,n)=>t.replace('{N}',n.name);
    var rsDisc=()=>base,rsView=()=>'<header>x</header><p>rest</p>',ISSUE_BY_ID={old:{id:'old'}},EDICT_KEEP=5,deskN=l=>l.length,mod=null,rsmMod=()=>mod,RSM={bad:0},window={},COMMIT_HOOKS=[],fmt0=String,DAY=864e5,gmbOdds=()=>'<i>odds</i>';
    ${part.replace(/^const /gm, 'var ').replace(/^function rsm/gm, 'function rsm')}`, ctx);
  return ctx;
}
const r3 = v => Math.round(v * 1000) / 1000, G = game(), whole = (sx, o) => ({ ...wholeNation(o), sx });

test('up: every figure of its category, and nothing else', () => {
  const plain = copy(G.rsFxN(wholeNation())), up = k => copy(G.rsFxN(whole({ f: { up: 0.2 }, c: { up: k } }))), change = k => { const u = up(k), o = {}; for (const x of Object.keys(plain)) if (JSON.stringify(u[x]) !== JSON.stringify(plain[x])) o[x] = [plain[x], u[x]]; return o; };
  const pc = (a, b) => [r3(a / 100), r3(b / 100)];
  assert.deepEqual(change('t'), { iron: pc(7, 8.4), oil: pc(5.5, 6.6), goods: pc(16.5, 19.8), use: pc(8, 9.6), flow: pc(22, 26.4), prosper: pc(14, 16.8), cost: pc(9, 10.8), rc: [20, 22], fx: [6, 7], cf: pc(30, 36), space: [plain.space, r3(plain.space + 0.2 * G.rshOwn(G.rsBits(wholeNation().nrp.k, wholeNation().nrp.k2), 0).space)] });
  const w = change('w'); for (const x of ['army', 'def', 'ready', 'spy', 'rcut', 'bx']) assert.ok(!(x in w), x + ' stays'); assert.deepEqual([w.wup, w.loss, w.cspy], [pc(16.5, 19.8), pc(20, 24), [15, 18]]);
  const x = change('x'); assert.deepEqual([x.xt, x.xc, x.xo, x.ds, x.dr, x.lv, x.lc, x.lu, x.co, x.ld], [pc(22, 26.4), pc(12, 14.4), [6, 7], pc(20, 24), [9, 10], pc(19.5, 23.4), pc(20, 24), pc(28, 33.6), pc(22, 26.4), [24, 28]]);
  const c = change('c'); assert.deepEqual([c.mv, c.mf, c.mr, c.tk, c.tg, c.pd, c.cm], [pc(30, 36), pc(28, 33.6), pc(27.5, 33), pc(28, 33.6), pc(30, 36), pc(20, 24), [6, 7]]);
  const s = change('s'); assert.deepEqual([s.eh, s.ec, s.gw, s.ew, s.sl, s.gl, s.pc, s.ro], [pc(28, 33.6), pc(22, 26.4), [5, 6], [9, 10], pc(20, 24), [12, 14], pc(24, 28.8), [9, 10]]);
  const g = change('g'); assert.deepEqual([g.food, g.growth, g.timber, g.build, g.mdt && r3(g.mdt[1] - g.mdt[0]), g.rc], [pc(12.5, 15), pc(8.5, 10.2), pc(5.5, 6.6), pc(11.5, 13.8), 0.028, [20, 22]]);
  for (const sx of [{ f: {}, c: { up: 't' } }, { f: { up: 0.2 } }, { f: { up: 0.2 }, c: { up: 'q' } }, null]) assert.equal(G.rsFxN(whole(sx)), G.rsFxN(wholeNation()), JSON.stringify(sx));
  assert.equal(G.rsFxN({ npc: true, sx: { f: { up: 0.2 }, c: { up: 't' } } }), G.RS_FX0);
});
test('the server and the currency job count it as the game does', () => {
  for (const k of ['t', 'g', 'w', 'x', 'c', 's']) for (const less of [[], [48, 91], [0, 5, 171, 235]]) {
    const n = { ...wholeNation({}, ...less), sx: { f: { up: 0.2 }, c: { up: k } } }, b = R.rsBits(n.nrp.k, n.nrp.k2);
    assert.equal(R.rsTechRcUp(b, n.sx), G.rsTechRc(b) + G.rshRc(n, b), k + ' credits');
    const F = G.rsFxN(n), O = E.researchOf(n, false); assert.equal(O.fx, F.fx, k + ' points'); assert.ok(Math.abs(O.cf - F.cf) < 1e-9, k + ' forged notes ' + O.cf + ' ' + F.cf);
  }
  const b = R.rsBits(wholeNation().nrp.k, wholeNation().nrp.k2); for (const sx of [null, {}, { f: { up: 0.2 }, c: { up: 'tg' } }, { f: { up: 'x' }, c: { up: 't' } }]) assert.equal(R.rsTechRcUp(b, sx), R.rsTechRc(b));
});
test('give: once, and no further than giveMax', () => {
  const giver = name => ({ name, flag: {}, sx: { f: { give: 0.1, giveMax: 120 }, w: { give: { d: 'the shelf of {N}', t: 'Thanks to {N}.' } } } }), few = { nrp: { i: 1, ...(() => { const b = R.rsBits(); for (let i = 0; i < 119; i++) R.rsPut(b, i); return R.rsEnc ? { k: R.rsEnc(b) } : { k: Buffer.from(b.subarray(0, 45)).toString('base64url') }; })() } };
  G.S.nation = few; G.S.world = { a: giver('Aland'), b: giver('Bland'), me: giver('Self'), z: { name: 'Zland' }, npc: { ...giver('N'), npc: true } };
  assert.deepEqual(copy(G.rshGivers(few).map(g => g.id)), ['a', 'b']); const D = G.rsDisc(few, 0, 1); assert.equal(D.v, 0.2); assert.deepEqual(copy(D.parts), [['an alliance', 0.1], ['the shelf of Aland', 0.1]], 'a second one adds no more');
  G.base = { v: 0.22, parts: [] }; assert.equal(G.rsDisc(few, 0, 1).v, 0.25, 'within the most there is'); G.base = { v: 0.1, parts: [] };
  const h = G.rsView(1); assert.match(h, /^<header>x<\/header><p class="hint rsh-thx">.*Thanks to Aland\.<\/p><p class="hint rsh-thx">.*Thanks to Bland\.<\/p><p>rest<\/p>$/);
  G.S.nation = wholeNation(); G.S.world = { ...G.S.world }; assert.equal(G.rshGivers(G.S.nation).length, 0); assert.equal(G.rsDisc(G.S.nation, 0, 1), G.base); assert.equal(G.rsView(1), '<header>x</header><p>rest</p>');
  G.S.nation = few; G.S.world = {}; assert.equal(G.rsDisc(few, 0, 1), G.base, 'gone with the neighbour');
});
test('an edict of a server page reaches the desk once, while there is room, and is in no draw', () => {
  const is = G.rsmIssue({ id: 'rsl-stand', t: 'T', q: 'Q', o: [] }); assert.deepEqual([is.fo, is.rsl, is.no, is.nbx], [1, 1, 0, false]); G.islMine = () => true; const desk = n => G.rsmDesk(n, n, 5);
  const n = { inbox: [{ id: 'old', at: 1 }] }; assert.equal(desk(n), n); G.mod = { desk: () => [{ id: 'rsl-stand', at: 3 }, { id: 'unknown', at: 3 }] };
  const m = desk(n); assert.deepEqual(copy(m.inbox), [{ id: 'old', at: 1 }, { id: 'rsl-stand', at: 3 }]); assert.equal(n.inbox.length, 1); assert.equal(desk(m), m);
  const full = { inbox: Array.from({ length: 5 }, () => ({ id: 'old', at: 1 })) }; assert.equal(desk(full), full); G.mod = { desk: () => { throw new Error('x'); } }; assert.equal(desk(n), n); G.mod = null;
  /* one caught up already is not copied again, and the desk's memo wraps it (test/nation-speed.test.mjs) */
  G.mod = { desk: () => [{ id: 'rsl-stand', at: 3 }] }; const up = { inbox: [] }; assert.equal(G.rsmDesk(n, up, 5), up); assert.equal(up.inbox.length, 1); G.mod = null;
  const at = GOLD.indexOf("return typeof rsmDesk==='function'?rsmDesk(n,v,now):v;"); assert.ok(at > 0 && at < GOLD.indexOf('const SI_KEEP=')); assert.ok(!/syncInbox=/.test(part));
});

test('a line with credits says how many', () => {
  assert.equal(G.gmbOdds({ rsm: 200 }), '<i>odds</i><p class="opt-isl"><b>200 Research Credits</b> for the laboratory.</p>'); for (const o of [{}, { rsm: 0 }, null]) assert.equal(G.gmbOdds(o), '<i>odds</i>');
});

/* ── the server ── */
const NOTED = { ...STEPS, steps: { ...STEPS.steps, a1: { ...STEPS.steps.a1, note: [0, 200] }, b1: { ...STEPS.steps.b1, use: { every: 7 * DAY, kind: 'job', as: 'soon' }, fx: { soon: 24 } } } };
test('an answer is noted once, and its credits are in the next save once', () => {
  assert.equal(C.stRulesErr(NOTED), ''); for (const note of [[], [1.5], [6000], 'x', [1, 2, 3, 4, 5]]) assert.match(C.stRulesErr({ ...NOTED, steps: { ...NOTED.steps, a1: { ...NOTED.steps.a1, note } } }), /credits for its answers/);
  const st = C.stClean(null, 5); assert.equal(C.stNote(NOTED, st, 'a1', 1), 'open'); st.d.a1 = 5; assert.equal(C.stNote(NOTED, st, 'a1', 2), 'choice'); assert.equal(C.stNote(NOTED, st, 'a2', 0), 'open');
  assert.equal(C.stNote(NOTED, st, 'a1', 1), ''); assert.equal(C.stNote(NOTED, st, 'a1', 0), 'same'); assert.deepEqual([st.a, st.g], [{ a1: 1 }, 200]); assert.deepEqual(C.stClean(copy(st), 5), st);
  const NOW = 1.8e12, base = o => { const n = wholeNation({ founded: 5, s: { sci: 50 } }); Object.assign(n.nrp, { i: NOW - 9e9, ra: NOW - 1000, re: 300000, rs: 290000 }, o); return n; }, settle = (n, b, gave) => R.rsSettle(n, b, NOW, NOW - 1000, undefined, undefined, null, 0, gave);
  let b = base(), n = base({ re: 300200, zg: 200 }), k = settle(n, b, 200); assert.deepEqual([k.ok, n.nrp.re, n.nrp.zg, k.zg], [true, 300200, 200, 200], 'the page counted it');
  n = base(); k = settle(n, b, 200); assert.deepEqual([k.ok, k.re, n.nrp.re, n.nrp.zg], [false, 300200, 300200, 200], 'or the server does');
  n = base({ re: 300400, zg: 400 }); k = settle(n, b, 200); assert.equal(k.ok, false); assert.ok(n.nrp.re <= 300201); assert.equal(n.nrp.zg, 200, 'no more than was given');
  b = base({ re: 300200, zg: 200 }); n = base({ re: 300200 }); k = settle(n, b, 200); assert.deepEqual([k.ok, n.nrp.re, n.nrp.zg], [true, 300200, 200], 'once'); n = base(); delete n.nrp; k = settle(n, b, 700); assert.deepEqual([n.nrp.re, n.nrp.zg, k.re], [300700, 700, 300700], 'a save without its research');
});
test('soon: the one mission it was used on, and no other', () => {
  const st = C.stClean(null, 5); st.d.b1 = 5; for (const c of [null, 'x', { k: 'em' }, { k: 'em', id: 'uB' }, { k: 'toolong', id: 'a', t: 1 }]) assert.equal(C.stUse(NOTED, st, 'b1', c, 10), 'choice', JSON.stringify(c)); assert.equal(C.stUse(NOTED, st, 'b1', { k: 'em', id: 'uB', t: 10 }, 10), '');
  const sx = C.stMark(NOTED, st); assert.deepEqual(soonOf({ sx }), { id: 'uB', ms: 24 * HOUR }); assert.equal(soonOf({ sx: { f: { soon: 24 }, c: { soon: { k: 'b', id: 'uB' } } } }), null); assert.equal(soonOf({}), null);
  const now = 1.8e12, was = { founded: 5, ems: { uB: { o: 1, l: 2, s: 4, v: now - emLeast(11), u: now + 9 * HOUR, us: now - HOUR }, uC: { o: 1, l: 2, s: 4, v: now - emLeast(11), u: now + 9 * HOUR, us: now - HOUR } } };
  const n = copy(was); for (const m of Object.values(n.ems)) { Object.assign(m, { l: 3, s: 0 }); delete m.u; delete m.us; }
  assert.deepEqual(emSettle(n, was, now, () => false, undefined, false, now - 1000, soonOf({ sx })), ['uC']); assert.deepEqual([n.ems.uB.l, n.ems.uC.l], [3, 2]);
});
