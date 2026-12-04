// People of the place (28 November 2026; game/edictum.html, "people of the place"; functions/people-rules.js and
// functions/free-cities.js). A city's people stay with it when it changes hands: the referee seals how many go with a
// hex taken in battle, the defender's record loses them, the attacker's census counts them in over hours; cities carry
// roots and loyalty; free cities and settlements hold people that belong to no nation.
// Checked with the game's own code, cut from its source. Run with: npm run test:fx
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ppText, ppHeld, popOf, ppRound, PP_CITY, PP_HEX_MIN } from '../functions/people-rules.js';
import { freeCity, fcPop as fcPopS, fcVoteChance, fcHarsh, FC_COURT, FC_BUY, FC_VOTE, FC_RISE_MS } from '../functions/free-cities.js';

const src = readFileSync(new URL('../game/edictum.html', import.meta.url), 'utf8');
const ref = readFileSync(new URL('../functions/index.js', import.meta.url), 'utf8');
const rules = readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8');
const shim = readFileSync(new URL('../src/shim.js', import.meta.url), 'utf8');
const job = readFileSync(new URL('../jobs/fx/engine.mjs', import.meta.url), 'utf8');
const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
const cut = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); assert.ok(i >= 0 && j > i, `source has ${a} … ${b}`); return src.slice(i, j); };
const vars = s => s.replace(/^const /gm, 'var ').replace(/^let /gm, 'var ');
function fn(name) {
  const at = src.indexOf('\nfunction ' + name + '(');
  assert.ok(at >= 0, name + ' is found');
  let i = src.indexOf('{', at), depth = 0;
  for (; i < src.length; i++) { const ch = src[i]; if (ch === '{') depth++; else if (ch === '}' && --depth === 0) break; }
  return src.slice(at + 1, i + 1);
}
const DAY = 864e5, H = 3600000;
const SEC = cut('/* ───────── people of the place (28 November 2026)', '/* ───────── people of the place, made clear (29 November 2026)');

/* the census and the losses, as the game keeps them: popNow stands still here, so only what this section adds moves */
function game(extra = {}) {
  const c = vm.createContext({ DAY, Math, Number, Object, Array, String, Set, Map, WeakMap, isFinite, JSON, console,
    num0: v => typeof v === 'number' && isFinite(v) ? v : 0, clamp: (v, a, b) => Math.max(a, Math.min(b, v)),
    popNow: n => n.pop, growth: () => 0, S: { mode: 'world' }, ppView: () => null, ppNpcDelta: () => 0, ...extra });
  vm.runInContext(vars(cut('const PP_AT=', "/* ── the referee's seal on the people of a conquest ── */")), c);
  vm.runInContext(fn('ppFold'), c);
  return c;
}

test('the section is the last before the start, and everything it adds is in the build', () => {
  assert.ok(src.indexOf('const PP_ISSUES=[') > src.indexOf('const GS_ISSUES=['), 'edicts about places come after the General Staff’s, so no number moves');
  assert.ok(src.indexOf('for(const is of PP_ISSUES)') > src.indexOf('for(const is of GS_ISSUES)'));
  assert.ok(pkg.scripts['test:fx'].includes('test/place-people.test.mjs'));
  for (const k of ['ppr', 'ppg', 'ppl', 'ppf', 'ppw', 'ppx', 'ppu', 'ppa', 'prt', 'pbr', 'ppd', 'fct']) assert.match(SEC, new RegExp(`d\\.${k}\\b`), `the record keeps ${k}`);
});

test('the census counts people in a little at a time, never faster than the server lets a save grow', () => {
  const g = game(), t0 = 1e12, n = { pop: 100, popAt: t0 };
  const e = g.ppRampAdd(n, 30, t0, 'q', 5, 'foe');
  assert.equal(e.p, 30);assert.equal(n.ppg, 30, 'what it took in, for fair play');
  /* at most 12% of its people a day, plus 1.2 million */
  const days = (e.u - e.t) / DAY;assert.ok(Math.abs(days - 30 / (0.12 * 100 + 1.2)) < 1e-6, `${days} days`);
  assert.ok(30 / days <= 0.35 * 100 + 3, 'well inside the rules’ ×1.35 a day and 3 million');
  assert.equal(g.ppRampIn(n, t0), 0);assert.ok(Math.abs(g.ppRampIn(n, (e.t + e.u) / 2) - 15) < 1e-9, 'half way, half counted');
  assert.ok(Math.abs(g.ppRampIn(n, e.u + DAY) - 30) < 1e-9);assert.ok(Math.abs(g.ppRampLeft(n, (e.t + e.u) / 2) - 15) < 1e-9);
  /* a save part way folds what was counted (popAt moves), and the rest still comes */
  const mid = e.t + (e.u - e.t) / 4;n.pop += g.ppRampIn(n, mid);n.popAt = mid;
  assert.ok(Math.abs(n.pop - 107.5) < 1e-9);assert.ok(Math.abs(g.ppRampIn(n, e.u) - 22.5) < 1e-9, 'nothing counted twice');
  /* a second gain waits for the first */
  const e2 = g.ppRampAdd(n, 2, mid, 'b', 7, 'x');assert.equal(e2.t, e.u);assert.ok(e2.u - e2.t >= H, 'at least an hour');
  assert.equal(g.ppRampAdd(n, 0, mid), null);
  /* never more than 16 entries: the oldest two merge */
  const m = { pop: 10, popAt: t0 };for (let i = 0; i < 20; i++) g.ppRampAdd(m, 0.1, t0, 'q');
  assert.equal(m.ppr.length, 16);assert.ok(Math.abs(m.ppr.reduce((s, x) => s + x.p, 0) - 2) < 1e-9, 'not a person lost');
});

test('no nation loses more than a fifth of its people a day, or falls below half a million', () => {
  const g = game(), t0 = 1e12, n = { pop: 100, popAt: t0 };
  assert.equal(g.ppLose(n, 15, t0), 15);assert.equal(n.pop, 85);
  /* 20% of (85 + 15) = 20 a day: 5 more */
  assert.equal(g.ppLose(n, 15, t0 + H), 5);assert.equal(n.pop, 80);assert.equal(g.ppLose(n, 1, t0 + 2 * H), 0);
  assert.ok(g.ppLose(n, 10, t0 + DAY + 1) > 0, 'a day later it may lose again');
  const s = { pop: 0.6, popAt: t0 };assert.ok(Math.abs(g.ppLose(s, 0.5, t0) - 0.1) < 1e-9, 'never below half a million');
});

test('what others say a nation lost or gained folds into its record once, the same on every page', () => {
  const g = game(), t0 = 2e12, n = { pop: 100, popAt: t0 };
  const P = [{ key: 'q|a|5|' + (t0 + H), t: t0 + H, p: -10, k: 'q', c: 5, by: 'a' }, { key: 'b|b|6|' + (t0 + 2 * H), t: t0 + 2 * H, p: 4, k: 'b', c: 6, by: 'b' }];
  const view = g.ppFold({ ...n }, P, 0);
  assert.equal(view.lost, 10);assert.equal(view.got, 4);assert.equal(view.n.pop, 90);assert.equal(view.n.popAt, t0 + 2 * H, 'each at its own time');
  assert.deepEqual([...view.n.ppf], P.map(e => e.key));assert.equal(view.n.ppr[0].p, 4);assert.equal(view.n.ppr[0].t, t0 + 2 * H);
  /* the owner's save folds at its own time */
  const own = g.ppFold({ ...n }, P, t0 + 5 * H);assert.equal(own.n.ppr[0].t, t0 + 5 * H);
  /* past 300 keys, the oldest go under the watermark */
  const many = Array.from({ length: 310 }, (_, i) => ({ key: 'x|s|1|' + (t0 + i), t: t0 + i, p: 0.001, k: 'x', by: 's' }));
  const m = g.ppFold({ pop: 10, popAt: t0 }, many, t0 + DAY).n;assert.equal(m.ppf.length, 300);assert.equal(m.ppw, t0 + 9);
  /* the pending list reads both */
  vm.runInContext(fn('ppPendOf'), g);
  const I = { v: new Map([['me', many.slice(0, 12)]]) };assert.equal(g.ppPendOf('me', m, I).length, 0, 'folded or under the watermark');
  assert.equal(g.ppPendOf('me', { ppw: t0 + 5 }, I).length, 6);
});

test('the referee holds the people of a hex to the defender’s record, and seals the figure the game checks', () => {
  const now = 2e12, n = { pop: 100, popAt: now, pk: 150, pr: 0.05, cities: [{ c: 5 }], claims: Array.from({ length: 84 }, (_, i) => ({ c: 100 + i })) };
  assert.ok(Math.abs(popOf(n, now) - 100) < 1e-9);assert.ok(popOf(n, now + DAY) > 100, 'it grows as the game has it');
  assert.equal(ppHeld(n, 5, 80, now), PP_CITY * 100, 'a city hex: half the nation at most');
  assert.equal(ppHeld(n, 5, 12.345678, now), 12.3457);
  assert.equal(ppHeld(n, 101, 9, now), 2.5, 'countryside: 2.5 times an even share of 100 hexes');
  assert.equal(ppHeld({ pop: 10, popAt: now }, 9, 9, now), ppRound(PP_HEX_MIN * 10), 'a small nation: 6% at most');
  assert.equal(ppHeld({ pop: 10, popAt: now }, 9, 9, now, true), 5, 'a besieged capital is a city, listed or not');
  assert.equal(ppHeld(n, 5, NaN, now), 0);assert.equal(ppHeld(n, 5, -1, now), 0);assert.equal(ppHeld(null, 5, 1, now), 0);
  const g = vm.createContext({ num0: v => typeof v === 'number' && isFinite(v) ? v : 0, Math });
  vm.runInContext(vars(src.slice(src.indexOf('const ppSealText='), src.indexOf('\n', src.indexOf('const ppSealText=')))), g);
  const e = { c: 5, t: 123, d: 'def', pp: 12.3457 };
  assert.equal(g.ppSealText('att', e), ppText('att', 5, 123, 'def', 12.3457), 'the game checks exactly what the referee signs');
  assert.match(ref, /if \(took && !npc && typeof data\.pp === 'number'\) \{ const pp = ppHeld\(recs\[d\], c, data\.pp, now, !!sg\); if \(pp > 0\) \{ out\.pp = pp; out\.s3 = sign\(ppText\(uid, c, now, d, pp\)\); \} \}/);
  assert.match(ref, /\.\.\.\(out\.pp \? \{ pp: out\.pp \} : \{\}\)/, 'and logs it');
});

test('an attack asks for the people and keeps the sealed figure; land handed over carries its own', () => {
  assert.match(src, /let ppAsk=0,ppGot=0,ppS3=null,ppMsg='';try\{if\(!raid\)ppAsk=ppWantAt\(T,cell,bi\);\}/);
  assert.match(src, /\.\.\.\(ppAsk>0&&!en\.npc\?\{pp:ppAsk\}:\{\}\)/, 'sent with the battle');
  assert.match(src, /if\(en\.npc\)ppGot=ppAsk;else if\(typeof res\.pp==='number'&&res\.pp>0&&typeof res\.s3==='string'\)\{ppGot=res\.pp;ppS3=res\.s3;\}/);
  assert.match(src, /if\(ppGot>0\)\{e\.pp=ppGot;if\(ppS3\)\{e\.s3=ppS3;/);
  assert.match(src, /if\(!gv&&ppGot>0\)try\{ppRampAdd\(n,ppGot,now,'q',cell,en\.id\);/, 'counted in, unless handed straight to an ally');
  assert.ok(src.indexOf('if(ppMsg)msgs.push(ppMsg);')>src.indexOf('held the line. Your attack was repelled.`);'), 'the report still leads with the victory');
  assert.match(src, /to:gv\.id,fr:myId\(\),wr:1,\.\.\.\(ppGot>0\?\{pp:ppGot\}:\{\}\)/);
  assert.match(SEC, /if\(e\.fr===me&&e\.to!==me\)\{const p=ppN\(ppHex\(T,e\.c\)\);if\(p>0\)\{e\.pp=p;gone\+=p;\}\}/, 'every new hand-over, whoever wrote it in');
  assert.match(SEC, /if\(!ppSealed\(src,e\)\)continue;/, 'a player loses only sealed people');
});

test('the map: a free city is nobody’s hex, an annexed one its new holder’s until a conquest since', () => {
  const g = vm.createContext({ MAP: { N: 10 }, TERR_AT: null, FC: { docs: new Map() } });
  vm.runInContext(fn('fcApplyT'), g);
  const res = () => ({ owner: Int16Array.from([0, 0, 1, 1, 1, -1, 0, 0, 0, 0]), count: Int32Array.from([6, 3]), isCap: new Uint8Array(10), byId: { a: 0, b: 1 }, tk: new Float64Array(10) });
  g.FC.docs = new Map([['r_1', { c: 1, st: 'free', t: 5 }], ['r_2', { c: 2, st: 'annexed', by: 'a', bt: 50, t: 5 }], ['r_3', { c: 3, st: 'settle', t: 5 }]]);
  let r = res();g.fcApplyT(r);
  assert.equal(r.owner[1], -1);assert.equal(r.owner[2], 0);assert.equal(r.owner[3], 1, 'a settlement is ordinary land');assert.deepEqual([...r.count], [6, 2]);
  r = res();r.tk[2] = 60;g.fcApplyT(r);assert.equal(r.owner[2], 1, 'taken since it joined');
  r = res();r.isCap[1] = 1;g.fcApplyT(r);assert.equal(r.owner[1], 0, 'never a capital');
  g.TERR_AT = 3;r = res();g.fcApplyT(r);assert.equal(r.owner[1], 0, 'the atlas, before it was free');
  /* the land fading nations let lapse joins the key after it (dormant decay, 29 Nov 2026) */
  assert.ok(src.includes("+(typeof fcSig==='function'?'|'+fcSig():'')+(FP.size?'|L'+[...FP].map(([id,p])=>id+':'+p.k).join('.'):'');\n  const TC=TERR_AT==null?terrCache:atlasCache"), 'the map is drawn again when they change');
  assert.ok(src.includes("if(typeof fcApplyT==='function')try{fcApplyT(res);}catch(e){}"));
  assert.ok(src.includes("const claimLand=c=>c>=0&&(MAP.T[c]>=2||isLake(c))&&!(typeof fcFreeAt==='function'&&fcFreeAt(c))&&!(typeof tribeHeld==='function'&&tribeHeld(c));"), 'and nobody may claim one, nor a lost tribe’s village or the hexes round it');
  assert.ok(src.includes("pop:x.npc&&typeof ppNpcBase==='function'?ppNpcBase(x.n,now):popNow(x.n,now)"), 'a computer nation’s land does not shrink with the people it loses');
});

test('roots and loyalty: the foreign-born fade, what was done to a city stays with it, and home is home', () => {
  const now = 2e12, names = { a: 'Avaria', b: 'Borland' };
  const g = vm.createContext({ DAY, Math, Number, Object, Array, String, isFinite, clamp: (v, a, b) => Math.max(a, Math.min(b, v)), nameOf: id => names[id] || id });
  vm.runInContext(vars(cut('const PP_AT=', 'const ppN=')), g);
  vm.runInContext(fn('ppRootsOf'), g);vm.runInContext(fn('ppLoyalty'), g);
  const T = (prt, occ = 0, tk = now) => ({ owner: [1], list: [{ id: 'a', n: {} }, { id: 'b', n: { prt } }], occ: [occ], tk: [tk] });
  const ct = { c: 0, fid: 'a', nm: 'Kaltheim' };
  assert.equal(g.ppLoyalty({ ...ct, fid: 'b' }, T(null), now), null, 'a city that never changed hands');
  let L = g.ppLoyalty(ct, T(null, 1, now), now);
  assert.equal(L.v, 35, 'all foreign (−55) and its fate undecided (−10)');assert.equal(L.parts[0][1], '100% of its people were born under Avaria');
  L = g.ppLoyalty(ct, T({ 0: { f: 'a', fb: 1, ft: now - 14 * DAY } }), now);
  assert.equal(L.v, Math.round(100 - 55 * Math.exp(-1)), 'a third left after 14 days');
  L = g.ppLoyalty(ct, T({ 0: { f: 'a', fb: 1, ft: now, sk: now, rn: now } }), now);assert.equal(L.v, 5, 'sacked and renamed');
  L = g.ppLoyalty(ct, T({ 0: { f: 'a', fb: 1, ft: now, ch: now } }), now);assert.equal(L.v, 65, 'a charter');
  L = g.ppLoyalty(ct, T({ 0: { f: 'a', fb: 1, ft: now, cd: now - 15 * DAY } }), now);assert.equal(L.v, 40, 'resentment after a crackdown');
  L = g.ppLoyalty(ct, T({ 0: { f: 'b', hm: now - DAY } }), now);assert.equal(L.v, 100);assert.ok(L.home, 'home again');
  assert.equal(g.ppRootsOf(ct, { owner: [-1], list: [] }, now), null);
  assert.match(SEC, /add\(-55\*R\.foreign/);assert.match(SEC, /if\(L\.v<100\)\{d=-Math\.round\(\(100-L\.v\)\*0\.4\)/, 'in the city’s mood');
  assert.ok(src.includes("if(n.pop>5*Math.pow(1.35,age)+3*age+1+(typeof ppAllow==='function'?ppAllow(n):0))why.push("), 'fair play allows for them');
});

/* ── free cities on the server ── */
function fakeDb(docs) {
  const store = new Map(Object.entries(docs).map(([k, v]) => [k, JSON.parse(JSON.stringify(v))]));
  const snap = (path) => { const v = store.get(path); return { exists: v !== undefined, id: path.split('/').pop(), get: k => v && v[k], data: () => v && JSON.parse(JSON.stringify(v)) }; };
  const db = {
    store, doc: path => ({ path, id: path.split('/').pop(), get: async () => snap(path) }),
    runTransaction: async f => f({ get: async r => snap(r.path), getAll: async (...rs) => rs.map(r => snap(r.path)), set: (r, v) => store.set(r.path, JSON.parse(JSON.stringify(v))) })
  };
  return db;
}
const record = s => s.data().rec, regOf = s => s.get('reg') || 'meridian';
test('free cities: a city breaks away, is courted, bought or voted in; a settlement is claimed or rises', async () => {
  const now = 3e12, rec = { name: 'Avaria', pop: 100, popAt: now, cities: [{ c: 5 }, { c: 6 }], claims: [{ c: 9 }], log: [] };
  const db = fakeDb({ 'nations/a': { reg: 'r', rec }, 'nations/b': { reg: 'r', rec: { name: 'Borland', pop: 50, popAt: now, claims: [{ c: 6 }], log: [] } }, 'nations/x': { reg: 'other', rec: { pop: 5 } } });
  const ask = (uid, data, t = now, roll = 0) => freeCity(db, uid, data, { record, regOf, now: t, rand: () => roll });
  assert.deepEqual(await ask('a', { k: 'free', c: 99 }), { ok: false, why: 'held' }, 'only a city it holds');
  const r = await ask('a', { k: 'free', c: 5, nm: 'Kaltheim', pp: 80 });
  assert.ok(r.ok);assert.equal(r.doc.pop, 50, 'held to half its nation');assert.equal(r.doc.st, 'free');assert.equal(r.id, 'r_5');
  assert.equal((await ask('a', { k: 'free', c: 5, pp: 1 })).why, 'free');
  assert.equal((await ask('x', { k: 'court', id: 'r_5' })).why, 'gone', 'another region');
  assert.equal((await ask('b', { k: 'buy', id: 'r_5' })).why, 'goodwill');
  let t = now;for (let i = 0; i < 6; i++) { const c = await ask('b', { k: 'court', id: 'r_5' }, t);assert.ok(c.ok, 'court ' + i);t += 21 * 3600000; }
  assert.equal((await ask('b', { k: 'court', id: 'r_5' }, t - 2 * 3600000)).why, 'soon');
  assert.equal(db.store.get('freeCities/r_5').gw.b, 6 * FC_COURT);
  /* a referendum lost costs goodwill and three days */
  let v = await ask('b', { k: 'vote', id: 'r_5' }, t, 0.99);assert.ok(v.ok);assert.equal(v.win, false);assert.equal(db.store.get('freeCities/r_5').gw.b, 60 - 25);
  assert.equal((await ask('b', { k: 'vote', id: 'r_5' }, t + DAY, 0)).why, 'goodwill');
  assert.equal((await ask('b', { k: 'buy', id: 'r_5' }, t)).why, 'goodwill', 'a lost vote cost it');
  t += 21 * 3600000;assert.ok((await ask('b', { k: 'court', id: 'r_5' }, t)).ok);
  const b = await ask('b', { k: 'buy', id: 'r_5' }, t);assert.ok(b.ok);assert.equal(b.doc.st, 'annexed');assert.equal(b.doc.by, 'b');assert.ok(b.pop >= 50);
  assert.equal((await ask('a', { k: 'court', id: 'r_5' }, t)).why, 'annexed');
  /* a nation that sacked a city this month is turned away */
  db.store.get('nations/b').rec.log = [{ k: 'cloot', t: t }];await ask('a', { k: 'free', c: 6, pp: 1 }, t);
  db.store.get('freeCities/r_6').gw = { b: 100 };assert.equal((await ask('b', { k: 'vote', id: 'r_6' }, t)).why, 'harsh');
  /* a dissolved nation's cities: settlements, claimed or risen */
  const l = await ask('a', { k: 'leave', cs: [{ c: 6, nm: 'Ostra', p: 30 }, { c: 9, nm: 'Vell', p: 90 }, { c: 77, p: 5 }] }, t);
  assert.equal(l.n, 1, 'not over a free city, nor a hex it does not hold');
  assert.equal(db.store.get('freeCities/r_9').st, 'settle');assert.ok(db.store.get('freeCities/r_9').pop <= 1.05 * popOf(rec, t) + 1e-9);
  assert.equal((await ask('a', { k: 'rise', id: 'r_9' }, t + DAY)).why, 'soon');
  assert.equal((await ask('b', { k: 'claim', id: 'r_9' }, t)).why, 'held', 'only a nation that claimed the hex');
  db.store.get('nations/b').rec.claims.push({ c: 9 });const cl = await ask('b', { k: 'claim', id: 'r_9' }, t);assert.ok(cl.ok);assert.equal(cl.doc.st, 'settled');
  assert.equal((await ask('b', { k: 'rise', id: 'r_9' }, t + FC_RISE_MS)).why, 'settled');
  assert.equal((await ask('a', { k: 'nonsense', id: 'r_9' })).why, 'request');
});
test('free cities grow slowly, and the odds of a referendum follow goodwill', () => {
  assert.equal(fcPopS({ pop: 10, at: 0 }, 10 * DAY), 11);assert.equal(fcPopS({ pop: 10, at: 0 }, 400 * DAY), 15, 'half again at most');
  assert.equal(fcVoteChance(FC_VOTE), 0.35);assert.equal(fcVoteChance(100), 0.75);assert.equal(fcVoteChance(200), 0.85);
  assert.equal(fcHarsh({ log: [{ k: 'czraze', t: 10 }] }, 10 + DAY), true);assert.equal(fcHarsh({ log: [{ k: 'czraze', t: 10 }] }, 10 + 31 * DAY), false);
  assert.ok(FC_BUY < FC_VOTE);
  /* the game's copy */
  const g = vm.createContext({ DAY, Math, Date, ppN: v => Math.round(Math.max(0, +v || 0) * 1e4) / 1e4 });vm.runInContext(fn('fcPop'), g);
  assert.equal(g.fcPop({ pop: 10, at: 0 }, 10 * DAY), fcPopS({ pop: 10, at: 0 }, 10 * DAY));
});
test('wired through: the rules, the shim, the referee, the currency job', () => {
  assert.match(rules, /match \/freeCities\/\{fid\} \{ allow read: if true; \}/);
  assert.match(shim, /fc: function \(d\) \{ return A\.frozen \? hang\(\) : call\('referee', Object\.assign\(\{\}, isObj\(d\) \? d : \{\}, \{ op: 'fc' \}\)\); \}/);
  assert.match(ref, /if \(data\.op === 'fc'\) \{\s*pace\(\[\['rc:' \+ uid, 20, 1 \/ 30\]\]\);\s*const r = await freeCity\(db, uid, data, \{ record, regOf: s => s\.get\('reg'\) \|\| 'meridian' \}\);/);
  assert.match(job, /for \(const e of Array\.isArray\(rec\.ppr\) \? rec\.ppr\.slice\(0, 16\) : \[\]\)/, 'the server counts the census in as the game does');
});
test('edicts about places: unique, answered with effects the section handles, and only when they apply', () => {
  const ids = [...SEC.matchAll(/\{id:'(pp-[a-z]+)',c:'(world|gov)'/g)].map(m => m[1]);
  assert.deepEqual(ids, ['pp-unrest', 'pp-home', 'pp-expel', 'pp-frontier', 'pp-diaspora', 'pp-census']);
  const keys = new Set([...SEC.matchAll(/(pp[A-Z][a-zA-Z]+):/g)].map(m => m[1]));
  for (const k of keys) assert.match(SEC, new RegExp(`'${k}'`), `${k} is handled`);
  assert.match(SEC, /if\(is\.id==='pp-unrest'\|\|is\.id==='pp-home'\)is\.fo=1;/, 'those two come when due');
  assert.doesNotMatch(SEC, /\{EDU\}|\{SCI\}/, 'only the ministers the game names');
});
