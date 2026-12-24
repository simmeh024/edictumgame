// Par Pari's figures' cards (docs/par-pari.md › The figures; the owner, 21 December 2026): six numbers the game works out
// from a nation's stats, laws and budget, and its Currency Prestige, as cards beside the twenty stats. Checked here: the
// figures are the game's own (its source and the currency job's copy), each card's range and kind, the six themes that
// took one in (v 2), sudden death and the tutor over the whole deck, the page's numbers and units, the server's wiring
// (prestige from fx, a union's issuer, defences of an older theme set aside), and the boards' indexes.
//   node --test test/par-pari-figures.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import * as E from '../jobs/fx/engine.mjs';
import { gameSource } from '../game/source.mjs';
import { PP, PP_STATS, PP_FIGS, PP_DECK, PP_MAX, PP_UNIT, PP_G, PP_MOST, PP_LEAST, PP_STAT_NAME, PP_THEMES, PP_THEME, ppFigs, ppNums, ppVal, ppMax, ppCard, ppStrength, ppAuto,
  ppResolve, ppRng, ppStats, ppTutor, ppThemeCards, ppThemeCard } from '../functions/parpari-core.js';

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const GAME = gameSource();
function gameFn(name) {
  const a = GAME.indexOf('function ' + name + '(');
  assert.ok(a >= 0, 'the game has function ' + name);
  let i = GAME.indexOf('{', a), depth = 0;
  for (; i < GAME.length; i++) { const c = GAME[i]; if (c === '{') depth++; else if (c === '}' && --depth === 0) break; }
  return GAME.slice(a, i + 1);
}
/* the game's own formulas, evaluated on their own (as test/fx.test.mjs does), with its txDebt */
function gameSandbox() {
  const budget = GAME.slice(GAME.indexOf('const BUDGET = ['), GAME.indexOf('];', GAME.indexOf('const BUDGET = [')) + 2);
  const code = ['const clamp = (v,a,b) => Math.max(a,Math.min(b,v)); const DAY = 864e5;', budget,
    ...['govApproval', 'inflOf', 'debtOf', 'unempOf', 'lawOf', 'bpOf', 'npcBudget', 'txDebt'].map(gameFn),
    'this.G={govApproval,inflOf,debtOf,unempOf,lawOf,bpOf,npcBudget,txDebt};'].join('\n');
  const ctx = vm.createContext({}); vm.runInContext(code, ctx); return ctx.G;
}
const randomNation = (rnd, i) => {
  const s = Object.fromEntries(PP_STATS.map(k => [k, Math.round(rnd() * 1000) / 10]));
  const policies = {};
  for (const k of ['oilFund', 'priceCaps', 'cashless', 'minimumWage']) if (rnd() < .4) policies[k] = true;
  const budget = Object.fromEntries(E.BUDGET_KEYS.map(k => [k, Math.round(rnd() * 30)]));
  return { s, policies, budget, ...(i % 3 === 0 ? { txb: [Math.round(rnd() * 20 * 10) / 10, Date.now() - Math.floor(rnd() * 10) * 864e5] } : {}) };
};

test('the figures are the game’s own: Approval, Debt (with the tax raises’ debt), Inflation, Unemployment and Rule of Law', () => {
  const G = gameSandbox(), rnd = ppRng(2112);
  for (let i = 0; i < 400; i++) {
    const n = randomNation(rnd, i), now = Date.now(), N = ppNums(n, null, now);
    const near = (a, b, what) => assert.ok(Math.abs(a - b) < 1e-6, `${what}: ${a} against the game's ${b}`);
    near(N.appr, G.govApproval(n.s), 'approval');
    near(N.debt, G.debtOf(n, n.s, n.policies), 'debt');
    near(N.infl, G.inflOf(n.s, n.policies), 'inflation');
    near(N.unemp, G.unempOf(n.s, n.policies), 'unemployment');
    near(N.law, G.lawOf(n.s), 'rule of law');
    /* and the currency job's copy, which has no tax raises */
    const F = ppFigs(n.s, { p: n.policies, budget: n.budget });
    near(F.debt, E.debtOf(n, n.s, n.policies), 'the job’s debt');
    near(F.appr, E.govApproval(n.s), 'the job’s approval');
    for (const k of PP_STATS) assert.equal(N[k], n.s[k], 'the stats as they are');
  }
  /* a computer nation: the game's budget for it */
  const s = randomNation(ppRng(5), 1).s;
  assert.ok(Math.abs(ppNums({ s, npc: 1 }).debt - G.debtOf({ budget: G.npcBudget(s) }, s, {})) < 1e-6, 'a computer nation’s budget');
  assert.ok(Math.abs(ppFigs(s).debt - E.debtOf({ budget: E.npcBudget(s) }, s, {})) < 1e-6, 'given no budget, a computer nation’s');
});

test('Currency Prestige is the Bureau’s rating, 50 until a currency is rated; each figure keeps to its range', () => {
  const n = randomNation(ppRng(9), 1);
  assert.equal(ppNums(n, 73.4).prest, 73.4);
  assert.equal(ppNums(n, null).prest, 50, 'not rated yet');
  assert.equal(ppNums(n, 140).prest, 100);
  assert.deepEqual({ ...PP_MAX }, { debt: 240, infl: 25, unemp: 30 });
  for (const k of PP_DECK) assert.equal(ppMax(k), PP_MAX[k] || 100);
  assert.equal(ppVal({ debt: 300 }, 'debt'), 240, 'debt runs to 240% of the economy');
  assert.equal(ppVal({ infl: 3.456 }, 'infl'), 3.5, 'one decimal');
  /* a stats object without the figures: worked out from the stats alone */
  const s = { econ: 55, corrupt: 0 };
  assert.equal(ppVal(s, 'infl'), Math.round(ppFigs(s).infl * 10) / 10);
  assert.equal(ppVal({}, 'civil'), 50, 'a stat it has not: 50, as ever');
  assert.equal(Object.keys(ppStats(ppNums(n, 60))).join(), PP_DECK.join(), 'the ladder record keeps the whole deck');
});

test('six figures, twelve faces: names, kinds, and the strength of a face as a share of its range', () => {
  assert.deepEqual([...PP_FIGS], ['appr', 'debt', 'infl', 'unemp', 'law', 'prest']);
  assert.deepEqual([...PP_DECK], [...PP_STATS, ...PP_FIGS]);
  const kinds = { 'appr+': 'good', 'appr-': 'bad', 'debt+': 'bad', 'debt-': 'good', 'infl+': 'bad', 'infl-': 'good', 'unemp+': 'bad', 'unemp-': 'good', 'law+': 'good', 'law-': 'bad', 'prest+': 'good', 'prest-': 'bad' };
  for (const [id, k] of Object.entries(kinds)) {
    const c = ppCard(id);
    assert.ok(c, id); assert.equal(c.kind, k, id);
    assert.equal(c.t, id.endsWith('+') ? PP_MOST[c.s] : PP_LEAST[c.s]);
    assert.ok(PP_STAT_NAME[c.s]);
  }
  const titles = PP_DECK.flatMap(s => [PP_MOST[s], PP_LEAST[s]]);
  assert.equal(new Set(titles).size, titles.length, 'no two faces share a title');
  assert.deepEqual(Object.keys(PP_UNIT).sort(), ['appr', 'debt', 'infl', 'unemp']);
  assert.equal(PP_G.prest, 1); assert.equal(PP_G.debt, -1);
  /* a figure's strength is its share of the range: 5% inflation is far from the highest */
  assert.equal(ppStrength('infl+', { infl: 5 }), 20);
  assert.equal(ppStrength('infl-', { infl: 5 }), 80);
  assert.equal(ppStrength('wealth+', { wealth: 70 }), 70, 'the stats as before');
});

test('each figure took the place of one card in one theme; those themes are at version 2, the rest at 1', () => {
  const swapped = { treasury: 'prest+', market: 'infl+', forum: 'appr+', law: 'law+', games: 'debt+', plague: 'unemp+' };
  for (const T of PP_THEMES) {
    const figs = T.c.filter(id => PP_FIGS.includes(ppCard(id).s));
    if (swapped[T.k]) { assert.deepEqual(figs, [swapped[T.k]], T.k); assert.equal(T.v, 2, T.k); } else { assert.deepEqual(figs, [], T.k); assert.equal(T.v, 1, T.k); }
  }
  assert.equal(ppThemeCard('treasury', 'prest+'), 'Soundest Coin');
  assert.equal(ppThemeCard('law', 'law+'), 'Fairest Courts');
  assert.equal(ppThemeCard('games', 'debt+'), 'Games on Credit');
  assert.equal(ppThemeCard('plague', 'unemp+'), 'Shuttered Workshops');
  assert.equal(ppThemeCard('market', 'infl+'), 'Dearest Prices');
  assert.equal(ppThemeCard('forum', 'appr+'), 'Most Popular Consuls');
  /* the Emperor's Court and Saturnalia (its other faces, in its week of December) are untouched */
  assert.deepEqual([...PP_THEME.court.c], ['wealth+', 'mil+', 'cons+', 'pol-', 'corrupt+']);
  assert.deepEqual([...PP_THEME.saturnalia.c], ['pol+', 'corrupt-', 'mil-', 'cons-', 'wealth-']);
});

test('a match on a figure: the full numbers decide it; sudden death draws from the whole deck', () => {
  const hand = ppThemeCards('treasury'), A = ppNums(randomNation(ppRng(1), 1), 90), B = ppNums(randomNation(ppRng(2), 2), 20);
  const i = hand.indexOf('prest+'), r = ppResolve({ hand, pa: [i, (i + 1) % 5].sort(), pb: [(i + 2) % 5, (i + 3) % 5].sort(), sa: A, sb: B, rnd: ppRng(3) });
  const c = r.c.find(x => x.c === 'prest+');
  assert.deepEqual([c.va, c.vb, c.w], [90, 20, 'a'], 'the stronger currency takes Soundest Coin');
  /* level on every card of the hand: sudden death, figures among the rest of the deck */
  const same = ppNums({ s: Object.fromEntries(PP_STATS.map(k => [k, 50])), budget: {} }, 50), seen = new Set();
  for (let k = 0; k < 300; k++) {
    const B2 = { ...same, ...Object.fromEntries(PP_DECK.filter(s => !hand.some(id => ppCard(id).s === s)).map(s => [s, ppMax(s) * ppRng(k)()])) };
    const rr = ppResolve({ hand, pa: [0, 1], pb: [2, 3], sa: same, sb: B2, rnd: ppRng(k + 99) });
    for (const x of rr.c) if (x.by === 'sd') seen.add(ppCard(x.c).s);
  }
  assert.ok(PP_FIGS.some(s => seen.has(s)), 'a figure can come up in sudden death: ' + [...seen].join());
});

test('the tutor: a figure’s lead is as much of its range, and every number stays within it', () => {
  const sa = ppNums(randomNation(ppRng(4), 1), 55);
  for (const k of [0, 1, 2]) for (const th of ['treasury', 'games', 'plague']) {
    const hand = ppThemeCards(th), L = ppTutor(k, hand, sa, 77 + k);
    for (const s of PP_DECK) assert.ok(L.sb[s] >= 0 && L.sb[s] <= ppMax(s), `${th} ${k} ${s}: ${L.sb[s]}`);
    if (k === 2) for (const s of ['infl', 'unemp']) assert.ok(Math.abs(L.sb[s] - ppVal(sa, s)) <= 12.05 * ppMax(s) / 100 + 1e-9, s + ' near the player, as much of its range');
  }
});

test('the page: the player’s figures as the server reads them, with their units; the places on a figure; a defence set aside', () => {
  const src = read('game/lazy/parpari.js');
  assert.match(src, /const st = PRP\.st, base = P\.ppNums \? P\.ppNums\(S\.nation, null, Date\.now\(\)\) : S\.nation\.s;\n    return st && st\.fig && typeof st\.fig === 'object' \? \{ \.\.\.base, \.\.\.st\.fig \} : base;/);
  assert.doesNotMatch(src, /ppVal\(S\.nation\.s|sa: S\.nation\.s|ppTutor\([^)]*S\.nation\.s/, 'never the bare stats where a figure may be played');
  assert.match(src, /<span class="prp-v num">\$\{numU\(P, c\.s, v\)\}<\/span>/, 'the hand: 6.4%');
  assert.match(src, /P\.ppVal\(fig \? P\.ppNums\(x\.n, prest \? prest\(x\.id\) : null, now\) : x\.n && x\.n\.s, c\.s\)/, 'the places in the region on a figure');
  assert.match(src, /The cards of this theme have changed: your defence plays its two strongest until you choose it again\./);
  for (const s of PP_FIGS) assert.ok(/ART_OF = \{[\s\S]*?\};/.exec(src)[0].includes(s + ': ['), 'a motif for ' + s);
  const game = read('game/parts/js/2026-12-20-par-pari.js');
  assert.match(game, /prest:id=>prpPrest\(id\)/, 'the game lends the prestige of a nation of the region (cuE)');
});

test('the server: prestige from fx (a union’s issuer), both sides’ full numbers, defences chosen for an older theme set aside, the figures in the page’s state', () => {
  const srv = read('functions/parpari.js');
  assert.match(srv, /const d = await db\.doc\('fx\/' \+ rg\)\.get\(\)/);
  assert.match(srv, /return Number\.isFinite\(at\) && \+u\.t >= at \? u\.a : '';/, 'the issuer once its cuo has taken the nation in');
  assert.match(srv, /const sa = await numsOf\(db, el\.n, who\.uid, rg, now\);\n    const r = ppResolve\(\{ hand, pa: p, pb, sa, sb: bs/);
  assert.match(srv, /bs = await numsOf\(db, n, foe, brg, now\);/);
  assert.match(srv, /bs = await numsOf\(db, \{ s: [^}]*npc\.s, npc: 1 \}, npc\.id, npc\.rg, now\);/);
  assert.match(srv, /if \(\(Math\.floor\(\+fz\[k\]\) \|\| 1\) < T\.v\) \{ if \(old\) old\.push\(k\); continue; \}/);
  assert.match(srv, /tx\.set\(ref, \{ f: f0, fz: fzOf\(f0\), t: now \}, \{ mergeFields: \['f', 'fz', 't'\] \}\)/);
  assert.match(srv, /fig: Object\.fromEntries\(PP_FIGS\.map\(x => \[x, ppVal\(nums, x\)\]\)\),/);
  assert.doesNotMatch(srv, /el\.n\.s/, 'the bare stats nowhere');
  const ix = JSON.parse(read('firestore.indexes.json'));
  for (const s of PP_FIGS) assert.ok(ix.indexes.some(i => i.collectionGroup === 'ppLadder' && i.fields.map(f => f.fieldPath + ':' + f.order).join() === `ss:ASCENDING,g:ASCENDING,v.${s}:DESCENDING`), 'an index for ' + s);
});
