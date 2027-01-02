// What each achievement and rank pays, said clearly (game/edictum.html, 5 December 2026): one kind of reward chip
// (prestige, land credits, iron, goods, a card border, a design) on every card, the Next up strip, the next rank and
// the ranks list; the rank an achievement would bring; the ranks list opening around the rank held; a box saying how
// honours pay; the land box naming the honours nearest to a land credit; filters by reward; the toast's next step.
// The helpers are cut from the game's source and run here against a small ladder.
// Run with: npm run test:fx
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gameSource } from '../game/source.mjs';

const src = gameSource();
const cut = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); assert.ok(i >= 0 && j > i, `source has ${a} … ${b}`); return src.slice(i, j); };
const vars = s => s.replace(/^const /gm, 'var ').replace(/^let /gm, 'var ');
/* an achievement's land credits: its own lc, or its tier's (the World Cities, 11 December 2026), the game's line */
const achLcSrc = (() => { const i = src.indexOf('const achLc=a=>'); assert.ok(i >= 0, 'achLc'); return src.slice(i, src.indexOf(';', src.indexOf('||0', i)) + 1); })();

/* a ladder of six ranks, a border for each, and a design at 1,000 prestige (as the Aurora pattern really is) */
const ACH_RANKS = [[0, 'Unregistered', ''], [50, 'Clerk', ''], [100, 'Envoy', ''], [500, 'Consul', ''], [1000, 'Elder', ''], [1500, 'Sage', '']];
const ID_BD = [['b-plain', 'Plain rule'], ['b-double', 'Double rule'], ['b-ink', 'Ink brackets'], ['b-pewter', 'Pewter'], ['b-iron', 'Riveted iron'], ['b-bronze', 'Bronze']];
const UNLOCKS = { 'a-gold': { k: 'accent', n: 'Gold' }, 'f-stars': { k: 'frame', n: 'Ring of stars' }, 'p-aurora': { k: 'pattern', n: 'Aurora (animated)' }, 'x-ofc': { k: 'title', n: 'x' } };
for (const [id, n] of ID_BD) UNLOCKS[id] = { k: 'border', n };
const words = { 'a-gold': 'the Gold accent colour', 'f-stars': 'the Ring of stars flag frame', 'p-aurora': 'the Aurora (animated) banner pattern' };
const rankOf = p => { let i = 0; for (let k = 0; k < ACH_RANKS.length; k++) if (p >= ACH_RANKS[k][0]) i = k; const nx = ACH_RANKS[i + 1]; return { i, at: ACH_RANKS[i][0], name: ACH_RANKS[i][1], next: nx ? { at: nx[0], name: nx[1] } : null }; };
const ctx = vm.createContext({
  ACH_TIER: { b: { n: 'Bronze', p: 10 }, s: { n: 'Silver', p: 25 }, g: { n: 'Gold', p: 50 }, p: { n: 'Platinum', p: 100 }, x: { n: 'Prismatic', p: 200 }, o: { n: 'Obsidian', p: 500 } },
  ACH_TIER_LC: { p: 10, x: 15, o: 20 }, ACH_RANK_CREDITS: 10, RANK_GIFT: { iron: 15, goods: 15 }, ACH_RANKS, ID_BD, UNLOCKS,
  ACH_PRESTIGE: { 'a-gold': 500, 'f-stars': 1000, ...Object.fromEntries(ID_BD.slice(1).map(([id], i) => [id, ACH_RANKS[i + 1][0]])) },
  STK_ICON: { iron: '<svg>i</svg>', goods: '<svg>g</svg>' },
  fmt0: v => Math.round(v).toLocaleString('en-GB'), esc: s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'),
  achUnlockWords: u => words[u] || (UNLOCKS[u] && UNLOCKS[u].k === 'border' ? `the ${UNLOCKS[u].n} card border` : ''),
  achMedal: t => `<span class="ach-medal at-${t}"></span>`, achQ: s => '‘' + s + '’', myId: () => 'me',
  achRankOf: (n, p) => rankOf(p), achPct: (a, r) => Math.min(100, r.v / r.g * 100), achState: null
});
vm.runInContext(achLcSrc.replace(/^const /, 'var '), ctx);
vm.runInContext(vars(cut('/* ───────── what an honour pays: one set of reward chips', 'function achCard(q,ctx){')), ctx);
const C = ctx;
/* arrays made in the sandbox are of another realm: compare them as plain data */
const J = v => JSON.parse(JSON.stringify(v));
const chips = h => [...h.matchAll(/<li class="hr-c hr-([a-z]+)">.*?<span>(.*?)<\/span><\/li>/g)].map(m => [m[1], m[2]]);

test('an achievement pays its prestige, and land credits from Platinum up', () => {
  assert.deepEqual(J(C.hrAchGives({ t: 'b' })), [['pr', '10 prestige']]);
  assert.deepEqual(J(C.hrAchGives({ t: 'g' })), [['pr', '50 prestige']]);
  assert.deepEqual(J(C.hrAchGives({ t: 'p' })), [['pr', '100 prestige'], ['land', '10 land credits']]);
  assert.deepEqual(J(C.hrAchGives({ t: 'o' })), [['pr', '500 prestige'], ['land', '20 land credits']]);
  assert.equal(C.hrLand(1), '1 land credit');
});

test('a rank pays land credits, iron, goods, its border and the designs on the way to it', () => {
  assert.deepEqual(J(C.hrRankGives(1)), [['land', '10 land credits'], ['iron', '15 iron'], ['goods', '15 goods'], ['bd', 'Double rule card border']]);
  assert.deepEqual(J(C.hrRankGives(3).slice(3)), [['bd', 'Pewter card border'], ['des', 'Gold accent colour']], 'a design at exactly its prestige');
  assert.deepEqual(J(C.hrRankGives(4).slice(3).map(c => c[1])), ['Riveted iron card border', 'Ring of stars flag frame', 'Aurora (animated) banner pattern'], 'an extra design (the Aurora pattern) is named too');
  assert.deepEqual(J(C.hrRankGives(0)), [], 'the first rank pays nothing');
  assert.deepEqual(J(C.hrRankGives(9)), [], 'nor a rank the ladder does not have');
  const two = C.hrRankGives(3, 2);
  assert.deepEqual(J(two.slice(0, 3)), [['land', '20 land credits'], ['iron', '30 iron'], ['goods', '30 goods']], 'two ranks at once pay twice');
  assert.deepEqual(J(two.slice(3).map(c => c[0])), ['bd', 'bd', 'des'], 'with both borders');
  assert.equal(C.hrRankWords(), '10 land credits, 15 iron, 15 goods and a new card border');
  /* the line a card carries when it would bring a rank */
  assert.equal(C.hrRankLine(1), '10 land credits, 15 iron, 15 goods and a new card border');
  assert.equal(C.hrRankLine(4), '10 land credits, 15 iron, 15 goods, a new card border and 2 designs');
  assert.equal(C.hrRankLine(3, 2), '20 land credits, 30 iron, 30 goods, 2 new card borders and a design');
});

test('chips: escaped, empty ones dropped, nothing at all draws nothing', () => {
  const h = C.hrChips([['land', '10 land credits'], null, ['des', 'A <b>bold</b> title']], 'hr-sm', 'Gives');
  assert.match(h, /^<ul class="hr-chips hr-sm" aria-label="Gives">/);
  assert.deepEqual(chips(h), [['land', '10 land credits'], ['des', 'A &lt;b&gt;bold&lt;/b&gt; title']]);
  assert.equal(C.hrChips([]), '');
  assert.match(C.hrChips([['iron', '15 iron']]), /class="hr-i hr-ri stk-iron"/, 'iron and goods keep their own icons');
});

test('the rank an achievement would bring: only for the reader, only when it reaches the next rank', () => {
  const me = p => ({ me: true, n: {}, pts: p, rk: rankOf(p) });
  assert.equal(C.hrRankUp(me(40), 5), null, 'short of the next rank');
  const up = C.hrRankUp(me(40), 10);
  assert.equal(up.r.name, 'Clerk'); assert.equal(up.k, 1);
  const big = C.hrRankUp(me(40), 500);
  assert.equal(big.r.name, 'Consul'); assert.equal(big.k, 3, 'three ranks at once');
  assert.equal(C.hrRankUp({ ...me(40), me: false }, 500), null, 'never on another nation’s register');
  assert.equal(C.hrRankUp(me(1600), 500), null, 'nothing above the top rank');
  assert.equal(C.hrRankUp(null, 10), null);
});

test('how honours pay: every tier with its prestige and land credits, then what every rank pays', () => {
  const h = C.hrHow();
  const rows = [...h.matchAll(/<tr class="at-([a-z])"><th scope="row">.*?<\/span>(\w+)<\/th><td class="num">([\d,]+)<\/td><td class="num">(.*?)<\/td><\/tr>/g)].map(m => [m[1], m[2], m[3], m[4].startsWith('+') ? m[4] : '-']);
  assert.deepEqual(rows, [['b', 'Bronze', '10', '-'], ['s', 'Silver', '25', '-'], ['g', 'Gold', '50', '-'], ['p', 'Platinum', '100', '+10'], ['x', 'Prismatic', '200', '+15'], ['o', 'Obsidian', '500', '+20']]);
  assert.match(h, /6 ranks, from Unregistered to Sage\./);
  assert.deepEqual(chips(h).map(c => c[1]), ['10 land credits', '15 iron', '15 goods', 'A new card border']);
  assert.match(h, /prestige adds no strength to your economy or your armies/);
});

test('the land box names the honours nearest to a land credit', () => {
  const q = (id, t, v, g, o) => ({ a: { id, t, n: id.toUpperCase(), ...(o || {}) }, r: { v, g }, on: false, due: false });
  const rows = [q('b1', 'b', 9, 10), q('p1', 'p', 3, 10), q('p2', 'p', 8, 10), q('x1', 'x', 9, 10, { sec: 'hint' }), { ...q('o1', 'o', 10, 10), on: true }];
  C.achState = () => ({ rows, pts: 40, rank: rankOf(40) });
  const h = C.hrLandSoon({ name: 'Testia' });
  assert.match(h, /Honours pay land credits too: <b>10<\/b> prestige to the rank of <a href="#achievements">Clerk<\/a> \(10 land credits\), or the Platinum achievement <a href="#achievements\/p2">‘P2’<\/a> \(10 land credits, 80% done\)\./,
    'the next rank, then the Platinum nearest done; never Bronze, a secret one or one already earned');
  rows[2].due = true;
  assert.match(C.hrLandSoon({ name: 'Testia' }), /‘P2’<\/a> \(10 land credits, done, recorded at your next decision\)/);
  C.achState = () => ({ rows: [], pts: 1600, rank: rankOf(1600) });
  assert.equal(C.hrLandSoon({ name: 'Testia' }), '', 'top rank and nothing under way: nothing to say');
  assert.equal(C.hrLandSoon({ name: 'Bot', npc: true }), '');
  C.achState = () => { throw new Error('x'); };
  assert.equal(C.hrLandSoon({ name: 'Testia' }), '', 'a failure says nothing rather than breaking the map');
});

test('the ranks list opens around the rank held', () => {
  vm.runInContext(vars(cut('const HR_BELOW=', '/* "Show all"')), ctx);
  const far = i => C.hrFar(i, 10);
  assert.deepEqual([7, 8, 9, 10, 11, 15, 16].map(far), [true, false, false, false, false, false, true], 'two below, five above');
  assert.equal(C.hrFar(0, 0), false); assert.equal(C.hrFar(6, 0), true);
});

test('the toast names the next rank and what it brings', () => {
  const hook = cut('/* ───────── earning: in commit() ───────── */', '/* An achievement this build does not know');
  const H = vm.createContext({
    COMMIT_HOOKS: [], ACH_TIER: C.ACH_TIER, ACH_TIER_LC: C.ACH_TIER_LC, ACH_PRESTIGE: {}, ID_BD, ACH_RANK_CREDITS: 10, RANK_GIFT: { iron: 15, goods: 15 },
    achPoints: n => n.pts, achEvalNew: n => n.got, myId: () => 'me', achRankOf: (n, p) => rankOf(p), rewardRefs: () => [], achQ: s => '‘' + s + '’',
    achTierWord: t => C.ACH_TIER[t].n.toLowerCase(), list: a => a.join(' and '), achUnlockWords: () => '', achUs: a => (a.u ? [a.u] : []).concat(Array.isArray(a.us) ? a.us : []), fmt0: C.fmt0, hrLand: C.hrLand, hrRankWords: C.hrRankWords,
    stockNow: () => ({}), stockLimit: (n, r, v) => v, num0: v => +v || 0, roundStock: s => s
  });
  vm.runInContext(achLcSrc.replace(/^const /, 'var '), H);
  vm.runInContext(hook, H);
  const run = (pts, got) => H.COMMIT_HOOKS[0]({ name: 'T', ach: { old: 1 }, pts, got }, { name: 'T' }, 5)[0].m;
  assert.match(run(20, [{ id: 'b', t: 'b', n: 'Small' }]), /\(bronze, 10 prestige\)\. 20 more prestige to Clerk, which brings 10 land credits, 15 iron, 15 goods and a new card border\.$/);
  assert.match(run(40, [{ id: 's', t: 's', n: 'Mid' }]), /Your rank is now Clerk, worth 10 land credits, 15 iron and 15 goods\. Next: Envoy, 35 prestige away\.$/);
  assert.doesNotMatch(run(1500, [{ id: 'g', t: 'g', n: 'Top' }]), /more prestige to|Next:/, 'nothing after the top rank');
});

test('the page draws it all: cards, strips, next rank, ranks list, filters, map', () => {
  const card = cut('function achCard(q,ctx){', 'function achMiniCard(');
  assert.match(card, /hrChips\(hrAchGives\(a\),'hr-sm'\)/, 'every card says what it gives');
  assert.match(card, /<span class="ach-tier">\$\{achMedal\(a\.t\)\}\$\{ACH_TIER\[a\.t\]\.n\}<\/span>/, 'the tier label is the tier alone; the chips carry the numbers');
  assert.match(card, /hrRankUp\(ctx,ACH_TIER\[a\.t\]\.p\)/, 'and the rank it would bring');
  assert.match(card, /<\/div><\/article>`;\n\}\n$/, 'the card still ends as the office wrapper expects');
  assert.match(cut('function achMiniCard(', 'let achLadderRows'), /hrChips\(hrAchGives\(a\)\.concat\(up\?\[\['up',`Takes you to \$\{up\.r\.name\}`\]\]:\[\]\)/);
  const page = cut('VIEWS_EXT.achievements=now=>{', '/* a short summary for the Nation page');
  assert.match(page, /\['land','Pays land credits'\],\['design','Unlocks a design'\]/, 'two filters by reward');
  assert.match(page, /'all','earned','prog','locked','land','design'\]\.includes\(S\.achF\)/);
  assert.match(page, /\$\{x\.me\?hrHow\(\):/, 'the box under the header, on your own register');
  assert.match(page, /brings<\/p>\$\{hrChips\(hrRankGives\(ni\),'hr-sm'\)\}/, 'the next rank with everything it pays');
  assert.match(page, /achLadder\(st\.pts,rk\.i,!!x\.me\)/);
  assert.match(cut('function achLadder(', 'const hrAllLabel'), /hrChips\(hrRankGives\(i\),'hr-sm'/, 'each rank in the list');
  assert.ok(!page.includes('Every rank pays ${ACH_RANK_CREDITS} land credits, and every Platinum'), 'the long sentence is gone from the header');
  assert.match(cut('function landBox(n){', 'function landNotice('), /\+hrLandSoon\(n\)/, 'the land box');
  assert.match(cut('function bdzHide(){', 'document.addEventListener'), /hrLadderAll\(b\.closest\('\.ach-ladder'\),true\)/, 'a border shown from a hidden row opens the list');
});

test('French for the new words', () => {
  const fr = cut('/*FR_MORE*/const FR_MORE=', '/*FR_MORE_END*/');
  for (const k of ['"How honours pay":', '"Pays land credits":', '"Unlocks a design":', '"Gives":', '"Earning this takes you to":', '["{n} land credits",', '["Show all {n} ranks",', '["{n} prestige",'])
    assert.ok(fr.includes(k), k);
});
