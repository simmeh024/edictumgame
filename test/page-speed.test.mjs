// The slowest pages in a region of a hundred nations (measured 25 Dec 2026), and what must stay true for them to stay quick:
//  - Flock made every nation's posts again whenever anybody in the region saved; now a nation's are kept until something
//    they tell of changes (fkLinks), and nothing they tell of may be missing from it.
//  - Expeditions, visits and the provinces walked all 184,465 hexes for each nation; now one pass lists them all (ownCells).
//  - Customise drew its fourteen sections, 4.5 MB of pictures, to show one; now a closed one keeps only what its count needs.
//  - Certamen asked the server again at once after a failure, without end.
//  - The Shop made a new number formatter for every price.
// The game's own code runs here, cut from the source.
//   node --test test/page-speed.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { gameSource } from '../game/source.mjs';

const src = gameSource();
const cut = (from, to) => { const a = src.indexOf(from), b = src.indexOf(to, a + from.length); assert.ok(a >= 0 && b > a, 'found ' + from); return src.slice(a, b); };
const plain = v => JSON.parse(JSON.stringify(v));

/* ── the hexes of a nation ── */
const OWN = cut('const OWN_CELLS=new WeakMap();', '/* the hexes held for a trip');
test('ownCells: every nation from one pass over the map, in the map’s order, kept with that map only', () => {
  let reads = 0;
  const ctx = vm.createContext({ MAP: { N: 12 }, WeakMap }); vm.runInContext(OWN + '\nglobalThis.f=ownCells;', ctx);
  const land = [0, 1, 1, -1, 0, 2, -1, 1, 0, -1, 2, 1], T = { owner: new Proxy(land, { get: (o, k) => { if (/^\d+$/.test(String(k))) reads++; return o[k]; } }) };
  for (const i of [0, 1, 2]) assert.deepEqual(plain(ctx.f(T, i)), land.flatMap((o, c) => o === i ? [c] : []));
  assert.equal(reads, 12, 'the map is walked once for all of them');
  assert.deepEqual(plain(ctx.f(T, 7)), [], 'a nation without land'); assert.deepEqual(plain(ctx.f(T, undefined)), [], 'no nation');
  assert.deepEqual(plain(ctx.f({ owner: land.map(() => 1) }, 0)), [], 'another land map has its own lists');
});
test('the pages that ask for one nation’s hexes do not walk the whole map for it', () => {
  for (const [what, a, b] of [['expDist', 'function expDist(', 'function expRange('], ['landPatches', 'function landPatches(', 'const OWN_CELLS'], ['seaLinks', 'function seaLinks(', 'function seaIsles('], ['prvNatWith', 'function prvNatWith(', '/* '], ['fkLandCells', 'function fkLandCells(', 'function fkNationWx(']]) {
    const f = cut(a, b); assert.ok(f.includes('ownCells(T,'), what + ' asks ownCells'); assert.ok(!/for\(let c=0;c<MAP\.N/.test(f), what + ' has no walk of its own');
  }
  assert.ok(cut('function prvNatWith(', '/* ').includes('ownCells(T,i).slice()'), 'prvBuild may change its list: it gets a copy');
});

/* ── Flock ── */
const LINKS = cut('function fkLinks(now){', '/* quick: without the tips');
function flock() {
  const doc = (id, o = {}) => ({ id, n: { name: 'Nation ' + id, cities: [{ c: 1 }], ...o } });
  const w = { S: { mode: 'world', civic: null }, REG: { id: 'r' }, strikes: '0', list: ['a', 'b', 'c', 'd'].map(i => doc(i)).concat([{ id: 'npc', npc: true, n: { name: 'Computer' } }]), deals: [], mine: new Map(), belt: [], owner: [0, 0, 1, 1, 2, 2, 3, 3], rivers: {} };
  const ctx = vm.createContext({ S: w.S, REG: w.REG, Math, Map, Object, Array, MAP: { N: 8 }, WeakMap, allNations: () => w.list, fkStrikeSig: () => w.strikes,
    pairWar: (x, y) => { const X = w.list.find(q => q.id === x), Y = w.list.find(q => q.id === y); const t = (X && X.n.wars && X.n.wars[y]) || (Y && Y.n.wars && Y.n.wars[x]); return X && Y && t && !(X.n.peace || Y.n.peace) ? { war: true, since: t.t } : { war: false }; },
    economy: () => ({ active: w.deals }), nameOf: id => (w.list.find(q => q.id === id) || { n: { name: '?' } }).n.name, flClaims: () => ({ mine: w.mine }), btWorld: () => ({ nats: w.belt }), btName: x => 'rock ' + x,
    fkRiversReady: () => true, rvSync() {}, cityList: n => n.cities, fkRiverBy: c => w.rivers[c] || '', territory: () => w.T });
  vm.runInContext(OWN + LINKS + '\nglobalThis.f=fkLinks;', ctx);
  w.land = () => { w.T = { owner: w.owner, byId: { a: 0, b: 1, c: 2, d: 3 } }; }; w.land();
  w.links = () => Object.fromEntries(ctx.f(1)); w.n = id => w.list.find(x => x.id === id).n;
  /* who is touched by a change: those whose line is another than before */
  w.touched = f => { const a = w.links(); f(); const b = w.links(); return Object.keys(b).filter(k => a[k] !== b[k]).sort().join(''); };
  return w;
}
test('a nation’s posts are kept while others save, and made again when something they tell of changes', () => {
  const w = flock();
  assert.deepEqual(Object.keys(w.links()).sort(), ['a', 'b', 'c', 'd'], 'the computer nations’ posts are their own (fkNpcPosts)');
  assert.equal(w.touched(() => { w.n('a').updatedAt = 5; w.n('a').pop = 9; }), '', 'a save that touches nobody else');
  assert.equal(w.touched(() => { w.n('a').wars = { b: { t: 10 } }; }), 'ab', 'a war: both sides');
  assert.equal(w.touched(() => { w.n('c').wars = { npc: { t: 10 } }; }), 'c', 'a war on a computer nation');
  assert.equal(w.touched(() => { w.n('b').name = 'New name'; }), 'a', 'an enemy’s new name');
  assert.equal(w.touched(() => { w.n('b').peace = 1; }), 'ab', 'peace');
  assert.equal(w.touched(() => { w.deals = [{ id: 'x', a: 'c', b: 'd', t: 1 }]; }), 'cd', 'a trade deal');
  assert.equal(w.touched(() => { w.deals[0].blk = { by: 'a', since: 4 }; }), 'cd', 'its blockade');
  assert.equal(w.touched(() => { w.n('a').name = 'Blockader'; }), 'cd', 'and the blockader’s name');
  assert.equal(w.touched(() => { w.deals[0].sus = true; }), 'cd', 'a deal put on hold');
  assert.equal(w.touched(() => { w.mine = new Map([['d', [{ place: 1, a: 3, site: { key: 's' } }]]]); }), 'd', 'a find');
  assert.equal(w.touched(() => { w.mine = new Map([['d', [{ place: 2, a: 3, site: { key: 's' } }]]]); }), 'd', 'a find somebody turns out to have made first');
  w.n('b').belt = {}; assert.equal(w.touched(() => { w.belt = [{ id: 'b', strikes: [{ x: 4, t: 2 }] }]; }), 'b', 'a strike in the belt');
  assert.equal(w.touched(() => { w.owner = [0, 1, 1, 1, 2, 2, 3, 3]; w.land(); }), 'ab', 'a hex that changes hands');
  assert.equal(w.touched(() => { w.rivers[1] = 'The New River'; }), 'b', 'a river renamed past a city on its own land');
  assert.equal(w.touched(() => { w.n('d').log = [{ a: 'a' }]; }), 'd', 'a log line'); assert.equal(w.touched(() => { w.n('a').name = 'Again'; }), 'cd', 'and the name in it');
  w.n('c').flk = [{ r: { n: 'd' } }]; assert.equal(w.touched(() => { w.n('d').name = 'Replied to'; }), 'c', 'the nation a leader answers (and the other side of a deal)');
  assert.equal(w.touched(() => { w.strikes = '1'; }), 'abcd', 'a post struck by the moderators');
  assert.equal(w.touched(() => { w.S.civic = { reg: 'r', dh: [{ u: 'a', t: 1 }] }; }), 'abcd', 'the Delegate’s chair');
});
test('the feed asks fkLinks for the other nations, and room for a full region is kept', () => {
  const feed = cut('function fkFeed(scope,days){', '/* likes, repeeps');
  assert.match(feed, /fkNationBuild\(x,[^;]*,true,now,L\.get\(x\.id\)\)/); assert.match(feed, /fkNationBuild\(me,[^;]*,false,now,sig\)/, 'the player’s own follow every save, as before');
  const room = +/FK_NATS=(\d+)/.exec(src)[1]; assert.ok(room >= 300, 'a region’s nations fit, or each drawing would throw the last one’s away');
  assert.match(src, /if\(fkFactT!==T\|\|fkFactMemo\.size>FK_NATS\)\{fkFactMemo\.clear\(\);fkFactT=T;\}/, 'no old land map is kept alive by them');
});

/* ── Customise ── */
test('Customise: a closed section leaves a bare mark for each piece, the open one draws them', () => {
  let drawn = 0;
  const ctx = vm.createContext({ CZ: { sec: 'b' }, UNLOCKS: { x1: { n: 'One' }, x2: { n: 'Two' } }, esc: s => String(s), SHOP: {}, CZ_LOCK: '', CZ_TICK: '', unlockHow: () => { drawn++; return 'how'; } });
  vm.runInContext(cut('CZ.bare=false;', "/* the device's own look") + '\nglobalThis.G={czTile,czPart};', ctx);
  const row = k => ctx.G.czPart(k, () => ctx.G.czTile('f', '', '', true, false, () => { drawn++; return '<svg/>'; }, 'None') + ctx.G.czTile('f', 'x1', '', true, false, () => { drawn++; return '<svg/>'; }, 'One') + ctx.G.czTile('f', 'x2', '', false, false, () => { drawn++; return '<svg/>'; }, 'Two'));
  assert.equal(row('s'), '<i data-ux-unlock="x1"></i><i data-ux-unlock="x2"></i>'); assert.equal(drawn, 0, 'nothing drawn for a closed section');
  const open = row('b'); assert.equal((open.match(/<svg\/>/g) || []).length, 3); assert.match(open, /data-act="cz-pick"[^>]*data-id="x1"/); assert.match(open, /data-ux-unlock="x2"/);
  assert.equal(ctx.CZ.bare, false, 'switched back'); assert.throws(() => ctx.G.czPart('s', () => { throw new Error('x'); })); assert.equal(ctx.CZ.bare, false, 'also after a failure');
  assert.equal((ctx.G.czTile('f', 'x1', '', true, false, '<b/>', 'One').match(/<b\/>/g) || []).length, 1, 'a picture given as text still works');
});
test('Customise: no picker hands czTile a picture already drawn, and every moved row is drawn for the section it ends in', () => {
  for (const m of src.matchAll(/\btile\('(bd|f|p|st|pn)',(?:id|''),(.{0,4})/g)) assert.equal(m[2], '()=>', 'tile ' + m[1]);
  assert.match(src, /czTile\(k,id,c\[k\],mine\.has\(id\),false,\(\)=>shopArt\(id,n\)/);
  assert.match(cut('function shopFineryHTML(n){', '\n}'), /czPart\(CZ_SEC_OF\[kind\],\(\)=>/);
  assert.match(src, /\+czPart\('g',\(\)=>`<h3 class="sub-h">Capital on the map<\/h3>/, 'the capital’s marker is shown in Map');
  assert.match(src, /if\(!present\.has\(CZ\.sec\)\)\{czSecSet\(czSecIn\(CZ\.tab,present\)\);h=f\.apply\(this,arguments\);\}/, 'a section that is not there: the one opened instead is drawn');
});

/* ── Certamen ── */
test('Certamen: a failed load waits a minute like a good one, unless the player asks', async () => {
  let asked = 0, now = 1e6; const ctx = vm.createContext({ S: { db: {}, nation: {}, view: 'certamen' }, CT: { ver: 0, at: 0, st: null, err: '', loading: false }, Date: { now: () => now }, cbCall: async () => { asked++; throw new Error('down'); }, setTimeout() {}, ctMark() {}, render() { ctx.load(false); } });
  vm.runInContext(cut('async function ctLoad(force){', '/* ── the prizes') + '\nglobalThis.load=ctLoad;', ctx);
  await ctx.load(false); for (let i = 0; i < 5; i++) await ctx.load(false);
  assert.equal(asked, 1, 'the drawing that follows a failure does not ask again');
  now += 61000; await ctx.load(false); assert.equal(asked, 2, 'a minute later it does'); await ctx.load(true); assert.equal(asked, 3, 'Try again asks at once');
});

/* ── the Shop’s prices ── */
test('the Shop: one number formatter a currency, the same prices, and the plain fallback', () => {
  let made = 0; class NF { constructor(l, o) { made++; if (o.currency === 'bad') throw new RangeError('x'); this.f = new Intl.NumberFormat(l, o); } format(v) { return this.f.format(v); } }
  const cat = { currency: 'EUR', products: { a: { amount: 199 }, b: { amount: 499 } } }, ctx = vm.createContext({ shopCat: () => cat, shopCut: (p, a) => p === 'b' ? a / 2 : a, Intl: { NumberFormat: NF } });
  vm.runInContext(cut('function shopPrice(p,full){', '/* the full price') + '\nglobalThis.f=shopPrice;', ctx);
  assert.equal(ctx.f('a'), '€1.99'); assert.equal(ctx.f('b', true), '€4.99'); assert.equal(ctx.f('b'), '€2.50'); assert.equal(ctx.f('none'), ''); assert.equal(made, 1);
  cat.currency = 'USD'; assert.equal(ctx.f('a'), 'US$1.99'); assert.equal(made, 2); cat.currency = 'bad'; assert.equal(ctx.f('a'), '€1.99', 'a currency the browser does not know');
});
