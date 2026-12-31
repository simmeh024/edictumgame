// The Spartan Pack (3 December 2026): thirty pieces of Laconia for €1.49, permanent, half price for its first week
// (3 December 00:00 UTC until 10 December 00:00 UTC). Its catalogue entry, the sale that is its alone, one or more
// pieces for every part of Customise that takes pieces, and each piece's drawing and place.
//   node --test test/spartan-pack.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { saleOff } from '../functions/shop-core.js';
import { gameSource } from '../game/source.mjs';

const src = gameSource();
const CAT = JSON.parse(fs.readFileSync(new URL('../functions/shop-catalogue.json', import.meta.url), 'utf8'));
const C = CAT.products, P = C.sparpack;
const KINDS = { 'sh-hoplon': 'shield', 'c-lambda': 'charge', 'c-corinth': 'charge', 'e-lambda': 'emblem', 'e-corinth': 'emblem',
  'fp-phalanx': 'fpat', 'f-meander': 'frame', 'p-greekkey': 'pattern', 'p-blackfig': 'pattern', 'pn-chalkioikos': 'pin',
  'rp-corinth': 'portrait', 'rp-pilos': 'portrait', 'rp-cloak': 'portrait', 's-laconic': 'stamp', 'in-laconia': 'inscription',
  'ps-hoplon': 'ppshape', 'cd-blackfig': 'card', 'te-olive': 'territory', 'tb-spears': 'boundary', 'hx-crimson': 'mapcol',
  'hx-bronze': 'mapcol', 'lp-i-skytale': 'paper', 'lp-i-ostrakon': 'paper', 'ls-s-lambda': 'seal', 'lm-runner': 'postmark',
  'lg-s-laconic': 'sign', 'cn-obol': 'cunote', 'cm-bronze': 'cumetal', 'a-laconian': 'accent', 't-laconic': 'title',
  /* for the newer parts of the game (22 December 2026) */
  'np-meander': 'plate', 'mo-hoplite': 'dome', 'pb-shieldwall': 'ppback' };

/* the two portrait pieces of 31 December 2026 (test/portraits-two.test.mjs) */
const LATER = ['rp-linencuirass', 'rp-roundshield'];

test('the catalogue: €1.49 once, giftable, thirty-five pieces, and no window of its own', () => {
  assert.equal(P.name, 'Spartan Pack'); assert.equal(P.kind, 'once'); assert.equal(P.amount, 149);
  assert.ok(P.giftable && P.optional, 'giftable, and offered once its Paddle price is set');
  assert.ok(!P.from && !P.until, 'it stays in the Shop: only the discount has a week');
  assert.equal(Object.keys(KINDS).length, 33);
  assert.deepEqual([...P.grants].sort(), [...Object.keys(KINDS), ...LATER].sort());
  for (const [p, Q] of Object.entries(C)) if (p !== 'sparpack') for (const id of Q.grants || []) assert.ok(!P.grants.includes(id), id + ' is new, not ' + p + '’s');
});

/* its half-price first week (3 to 9 December, UTC) is over: the catalogue's sale has since moved on (the Founder's
   Package, 17 to 26 December, test/shop-sale.test.mjs), so the pack is its full price again, whenever it is asked */
test('its half-price first week is over: the pack is its full price, before, during and after that week', () => {
  const at = iso => saleOff('sparpack', Date.parse(iso));
  for (const iso of ['2026-12-02T23:59:59Z', '2026-12-05T12:00:00Z', '2026-12-10T00:00:00Z', '2026-12-20T12:00:00Z'])
    assert.equal(at(iso), 0, 'full price at ' + iso);
  assert.ok(!CAT.sale || ![].concat(CAT.sale.products || []).includes('sparpack'), 'the catalogue’s sale is not the Spartan Pack’s');
});

test('every piece is registered with the other packs’ pieces, of its kind, from the Spartan Pack', () => {
  const block = src.slice(src.indexOf('const SHOP_NONE='), src.indexOf('/* the new places a cosmetic can go'));
  const line = block.slice(block.indexOf('/* the Spartan Pack (3 December'), block.indexOf("add(id,k,n,'sparpack');"));
  const newer = src.slice(src.indexOf("['sparpack',[['np-"), src.indexOf(']]', src.indexOf("['sparpack',[['np-")) + 2);
  for (const [id, k] of Object.entries(KINDS)) assert.ok((line + newer).includes(`['${id}','${k}','`), id + ' is a ' + k);
  /* one or more for every part of Customise that takes pieces, the map colours and the colour in Settings */
  const parts = { Epithet: ['title'], Flag: ['emblem', 'fpat'], Arms: ['shield', 'charge'], Portraits: ['portrait'], Banner: ['frame', 'pattern', 'pin'],
    Decrees: ['stamp'], Finery: ['card', 'territory', 'boundary', 'mapcol'], Stationery: ['paper', 'seal', 'postmark', 'sign'],
    Passport: ['ppshape', 'inscription'], Currency: ['cunote', 'cumetal'], Colour: ['accent'] };
  const mine = new Set(Object.values(KINDS));
  for (const [part, ks] of Object.entries(parts)) assert.ok(ks.some(k => mine.has(k)), part + ' gets a piece');
  for (const w of ["sparpack:[],valpack:[],", "if(shopOwns('sparpack'))out.push(...SHOP_IDS.sparpack);", "'beastpack','winterpack','sparpack','valpack'",
    "sparpack:'Spartan Pack',valpack:'Valentine’s Pack'};", "sparpack:'the Spartan Pack',valpack:'the Valentine’s Pack'};", "p==='sparpack'?shopSpWorn(n,c):",
    ":u.src==='sparpack'?'Part of the Spartan Pack in the Shop.'"])
    assert.ok(src.includes(w), w);
});

/* the pack's colour once went by a-crimson, the free Crimson's own id: it took the free colour away from everybody else and
   changed its shade (found on 22 December 2026). No piece of the Shop may take an id, or a colour's rule, that is there already */
test('no piece in the Shop takes the place of one the game already had, and Crimson is free', () => {
  assert.ok(src.includes("'a-crimson':{k:'accent',n:'Crimson',src:'free'}"), 'the free Crimson');
  assert.ok(!/\['a-crimson','accent',/.test(src), 'and no pack registers it again');
  const twice = Object.values(C).flatMap(q => q.grants || []).filter(id => src.includes(`'${id}':{k:`));
  assert.deepEqual(twice, [], 'ids of the Shop that the game had already');
  const css = fs.readdirSync(new URL('../game/parts/css/', import.meta.url)).map(f => fs.readFileSync(new URL('../game/parts/css/' + f, import.meta.url), 'utf8')).join('\n');
  const own = [...css.matchAll(/^:root\[data-accent="([a-z]+)"\]\{--accent:/gm)].map(m => m[1]);
  assert.ok(own.includes('crimson') && own.includes('laconian'));
  assert.deepEqual(own.filter((a, i) => own.indexOf(a) !== i), [], 'every colour has one shade');
  assert.ok(css.includes('.cz-asw[data-a="laconian"]{background:#8e2232}'), 'the swatch in Settings');
  assert.ok(P.grantsV >= 8, 'owners from before are settled again, so their list has the new id');
});

/* Cinzel is a wide letter: a card that sets the nation's name in it also sets the size the name shrinks to */
test('every card with a Cinzel name sizes it to its longest word', () => {
  const css = fs.readdirSync(new URL('../game/parts/css/', import.meta.url)).map(f => fs.readFileSync(new URL('../game/parts/css/' + f, import.meta.url), 'utf8')).join('\n');
  const rules = [...css.matchAll(/([^{}\n]*\.hero-name[^{}\n]*)\{([^}]*)\}/g)], cards = new Set(rules.filter(r => /font-family:Cinzel/.test(r[2])).flatMap(r => r[1].match(/cd-[a-z]+/g) || []));
  assert.ok(cards.size >= 8 && cards.has('cd-blackfig') && cards.has('cd-colosseum'), [...cards].join(' '));
  for (const c of cards) assert.ok(rules.some(r => (r[1].match(/cd-[a-z]+/g) || []).includes(c) && /font-size:[^;}]*var\(--lw/.test(r[2])), c + ' lets a long name break in two');
});

test('the pack stays in the Shop after the week: no window, so shopSells only wants its price', () => {
  const f = src.match(/\nfunction shopWin\(p,t\)\{[^\n]+\}/)[0], g = src.match(/\nfunction shopSells\(p\)\{[^\n]+\}/)[0];
  const ctx = { SHOP: { cfg: { on: true, prices: { sparpack: 'pri_s' } } }, NOW: 0, shopCat: () => ({ products: C }) };
  vm.runInNewContext(f + g + '\nfunction shopNow(){return NOW;}', ctx);
  const at = (iso, p) => { ctx.NOW = Date.parse(iso); return ctx.shopSells(p); };
  assert.equal(at('2026-12-03T00:00:00Z', 'sparpack'), true, 'from its first day');
  assert.equal(at('2026-12-10T00:00:00Z', 'sparpack'), true, 'after the discount week');
  assert.equal(at('2028-04-01T00:00:00Z', 'sparpack'), true, 'and a year and a half later');
  ctx.SHOP.cfg.prices = {}; assert.equal(at('2026-12-05T00:00:00Z', 'sparpack'), false, 'not without its Paddle price');
});

test('the card: one for every pack on sale or owned, and Half price only while the sale runs', () => {
  assert.match(src, /const SHOP_ORDER=\[[^\]]*'sparpack'/, 'in the Bureau’s own order');
  assert.ok(src.includes("sell=p==='founder'?t<until:shopSells(p),own=shopOwns(p)||shopIncl(p);") && src.includes("if(sell||own)out.push({p,sec:until?'limited':'cosmetic',"), 'owners keep seeing it');
  assert.ok(src.includes("function shpTag(c,t){const off=shopSaleOff(c.p);if(off)return cap1(shpCut(off));"), 'the mark comes and goes with the sale');
});

test('each piece is drawn and put in its place', () => {
  const sec = src.slice(src.indexOf('/* ───────── the Spartan Pack: thirty pieces of Laconia'), src.indexOf("window.EDICTUM_PROBE.sp="));
  assert.ok(sec.length > 10000, 'the section sits after the Winter Pack’s');
  for (const w of ["CZ_SHIELDS.hoplon='Hoplon';CZ_SH_SHOP.hoplon='sh-hoplon';", "czShieldPath=(f=>function(s){return s==='hoplon'?SP_HOP:",
    "if(k!=='lambda'&&k!=='corinth')return f.apply(this,arguments);", "if(e!=='e-lambda'&&e!=='e-corinth')return f.apply(this,arguments);",
    "FG_EU.add(e);", "FG_PAT.phalanx=", "PATTERNS.phalanx=", "CZ_FR['f-meander']=", "if(fr!=='f-meander')return",
    "SHOP_PIN['pn-chalkioikos']=", "CTG_TE.push('te-olive');", "CTG_TB.push('tb-spears');", "LP_X['lp-i-skytale']=", "LP_X['lp-i-ostrakon']=",
    "LS_HEX['ls-s-lambda']=", "if(lm!=='lm-runner')return", "CU_PATS.obol=", "CU_LOCK.pat.obol='cn-obol';", "CU_METALS.bronze=",
    "PT_SHOP.w28='rp-corinth';PT_SHOP.w29='rp-pilos';PT_SHOP.x20='rp-cloak';"])
    assert.ok(sec.includes(w), w);
  for (const w of ["case 'ps-hoplon':outline=", "else if(te==='te-olive'){", "else if(tb==='tb-spears')b+=", '.hero.cd-blackfig{', '.shop-cm.cd-blackfig{',
    ':root[data-accent="crimson"]{', '.cz-asw[data-a="crimson"]{', "if(s!=='s-laconic')return f.apply(this,arguments);",
    "dmWaxN=(f=>function(n,ls){if(ls!=='ls-s-lambda'", "LS_HEX['ls-s-lambda']='#8E2232';",
    "s==='hoplon'?'Part of the Spartan Pack in the Shop.'"])
    assert.ok(src.includes(w), w);
  /* the portraits' new rows: two helmets after the Ushanka (27), the cloak after the knitted scarf (19) */
  assert.ok(sec.includes("PT_ROW_BY.w[2].length===28){PT_ROW_BY.w[2].push('Corinthian helmet');PT_ROW_BY.w[2].push('Pilos cap');}"));
  assert.ok(sec.includes("PT_ROW_BY.x[2].length===20)PT_ROW_BY.x[2].push('Pinned cloak');"));
  assert.ok(src.indexOf("PT_ROW_BY.w[2].push('Ushanka')") < src.indexOf("PT_ROW_BY.w[2].push('Corinthian helmet')"), 'the Winter Pack takes 27 first');
  const i = src.indexOf('const PT_ROWS=['), rows = vm.runInNewContext(src.slice(i + 'const PT_ROWS='.length, src.indexOf(';', i))), by = Object.fromEntries(rows.map(r => [r[0], r[2]]));
  assert.ok(!by.w.includes('Corinthian helmet') && !by.x.includes('Pinned cloak'), 'all three are new rows, not free ones');
});

test('the shapes: the round shield, the lambda, and the helmet whose eye slots stay open', () => {
  const sec = src.slice(src.indexOf('/* ───────── the Spartan Pack: thirty pieces of Laconia'), src.indexOf("window.EDICTUM_PROBE.sp="));
  const g = n => sec.match(new RegExp('const ' + n + "='([^']+)'"))[1];
  assert.match(g('SP_HOP'), /^M3,56A47,47 0 1 1 97,56A47,47 0 1 1 3,56Z$/, 'a circle in the 100×112 box the other shields use');
  const lam = g('SP_LAM').match(/-?\d+(\.\d+)?/g).map(Number);
  assert.ok(lam.every(v => v >= 0 && v <= 112), 'the lambda stays inside its box');
  assert.ok(sec.includes('[SP_HELM_B+SP_HELM_EYE,0,\'fill-rule="evenodd"\']'), 'the eye slots are cut, not painted over');
  assert.ok(sec.includes('<path d="${SP_HELM_B+SP_HELM_EYE}" fill="${col}" fill-rule="evenodd"/>'), 'as an emblem too, where it is one colour');
  assert.ok(g('SP_HELM_CR').startsWith('M24.6,42C24.6,15.6'), 'the crest is a crescent above the dome, so it reads at emblem size');
  /* the meander runs as whole repeats, so the frame's corners meet */
  assert.ok(sec.includes('function spMeander('), 'the key band is drawn once and reused');
  assert.ok(sec.includes('function spPalmette('), 'the black-figure band’s palmettes');
});
