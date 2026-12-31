// The Valentine's Pack (2026-12-17): fifteen pieces for €0.99, on sale from 1 February until the end of 14 February 2027
// (UTC). Its catalogue entry, the server's window, the game's window (shopWin), its place beside the other packs, and
// each piece's drawing and place. The browser check (test/valentine-pack.mjs) draws every piece with the game's code.
//   node --test test/valentine-pack.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { gameSource } from '../game/source.mjs';

const src = gameSource();
const C = JSON.parse(fs.readFileSync(new URL('../functions/shop-catalogue.json', import.meta.url), 'utf8')).products;
const V = C.valpack;
const KINDS = { 'sh-heart': 'shield', 'c-lovebirds': 'charge', 'e-lovebirds': 'emblem', 'f-lace': 'frame', 'p-hearts': 'pattern', 's-swak': 'stamp', 'pn-lovebridge': 'pin',
  'cd-valentine': 'card', 'lp-i-love': 'paper', 'ls-v-heart': 'seal', 't-beloved': 'title', 'a-rosered': 'accent',
  /* for the newer parts of the game (22 December 2026) */
  'np-ribbon': 'plate', 'mo-rose': 'dome', 'pb-hearts': 'ppback' };
const cut = (from, to) => { const i = src.indexOf(from); assert.ok(i >= 0, from); const j = src.indexOf(to, i); assert.ok(j > i, to); return src.slice(i, j + to.length); };

/* the two portrait pieces of 31 December 2026 (test/portraits-two.test.mjs) */
const LATER = ['rp-rosecrown', 'rp-rose'];

test('the catalogue: €0.99 once, giftable, seventeen pieces, on sale 1 February 00:00 UTC until 15 February 00:00 UTC', () => {
  assert.equal(V.name, 'Valentine’s Pack'); assert.equal(V.kind, 'once'); assert.equal(V.amount, 99);
  assert.equal(V.from, '2027-02-01T00:00:00Z'); assert.equal(V.until, '2027-02-15T00:00:00Z');
  assert.ok(V.giftable && V.optional, 'giftable, and offered once its Paddle price is set');
  assert.deepEqual([...V.grants].sort(), [...Object.keys(KINDS), ...LATER].sort());
  for (const [p, P] of Object.entries(C)) if (p !== 'valpack') for (const id of P.grants || []) assert.ok(!V.grants.includes(id), id + ' is new, not ' + p + '’s');
});

test('every piece is registered with the other packs’ pieces, of its kind, and the pack in every list a pack needs', () => {
  const block = src.slice(src.indexOf('const SHOP_NONE='), src.indexOf('/* the new places a cosmetic can go'));
  const line = block.slice(block.indexOf("/* the Valentine's Pack (17 December 2026)"), block.indexOf("add(id,k,n,'valpack');"));
  const newer = src.slice(src.indexOf("['valpack',[['np-"), src.indexOf(']]', src.indexOf("['valpack',[['np-")) + 2);
  for (const [id, k] of Object.entries(KINDS)) assert.ok((line + newer).includes(`['${id}','${k}','`), id + ' is a ' + k);
  for (const w of ["sparpack:[],valpack:[],", "if(shopOwns('valpack'))out.push(...SHOP_IDS.valpack);", "'winterpack','sparpack','valpack'", "sparpack:'Spartan Pack',valpack:'Valentine’s Pack'};",
    "sparpack:'the Spartan Pack',valpack:'the Valentine’s Pack'};", "on=p==='valpack'?shopVpWorn(n,c):",
    "u.src==='valpack'?(shopNow()<shopVpFrom()?'Part of the Valentine’s Pack in the Shop, on sale from 1 February.'"])
    assert.ok(src.includes(w), w);
  assert.equal(src.split("valpack:'Valentine’s Pack'};").length - 1, 2, 'the admin portal and the portrait packs name it');
  /* appended, so the Shop's numbers for the packs before it keep their place (SHOP_PRODUCTS.indexOf) */
  const prods = vm.runInNewContext(cut('const SHOP_PRODUCTS=', '];').slice('const SHOP_PRODUCTS='.length, -1));
  assert.equal(prods.indexOf('vipq'), prods.indexOf('valpack') + 1, 'the Club every three months came after it, then the Saga and the Retro Pack'); assert.equal(prods.indexOf('sparpack'), prods.indexOf('valpack') - 1);
});

test('the game sells it only inside its window (shopWin): from 1 to 14 February', () => {
  const f = src.match(/\nfunction shopWin\(p,t\)\{[^\n]+\}/)[0], g = src.match(/\nfunction shopSells\(p\)\{[^\n]+\}/)[0];
  const ctx = { SHOP: { cfg: { on: true, prices: { valpack: 'pri_v' } } }, NOW: 0, shopCat: () => ({ products: C }) };
  vm.runInNewContext(f + g + '\nfunction shopNow(){return NOW;}', ctx);
  const at = iso => { ctx.NOW = Date.parse(iso); return ctx.shopSells('valpack'); };
  assert.equal(at('2027-01-31T23:59:59Z'), false, 'not before 1 February');
  assert.equal(at('2027-02-01T00:00:00Z'), true, 'from 1 February, 00:00 UTC');
  assert.equal(at('2027-02-14T23:59:59Z'), true, 'all of Valentine’s Day');
  assert.equal(at('2027-02-15T00:00:00Z'), false, 'not from 15 February');
  ctx.SHOP.cfg.prices = {}; assert.equal(at('2027-02-05T00:00:00Z'), false, 'nor without its price');
});

test('its card while on sale or owned, its page, and a line for each piece', () => {
  assert.match(src, /const SHOP_ORDER=\['signpack','founder','valpack',/, 'near the front while its two weeks run');
  assert.ok(src.includes("shpPackView('valpack',n,t)"), 'its page is the Shop’s own');
  const say = cut('const SHP_SAY=', '};');
  /* an emblem says it is its charge's twin; an epithet is told by its kind */
  for (const id of Object.keys(KINDS)) if (KINDS[id] !== 'title') assert.ok(say.includes(`'${id.replace(/^e-/, 'c-')}':`), id + ' has its line');
});

test('each piece is drawn and put in its place', () => {
  const sec = src.slice(src.indexOf('/* ───────── the Valentine\'s Pack'), src.indexOf("window.EDICTUM_PROBE.vp="));
  assert.ok(sec.length > 5000);
  for (const w of ["if(k!=='lovebirds')return f.apply(this,arguments);", "if(e!=='e-lovebirds')return f.apply(this,arguments);", "EMBLEMS['e-lovebirds']='Lovebirds';",
    "CZ_FR['f-lace']=[16,16,268];", "if(fr!=='f-lace')return f.apply(this,arguments);", "if(p!=='p-hearts')return f.apply(this,arguments);", "if(s!=='s-swak')return f.apply(this,arguments);",
    "SHOP_PIN['pn-lovebridge']=", "if(pin!=='pn-lovebridge')return;", "LP_X['lp-i-love']=", "if(ls!=='ls-v-heart'||!n)return f.apply(this,arguments);", "LS_HEX['ls-v-heart']=",
    ".acc==='a-rosered')CZ.disp.acc='a-rosered';"])
    assert.ok(sec.includes(w), w);
  assert.ok(src.includes("CZ_SH_SHOP.heart='sh-heart';") && src.includes("s==='snowcap'||s==='heart'||("), 'the Sweetheart shield is locked to the pack and says so');
  const css = fs.readFileSync(new URL('../game/parts/css/2026-12-17-valentine-pack.css', import.meta.url), 'utf8');
  for (const w of ['.hero.cd-valentine{', '.shop-cm.cd-valentine{', ':root[data-accent="rosered"]{', '.cz-asw[data-a="rosered"]{', '.stamp.cz-s-swak{', '.dm-wax.ls-v-heart{'])
    assert.ok(css.includes(w), w);
});

test('the shapes: hearts with no gaps or stray numbers, the frame inside its box, the bridge on its foot', () => {
  const ctx = {}; vm.runInNewContext(cut('const VP_Q=', '\n') + cut('function vpHeart(cx,cy,s){', 'Z`;}') + '\n' + cut('const VP_HEARTS=', '})();') + '\nthis.h=vpHeart;this.H=VP_HEARTS;', ctx);
  const h = ctx.h(50, 50, 10), pts = [...h.matchAll(/(-?[\d.]+),(-?[\d.]+)/g)].map(m => [+m[1], +m[2]]);
  assert.ok(h.startsWith('M50,45.5') && h.endsWith('Z') && !/NaN|undefined/.test(h), h);
  assert.ok(pts.every(([x, y]) => x >= 39 && x <= 61 && y >= 40 && y <= 59.5), 'within its square');
  assert.equal(Math.max(...pts.map(p => p[1])), 59.5, 'the point at the foot');
  assert.ok(!/NaN|undefined/.test(ctx.H) && (ctx.H.match(/Z/g) || []).length > 90, 'rows of hearts across the banner');
  const br = cut('const VP_BR=[', ']];'), bp = [...br.matchAll(/(-?[\d.]+),(-?[\d.]+)/g)].map(m => [+m[1], +m[2]]);
  assert.ok(bp.every(([x, y]) => x >= 36 && x <= 84 && y >= 6 && y <= 46), 'in the capital marker’s box, its foot at 46');
});
