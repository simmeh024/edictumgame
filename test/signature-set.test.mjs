// The Signature Set (31 December 2026; docs/shop.md › The Signature Set): €4.99 once from the day the Founder's Package has
// gone: fourteen pieces in midnight and gold, the Card Pack and two packs of the buyer's choice. Its catalogue entry; each piece
// registered, told about and drawn; the card back; how many packs come with it, for the page as for the server; the choice kept
// on the device; and no saving claimed that is not one.
//   node --test test/signature-set.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { SET, setPicks, setPacks, BASKETABLE, GIFTABLE, GRANTABLE, XMAS_GIFT, FOUNDER_GIFT, xmasPacks } from '../functions/shop-core.js';
import { PP_PACK_BACKS, ppPackBackSvg } from '../functions/parpari-core.js';
import { gameSource } from '../game/source.mjs';

const read = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const src = gameSource(), CAT = JSON.parse(read('functions/shop-catalogue.json')), C = CAT.products, P = C.signpack;
const set = read('game/parts/js/2026-12-31-signature-set.js'), shop = read('game/parts/js/2026-12-31-signature-shop.js'), art = read('game/lazy/sigart.js'), css = read('game/parts/css/2026-12-31-signature-set.css');
const cut = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); assert.ok(i >= 0 && j > i, `source has ${a} … ${b}`); return src.slice(i, j); };
const J = x => JSON.parse(JSON.stringify(x));
const KINDS = { 'bg-signet': 'badge', 'cd-signature': 'card', 'np-signature': 'plate', 'c-goldnib': 'charge', 'e-goldnib': 'emblem', 'f-signature': 'frame', 'p-paraph': 'pattern', 's-firsthand': 'stamp', 't-signatory': 'title', 'lp-i-signature': 'paper', 'ls-ns-nib': 'seal', 'lg-ns-paraph': 'sign', 'rp-penpocket': 'portrait', 'pb-signature': 'ppback' };
const T0 = Date.UTC(2027, 1, 2);

/* the two portrait pieces of 31 December 2026 (test/portraits-two.test.mjs) */
const LATER = ['rp-smoking', 'rp-giltspecs'];

test('the catalogue: €4.99 once, since 28 December 2026, with the Card Pack and two packs of choice', () => {
  assert.equal(P.name, 'Signature Set'); assert.equal(P.kind, 'once'); assert.equal(P.amount, 499); assert.ok(P.giftable && P.optional); assert.equal(P.choose, 2); assert.deepEqual(P.includes, ['idpack']);
  assert.equal(Date.parse(P.from), Date.UTC(2026, 11, 28)); assert.ok(!P.until); assert.equal(P.added, P.from.slice(0, 10), 'new from its first day');
  assert.deepEqual([...P.grants].sort(), [...Object.keys(KINDS), ...LATER].sort()); assert.equal(SET, 'signpack');
  for (const [p, Q] of Object.entries(C)) if (p !== 'signpack') for (const id of [...(Q.grants || []), ...(Q.collection || []), ...(Q.drops || []).flatMap(d => d.ids)]) assert.ok(!KINDS[id], `${id} is new, not ${p}’s`);
  assert.ok(BASKETABLE.includes('signpack') && GIFTABLE.includes('signpack')); assert.ok(GRANTABLE.includes('signpack'), 'the owner can give it from the portal');
});

test('which packs can be chosen with it: every pack on sale but the ones inside, and never what is a present elsewhere', () => {
  const all = setPacks(T0 + 1); assert.ok(all.length >= 15 && all.every(p => C[p].kind === 'once' && !C[p].giftOnly), all.join());
  for (const p of ['signpack', 'idpack', 'founder', 'pppass', 'vip', 'giftvip', 'winterpack', 'bfpack']) assert.ok(!all.includes(p), p);
  assert.ok(all.includes('valpack')); assert.ok(!setPacks(Date.UTC(2027, 2, 1)).includes('valpack'), 'a pack whose time is over is not on sale');
  assert.deepEqual(setPacks(T0 + 1, p => p === 'sagapack'), ['sagapack'], 'only what has a price');
  assert.equal(setPicks({}), 2); assert.equal(setPicks({ signpack: 1 }), 2); assert.equal(setPicks({ idpack: 1 }), 3); assert.equal(setPicks({ founder: 1, signpack: 1 }), 3, 'the Founder’s Package brought the Card Pack');
  /* beside the Founder's Package and the Christmas present, until 1 February and 7 January: neither opens a way to the other */
  const xm = Date.UTC(2026, 11, 29); assert.ok(xm > Date.parse(P.from) && xm < XMAS_GIFT.until && xm < Date.parse(C.founder.until));
  assert.ok(!setPacks(xm).includes('founder') && !setPacks(xm).includes('signpack')); assert.ok(setPacks(xm).includes('winterpack'), 'on sale until the 30th, so it can be chosen until then');
  assert.ok(!xmasPacks(xm).includes('signpack') && !xmasPacks(xm).includes('founder'), 'a €4.99 set is no Christmas present'); assert.ok(setPacks(Date.UTC(2027, 0, 3)).includes('talepack'), 'a pack kept out of the present can still be chosen with the set'); assert.ok(!FOUNDER_GIFT.packs.includes('signpack'));
});

test('the page counts as the server does', () => {
  const run = owns => { const o = { ...owns }, ctx = vm.createContext({ SHOP: { doc: { owns: o, set: owns.set || undefined }, set: ['sagapack', 'glasspack', 'medpack'] }, SHOP_ORDER: vm.runInNewContext('[' + src.match(/const SHOP_ORDER=\[([^\]]*)\]/)[1] + ']'), shopCat: () => ({ products: C }), shopCatP: p => C[p], shopOwns: p => !!o[p], shopIncl: p => Object.keys(C).some(k => o[k] && (C[k].includes || []).includes(p)), shopSells: p => C[p].kind === 'once' && !(T0 < Date.parse(C[p].from)) && !(T0 >= Date.parse(C[p].until)), shopLsSet: () => {}, shopNumW: String, cap1: x => x, esc: x => x });
    vm.runInContext(shop.slice(shop.indexOf('const nsCat='), shop.indexOf('/* ── the case ──')) + ';globalThis.X={nsMany,nsAvail,nsSel,nsLeft,nsPick,nsNeed};', ctx); return ctx; };
  for (const owns of [{}, { idpack: 1 }, { founder: 1 }, { signpack: 1 }]) { const x = run(owns).X; assert.equal(x.nsMany(), setPicks(owns), JSON.stringify(owns)); const o = p => owns[p] || Object.keys(owns).some(k => (C[k].includes || []).includes(p)); assert.deepEqual(J(x.nsAvail()).sort(), setPacks(T0).filter(p => !o(p)).sort(), JSON.stringify(owns)); }
  /* before it is bought two packs can lie in the case, the one laid first making room; after, as many as are left */
  let c = run({}); assert.deepEqual(J(c.X.nsSel()), ['sagapack', 'glasspack']); c.X.nsPick('medpack'); assert.deepEqual(J(c.X.nsSel()), ['glasspack', 'medpack']); c.X.nsPick('glasspack'); assert.deepEqual(J(c.X.nsSel()), ['medpack']); c.X.nsPick('idpack'); assert.deepEqual(J(c.X.nsSel()), ['medpack'], 'one inside the set cannot be chosen');
  c = run({ signpack: 5, sagapack: 6, set: { n: 2, p: ['sagapack'] } }); assert.equal(c.X.nsLeft(), 1); assert.deepEqual(J(c.X.nsSel()), ['glasspack'], 'the one chosen is out of the list');
  assert.equal(run({ signpack: 5, sagapack: 6, medpack: 6, set: { n: 2, p: ['sagapack', 'medpack'] } }).X.nsLeft(), 0); assert.equal(run({ sagapack: 1 }).X.nsLeft(), 0, 'without the set there is nothing to choose');
});

test('every piece is registered with its kind and its name, told about on its page, and the set known everywhere', () => {
  for (const [id, k] of Object.entries(KINDS)) assert.match(src, new RegExp(`['(]${id}','${k}',?'`), `${id} is a ${k}`);
  const say = cut('const SHP_SAY=', '\n};'); for (const id of Object.keys(KINDS).filter(id => !['t-signatory', 'e-goldnib'].includes(id))) /* an epithet says its own, an emblem that it is the charge’s twin */ assert.ok(new RegExp(`['{,]${id}':['"]`).test(say), `${id}: its line`);
  assert.match(src, /const SHOP_ORDER=\['signpack','founder',/, 'first: its card takes the whole width, and after another it would leave that one alone on its row'); assert.match(src, /const SHOP_PRODUCTS=\[[^\]]*'signpack','pppass',/); assert.ok(src.includes('SHOP_IDS.signpack')); assert.ok(src.includes('shopNsWorn(n,c)'));
});

test('each piece is drawn, and what the styles wait for is handed over', () => {
  for (const w of ['.hero.cd-signature{', '.shop-cm.cd-signature{', '.bub.lpx.lp-i-signature', '.ls-ns-nib{', '.np-signature', '.ns-signet{', '.dm-sig.ns-hand']) assert.ok(css.includes(w), w);
  assert.ok(!/undefined|NaN/.test(css)); for (const v of new Set([...css.matchAll(/var\(--(ns-[a-z]+),/g)].map(m => m[1]))) assert.ok(set.includes('--' + v) || set.includes("'" + v.slice(3) + "'"), v);
  assert.match(set, /^\/\*@eager: /, 'the cleaners of a save drop a piece they do not know'); assert.ok(set.includes('LZ_API.sigart='));
  assert.match(art, /return \{ scene:[^}]*card, wax, paper, fountain \};/);
  /* what moves stands still for whoever asked for less */
  for (const q of ['@media (prefers-reduced-motion:reduce){', ':root[data-motion="reduce"]', ':root[data-noflash] .np-signature{animation:none}']) assert.ok(css.includes(q), q);
});

test('a back for the Par Pari cards, the same whichever way up it is held', () => {
  assert.equal(PP_PACK_BACKS.signature, 'The Flourish'); const b = ppPackBackSvg('signature');
  assert.ok(b.length > 1500 && b.length < 9000 && !/undefined|NaN|\bid=|url\(/.test(b), String(b.length)); for (const t of ['g', 'svg']) assert.equal((b.match(new RegExp(`<${t}[ >]`, 'g')) || []).length, (b.match(new RegExp(`</${t}>`, 'g')) || []).length, t);
  assert.match(b, /rotate\(180 30 42\)/);
});

test('its page claims no saving: the parts in one basket cost no more than the set', () => {
  const inBasket = Math.round((C.idpack.amount + 2 * 199) * .75); assert.ok(inBasket <= P.amount, 'the Card Pack and two packs, with the discount for three');
  const words = shop + src.match(/signpack:\{bg:[^}]*\}/)[0]; assert.ok(!/\bworth €|\byou save\b|\bsave €|\bcheaper\b|\bvalue of\b/i.test(words));
  assert.ok(!/['"`>]\s*(?:Only|Hurry|Last chance)/.test(shop), 'and it hurries nobody');
});

test('the public price page names both new products, in English and Spanish, at the catalogue’s prices', () => {
  for (const [f, once] of [['src/pricing.html', 'once'], ['src/precios.html', 'una vez']]) {
    const page = read(f), at = n => { const i = page.indexOf('<h2>' + n + '</h2>'); assert.ok(i > 0, `${n} is on ${f}`); return page.slice(i, page.indexOf('<div class="item">', i)); };
    assert.ok(at('Signature Set').includes('€4.99<span>' + once)); assert.ok(at('Par Pari Season Pass').includes('€2.49<span>'));
    /* every piece of the set by its name */
    for (const [id] of Object.entries(KINDS)) { const n = src.match(new RegExp(`'${id}','${KINDS[id]}','([^']+)'`))[1]; assert.ok(at('Signature Set').includes(n), `${f}: ${n}`); }
  }
});
