// Par Pari's achievements (docs/par-pari.md › Achievements): the rules (functions/parpari-core.js) that see a match's
// feats, the regions beaten and the attacks won today, the figures a nation keeps (ppHonours) and what a save holds
// them to (ppHonoursKeep, functions/civic.js); the server's ops that pass them on; and the game's part
// (game/parts/js/2026-12-23-par-pari-achievements.js) that holds the achievements, copies the figures and draws them
// for the record page.
// Run with: npm run test:fx
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import * as P from '../functions/parpari-core.js';
import { gameSource } from '../game/source.mjs';

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const { PP, PP_FEAT, PP_FEAT_ALL, PP_HONOURS, PP_STD, PP_TOP, ppFeats, ppSettle, ppRecord, ppRoll, ppToday, ppHonours, ppHonoursClean, ppHonoursNew, ppHonoursKeep, ppRegions, ppRegionOk, ppDay } = P;
const DAY = PP.DAY, T0 = PP.START + 3 * DAY + 3600000;
const card = (by, w) => ({ c: 'happy+', by, va: 1, vb: 0, w });

test('the feats of a win: sudden death, 5–0, an upset, a giant, from behind, a whole day; nothing for a loss or a draw', () => {
  assert.deepEqual({ ...PP_FEAT }, { sd: 1, sweep: 2, upset: 4, giant: 8, back: 16, day: 32, bull: 64 });
  assert.equal(PP_FEAT_ALL, 127);
  assert.equal(PP.GIANT, 250); assert.ok(PP.GIANT > PP.UPSET);
  const five = w => [card('a', w[0]), card('a', w[1]), card('b', w[2]), card('b', w[3]), card('lot', w[4])];
  const f = (ev, s = 0, dw = 1) => ppFeats({ role: 'a', res: 'w', opp: s, ...ev }, s, dw);
  assert.equal(f({ c: five('aaaab') }), 0, 'an ordinary win: nothing');
  assert.equal(f({ c: five('aaaaa') }), PP_FEAT.sweep, '5–0');
  assert.equal(f({ c: [card('a', 'a'), card('b', 'a'), card('ab', 'a'), card('lot', 'a')] }), 0, 'a Face-off: four cards are not five');
  assert.equal(f({ c: five('bbaaa') }), PP_FEAT.back, 'both own picks lost, the match won');
  assert.equal(f({ c: [card('ab', 'b'), card('a', 'b'), card('b', 'a'), card('lot', 'a'), card('sd', 'a')] }), PP_FEAT.sd, 'one own pick and a Face-off is not from behind; sudden death');
  assert.equal(f({ c: five('aaabb'), opp: 150 }, 0), PP_FEAT.upset);
  assert.equal(f({ c: five('aaabb'), opp: 400 }, 150), PP_FEAT.upset | PP_FEAT.giant, '250 above');
  assert.equal(f({ c: five('aaabb'), opp: 400, npc: true }, 0), 0, 'a computer nation is never an upset');
  assert.equal(f({ c: five('aaabb') }, 0, PP.TICKETS), PP_FEAT.day, 'the day’s 25th attack won');
  assert.equal(f({ c: five('aaabb') }, 0, PP.TICKETS - 1), 0);
  /* the defender: its own picks are b, the cards it took b */
  assert.equal(ppFeats({ role: 'b', res: 'w', opp: 0, c: five('bbaab') }, 0, 0), PP_FEAT.back, 'a defence from behind');
  assert.equal(ppFeats({ role: 'b', res: 'w', opp: 0, c: five('bbbbb') }, 0, PP.TICKETS), PP_FEAT.sweep, 'a defence is never the day’s');
  for (const res of ['l', 'd']) assert.equal(ppFeats({ role: 'a', res, opp: 900, c: five('bbbbb') }, 0, 25), 0, res);
  assert.equal(ppFeats(null), 0); assert.equal(ppFeats({ role: 'x', res: 'w' }), 0);
});

test('the record keeps the feats, the regions beaten (once each) and the attacks won today, every season', () => {
  const ev = (o = {}) => ({ role: 'a', res: 'w', opp: 0, now: T0, foe: 'f1', fnm: 'Foe', c: [card('a', 'a'), card('a', 'a'), card('b', 'a'), card('b', 'a'), card('lot', 'a')], org: 'frostmarch', ...o });
  let L = ppSettle({}, ev()).L;
  assert.equal(L.fx, PP_FEAT.sweep); assert.deepEqual(L.rb, ['frostmarch']); assert.equal(L.dw, 1);
  L = ppSettle(L, ev({ org: 'frostmarch' })).L;
  assert.deepEqual(L.rb, ['frostmarch'], 'a region once'); assert.equal(L.dw, 2);
  L = ppSettle(L, ev({ res: 'l', org: 'meridian' })).L;
  assert.deepEqual(L.rb, ['frostmarch'], 'a loss beats nobody'); assert.equal(L.dw, 2, 'a loss wins nothing today');
  L = ppSettle(L, ev({ role: 'b', org: 'meridian', c: [] })).L;
  assert.deepEqual(L.rb, ['frostmarch', 'meridian'], 'a defence held beats the attacker'); assert.equal(L.dw, 2, 'a defence is no attack');
  L = ppSettle(L, ev({ org: 'Not a region!' })).L;
  assert.equal(L.rb.length, 2, 'only a region’s id');
  /* the next day the attacks won start again; the feats and the regions do not */
  const L2 = ppSettle(L, ev({ now: T0 + DAY, c: [] })).L;
  assert.equal(L2.dw, 1); assert.equal(L2.fx, PP_FEAT.sweep); assert.equal(L2.rb.length, 2);
  assert.equal(ppToday(L, T0 + DAY).dw, 0);
  /* a whole day won */
  let D = {};
  for (let i = 0; i < PP.TICKETS; i++) D = ppSettle(D, ev({ c: [], org: '' })).L;
  assert.ok(D.fx & PP_FEAT.day, 'all 25 won'); assert.equal(D.dw, PP.TICKETS);
  /* read back as the rules read it, and carried into a new season */
  const R = ppRecord({ fx: 255, rb: ['a', 'a', 'b', 7, '../x'], dw: -3 });
  assert.equal(R.fx, PP_FEAT_ALL); assert.deepEqual(R.rb, ['a', 'b']); assert.equal(R.dw, 0);
  const rolled = ppRoll({ ...L, ss: 0 }, 1);
  assert.equal(rolled.fx, L.fx); assert.deepEqual(rolled.rb, L.rb);
  assert.equal(ppRegions(Array.from({ length: 80 }, (_, i) => 'r' + i)).length, PP.REGIONS);
  assert.ok(ppRegionOk('meridian')); assert.ok(!ppRegionOk('')); assert.ok(!ppRegionOk('a b'));
});

test('the figures the achievements read: every season, attacks and defences, the highest group, the themes mastered', () => {
  assert.deepEqual([...PP_HONOURS], ['w', 'l', 'd', 'h', 'r', 'g', 'b', 'm', 'f']);
  const H = ppHonours({ s: 950, top: 2, w: 3, l: 1, d: 0, xa: [10, 4, 1], xd: [6, 2, 0], bs: 7, st: 2, rb: ['a', 'b', 'c'], fx: 5,
    tr: { legion: [50, 3, 0], forum: [60, 0, 0], market: [49, 0, 0] } });
  assert.deepEqual(H, { w: 16, l: 6, d: 1, h: 6, r: 7, g: 3, b: 3, m: 2, f: 5 }, 'top follows the Seals (Bronze)');
  /* before xa and xd counted (the first hours, 21 December 2026): this season's and the last one's */
  assert.deepEqual(ppHonours({ w: 9, l: 4, d: 1, ls: { k: 0, g: 1, s: 400, w: 20, l: 10, d: 2 }, xa: [5, 1, 0] }).w, 29);
  assert.deepEqual(ppHonours({}), { w: 0, l: 0, d: 0, h: 0, r: 0, g: 0, b: 0, m: 0, f: 0 });
  assert.equal(ppHonours(ppRecord({ xa: [1, 0, 0] })).w, 1, 'a record already read reads the same');
  /* n.ppo as the game and the server keep it */
  assert.deepEqual(ppHonoursClean({ w: 3.7, l: -1, g: 99, m: 40, f: 1000 + P.PP_HO_ALL + 1, x: 5, b: 'a' }), { w: 3, g: PP_TOP - 1, m: PP_STD.length, f: 1000 });
  assert.equal(ppHonoursClean({ w: 0 }), null); assert.equal(ppHonoursClean([1]), null); assert.equal(ppHonoursClean(null), null);
});

test('a save holds the figures to the ladder record: read only when one is higher or a feat new', () => {
  assert.equal(ppHonoursNew({ ppo: { w: 3 } }, { ppo: { w: 3 } }), false);
  assert.equal(ppHonoursNew({ ppo: { w: 4 } }, { ppo: { w: 3 } }), true);
  assert.equal(ppHonoursNew({ ppo: { w: 2 } }, { ppo: { w: 3 } }), false, 'lower is no claim');
  assert.equal(ppHonoursNew({ ppo: { f: 1 } }, { ppo: { f: 3 } }), false);
  assert.equal(ppHonoursNew({ ppo: { f: 4 } }, { ppo: { f: 3 } }), true, 'a new feat');
  assert.equal(ppHonoursNew({ ppo: { g: 2 } }, null), true, 'a new nation that claims one');
  assert.equal(ppHonoursNew({}, null), false);
  const L = { xa: [4, 1, 0], xd: [2, 0, 0], bs: 3, top: 1, rb: ['meridian'], fx: PP_FEAT.sd };
  const n = { ppo: { w: 500, l: 1, h: 9, r: 3, g: 6, b: 4, m: 12, f: PP_FEAT_ALL } };
  assert.deepEqual(ppHonoursKeep(n, L), { w: 6, l: 1, h: 2, r: 3, g: 1, b: 1, f: PP_FEAT.sd });
  assert.deepEqual(n.ppo, { w: 6, l: 1, h: 2, r: 3, g: 1, b: 1, f: PP_FEAT.sd });
  const m = { ppo: { w: 2 } }; ppHonoursKeep(m, {}); assert.equal(m.ppo, undefined, 'nothing earned: nothing kept');
  const civic = read('functions/civic.js');
  assert.match(civic, /import \{[^}]*ppHonoursNew, ppHonoursKeep[^}]*\} from '\.\/parpari-core\.js';/);
  assert.match(civic, /ppH = ppHonoursNew\(n, before\)[^\n]*;\s+if \(ppC \|\| ppT \|\| ppH[^)]*\) \{ const L = await read\('ppLadder\/' \+ who\.uid\), PR = ppRecord\([^;]+\);[^\n]*if \(ppH\) ppHonoursKeep\(n, PR\);[^\n]*\}/,
    'in the save’s own transaction, one ladder read for the crates, the themes and the figures');
});

test('the server passes each side the other’s region, and the page the figures; the regions are not indexed', () => {
  const srv = read('functions/parpari.js');
  assert.match(srv, /ppSettle\(L0, \{ role: 'a',[^\n]*org: brg, now \}\)/, 'the attacker beat the nation of brg (a computer nation’s too)');
  assert.match(srv, /ppSettle\(F0, \{ role: 'b',[^\n]*org: rg, now \}\)/, 'the defender beat the attacker’s region');
  assert.match(srv, /fx: R\.fx, rb: R\.rb, ho: ppHonours\(R\) \};/, 'mineOf: me.ho');
  const ix = JSON.parse(read('firestore.indexes.json'));
  assert.ok(ix.fieldOverrides.some(o => o.collectionGroup === 'ppLadder' && o.fieldPath === 'rb' && o.indexes.length === 0), 'rb: not indexed');
});

/* the game's part, run with a stand-in game */
const JS = read('game/parts/js/2026-12-23-par-pari-achievements.js');
function game(nation = { name: 'A' }) {
  const ACH = [], ACH_BY_ID = {}, NORM_HOOKS = [], commits = [];
  const ACH_CATS = [['found', 'Founding & growth'], ['cert', 'Certamen'], ['odd', 'Odd and secret']], ACH_CAT = Object.fromEntries(ACH_CATS);
  const achDef = (c, id, t, n, d, g, f, o) => { assert.ok(!ACH_BY_ID[id], 'defined twice: ' + id); const a = Object.assign({ c, id, t, n, d, g, f }, o || {}); ACH.push(a); ACH_BY_ID[id] = a; return a; };
  /* the two made before */
  achDef('odd', 'odd-pppolymath', 'g', 'Polymath of the Arena', 'x', 1, () => 0, { fm: 'bool', sec: 'riddle' });
  achDef('odd', 'odd-ppvictor', 'o', 'Victor of the First Games', 'x', 1, () => 0, { fm: 'bool', sec: 'riddle' });
  const ACH_TIER = { b: { n: 'Bronze' }, s: { n: 'Silver' }, g: { n: 'Gold' }, p: { n: 'Platinum' }, x: { n: 'Prismatic' }, o: { n: 'Obsidian' } };
  const ctx = { ACH, ACH_BY_ID, ACH_CATS, ACH_CAT, ACH_TIER, NORM_HOOKS, achDef, achYes: v => v ? 1 : 0, OBS: false, S: { nation, ownIn: true }, window: {}, CSS: { escape: s => s },
    clone: o => JSON.parse(JSON.stringify(o)), commit: n => { commits.push(n); ctx.S.nation = n; }, myId: () => 'me', achOn: () => true,
    achCtx: (n, id, now, me) => ({ n: n || {}, id, now, me, m: {} }), achVal: (a, x) => ({ v: +a.f(x) || 0, g: a.g }), achMet: r => r.v >= r.g,
    achMedal: t => `<span class="ach-medal at-${t}"></span>`, uxOpen: (...a) => { ctx.opened = a; } };
  vm.createContext(ctx);
  vm.runInContext(JS + ';this.X={ppoSync,ppoRows,ppoGo,ppoCat,PPO_K,PPO_FEAT,PPO_N};', ctx);
  return { ctx, ACH, ACH_BY_ID, ACH_CATS, NORM_HOOKS, commits, X: ctx.X };
}
const plain = o => JSON.parse(JSON.stringify(o));

test('the game: a Par Pari category before Odd and secret, every group, wins, losses, draws and the rare ones', () => {
  assert.match(JS, /^\/\*@eager: /, 'the register and the first save must know them');
  const G = game(), pp = G.ACH.filter(a => a.c === 'pp');
  assert.deepEqual(G.ACH_CATS.map(c => c[0]), ['found', 'cert', 'pp', 'odd']);
  assert.equal(G.ctx.ACH_CAT.pp, 'Par Pari');
  assert.equal(pp.length, 45, '43 new and the two made before');
  assert.equal(G.ACH_BY_ID['odd-pppolymath'].c, 'pp'); assert.equal(G.ACH_BY_ID['odd-ppvictor'].c, 'pp');
  /* the same numbers as the rules */
  assert.deepEqual(plain(G.X.PPO_K), [...PP_HONOURS]);
  assert.deepEqual(plain(G.X.PPO_FEAT), { ...PP_FEAT });
  assert.deepEqual(plain(G.X.PPO_N), { UPSET: PP.UPSET, GIANT: PP.GIANT, TICKETS: PP.TICKETS, GOLD: PP.MASTER[PP.MASTER.length - 1], THEMES: PP_STD.length, TOP: P.PP_TOP - 1 });
  /* one for every group, Paper to Porphyry, the tiers rising */
  const ranks = ['paper', 'parchment', 'vellum', 'bronze', 'marble', 'gold', 'porphyry'].map(k => G.ACH_BY_ID['pp-' + k]);
  assert.ok(ranks.every(Boolean)); assert.ok(P.PP_GROUPS.every(k => G.ACH_BY_ID['pp-' + k]), 'and Lapis, which came later');
  /* the figure g counts the groups without Lapis, as the saves have held it since before it came */
  assert.deepEqual([0, 4, 5, 6, 7].map(top => P.ppHonours({ top }).g), [0, 4, 4, 5, 6]); assert.equal(P.ppHonoursClean({ g: 9 }).g, 6);
  for (const [top, id] of [[4, 'marble'], [5, 'marble'], [6, 'gold'], [7, 'porphyry']]) assert.equal(ranks.filter(a => a.f({ n: { ppo: { w: 1, g: P.ppHonours({ top }).g } } }) >= a.g).at(-1).id, 'pp-' + id);
  assert.deepEqual(ranks.map(a => a.t), ['b', 'b', 's', 's', 'g', 'p', 'x']);
  /* so Lapis has a bit of its own beside the feats: set from the highest group reached, Gold and Porphyry with it */
  const lap = G.ACH_BY_ID['pp-lapis']; assert.equal(lap.n, 'Set in Lapis'); assert.equal(lap.t, 'g');
  for (const [top, on] of [[0, 0], [4, 0], [5, 1], [6, 1], [7, 1]]) { const o = P.ppHonours({ top }); assert.equal((o.f & P.PP_HO_LAPIS) / P.PP_HO_LAPIS, on, 'group ' + top); assert.equal(lap.f({ n: { ppo: { w: 1, ...o } } }), on, 'group ' + top); }
  for (const k of ['win', 'loss', 'draw', 'hold', 'run', 'reg']) assert.ok(pp.some(a => a.id.startsWith('pp-' + k)), k);
  /* the very hard ones */
  assert.deepEqual(pp.filter(a => a.t === 'o').map(a => a.id).sort(), ['odd-ppvictor', 'pp-master12', 'pp-run50']);
  /* the game's rule (test/rank-borders-e2e.mjs): every Obsidian is secret until earned, with its hint */
  assert.ok(pp.filter(a => a.t === 'o').every(a => typeof a.sec === 'string' && a.sec.length > 0));
  for (const id of ['pp-draw1', 'pp-draw3', 'pp-giant', 'pp-back', 'pp-day', 'pp-reg20', 'pp-win1000', 'pp-run30']) assert.ok(['g', 'p', 'x', 'o'].includes(G.ACH_BY_ID[id].t), id);
  /* names: one each, and none the game already has */
  const names = pp.map(a => a.n);
  assert.equal(new Set(names).size, names.length);
  const src = gameSource();
  for (const a of pp.filter(a => a.id.startsWith('pp-'))) {
    assert.equal(src.split(`'${a.n}'`).length - 1, 1, 'a name of its own: ' + a.n);
    assert.match(a.d, /[.!]$/, a.id); assert.match(a.n, /^[A-Z]/, a.id);
  }
});

test('the game: each reads the nation’s own figures', () => {
  const G = game(), A = G.ACH_BY_ID;
  const met = (id, ppo) => { const a = A[id], v = +a.f({ n: { ppo }, m: {} }); return v >= a.g; };
  assert.ok(!met('pp-paper', {})); assert.ok(met('pp-paper', { l: 1 }), 'a first match lost is a first match');
  assert.ok(!met('pp-parchment', { g: 0, w: 5 })); assert.ok(met('pp-parchment', { g: 1 }));
  assert.ok(met('pp-marble', { g: 4 })); assert.ok(!met('pp-gold', { g: 4 })); assert.ok(met('pp-porphyry', { g: 6 }));
  assert.ok(met('pp-win1', { w: 1 })); assert.ok(!met('pp-win10', { w: 9 })); assert.ok(met('pp-win1000', { w: 1000 }));
  assert.ok(met('pp-loss1', { l: 1 })); assert.ok(met('pp-loss250', { l: 250 }));
  assert.ok(met('pp-draw1', { d: 1 })); assert.ok(!met('pp-draw3', { d: 2 }));
  assert.ok(met('pp-hold1', { h: 1 })); assert.ok(!met('pp-hold1', { w: 9 }), 'attacks won are no defence held');
  assert.ok(met('pp-run5', { r: 5 })); assert.ok(!met('pp-run50', { r: 49 }));
  assert.ok(met('pp-reg12', { b: 12 })); assert.ok(met('pp-master12', { m: 12 })); assert.ok(!met('pp-master12', { m: 11 }));
  for (const [k, b] of Object.entries(PP_FEAT)) {
    if (k === 'bull') continue;   /* the middle way's: test/par-pari-middle.test.mjs */
    const id = { sd: 'pp-sudden', sweep: 'pp-sweep', upset: 'pp-upset', giant: 'pp-giant', back: 'pp-back', day: 'pp-day' }[k];
    assert.ok(met(id, { f: b }), id); assert.ok(!met(id, { f: PP_FEAT_ALL & ~b }), id + ' alone');
  }
  assert.equal(A['pp-sweep'].fm, 'bool'); assert.equal(A['pp-win10'].fm, undefined, 'a count shows how far along');
  /* the nation as it is read: the nine numbers kept, nothing else */
  const n = {}; G.NORM_HOOKS[0](n, { ppo: { w: 5, x: 1, f: 99 + P.PP_HO_ALL + 1, g: 12 } }); assert.deepEqual(plain(n), { ppo: { w: 5, g: 6, f: 99 } });
  const e = { ppo: { w: 1 } }; G.NORM_HOOKS[0](e, {}); assert.deepEqual(e, {});
});

test('the page tells the game the figures: only something higher is saved, never lower; the record page’s rows', () => {
  const G = game({ name: 'A', ppo: { w: 5, f: 1 } });
  G.X.ppoSync({ w: 5, f: 1 }); assert.equal(G.commits.length, 0, 'nothing new: nothing saved');
  G.X.ppoSync({ w: 3, l: 2, f: 2 });
  assert.equal(G.commits.length, 1); assert.deepEqual(plain(G.ctx.S.nation.ppo), { w: 5, l: 2, f: 3 }, 'the higher of each, the feats together');
  G.X.ppoSync(null); G.X.ppoSync({ w: 'x' }); assert.equal(G.commits.length, 1);
  G.ctx.OBS = true; G.X.ppoSync({ w: 99 }); assert.equal(G.commits.length, 1, 'never while visiting');
  G.ctx.OBS = false; G.ctx.S.ownIn = false; G.X.ppoSync({ w: 99 }); assert.equal(G.commits.length, 1, 'nor before the nation’s own save is read'); G.ctx.S.ownIn = true;
  G.ctx.OBS = false; G.ctx.S.nation = { name: 'N', npc: true }; G.X.ppoSync({ w: 99 }); assert.equal(G.commits.length, 1);
  /* the rows: earned, how far along, a secret one hidden until earned */
  const R = game({ name: 'A', ppo: { w: 12 }, ach: { 'pp-win1': 1 } }), rows = R.X.ppoRows();
  assert.equal(rows.length, 45);
  const by = id => rows.find(r => r.id === id);
  assert.equal(by('pp-win1').on, true); assert.equal(by('pp-win10').due, true, 'met, recorded at the next commit');
  assert.deepEqual([by('pp-win50').v, by('pp-win50').g, by('pp-win50').bool], [12, 50, false]);
  assert.equal(by('odd-ppvictor').n, 'A secret achievement'); assert.equal(by('odd-ppvictor').sec, true);
  assert.match(by('pp-giant').medal, /at-p/);
  R.X.ppoGo('pp-giant'); assert.equal(R.ctx.opened[0], 'achievements'); assert.equal(R.ctx.opened[2], '#ach-pp-giant');
  R.ctx.opened[1](); assert.equal(R.ctx.S.achCat, 'pp');
  R.X.ppoGo(''); assert.equal(R.ctx.opened[2], '#ach-list');
});

test('the page: the figures on every read, a block on the record page, the register a click away; the category’s icon', () => {
  const lend = read('game/parts/js/2026-12-20-par-pari.js');
  assert.match(lend, /honours:h=>ppoSync\(h\),achs:\(\)=>ppoRows\(\),achGo:id=>ppoGo\(id\),/);
  const page = read('game/lazy/parpari.js');
  assert.match(page, /if \(r\.me && r\.me\.ho && typeof G\.honours === 'function'\) G\.honours\(r\.me\.ho\);/);
  assert.match(page, /if \(k === 'ach'\) \{ if \(typeof G\.achGo === 'function'\) G\.achGo\(el\.dataset\.id \|\| ''\); return; \}/);
  assert.equal(page.split('${recAch()}').length - 1, 2, 'on the record page, played or not');
  const css = read('game/parts/css/2026-12-25-par-pari-achievements.css');
  assert.match(css, /^\.ai-pp\{--ai:url\("data:image\/svg\+xml,/m);
  for (const c of ['pra-l', 'pra-b', 'pra-bar', 'pra-all']) assert.ok(css.includes('.' + c), c);
  const doc = read('docs/par-pari.md');
  assert.match(doc, /^## Achievements$/m);
  for (const a of game().ACH.filter(a => a.c === 'pp')) assert.ok(doc.includes(a.n), 'the spec lists ' + a.n);
});
