// One set of emblems for the Arms Studio and the Airline Studio (29 December 2026, docs/shared-emblems.md): the airline's
// emblems and the region symbols as free charges, the arms' charges as airline emblems, and the kinds both Studios sort by.
// Run with: node --test test/shared-emblems.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { gameSource } from '../game/source.mjs';

const game = gameSource(), read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8'), PART = read('game/parts/js/2026-12-29-shared-emblems.js');
const cut = (from, to) => { const i = game.indexOf(from); assert.ok(i >= 0, from); const j = game.indexOf(to, i); assert.ok(j > i, to); return game.slice(i, j + to.length); };
/* the drawings, as the lazy files hold them */
const lazy = (name, G) => { const w = { EdictumLazy: {} }; new Function('window', read(`game/lazy/${name}.js`))(w); return w.EdictumLazy[name](G); };
const RS = read('game/lazy/regsym.js'), THINGS = new Function(RS.slice(RS.indexOf('const THINGS'), RS.indexOf('/* the shapes of a thing as SVG')) + 'return THINGS')();
const HELD = new Set(['c-owl']), airlogo = lazy('airlogo', { esc: s => String(s), hash: () => 7, flagSVG: () => '<svg viewBox="0 0 300 200"></svg>', AIR_PAINT: vm.runInNewContext(cut('const AIR_PAINT=', ']').replace('const AIR_PAINT=', '')), syms: () => THINGS,
  charge: (k, a, d) => `<g class="ch-${k}" fill="${a}"/>`, chName: id => ({ 'c-owl': 'Owl', 'c-lion': 'Lion' })[id] || '', holds: (n, id) => id === 'c-lion' || HELD.has(id) });

/* the part over a small set of charges */
function load(mods = {}) {
  const ctx = vm.createContext({ Object, Map, String, Array, Promise, setTimeout, window: {} });
  vm.runInContext(`const UNLOCKS={'c-lion':{k:'charge',n:'Lion',src:'free'},'c-owl':{k:'charge',n:'Owl',src:'ach'},'c-odd':{k:'charge',n:'Odd',src:'free'},'e-lion':{k:'emblem',n:'Lion',src:'free'}},CZ_CHB={},LZ={mods:Object.create(null)},LZ_API=Object.create(null);
    const czHas=(o,k)=>typeof k==='string'&&Object.prototype.hasOwnProperty.call(o,k),czU=id=>czHas(UNLOCKS,id)?UNLOCKS[id]:null,esc=s=>s,hash=s=>1,flagSVG=()=>'',AIR_PAINT=[],czHolds=()=>true,CC_IMG=new Map([[1,1]]),PRVP_IMG=new Map([[1,1]]),AG={mask:new Map([[1,1]]),memo:new Map([[1,1]])},AS={on:true};
    let DREW=0,ASKED=[],HELD=new Set(['c-owl']);const asHas=k=>UNLOCKS[k].src==='free'||HELD.has(k),lzMod=k=>LZ.mods[k]||null,lzLoad=k=>{ASKED.push(k);return Promise.resolve();},asPaint=()=>DREW++,render=()=>DREW++,redrawMaps=()=>DREW++;
    var czCharge=(k,c,d,flat)=>'old:'+k,czBlazon=a=>a;
    ${cut('const AS_KD=', '\nconst asKd=').slice(0, -'\nconst asKd='.length)}
    ${PART}
    this.X={UNLOCKS,CZ_CHB,LZ,LZ_API,SEM,SEM_KIND,AS_KD,AS_KIND,semKind,semCharges,semArt,semLoad,semPending,czBlazon,charge:(...a)=>czCharge(...a),get drew(){return DREW;},get asked(){return ASKED;},CC_IMG,PRVP_IMG,AG};`, ctx);
  Object.assign(ctx.X.LZ.mods, mods); return ctx.X;
}

test('each shared charge has its drawing, its blazon and a kind, and is free', () => {
  const X = load(); assert.ok(Object.keys(X.SEM).length >= 55);
  for (const [k, [n, kd, b]] of Object.entries(X.SEM)) {
    assert.match(k, /^(al|rs)-[a-z]+$/); assert.ok((k.startsWith('al-') ? airlogo.MARKS : THINGS)[k.slice(3)], k + ' is drawn'); assert.ok(X.AS_KD[kd], k + ' kind ' + kd); assert.ok(n.length > 2 && b.length > 5 && !/["']/.test(n + b), k);
    const u = X.UNLOCKS['c-' + k]; assert.equal(u.k, 'charge'); assert.equal(u.src, 'free'); assert.equal(u.n, n); assert.equal(X.CZ_CHB[k], b);
  }
  assert.equal(new Set(Object.values(X.SEM).map(s => s[0])).size, Object.keys(X.SEM).length, 'no name twice');
});

test('a loop over UNLOCKS does not meet them: provinces, cities and alliances keep the arms they were dealt', () => {
  const X = load(); assert.deepEqual(Object.keys(X.UNLOCKS), ['c-lion', 'c-owl', 'c-odd', 'e-lion']);
  /* the deals this is for: each takes a free charge by its place in the list */
  assert.ok((game.match(/Object\.keys\(UNLOCKS\)\.filter\(id=>UNLOCKS\[id\]\.k==='charge'&&UNLOCKS\[id\]\.src==='free'/g) || []).length >= 3);
});

test('no free one stands in for a charge that is earned or sold', () => {
  const X = load(), names = new Set([...game.matchAll(/'c-[a-z0-9]+':\{k:'charge',n:'([^']+)'/g)].map(m => m[1].toLowerCase()));
  for (const m of [cut('const FG5_NAMES={', '};'), cut('const BST_NAMES={', '};')]) for (const [, n] of m.matchAll(/:'([^']+)'/g)) names.add(n.toLowerCase());
  assert.ok(names.has('owl') && names.has('stag') && names.has('dragon') && names.size > 90, names.size + ' charges read');
  for (const [k, [n]] of Object.entries(X.SEM)) assert.ok(!names.has(n.toLowerCase()), `${k}: ${n} is a charge already`);
  for (const k of ['seahorse', 'tulip', 'owl', 'stag', 'crown', 'gem']) assert.ok(!X.SEM['rs-' + k] && !X.SEM['al-' + k], k + ' is earned or sold');
});

test('until its drawing is here a charge is left out; then everything kept without it is drawn again', async () => {
  const X = load(); X.LZ_API.regsym = () => ({}); assert.equal(X.charge('lion'), 'old:lion');
  const blank = X.charge('al-swallow', '#E3B93C', '#111111'); assert.equal(blank, '<g data-sem=""/>'); assert.equal(X.semPending('<svg>' + blank + '</svg>'), true); assert.equal(X.semPending('<svg></svg>'), false);
  assert.deepEqual([...X.semCharges()], ['c-owl', 'c-lion', 'c-odd'], 'the Studios do not offer what cannot be drawn');
  X.LZ.mods.airlogo = airlogo; X.LZ.mods.regsym = { _: { THINGS } }; assert.equal(await X.semLoad(), true);
  assert.deepEqual([...X.asked], ['airlogo', 'regsym']); assert.equal(X.CC_IMG.size + X.PRVP_IMG.size + X.AG.mask.size + X.AG.memo.size, 0, 'the pictures kept without it are gone'); assert.ok(X.drew >= 3);
  assert.match(X.charge('al-swallow', '#E3B93C', '#111111'), /^<path/); assert.match(X.charge('rs-fox', '#E3B93C', '#111111'), /<path/); assert.equal(X.semCharges().length, 3 + Object.keys(X.SEM).length);
  assert.ok(game.includes('if(fuPending(svg)||semPending(svg))return null;'), 'a flag on the map waits for it');
});

test('the drawing: a dark line round it, a second shade, and flat without the line', () => {
  const swallow = airlogo.MARKS.swallow, full = airlogo.charge(swallow, '#E3B93C', '#111111'), flat = airlogo.charge(swallow, '#E3B93C', 'rgba(0,0,0,.28)', 1);
  assert.match(full, /stroke="#111111" stroke-width="2.8"/); assert.ok(full.length > flat.length); assert.doesNotMatch(flat, /stroke-width="2.8"/);
  assert.match(airlogo.charge(airlogo.MARKS.star, '#E3B93C', '#111111'), /fill="#a88a30"/i, 'the second colour is a shade of the tincture');
  assert.match(airlogo.charge(airlogo.MARKS.star, 'url(#fur)', '#111111'), /fill="url\(#fur\)"/, 'a fur stays a fur');
  for (const [k, L] of Object.entries({ ...airlogo.MARKS, ...THINGS })) for (const f of [0, 1]) assert.doesNotMatch(airlogo.charge(L, '#E3B93C', '#111111', f), /undefined|NaN/, k);
});

test('the kinds: every emblem and charge in one, in order, the nation’s own first', () => {
  const X = load({ airlogo, regsym: { _: { THINGS } } }), kinds = Object.keys(X.AS_KD); assert.equal(X.AS_KD.th, 'Things');
  for (const id of [...Object.keys(airlogo.MARKS), ...Object.keys(THINGS)]) assert.ok(X.SEM_KIND[id], id + ' has a kind'); assert.equal(X.semKind('c-lion'), 'cr'); assert.equal(X.semKind('c-odd'), 'th'); assert.equal(X.semKind('c-al-jet'), 'tr'); assert.equal(X.semKind('jet'), 'tr');
  const at = [...X.semCharges()].map(k => kinds.indexOf(X.semKind(k))); assert.deepEqual(at, [...at].sort((a, b) => a - b), 'kind by kind');
  const by = {}; for (const k of X.semCharges()) (by[X.semKind(k)] ||= []).push(k); assert.equal(by.bi[0] === 'c-owl', true, 'a charge the nation holds before the shared ones');
});

test('plurals in the blazon', () => { const X = load(); assert.equal(X.czBlazon('Azure, three wild geeses or'), 'Azure, three wild geese or'); assert.equal(X.czBlazon('semé of leafs vert'), 'semé of leaves vert'); });

test('a charge as an airline’s emblem: in the badge’s two colours, and only while the nation holds it', () => {
  const lg = m => ({ n: 'Blue Heron', c: 1, b: 2, p: 0, lg: { m, g: 0, k: 0, f: 0, a: 20, l: 8, t: 0, x: 0, z: 0, w: 0, o: 0 } });
  assert.match(airlogo.logo(lg('c-owl'), { name: 'Zed' }, 50, 'x'), /class="ch-owl" fill="#ffffff"/); assert.equal(airlogo.markName('c-owl'), 'Owl');
  HELD.delete('c-owl'); assert.match(airlogo.logo(lg('c-owl'), { name: 'Zed' }, 50, 'x'), />BH<\/text>/, 'lost or never held: its initials'); HELD.add('c-owl');
  assert.match(airlogo.logo(lg('c-nothing'), { name: 'Zed' }, 50, 'x'), />BH<\/text>/, 'an unknown one too'); assert.match(read('game/lazy/airfield.js'), /A\.emblem\(A\.markOf\(g, n\)/, 'on the tail as well');
  assert.match(game, /const alCharges=\(\)=>semCharges\(\)\.filter\(k=>!czHas\(SEM,k\.slice\(2\)\)&&asHas\(k\)\);/, 'the Studio offers those held, and none twice');
});
