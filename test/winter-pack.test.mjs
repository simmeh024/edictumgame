// The Winter Pack (30 November 2026): twenty pieces of deep winter for €1.99, on sale from 1 December until the end of
// 30 December (UTC). Its catalogue entry, the server's window, the game's window (shopWin), one or more pieces for every
// part of Customise that takes pieces, and each piece's drawing and place.
//   node --test test/winter-pack.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { gameSource } from '../game/source.mjs';

const src = gameSource();
const shop = fs.readFileSync(new URL('../functions/shop.js', import.meta.url), 'utf8');
const C = JSON.parse(fs.readFileSync(new URL('../functions/shop-catalogue.json', import.meta.url), 'utf8')).products;
const W = C.winterpack;
const KINDS = { 't-evergreen': 'title', 'e-reindeer': 'emblem', 'fp-aurora': 'fpat', 'sh-icicle': 'shield', 'c-reindeer': 'charge', 'rp-ushanka': 'portrait', 'rp-scarf': 'portrait',
  'f-hoarfrost': 'frame', 'p-fairisle': 'pattern', 'pn-icepalace': 'pin', 's-thaw': 'stamp', 'cd-frozenlake': 'card', 'te-snow': 'territory', 'tb-sledge': 'boundary',
  'lp-i-frost': 'paper', 'ls-w-crystal': 'seal', 'lm-sleigh': 'postmark', 'ps-snowglobe': 'ppshape', 'cn-crystal': 'cunote', 'a-glacier': 'accent',
  /* for the newer parts of the game (22 December 2026) */
  'np-icicle': 'plate', 'mo-snowglobe': 'dome', 'pb-frost': 'ppback' };

/* the two portrait pieces of 31 December 2026 (test/portraits-two.test.mjs) */
const LATER = ['rp-bobblehat', 'rp-earmuffs'];

test('the catalogue: €1.99 once, giftable, twenty-five pieces, on sale 1 December 00:00 UTC until 31 December 00:00 UTC', () => {
  assert.equal(W.name, 'Winter Pack'); assert.equal(W.kind, 'once'); assert.equal(W.amount, 199);
  assert.equal(W.from, '2026-12-01T00:00:00Z'); assert.equal(W.until, '2026-12-31T00:00:00Z');
  assert.ok(W.giftable && W.optional, 'giftable, and offered once its Paddle price is set');
  assert.deepEqual([...W.grants].sort(), [...Object.keys(KINDS), ...LATER].sort());
  for (const [p, P] of Object.entries(C)) if (p !== 'winterpack') for (const id of P.grants || []) assert.ok(!W.grants.includes(id), id + ' is new, not ' + p + '’s');
});

test('every piece is registered with the other packs’ pieces, of its kind, from the Winter Pack', () => {
  const block = src.slice(src.indexOf('const SHOP_NONE='), src.indexOf('/* the new places a cosmetic can go'));
  const line = block.slice(block.indexOf('/* the Winter Pack (on sale'), block.indexOf("add(id,k,n,'winterpack');"));
  const newer = src.slice(src.indexOf("['winterpack',[['np-"), src.indexOf(']]', src.indexOf("['winterpack',[['np-")) + 2);
  for (const [id, k] of Object.entries(KINDS)) assert.ok((line + newer).includes(`['${id}','${k}','`), id + ' is a ' + k);
  /* one or more for every part of Customise that takes pieces, and the colour in Settings */
  const parts = { Epithet: ['title'], Flag: ['emblem', 'fpat'], Arms: ['shield', 'charge'], Portraits: ['portrait'], Banner: ['frame', 'pattern', 'pin'], Decrees: ['stamp'],
    Finery: ['card', 'territory', 'boundary'], Stationery: ['paper', 'seal', 'postmark'], Passport: ['ppshape'], Currency: ['cunote'], Colour: ['accent'] };
  for (const [part, ks] of Object.entries(parts)) assert.ok(Object.values(KINDS).some(k => ks.includes(k)), part);
  for (const w of ["winterpack:[],sparpack:[],valpack:[],", "if(shopOwns('winterpack'))out.push(...SHOP_IDS.winterpack);", "'afripack','beastpack','winterpack','sparpack','valpack'", "winterpack:'Winter Pack',founder:", "winterpack:'the Winter Pack',founder:", "p==='winterpack'?shopWpWorn(n,c):"])
    assert.ok(src.includes(w), w);
});

test('the server opens no checkout before a product’s from, alone or in a basket, as none after its until', () => {
  assert.ok(shop.includes("const P0from = p =>"), 'P0from');
  assert.ok(shop.includes("if (P0from(product) && clock(cfg) < P0from(product)) refuse('not_yet',"), 'a checkout');
  assert.ok(shop.includes("if (P0from(p) && now < P0from(p)) refuse('not_yet',"), 'a basket');
});

test('the game sells a product only inside its window (shopWin): the Winter Pack from 1 to 30 December, the Black Friday Pack until 30 November', () => {
  const f = src.match(/\nfunction shopWin\(p,t\)\{[^\n]+\}/)[0], g = src.match(/\nfunction shopSells\(p\)\{[^\n]+\}/)[0];
  const ctx = { SHOP: { cfg: { on: true, prices: { winterpack: 'pri_w', bfpack: 'pri_b', founder: 'pri_f', afripack: 'pri_a' } } }, NOW: 0, shopCat: () => ({ products: C }) };
  vm.runInNewContext(f + g + '\nfunction shopNow(){return NOW;}', ctx);
  const at = (iso, p) => { ctx.NOW = Date.parse(iso); return ctx.shopSells(p); };
  assert.equal(at('2026-11-30T23:59:59Z', 'winterpack'), false, 'not before 1 December');
  assert.equal(at('2026-12-01T00:00:00Z', 'winterpack'), true, 'from 1 December, 00:00 UTC');
  assert.equal(at('2026-12-30T23:59:59Z', 'winterpack'), true, 'all of 30 December');
  assert.equal(at('2026-12-31T00:00:00Z', 'winterpack'), false, 'not from 31 December');
  assert.equal(at('2026-11-30T23:59:59Z', 'bfpack'), true); assert.equal(at('2026-12-01T00:00:00Z', 'bfpack'), false, 'the Black Friday Pack ends as it did');
  assert.equal(at('2027-06-01T00:00:00Z', 'afripack'), true, 'a pack with no window always sells');
  assert.equal(at('2027-06-01T00:00:00Z', 'founder'), true, 'the Founder’s Package keeps its own rule');
  ctx.SHOP.cfg.prices = {}; assert.equal(at('2026-12-10T00:00:00Z', 'winterpack'), false, 'nor without its price');
});

test('each piece is drawn and put in its place', () => {
  const sec = src.slice(src.indexOf('/* ───────── the Winter Pack: twenty pieces of deep winter'), src.indexOf('/* ───────── artificial islands'));
  assert.ok(sec.length > 5000, 'the section sits after Christmas on Willow Street');
  for (const w of ["CZ_SHIELDS.icicle='Icicle';CZ_SH_SHOP.icicle='sh-icicle';", "czShieldPath=(f=>function(s){return s==='icicle'?WP_ICE:", "if(k!=='reindeer')return f.apply(this,arguments);",
    "if(e!=='e-reindeer')return f.apply(this,arguments);", "FG_EU.add('e-reindeer');", "FG_PAT.aurora=", "PATTERNS.aurora=['Northern Lights',3];FG_PU.aurora='fp-aurora';",
    "CZ_FR['f-hoarfrost']=[16,16,268];", "if(fr!=='f-hoarfrost')return", "if(p!=='p-fairisle')return", "SHOP_PIN['pn-icepalace']=", "if(pin!=='pn-icepalace')return;",
    "if(s!=='s-thaw')return", "CTG_TE.push('te-snow');", "if(te!=='te-snow')return", "CTG_TB.push('tb-sledge');", "if(tb!=='tb-sledge')return",
    "LP_X['lp-i-frost']=", "if(ls!=='ls-w-crystal'||!n)return", "LS_HEX['ls-w-crystal']=", "if(lm!=='lm-sleigh')return", "CU_PATS.crystal='Ice Crystals';CU_LOCK.pat.crystal='cn-crystal';",
    "if(pat!=='crystal')return", "PT_SHOP.w27='rp-ushanka';PT_SHOP.x19='rp-scarf';", "if(L.w!==27&&L.x!==19)return f.apply(this,arguments);"])
    assert.ok(sec.includes(w), w);
  for (const w of ["case 'ps-snowglobe':outline=", "else if(te==='te-snow'){", "else if(tb==='tb-sledge')b+=", '.hero.cd-frozenlake{', '.shop-cm.cd-frozenlake{', ':root[data-accent="glacier"]{',
    '.cz-asw[data-a="glacier"]{', '.stamp.cz-s-thaw{', '.dm-wax.ls-w-crystal{', "'te-fret','te-gilt','te-snow','te-olive',", "s==='icicle'?unlockHow('sh-icicle'):"])
    assert.ok(src.includes(w), w);
  /* the portraits' new rows: the hat after the Paper Crown (26), the scarf after Freckles (18) */
  assert.ok(sec.includes("PT_ROW_BY.w[2].length===27)PT_ROW_BY.w[2].push('Ushanka');") && sec.includes("PT_ROW_BY.x[2].length===19)PT_ROW_BY.x[2].push('Knitted scarf');"));
  const i = src.indexOf('const PT_ROWS=['), rows = vm.runInNewContext(src.slice(i + 'const PT_ROWS='.length, src.indexOf(';', i))), by = Object.fromEntries(rows.map(r => [r[0], r[2]]));
  assert.equal(by.w.length, 26); assert.equal(by.x.length, 19); assert.ok(src.includes("PT_ROW_BY.w[2].length===26)PT_ROW_BY.w[2].push('Paper crown');"), 'Christmas takes 26 first');
  assert.ok(src.indexOf("PT_ROW_BY.w[2].push('Paper crown')") < src.indexOf("PT_ROW_BY.w[2].push('Ushanka')"));
  assert.ok(!by.w.includes('Ushanka') && by.w.includes('Fur hat'), 'the free Fur hat is the astrakhan one; the Ushanka is new');
});

test('the shapes: the shield’s nine icicles end inside its box, the knitting chart and its snowflakes', () => {
  const sec = src.slice(src.indexOf('const WP_Q='), src.indexOf("CZ_SHIELDS.icicle='Icicle'"));
  const ctx = {};vm.runInNewContext(sec + '\nthis.out={WP_ICE,WP_ICE_T,WP_GLINT};', ctx);
  const { WP_ICE, WP_ICE_T, WP_GLINT } = ctx.out;
  assert.ok(/^M6,6H94V56/.test(WP_ICE) && WP_ICE.endsWith('Z'), 'a closed outline from the heater’s top');
  assert.equal(WP_ICE_T.length, 9); assert.ok(WP_ICE_T.every(([x, y]) => x > 6 && x < 94 && y <= 117), 'inside the shield’s box (100 × 120)');
  assert.equal(Math.max(...WP_ICE_T.map(t => t[1])), 117); assert.equal((WP_GLINT.match(/M/g) || []).length, 9, 'a glint on each');
  const k = src.slice(src.indexOf('const WP_KNIT='), src.indexOf('czPatSVG=(f=>function(p,seed,mini){\n  if(p!==\'p-fairisle\')'));
  const c2 = {};vm.runInNewContext(k + '\nthis.K=WP_KNIT;', c2);
  const runs = c2.K.mask.match(/M\d+,\d+h\d+v14h-\d+Z/g);
  assert.ok(runs && runs.length > 100 && c2.K.mask.length < 8000, 'the chart is a mask of runs, small enough to draw often');
  assert.ok(runs.every(r => { const [, x, y, w] = r.match(/M(\d+),(\d+)h(\d+)/).map(Number); return x % 16 === 0 && y % 14 === 0 && w % 16 === 0 && x + w <= 63 * 16; }), 'every run is whole stitches');
});
