// A Shop sale: the catalogue's sale takes pct off products of its kinds between its from and its until, and, when it
// names products, off those alone. The server adds it to each checkout as a Paddle discount on the lines on sale, and
// the page shows the lower price beside the full one, struck through.
//   The first sale (2026-11-16, the owner: "Lets give 50% of everything from now until 23rd of Nov") named no products
//   and so took half off every pack. The one running now (2026-12-03) is the Spartan Pack's launch week alone.
// Run with: node --test test/shop-sale.test.mjs
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {CATALOGUE, SALE, saleOff, saleKey, saleDiscount} from '../functions/shop-core.js';

const game=readFileSync(new URL('../game/edictum.html',import.meta.url),'utf8');
const server=readFileSync(new URL('../functions/shop.js',import.meta.url),'utf8');
const line=start=>{const a=game.indexOf(start);assert(a>0,`the game still has ${start}`);return game.slice(a,game.indexOf('\n',a));};
const DURING=Date.parse('2026-12-05T12:00:00Z'),BEFORE=Date.parse('2026-12-02T23:59:59Z'),END=Date.parse('2026-12-10T00:00:00Z');
const PACKS=Object.keys(CATALOGUE.products).filter(p=>CATALOGUE.products[p].kind==='once');

test('the sale: the Spartan Pack at half price from 3 December until the end of 9 December (UTC)',()=>{
  assert.equal(CATALOGUE.sale.pct,50);
  assert.equal(SALE.from,Date.parse('2026-12-03T00:00:00Z'));
  assert.equal(SALE.until,END,'up to 9 December, 23:59:59 UTC');
  assert.deepEqual(SALE.kinds,['once']);
  assert.deepEqual(SALE.products,['sparpack']);
  assert.ok(SALE.name.includes('Spartan Pack'),'the banner names it');
});

test('the sale is the named pack’s alone: every other pack, and the Chancery Club, keep their price',()=>{
  assert.ok(PACKS.length>=10&&PACKS.includes('founder')&&PACKS.includes('sparpack'));
  assert.equal(saleOff('sparpack',DURING),50);
  for(const p of PACKS)if(p!=='sparpack')assert.equal(saleOff(p,DURING),0,p);
  for(const p of ['vip','vipyear','giftvip'])assert.equal(saleOff(p,DURING),0,p);
  assert.equal(saleOff('sparpack',BEFORE),0,'not before it starts');
  assert.equal(saleOff('sparpack',END-1),50,'the last millisecond of 9 December');
  assert.equal(saleOff('sparpack',END),0,'over at midnight');
  assert.equal(saleOff('nosuch',DURING),0);
});

test('a sale with no products named takes its kinds whole, as the November one did',()=>{
  const src=readFileSync(new URL('../functions/shop-core.js',import.meta.url),'utf8');
  assert.match(src,/\(!SALE\.products\.length \|\| SALE\.products\.includes\(p\)\)/);
  const g=line('function shopSaleOff(');
  assert.match(g,/only=\[\]\.concat\(s\.products\|\|\[\]\)/);
  assert.match(g,/\(!only\.length\|\|only\.includes\(p\)\)/);
});

test('a checkout under the sale carries its key, so an older full-price one is not reused (nor a sale one after it)',()=>{
  assert.equal(saleKey(['sparpack'],DURING),'50@'+END);
  assert.equal(saleKey(['sparpack','orpack'],DURING),'50@'+END,'a basket with one line on sale');
  assert.equal(saleKey(['orpack'],DURING),'','a basket with none');
  assert.equal(saleKey(['vip'],DURING),'');
  assert.equal(saleKey(['sparpack'],END),'');
  assert.equal(saleKey(['sparpack'],BEFORE),'');
});

test('the Paddle discount: 50% off the lines on sale only, and it names the pack',()=>{
  const d=saleDiscount(['sparpack','orpack'],['pri_s','pri_a'],DURING);
  assert.equal(d.type,'percentage');assert.equal(d.amount,'50');
  assert.deepEqual(d.restrict_to,['pri_s'],'a line not on sale keeps its price');
  assert.match(d.description,/50% off Spartan Pack until 2026-12-09/);
  assert.equal(saleDiscount(['orpack','vip'],['pri_a','pri_v'],DURING),null);
  assert.equal(saleDiscount(['sparpack'],['pri_s'],END),null,'none after the sale');
});

test('the server adds it to every checkout and basket, and keeps which sale a checkout was opened under',()=>{
  assert.equal((server.match(/const disc = saleDiscount\(\[product\], \[price\], now\);if \(disc\) body\.discount = disc;/g)||[]).length,1);
  assert.equal((server.match(/\{ discount: disc, key: sk \} = checkoutDiscount\(products, prices, now\);/g)||[]).length,1);
  assert.equal((server.match(/\(s\.get\('sale'\) \|\| ''\) === sk/g)||[]).length,2,'reused only under the same sale');
  assert.equal((server.match(/\.\.\.\(disc \? \{ sale: sk \} : \{\}\)/g)||[]).length,2,'recorded with the checkout');
});

/* the page's price helpers, on the real catalogue, at a given moment */
function page(now,local){
  const ctx={Date,Math,Number,Object,Intl,SHOP:{local:local||null},shopCat:()=>CATALOGUE,shopNow:()=>now,esc:s=>String(s)};
  vm.createContext(ctx);
  const fns=['function shopSaleOff(','function shopSaleOn(','const shopCut=','function shopAmt(','function shopPrice(','function shopWas(','function shopPay(','function shopMoney('].map(line);
  vm.runInContext(fns.join('\n').replace(/^const /gm,'var '),ctx);
  return ctx;
}

test('the page shows half price, the full price struck through beside it',()=>{
  const G=page(DURING);
  assert.equal(G.shopSaleOn(),true);
  assert.equal(G.shopPrice('sparpack'),'€0.75');assert.equal(G.shopPrice('sparpack',true),'€1.49');
  assert.equal(G.shopAmt('sparpack'),75);
  assert.equal(G.shopWas('sparpack'),'<s class="shop-was">€1.49</s> ');
  assert.equal(G.shopPrice('orpack'),'€1.99','every other pack is its usual price');
  assert.equal(G.shopPrice('founder'),'€9.99');assert.equal(G.shopPrice('vip'),'€4.99','the Club is its usual price');
  assert.equal(G.shopWas('orpack'),'');assert.equal(G.shopWas('vip'),'');
});

test('in the player’s own currency too',()=>{
  const G=page(DURING,{cur:'MXN',p:{sparpack:'MX$31.25',vip:'MX$104.66'},a:{sparpack:3125,vip:10466}});
  assert.equal(G.shopPay('sparpack'),'MX$15.63');
  assert.equal(G.shopPay('vip'),'MX$104.66');
  assert.equal(G.shopWas('sparpack',true),'<s class="shop-was">MX$31.25</s> ');
});

test('before and after the sale, the usual prices and nothing struck',()=>{
  for(const t of [BEFORE,END]){
    const G=page(t);
    assert.equal(G.shopSaleOn(),false);assert.equal(G.shopPrice('sparpack'),'€1.49');assert.equal(G.shopWas('sparpack'),'');
  }
});

test('what a pack is worth stays its full price: the founders’ free pack, the Card Pack in the Founder’s Package',()=>{
  const ctx={Date,Math,Number,Object,Intl,SHOP:{local:null},shopCat:()=>CATALOGUE,shopNow:()=>DURING,esc:s=>String(s)};
  vm.createContext(ctx);
  vm.runInContext(['function shopSaleOff(','const shopCut=','function shopPrice(','function shopPayFull('].map(line).join('\n').replace(/^const /gm,'var '),ctx);
  assert.equal(ctx.shopPayFull('cbpack'),'€1.99');
  ctx.SHOP.local={cur:'MXN',p:{cbpack:'MX$52.25'},a:{cbpack:5225}};assert.equal(ctx.shopPayFull('cbpack'),'MX$52.25');
  assert.match(game,/pieces · worth \$\{esc\(shopPayFull\(p\)\)\}/);
  assert.match(game,/Worth '\+shopPrice\('idpack',true\)\+' on its own\./);
});

test('the basket, the banner and the headline prices use it',()=>{
  /* each line as Paddle takes it: the sale's cut, unless the basket discount saves more (test/shop-round-five.test.mjs) */
  assert.match(game,/const cut=\(p,m\)=>d\.b\?\(d\.lines\.includes\(p\)\?Math\.round\(m\*\(100-d\.b\)\/100\):m\):shopCut\(p,m\);/);
  assert.match(game,/eur=shopMoney\(cur,ps\.reduce\(\(a,p\)=>a\+cut\(p,\(shopCatP\(p\)\|\|\{\}\)\.amount\|\|0\),0\)\)/);
  assert.match(game,/ps\.reduce\(\(a,p\)=>a\+cut\(p,L\.a\[p\]\),0\)/);
  assert.match(game,/if\(shopSaleOn\(\)\)\{const sl=shopCat\(\)\.sale/);
  assert.match(game,/only\.length===1\?'The '\+only\[0\]\+', for you or as a gift; everything else is its usual price\.'/,'the banner names the one pack on sale');
  assert.equal((game.match(/\$\{shopWas\('\w+'\)\}\$\{esc\(shopPrice\('\w+'\)\)\}/g)||[]).length,15,'every pack’s headline price');
});
